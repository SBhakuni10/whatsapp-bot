# 🤖 Setu Team — WhatsApp AI Auto-Reply Bot

An AI-powered WhatsApp bot for **Setu Team** that automatically greets visitors, answers FAQs about your NGO/Trust application services, and logs conversations — built with **Baileys + OpenAI + Supabase**.

---

## 🗂️ Project Structure

```
setu-whatsapp-bot/
├── index.js        # WhatsApp connection + message handler (Baileys)
├── ai.js           # OpenAI GPT-4o-mini integration + conversation memory
├── supabase.js     # Supabase DB: settings fetch + conversation logging
├── db-setup.sql    # Run once in Supabase SQL Editor to create all tables
├── .env.example    # Copy to .env and fill in your keys
├── package.json    # All dependencies
└── README.md       # This file
```

---

## ⚙️ Prerequisites

- Node.js **v18+** → https://nodejs.org
- An **OpenAI account** with API key → https://platform.openai.com/api-keys
- A **Supabase project** → https://supabase.com
- A **WhatsApp account** (will scan QR code to connect)

---

## 🚀 Setup — Step by Step

### Step 1: Clone / Download the project

```bash
cd setu-whatsapp-bot
```

### Step 2: Install dependencies

```bash
npm install
```

### Step 3: Set up your `.env` file

```bash
cp .env.example .env
```

Open `.env` and fill in:

```env
OPENAI_API_KEY=sk-...your-key...
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJ...your-anon-key...
```

### Step 4: Set up Supabase database

1. Go to your Supabase project → **SQL Editor**
2. Paste the entire contents of `db-setup.sql`
3. Click **Run**

This creates 3 tables:
- `bot_settings` — welcome message and bot config
- `conversations` — logs every message for analytics
- `knowledge_base` — FAQ entries (pre-seeded with Setu Team FAQs)

### Step 5: Run the bot

```bash
npm start
```

A **QR code** will appear in your terminal. Scan it with WhatsApp:
- Open WhatsApp → **Linked Devices** → **Link a Device** → scan the QR

✅ The bot is now live!

---

## 💬 How It Works

```
User sends WhatsApp message
        ↓
Baileys receives it (index.js)
        ↓
First message? → Send welcome greeting (from Supabase bot_settings)
        ↓
All messages → Send to OpenAI GPT-4o-mini (ai.js)
        ↓
AI replies in English + Hindi (Hinglish)
        ↓
Reply sent back via WhatsApp
        ↓
Conversation logged to Supabase (conversations table)
```

---

## 🧠 What the Bot Knows (Out of the Box)

| Topic | Sample trigger |
|-------|---------------|
| Who is Setu Team? | "Tell me about Setu Team" |
| Services offered | "What do you build?" / "Kya kaam karte ho?" |
| Pricing | "How much does it cost?" / "Price kya hai?" |
| Timeline | "How long does it take?" |
| Getting started | "How do I contact you?" |
| NGO focus | "Do you work with hospitals?" |

---

## 🔧 Customization

### Change welcome message
Update the `welcome_message` column in Supabase → `bot_settings` table (id = 1).

### Add more FAQs
Insert rows into the `knowledge_base` table in Supabase, or edit the `SYSTEM_PROMPT` in `ai.js`.

### Change AI model
In `ai.js`, change `model: 'gpt-4o-mini'` to `gpt-4o` for smarter (but costlier) replies.

---

## 📊 View Conversation Logs

In Supabase → **Table Editor** → `conversations` — you'll see every message with timestamps.

---

## ⚠️ Important Notes

- **One WhatsApp account only**: Baileys links your personal/business WhatsApp number. Use a dedicated number for the bot.
- **Keep running**: The bot only works while `node index.js` is running. For production, deploy to a server (Railway, Render, DigitalOcean, etc.)
- **Auth persistence**: The `auth_info/` folder stores your WhatsApp session. Don't delete it unless you want to re-scan the QR.

---

## 🌐 Deploy to Production (Optional)

For 24/7 uptime, deploy to **Railway** (easiest):

1. Push code to GitHub
2. Go to https://railway.app → New Project → Deploy from GitHub
3. Add your environment variables in Railway dashboard
4. Done!

---

## 📬 Contact Setu Team

- Email: contact@setuteam.org
- Built with ❤️ for social impact
