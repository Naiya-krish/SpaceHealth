@echo off
REM Setup for Windows. Installs frontend dependencies and, if Python is present,
REM creates the backend virtual environment.
setlocal

echo === Astronaut Health Monitor: setup ===

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Install Node 20.19 or newer from https://nodejs.org/
  exit /b 1
)

echo.
echo [1/3] Installing frontend dependencies...
call npm install
if errorlevel 1 (
  echo [ERROR] npm install failed.
  exit /b 1
)

echo.
echo [2/3] Running checks...
call npm run lint
if errorlevel 1 exit /b 1
call npm run typecheck
if errorlevel 1 exit /b 1
call npm test
if errorlevel 1 exit /b 1

echo.
echo [3/3] Backend (optional)...
if exist backend\requirements.txt (
  where python >nul 2>nul
  if errorlevel 1 (
    echo [SKIP] Python not found. The crew app does not need the backend.
  ) else (
    if not exist backend\.venv (
      python -m venv backend\.venv
    )
    call backend\.venv\Scripts\activate.bat
    python -m pip install --upgrade pip
    pip install -r backend\requirements.txt
    call deactivate
  )
) else (
  echo [SKIP] backend\requirements.txt not present yet ^(added in Phase 8^).
)

echo.
echo Done. Start the app with:  npm run dev
echo Build for offline use with: npm run build ^&^& npm run preview
endlocal
