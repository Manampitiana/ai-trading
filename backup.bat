@echo off
setlocal
cd /d "%~dp0"

for /f "usebackq tokens=1,* delims==" %%A in ("backend\.env") do (
  if "%%A"=="DB_DATABASE" set "DB_NAME=%%~B"
  if "%%A"=="DB_USERNAME" set "DB_USER=%%~B"
  if "%%A"=="DB_PASSWORD" set "MYSQL_PWD=%%~B"
)
if not defined DB_NAME goto :error
if not defined DB_USER goto :error

set "DUMP=mysqldump"
where mariadb-dump >nul 2>nul && set "DUMP=mariadb-dump"

for /f %%T in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm-ss"') do set "STAMP=%%T"
set "DEST=%USERPROFILE%\Documents\AI-Trading-Sauvegardes\%STAMP%"
mkdir "%DEST%" || goto :error

"%DUMP%" -u "%DB_USER%" --single-transaction --result-file="%DEST%\base.sql" "%DB_NAME%" || goto :error

if exist "backend\storage\app\private" (
  robocopy "backend\storage\app\private" "%DEST%\captures" /e /njh /njs /nfl /ndl >nul
  if errorlevel 8 goto :error
)
copy /y "backend\.env" "%DEST%\env.txt" >nul || goto :error

echo.
echo Sauvegarde terminee : %DEST%
pause
exit /b 0

:error
echo.
echo ECHEC de la sauvegarde. Verifiez que MariaDB est demarre.
pause
exit /b 1