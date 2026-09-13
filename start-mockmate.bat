@echo off
title MockMate Starter
echo ===================================================
echo Starting MockMate Backend and Frontend...
echo ===================================================

:: Start Backend in a new window
start "MockMate Backend (FastAPI)" cmd /k "cd /d ""%~dp0backend"" && python -m uvicorn app.main:app --reload --port 8000"

:: Start Frontend in a new window
start "MockMate Frontend (Next.js)" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo Both servers are launching!
echo Backend API : http://localhost:8000 (Docs: http://localhost:8000/docs)
echo Frontend App: http://localhost:3000
echo.
timeout /t 3 >nul
start http://localhost:3000
