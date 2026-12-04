@echo off
cd /d "%~dp0"
echo Starting local preview server at http://localhost:8765/index.html ...
echo Close this window when you finish viewing.
start "" "http://localhost:8765/index.html"
python -m http.server 8765
pause
