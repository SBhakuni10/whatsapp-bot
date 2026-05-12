#!/bin/bash
echo "=========================================="
echo "  Setu Team WhatsApp Bot - Setup"
echo "=========================================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "[ERROR] Node.js is not installed!"
  echo "Please install from: https://nodejs.org"
  exit 1
fi
echo "[OK] Node.js found: $(node -v)"

# Copy .env if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "[OK] Created .env file from .env.example"
  echo ""
  echo "=========================================="
  echo "  ACTION REQUIRED: Open .env and fill in:"
  echo "    OPENAI_API_KEY"
  echo "    SUPABASE_URL"
  echo "    SUPABASE_ANON_KEY"
  echo "=========================================="
  echo ""
  echo "After filling in .env, run: ./setup.sh again"
  exit 0
fi

# Install dependencies
echo "[..] Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
  echo "[ERROR] npm install failed. Check your internet connection."
  exit 1
fi
echo "[OK] Dependencies installed!"

echo ""
echo "=========================================="
echo "  Starting Setu WhatsApp Bot..."
echo "  Scan the QR code with WhatsApp!"
echo "=========================================="
echo ""
node index.js
