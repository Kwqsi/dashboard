#!/bin/sh
# watch-claude.sh
#
# Background daemon that monitors for Claude Code processes and reports
# them to the Agent Dashboard. Uses /tmp files for state — no bash 4+ needed.
#
# Usage:
#   ./scripts/watch-claude.sh           # foreground (shows logs)
#   ./scripts/watch-claude.sh &         # background
#
# Stop: kill $(cat /tmp/watch-claude.pid)

DASHBOARD_URL="${DASHBOARD_URL:-http://localhost:3000}"
INTERVAL="${WATCH_INTERVAL:-3}"
STATE_DIR="/tmp/watch-claude-$$"
PID_FILE="/tmp/watch-claude.pid"

echo $$ > "$PID_FILE"
mkdir -p "$STATE_DIR"
echo "[watch-claude] started (pid=$$, interval=${INTERVAL}s)"
echo "[watch-claude] dashboard: $DASHBOARD_URL"
echo "[watch-claude] state dir: $STATE_DIR"

_get_cwd() {
  lsof -p "$1" -d cwd -Fn 2>/dev/null | grep '^n' | head -1 | cut -c2-
}

_get_start_iso() {
  # macOS ps lstart format: "Wed Mar 12 10:00:00 2026"
  raw=$(ps -p "$1" -o lstart= 2>/dev/null | xargs)
  if [ -n "$raw" ]; then
    date -jf "%a %b %d %T %Y" "$raw" "+%Y-%m-%dT%H:%M:%SZ" 2>/dev/null \
      || date -u +%Y-%m-%dT%H:%M:%SZ
  else
    date -u +%Y-%m-%dT%H:%M:%SZ
  fi
}

_extract_id() {
  # Extract "id" field from JSON — tries python3 then grep fallback
  python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null \
    || grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4
}

_register() {
  pid=$1
  cwd=$(_get_cwd "$pid")
  start=$(_get_start_iso "$pid")

  response=$(curl -sf -X POST "${DASHBOARD_URL}/api/terminals/open" \
    -H "Content-Type: application/json" \
    -d "{
      \"pid\": $pid,
      \"shell\": \"claude\",
      \"type\": \"claude\",
      \"cwd\": \"${cwd:-unknown}\",
      \"hostname\": \"$(hostname -s 2>/dev/null || hostname)\",
      \"startTime\": \"$start\"
    }" 2>/dev/null) || return 1

  session_id=$(printf '%s' "$response" | _extract_id)
  printf '%s' "$session_id" > "${STATE_DIR}/${pid}"
  echo "[watch-claude] opened  pid=$pid  id=$session_id  cwd=${cwd:-unknown}"
}

_get_tty() {
  ps -p "$1" -o tty= 2>/dev/null | xargs
}

_tty_has_terminal() {
  tty="$1"
  [ -z "$tty" ] || [ "$tty" = "??" ] && return 1
  lsof "/dev/$tty" 2>/dev/null | grep -qE "Cursor|Terminal|iTerm|alacritty|kitty|WezTerm|Hyper"
}

_close() {
  pid=$1
  curl -sf -X POST "${DASHBOARD_URL}/api/terminals/close-pid" \
    -H "Content-Type: application/json" \
    -d "{\"pid\": $pid}" >/dev/null 2>&1 || true
  rm -f "${STATE_DIR}/${pid}"
  echo "[watch-claude] closed  pid=$pid"
}

_kill_and_close() {
  pid=$1
  reason=$2
  echo "[watch-claude] killing pid=$pid ($reason)"
  kill -TERM "$pid" 2>/dev/null || true
  sleep 1
  kill -KILL "$pid" 2>/dev/null || true
  _close "$pid"
}

_cleanup() {
  echo "[watch-claude] shutting down"
  for state_file in "${STATE_DIR}"/*; do
    [ -f "$state_file" ] || continue
    pid=$(basename "$state_file")
    _close "$pid"
  done
  rm -rf "$STATE_DIR"
  rm -f "$PID_FILE"
}
trap _cleanup EXIT INT TERM

while true; do
  # Find claude processes — exact name match + node processes with claude in args
  # Exclude this watcher script itself
  self_pid=$$
  current=$(
    { pgrep -x "claude" 2>/dev/null; pgrep -f "node.*claude" 2>/dev/null; } \
    | sort -u \
    | grep -v "^${self_pid}$"
  )

  # Register new PIDs
  for pid in $current; do
    [ -z "$pid" ] && continue
    if [ ! -f "${STATE_DIR}/${pid}" ]; then
      _register "$pid"
    fi
  done

  # Close PIDs that have gone away or whose terminal was closed
  for state_file in "${STATE_DIR}"/*; do
    [ -f "$state_file" ] || continue
    pid=$(basename "$state_file")
    if ! printf '%s\n' $current | grep -q "^${pid}$"; then
      # Process is gone
      _close "$pid"
    else
      # Process is alive — check if its TTY is still connected to a terminal
      tty=$(_get_tty "$pid")
      if [ -n "$tty" ] && [ "$tty" != "??" ] && ! _tty_has_terminal "$tty"; then
        _kill_and_close "$pid" "TTY disconnected"
      fi
    fi
  done

  sleep "$INTERVAL"
done
