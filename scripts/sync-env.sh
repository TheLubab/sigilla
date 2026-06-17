#!/usr/bin/env bash
# Copies your local .env.production up to the server. The secrets file is
# gitignored, so it never travels through git — this is how it gets there.
#   ./scripts/sync-env.sh
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

LOCAL_ENV="$ROOT/.env.production"
[[ -f "$LOCAL_ENV" ]] || { echo "✗ $LOCAL_ENV not found. Copy .env.production.example and fill it in." >&2; exit 1; }

log "Uploading .env.production -> $SIGIL_SSH:$SIGIL_REMOTE_DIR/"
scp "$LOCAL_ENV" "$SIGIL_SSH:$SIGIL_REMOTE_DIR/.env.production"
remote "chmod 600 .env.production"
log "Done."
