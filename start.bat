@echo off
echo ========================================================
echo Starting Smart Student Productivity Assistant
echo ========================================================
echo.
echo [1/2] Starting Backend Server on http://localhost:5000...
start "SmartStudent Server" cmd /k "cd server && npm start"

echo [2/2] Starting Frontend Vite Server on http://localhost:5173...
start "SmartStudent Client" cmd /k "cd client && npm run dev"

echo.
echo Application successfully launched!
echo Open your browser at http://localhost:5173
echo ========================================================
