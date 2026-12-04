@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動本機預覽伺服器（避免 YouTube 153 錯誤）...
echo 關閉此視窗即可停止預覽伺服器。
start "" http://localhost:8765/index.html
python -m http.server 8765
pause
