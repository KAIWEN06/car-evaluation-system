@echo off
rem Menjalankan backend dan frontend di dua jendela, lalu membuka browser.
start "Backend" /D "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn main:app --port 8000"
start "Frontend" /D "%~dp0frontend" cmd /k "npm run dev"
timeout /t 6 >nul
start "" http://localhost:5173
