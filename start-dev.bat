@echo off
REM Saint Academy - start the local dev server
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies - this takes a few minutes the first time...
  call npm install
  if errorlevel 1 (
    echo.
    echo npm install failed. Is Node.js installed?  node -v
    pause
    exit /b 1
  )
)

echo.
echo Starting Saint Academy on http://localhost:5173
echo Press Ctrl+C in this window to stop it.
echo.
start "" http://localhost:5173
call npm run dev
pause
