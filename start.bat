@echo off
echo ===================================================
echo       SVIT INVENTORY - STARTUP
echo ===================================================

echo.
echo [1/2] Starting Backend (Port 5001)...
cd backend
start "SVIT Backend" cmd /k "venv\Scripts\activate & py app.py"
cd ..

echo.
echo [2/2] Starting Frontend (Port 5000)...
cd frontend
start "SVIT Frontend" cmd /k "npm run dev"
cd ..

echo.
echo System is running!
echo Frontend: http://localhost:5000
echo Backend: http://localhost:5001
echo.
pause