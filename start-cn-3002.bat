@echo off
title Central Network - localhost:3002 (log)
cd /d "%~dp0"
echo Starting Central Network on http://localhost:3002
echo (output is being written to _cn-devlog.txt)
call node_modules\.bin\next dev -p 3002 > "%~dp0_cn-devlog.txt" 2>&1
echo.
echo Server process exited - see _cn-devlog.txt
pause
