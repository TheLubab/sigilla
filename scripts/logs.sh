#!/usr/bin/env bash
# Tail logs from the server. Pass a service name to narrow it down.
#   ./scripts/logs.sh            # all services
#   ./scripts/logs.sh worker     # just the worker
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"

SERVICE="${1:-}"
# -t allocates a TTY so Ctrl-C cleanly stops the remote `logs -f`.
ssh -t "$SIGIL_SSH" "cd '$SIGIL_REMOTE_DIR' && $COMPOSE logs -f --tail=200 $SERVICE"
