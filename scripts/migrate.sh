#!/usr/bin/env bash
# Run DB migrations on demand (deploy.sh already does this, but this is handy
# for re-running without a full redeploy).
#   ./scripts/migrate.sh
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"

log "Applying migrations..."
remote "$COMPOSE run --rm migrate"
log "Done."
