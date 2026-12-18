# PowerShell Quick Launcher
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting Smart Student Productivity Assistant" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd server; npm start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd client; npm run dev"

Write-Host ""
Write-Host "Backend server running at http://localhost:5000" -ForegroundColor Yellow
Write-Host "Frontend web app running at http://localhost:5173" -ForegroundColor Green
Write-Host "Opening web browser..." -ForegroundColor Cyan
Start-Process "http://localhost:5173"
