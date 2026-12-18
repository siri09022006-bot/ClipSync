@echo off
setlocal
cd /d "%~dp0..\backend"
echo Launching ClipSync Client B (automatic clipboard mode)...
call mvnw.cmd exec:java "-Dexec.args=--id B --name Client-B --host 127.0.0.1 --port 5000"
pause
