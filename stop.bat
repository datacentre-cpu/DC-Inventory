@echo off
echo Stopping SVIT Inventory System...

echo Killing Port 5001 (Backend)...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5001" ^| find "LISTENING"') do taskkill /f /pid %%a 2>nul

echo Killing Port 5000 (Frontend)...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5000" ^| find "LISTENING"') do taskkill /f /pid %%a 2>nul

echo.
echo System Stopped.
pause