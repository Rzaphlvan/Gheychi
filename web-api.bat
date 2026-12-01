@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed or not on PATH.
  echo Install Node.js 22.5 or newer, then reopen this window.
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number); if(a<22 || (a===22 && b<5)) process.exit(1)"
if errorlevel 1 (
  echo ERROR: Gheychi needs Node.js 22.5 or newer for its built-in SQLite database.
  node --version
  pause
  exit /b 1
)

if not exist "node_modules\next\dist\bin\next" (
  echo Installing web/API dependencies from package-lock.json...
  call npm ci
  if errorlevel 1 (
    echo ERROR: npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

if not exist "node_modules\next\dist\bin\next" (
  echo ERROR: Next.js was not installed successfully.
  pause
  exit /b 1
)

netstat -ano | findstr ":8787" | findstr "LISTENING" >nul
if errorlevel 1 (
  echo Starting Gheychi WebSocket service on port 8787 in a new window...
  start "Gheychi WebSocket - 8787" /D "%~dp0" cmd /k "npm run ws"
) else (
  echo A service is already listening on port 8787; leaving it running.
)

echo.
echo Starting Gheychi web and REST API at http://localhost:3100
echo Keep this window open while using the website or Android app.
echo Press Ctrl+C here to stop the web/API server.
echo.
call npm run dev
set "EXIT_CODE=%ERRORLEVEL%"
if not "%EXIT_CODE%"=="0" (
  echo.
  echo Web/API stopped with exit code %EXIT_CODE%.
  pause
)
exit /b %EXIT_CODE%
