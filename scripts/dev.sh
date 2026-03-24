#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_PORT="${BACKEND_PORT:-54321}"
LOCAL_GENERATE_URL="http://127.0.0.1:${BACKEND_PORT}/functions/v1/generate-code"

cleanup() {
  jobs -p | xargs -r kill >/dev/null 2>&1 || true
}

trap cleanup EXIT INT TERM

cd "$ROOT_DIR/backend"
PORT="$BACKEND_PORT" node ./local-generate-server.mjs &

cd "$ROOT_DIR/frontend"
VITE_LOCAL_GENERATE_URL="$LOCAL_GENERATE_URL" npm run dev &

wait
