@echo off
setlocal
cd /d "%~dp0..\backend"
echo Launching ClipSync Client A (automatic clipboard mode)...
call mvnw.cmd exec:java "-Dexec.args=--id A --name Client-A --host 127.0.0.1 --port 5000"
pause
