#!/usr/bin/env bash
# Shared helpers sourced by the other scripts. Not meant to be run directly.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load local deploy config (SIGIL_SSH, SIGIL_REMOTE_DIR, SIGIL_BRANCH).
if [[ -f "$SCRIPT_DIR/deploy.env" ]]; then
	# shellcheck disable=SC1091
	source "$SCRIPT_DIR/deploy.env"
else
	echo "✗ scripts/deploy.env not found. Copy scripts/deploy.env.example and edit it." >&2
	exit 1
fi

: "${SIGIL_SSH:?set SIGIL_SSH in scripts/deploy.env}"
: "${SIGIL_REMOTE_DIR:?set SIGIL_REMOTE_DIR in scripts/deploy.env}"
SIGIL_BRANCH="${SIGIL_BRANCH:-main}"

# docker compose invocation used on the server. Always pins the prod files so
# ${...} interpolation resolves and env_file vars reach the containers.
COMPOSE='docker compose -f docker-compose.prod.yml --env-file .env.production'

# Run a command on the server, inside the repo dir.
remote() {
	# shellcheck disable=SC2029
	ssh "$SIGIL_SSH" "cd '$SIGIL_REMOTE_DIR' && $*"
}

log() { printf '\033[1;36m▶ %s\033[0m\n' "$*"; }
