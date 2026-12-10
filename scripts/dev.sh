#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

API_HOST="${API_HOST:-127.0.0.1}"
API_PORT="${API_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
VITE_API_URL="${VITE_API_URL:-http://${API_HOST}:${API_PORT}}"
export API_HOST API_PORT FRONTEND_PORT VITE_API_URL

if [[ ! -x "$BACKEND_DIR/.venv/bin/uvicorn" ]]; then
  echo "Backend virtualenv not found at backend/.venv. Run:" >&2
  echo "  cd backend && uv venv .venv && uv pip install --python .venv/bin/python -e '.[dev]'" >&2
  exit 1
fi

if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  echo "Frontend dependencies not installed. Run:" >&2
  echo "  cd frontend && npm install" >&2
  exit 1
fi

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
}

trap cleanup EXIT INT TERM

"$ROOT_DIR/scripts/down.sh" --quiet-if-idle

echo "Starting Career Command Center backend on http://${API_HOST}:${API_PORT}"
(
  cd "$BACKEND_DIR"
  exec .venv/bin/uvicorn career_command_center.infrastructure.api.app:create_app \
    --factory \
    --host "$API_HOST" \
    --port "$API_PORT" \
    --reload
) &
BACKEND_PID=$!

echo "Starting Career Command Center frontend on http://127.0.0.1:${FRONTEND_PORT} (API: ${VITE_API_URL})"
(
  cd "$FRONTEND_DIR"
  exec npm run dev -- --host 127.0.0.1 --port "$FRONTEND_PORT"
) &
FRONTEND_PID=$!

wait -n "$BACKEND_PID" "$FRONTEND_PID"
