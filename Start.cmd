@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22 oder neuer wird benoetigt.& pause & exit /b 1)
where npm >nul 2>nul || (echo npm fehlt.& pause & exit /b 1)
if not exist "node_modules\.bin\electron.cmd" (
  call npm install --include=optional
  if errorlevel 1 (pause & exit /b 1)
)
call npm start
if errorlevel 1 pause
