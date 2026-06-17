#!/usr/bin/env bash
# Deploy: pull the branch on the server, rebuild the app image, and bring the
# stack up. The `migrate` service applies DB migrations before web/worker/
# indexer start (enforced by depends_on in the compose file).
#   ./scripts/deploy.sh
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"

log "Checking server prerequisites..."
remote "test -f .env.production || { echo '✗ .env.production missing on server — run ./scripts/sync-env.sh first.'; exit 1; }"

log "Pulling $SIGIL_BRANCH ..."
remote "git fetch --all --prune && git checkout '$SIGIL_BRANCH' && git pull --ff-only origin '$SIGIL_BRANCH'"

log "Building image + starting stack (this also runs migrations)..."
remote "$COMPOSE up -d --build --wait --remove-orphans"

log "Pruning dangling images..."
remote "docker image prune -f >/dev/null"

log "Status:"
remote "$COMPOSE ps"
log "Deployed. Tail logs with ./scripts/logs.sh"
