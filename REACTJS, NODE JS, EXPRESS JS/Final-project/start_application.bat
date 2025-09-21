@echo off
echo Starting Fraud Detection Application...
echo.

echo Installing Python dependencies...
pip install -r requirements.txt
echo.

echo Starting Python ML Service...
start "ML Service" cmd /k "python simple_ml_service.py"
timeout /t 3 /nobreak >nul

echo Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm install && npm start"
timeout /t 3 /nobreak >nul

echo Starting Frontend...
start "Frontend" cmd /k "cd frontend/fraud-detection-main && npm install && npm start"

echo.
echo All services are starting...
echo - ML Service: http://localhost:5000
echo - Backend API: http://localhost:1729
echo - Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause >nul
