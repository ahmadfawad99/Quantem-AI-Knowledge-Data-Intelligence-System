@echo off
echo ==========================================
echo Launching Quantem Digital Initiatives POC
echo ==========================================

:: Start Backend
cd backend
echo Starting Backend (FastAPI)...
start "Quantem Backend" cmd /c "venv\Scripts\activate && uvicorn main:app --reload --port 8001"
cd ..

:: Start Frontend
cd frontend
echo Starting Frontend (Next.js)...
start "Quantem Frontend" cmd /c "npm run dev"
cd ..

echo.
echo ------------------------------------------
echo POC is launching! 
echo Backend usually runs on: http://127.0.0.1:8001
echo Frontend usually runs on: http://localhost:3000
echo ------------------------------------------
pause
