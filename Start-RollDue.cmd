@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 first. & pause & exit /b 1)
start "" /b cmd /c "timeout /t 2 >nul & start http://127.0.0.1:4173"
node serve.js
pause
