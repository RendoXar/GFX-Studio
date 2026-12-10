@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>nul || (echo Git fehlt. Bei portabler EXE eine neue Release-Version verwenden.& pause & exit /b 1)
git diff --quiet || (echo Lokale Aenderungen zuerst sichern.& pause & exit /b 1)
git diff --cached --quiet || (echo Vorgemerkte Aenderungen zuerst sichern.& pause & exit /b 1)
git switch main || (pause & exit /b 1)
git pull --ff-only origin main || (pause & exit /b 1)
call npm install --include=optional
if errorlevel 1 (pause & exit /b 1)
echo Aktualisierung abgeschlossen.
pause
