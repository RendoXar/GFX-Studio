@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22 oder neuer wird benoetigt.& pause & exit /b 1)
where git >nul 2>nul || (echo Git wird benoetigt.& pause & exit /b 1)
if exist "resources\app\desktop\update.cjs" (
  node "resources\app\desktop\update.cjs" "%CD%"
  goto :done
)
if not exist ".git" (echo Vollstaendiges GFX Studio 1.3.0 oder neuer installieren.& pause & exit /b 1)
git diff --quiet || (echo Lokale Aenderungen zuerst sichern.& pause & exit /b 1)
git diff --cached --quiet || (echo Vorgemerkte Aenderungen zuerst sichern.& pause & exit /b 1)
git switch main || (pause & exit /b 1)
git pull --ff-only origin main || (pause & exit /b 1)
call npm install --include=optional
:done
set "RX_EXIT=%ERRORLEVEL%"
if not "%RX_EXIT%"=="0" echo RENDOXAR: Update fehlgeschlagen.
pause
exit /b %RX_EXIT%
