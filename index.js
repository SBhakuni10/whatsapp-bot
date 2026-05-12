require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const { URL } = require('url');
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  Browsers,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const { getAIReply } = require('./ai');
const { getBotSettings, logConversation } = require('./supabase');

const userSessions = new Map();
const RECONNECT_DELAY_MS = 5000;
const MAX_RECONNECT_ATTEMPTS = 3;
const WEB_PORT = Number(process.env.QR_WEB_PORT || 3000);
const qrPagePath = path.join(__dirname, 'public', 'qr.html');
const authDir = path.join(__dirname, 'auth_info');
let consecutive405 = 0;
let activeSock = null;
let reconnectAttempts = 0;
let reconnectTimer = null;
let isConnecting = false;

const qrState = {
  qr: null,
  connection: 'starting',
  lastCode: null,
  updatedAt: new Date().toISOString(),
};

function setQrState(next) {
  Object.assign(qrState, next, { updatedAt: new Date().toISOString() });
}

function startQrWebServer() {
  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://localhost:${WEB_PORT}`);

    if (req.url === '/status') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(qrState));
      return;
    }

    if (reqUrl.pathname === '/pairing-code') {
      const phone = (reqUrl.searchParams.get('phone') || '').replace(/\D/g, '');
      if (!phone) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'Please provide phone number with country code (e.g. 9198xxxxxx).' }));
        return;
      }

      if (!activeSock) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'WhatsApp socket is not ready yet. Try again in a few seconds.' }));
        return;
      }

      try {
        const code = await activeSock.requestPairingCode(phone);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ ok: true, code }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err?.message || 'Could not generate pairing code.' }));
      }
      return;
    }

    if (reqUrl.pathname === '/qr-image') {
      if (!qrState.qr) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('QR not available');
        return;
      }

      try {
        const encoded = encodeURIComponent(qrState.qr);
        const upstream = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encoded}`);
        if (!upstream.ok) {
          res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end('Failed to generate QR image');
          return;
        }

        const contentType = upstream.headers.get('content-type') || 'image/png';
        const arrayBuffer = await upstream.arrayBuffer();
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
        res.end(Buffer.from(arrayBuffer));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('QR render error');
      }
      return;
    }

    if (req.url === '/' || req.url === '/index.html') {
      const html = fs.readFileSync(qrPagePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });

  server.listen(WEB_PORT, () => {
    console.log(`QR login page: http://localhost:${WEB_PORT}`);
  });
}

async function connectToWhatsApp() {
  if (isConnecting) return;
  isConnecting = true;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (activeSock) {
    try {
      activeSock.end(new Error('Replacing stale socket with fresh connection'));
    } catch (err) {
      // no-op
    }
  }

  try {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({
      auth: state,
      version,
      browser: Browsers.windows('Chrome'),
      markOnlineOnConnect: false,
    });
    activeSock = sock;
    isConnecting = false;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      setQrState({ qr, connection: 'qr' });
    }

    if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const isLoggedOut = statusCode === DisconnectReason.loggedOut;
      const isHandshake405 = statusCode === 405;
      const shouldReconnect =
        !isLoggedOut &&
        reconnectAttempts < MAX_RECONNECT_ATTEMPTS;
      setQrState({ connection: 'close', lastCode: statusCode, qr: null });
      console.log(`Connection closed (code: ${statusCode ?? 'unknown'}). Reconnecting: ${shouldReconnect}`);

      if (statusCode === 405) {
        consecutive405 += 1;
      } else {
        consecutive405 = 0;
      }

      // Repeated 405 usually means stale or broken registration state.
      if (consecutive405 >= 3) {
        console.log('Detected repeated 405 errors. Resetting local auth session to force fresh QR login.');
        try {
          const resolvedAuthDir = path.resolve(authDir);
          const resolvedRoot = path.resolve(__dirname);
          if (resolvedAuthDir.startsWith(resolvedRoot)) {
            fs.rmSync(resolvedAuthDir, { recursive: true, force: true });
            consecutive405 = 0;
          }
        } catch (err) {
          console.error('Failed to reset auth_info:', err);
        }
      }

      if (shouldReconnect) {
        reconnectAttempts += 1;
        const waitMs = isHandshake405 ? 15000 : RECONNECT_DELAY_MS;
        reconnectTimer = setTimeout(() => connectToWhatsApp(), waitMs);
      } else if (isHandshake405) {
        console.log('Stopped auto-reconnect for 405 after max attempts. Please restart manually after 20 seconds.');
      } else {
        console.log('Session logged out. Delete auth_info and relink with QR.');
      }
    } else if (connection === 'open') {
      consecutive405 = 0;
      reconnectAttempts = 0;
      setQrState({ connection: 'open', qr: null, lastCode: null });
      console.log('Setu Bot connected to WhatsApp.');
    } else if (connection) {
      setQrState({ connection });
    }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const from = msg.key.remoteJid;
      const userText = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
      if (!userText) continue;

      console.log(`[Message] ${from}: ${userText}`);

      try {
        const settings = await getBotSettings();
        const isNewUser = !userSessions.has(from);

        if (isNewUser) {
          userSessions.set(from, { startedAt: Date.now() });
          const greeting =
            settings?.welcome_message ||
            'Namaste! Welcome to *Setu Team*.\n\nHum NGOs aur Trusts ke liye digital applications banate hain.\n\nHow can we help you today? / Hum aapki kaise madad kar sakte hain?';
          await sock.sendMessage(from, { text: greeting });
        }

        const reply = await getAIReply(userText, from);
        await sock.sendMessage(from, { text: reply });
        await logConversation(from, userText, reply);
      } catch (err) {
        console.error('Error handling message:', err);
        await sock.sendMessage(from, { text: 'Something went wrong. Please try again in a moment.' });
      }
    }
    });
  } catch (err) {
    isConnecting = false;
    console.error('Failed to initialize WhatsApp socket:', err?.message || err);
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      reconnectAttempts += 1;
      reconnectTimer = setTimeout(() => connectToWhatsApp(), RECONNECT_DELAY_MS);
    }
  }
}

startQrWebServer();
connectToWhatsApp();
