@echo off
echo ==========================================
echo   Setu Team WhatsApp Bot - Setup
echo ==========================================
echo.

:: Check Node.js
node -v >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js is not installed!
  echo Please download and install from: https://nodejs.org
  pause
  exit /b 1
)
echo [OK] Node.js found: 
node -v

:: Copy .env if not exists
IF NOT EXIST .env (
  copy .env.example .env
  echo [OK] Created .env file from .env.example
  echo.
  echo ==========================================
  echo   ACTION REQUIRED: Open .env and fill in:
  echo     OPENAI_API_KEY
  echo     SUPABASE_URL
  echo     SUPABASE_ANON_KEY
  echo ==========================================
  echo.
  echo After filling in .env, run this script again.
  pause
  exit /b 0
)

:: Install dependencies
echo [..] Installing dependencies...
call npm install
IF %ERRORLEVEL% NEQ 0 (
  echo [ERROR] npm install failed. Check your internet connection.
  pause
  exit /b 1
)
echo [OK] Dependencies installed!

echo.
echo ==========================================
echo   Starting Setu WhatsApp Bot...
echo   Scan the QR code with WhatsApp!
echo ==========================================
echo.
node index.js
pause
