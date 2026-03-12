#!/usr/bin/env bash
# terminal-monitor.sh
#
# Tracks terminal sessions in your Agent Dashboard.
#
# Usage — add ONE of these lines to your ~/.zshrc or ~/.bashrc:
#   source ~/path/to/terminal-monitor.sh
#   source /Users/kfosu/Agents/dashboard/terminal-monitor.sh
#
# Optionally set the dashboard URL before sourcing (default: http://localhost:3000):
#   export DASHBOARD_URL="http://localhost:3000"

DASHBOARD_URL="${DASHBOARD_URL:-http://localhost:3000}"
_TERMINAL_SESSION_ID=""

_terminal_open() {
  local response
  response=$(curl -sf -X POST "${DASHBOARD_URL}/api/terminals/open" \
    -H "Content-Type: application/json" \
    -d "{
      \"pid\": $$,
      \"shell\": \"${SHELL}\",
      \"cwd\": \"${PWD}\",
      \"hostname\": \"$(hostname -s 2>/dev/null || hostname)\",
      \"tty\": \"$(tty 2>/dev/null || true)\",
      \"startTime\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"
    }" 2>/dev/null) || return

  # Extract the id field from the JSON response
  _TERMINAL_SESSION_ID=$(printf '%s' "$response" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
  # Fallback: use grep if python3 is unavailable
  if [ -z "$_TERMINAL_SESSION_ID" ]; then
    _TERMINAL_SESSION_ID=$(printf '%s' "$response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  fi
}

_terminal_close() {
  if [ -n "$_TERMINAL_SESSION_ID" ]; then
    curl -sf -X POST "${DASHBOARD_URL}/api/terminals/close" \
      -H "Content-Type: application/json" \
      -d "{\"id\": \"${_TERMINAL_SESSION_ID}\"}" \
      >/dev/null 2>&1 || true
    _TERMINAL_SESSION_ID=""
  fi
}

# Register close on shell exit
trap _terminal_close EXIT

# Register this terminal session with the dashboard
_terminal_open
