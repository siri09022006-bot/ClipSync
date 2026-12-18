@echo off
setlocal
cd /d "%~dp0..\backend"
echo Starting ClipSync Spring Boot monitoring API and TCP server on port 5000...
call mvnw.cmd spring-boot:run
pause
