@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel% equ 0 (
  python setup_wizard.py
  exit /b %errorlevel%
)

where py >nul 2>nul
if %errorlevel% equ 0 (
  py setup_wizard.py
  exit /b %errorlevel%
)

if exist "RoadWatch Camera.exe" (
  start "" "RoadWatch Camera.exe"
  exit /b 0
)

if exist "RoadWatch Camera\\RoadWatch Camera.exe" (
  start "" "RoadWatch Camera\\RoadWatch Camera.exe"
  exit /b 0
)

echo Python was not found and no packaged Windows runtime is included yet.
echo Re-download the kit after the Windows build template is published, or install Python 3 and run again.
pause
exit /b 1
