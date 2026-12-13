@echo off
setlocal
cd /d "%~dp0"
if not defined YARNOS_DATA set "YARNOS_DATA=%USERPROFILE%\YarnOS-data"
if not defined YARNOS_CERT set "YARNOS_CERT=%YARNOS_DATA%\factory-cert.pem"
if not defined YARNOS_KEY set "YARNOS_KEY=%YARNOS_DATA%\factory-key.pem"
if not defined YARNOS_HOST (
  echo Set YARNOS_HOST to this PC's private Wi-Fi IP first. See docs\FACTORY.md.
  pause
  exit /b 1
)
if not exist "%YARNOS_CERT%" goto needcert
if not exist "%YARNOS_KEY%" goto needcert
node server\start.mjs
if errorlevel 1 pause
exit /b
:needcert
echo A certificate and private key are required. See docs\FACTORY.md.
pause
