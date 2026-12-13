@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 then reopen this launcher. No npm install is needed.
  echo For a single device test, open web\public\YarnOS.html in Edge.
  pause
  exit /b 1
)
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1)"
if errorlevel 1 (
  echo Use Node.js 24 or newer.
  pause
  exit /b 1
)
echo Keep this window open while using the shared database.
echo The first owner setup key will appear below.
node server\start.mjs --open
if errorlevel 1 pause
