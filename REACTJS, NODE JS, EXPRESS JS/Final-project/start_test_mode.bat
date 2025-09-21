@echo off
echo Starting Fraud Detection Application in TEST MODE...
echo.

echo Installing Python dependencies...
pip install -r requirements.txt
echo.

echo Starting Python ML Service...
start "ML Service" cmd /k "python simple_ml_service.py"
timeout /t 3 /nobreak >nul

echo Starting Backend Server (TEST MODE)...
start "Backend Server" cmd /k "cd backend && node server_test.js"
timeout /t 3 /nobreak >nul

echo Starting Frontend...
start "Frontend" cmd /k "cd frontend/fraud-detection-main && npm install && npm start"

echo.
echo All services are starting in TEST MODE...
echo - ML Service: http://localhost:5000
echo - Backend API: http://localhost:1729
echo - Frontend: http://localhost:3000
echo.
echo NOTE: This uses in-memory storage. Data will be lost when you restart the server.
echo For production, set up a real database and use server.js instead.
echo.
echo Press any key to exit...
pause >nul
