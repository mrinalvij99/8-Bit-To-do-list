#!/bin/bash
# Safe local preview — avoids duplicate servers on the same port
PORT="${1:-8765}"
DIR="$(cd "$(dirname "$0")" && pwd)"

if lsof -i ":$PORT" >/dev/null 2>&1; then
  echo "Already running → http://localhost:$PORT"
  exit 0
fi

echo "Starting MRINAL.EXE at http://localhost:$PORT"
cd "$DIR" && python3 -m http.server "$PORT"
