@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 from https://nodejs.org/ first, then reopen this file.
  pause
  exit /b 1
)
node.exe scripts/open-web.mjs --open
if errorlevel 1 pause
