@echo off
setlocal
cd /d "%~dp0..\frontend"
echo Installing frontend dependencies if needed...
if not exist node_modules call npm install
echo Starting ClipSync frontend at http://localhost:5173...
call npm run dev
pause
