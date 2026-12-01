@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instala Node.js 22 o posterior para actualizar las portadas. & pause & exit /b 1)
start "" index.html
node actualizar.mjs --vigilar
pause
