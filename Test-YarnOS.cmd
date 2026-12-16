@echo off
setlocal
cd /d "%~dp0"
node --test tests/*.mjs tests/*.cjs
set "result=%errorlevel%"
if not "%result%"=="0" echo Some tests failed. Review the output and remove private details before sharing.
pause
exit /b %result%
