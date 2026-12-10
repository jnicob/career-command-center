#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

API_PORT="${API_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
QUIET_IF_IDLE=false
if [[ "${1:-}" == "--quiet-if-idle" ]]; then
  QUIET_IF_IDLE=true
fi

find_port_pids() {
  local port="$1"
  local pids=""
  if command -v lsof >/dev/null 2>&1; then
    pids="$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  elif command -v ss >/dev/null 2>&1; then
    pids="$(ss -ltnp "sport = :$port" 2>/dev/null | grep -oE 'pid=[0-9]+' | cut -d= -f2 | sort -u || true)"
  elif command -v fuser >/dev/null 2>&1; then
    pids="$(fuser "${port}/tcp" 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9]+$' || true)"
  fi
  printf '%s\n' "$pids" | grep -E '^[0-9]+$' | sort -u || true
}

stop_port() {
  local label="$1"
  local port="$2"
  local pids
  pids="$(find_port_pids "$port")"

  if [[ -z "$pids" ]]; then
    if [[ "$QUIET_IF_IDLE" == false ]]; then
      echo "No ${label} process listening on port ${port}."
    fi
    return 0
  fi

  local pid_list
  pid_list="$(echo "$pids" | tr '\n' ' ' | sed 's/ *$//')"
  echo "Stopping existing ${label} process(es) on port ${port} (PID: ${pid_list})..."
  # shellcheck disable=SC2086
  kill -TERM $pid_list 2>/dev/null || true

  for _ in 1 2 3 4 5 6; do
    sleep 0.5
    if [[ -z "$(find_port_pids "$port")" ]]; then
      echo "Stopped ${label} on port ${port}."
      return 0
    fi
  done

  local remaining
  remaining="$(find_port_pids "$port" | tr '\n' ' ' | sed 's/ *$//')"
  if [[ -n "$remaining" ]]; then
    echo "Force-stopping ${label} on port ${port} (PID: ${remaining})..."
    # shellcheck disable=SC2086
    kill -KILL $remaining 2>/dev/null || true
    sleep 0.2
  fi
}

stop_port "backend" "$API_PORT"
stop_port "frontend" "$FRONTEND_PORT"
