@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo 请先安装 Node.js 22.13 或更新版本。
 pause
 exit /b 1
)
set "HOST=127.0.0.1"
set "PORT=8080"
echo 请在浏览器打开 http://127.0.0.1:8080/
node server.mjs
pause
