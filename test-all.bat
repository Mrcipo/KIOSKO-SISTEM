@echo off
setlocal

echo.
echo === Backend API tests ===
cd /d "%~dp0backend"
call npm test
if errorlevel 1 exit /b %errorlevel%

echo.
echo === Frontend build smoke test ===
cd /d "%~dp0frontend"
call npm run build
if errorlevel 1 exit /b %errorlevel%

echo.
echo All tests passed.
