@echo off
setlocal
cd /d "%~dp0"

set "AI_SERVICE_KEY="
for /f "usebackq tokens=1,* delims==" %%A in ("backend\.env") do if "%%A"=="AI_SERVICE_KEY" set "AI_SERVICE_KEY=%%~B"

if not defined AI_SERVICE_KEY (
  echo AI_SERVICE_KEY introuvable dans backend\.env
  pause
  exit /b 1
)
if not exist "ai-service\.venv\Scripts\python.exe" (
  echo Environnement Python absent : voir README.md
  pause
  exit /b 1
)

powershell -NoProfile -Command "try { (New-Object Net.Sockets.TcpClient('127.0.0.1',3306)).Close() } catch { exit 1 }"
if errorlevel 1 (
  echo MariaDB n'est pas demarre ^(port 3306^).
  echo Demarrez le service MariaDB, puis relancez start.bat.
  pause
  exit /b 1
)

start "IA (8001)" /d "%~dp0ai-service" cmd /k ".venv\Scripts\python.exe -m uvicorn main:app --port 8001"
start "Laravel (8000)" /d "%~dp0backend" cmd /k "php artisan serve"
start "Queue" /d "%~dp0backend" cmd /k "php artisan queue:work"
start "Frontend" /d "%~dp0frontend" cmd /k "npm run dev"

timeout /t 6 /nobreak >nul
start "" http://localhost:5173