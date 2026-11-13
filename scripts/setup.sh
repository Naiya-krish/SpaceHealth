#!/usr/bin/env bash
# Setup for macOS and Linux. Installs frontend dependencies and, if Python is
# present, creates the backend virtual environment.
set -euo pipefail

echo "=== Astronaut Health Monitor: setup ==="

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed. Install Node 20.19 or newer from https://nodejs.org/"
  exit 1
fi

echo
echo "[1/3] Installing frontend dependencies..."
npm install

echo
echo "[2/3] Running checks..."
npm run lint
npm run typecheck
npm test

echo
echo "[3/3] Backend (optional)..."
if [ -f backend/requirements.txt ]; then
  if command -v python3 >/dev/null 2>&1; then
    [ -d backend/.venv ] || python3 -m venv backend/.venv
    # shellcheck disable=SC1091
    source backend/.venv/bin/activate
    python -m pip install --upgrade pip
    pip install -r backend/requirements.txt
    deactivate
  else
    echo "[SKIP] Python not found. The crew app does not need the backend."
  fi
else
  echo "[SKIP] backend/requirements.txt not present yet (added in Phase 8)."
fi

echo
echo "Done. Start the app with:  npm run dev"
echo "Build for offline use with: npm run build && npm run preview"
