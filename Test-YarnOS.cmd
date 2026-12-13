@echo off
setlocal
cd /d "%~dp0"
node tests\workflow.mjs && node tests\screens.cjs && node tests\offline.cjs && node tests\workforce.cjs && node tests\rules.cjs
if errorlevel 1 echo Some tests failed. Send the error details without any passwords.
pause
