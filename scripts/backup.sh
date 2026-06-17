#!/usr/bin/env bash
# Dump the Postgres database from the server to a local gzipped file.
#   ./scripts/backup.sh                 # -> backups/sigil-YYYYmmdd-HHMMSS.sql.gz
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

OUT_DIR="$ROOT/backups"
mkdir -p "$OUT_DIR"
OUT="$OUT_DIR/sigil-$(date +%Y%m%d-%H%M%S).sql.gz"

log "Dumping database from $SIGIL_SSH ..."
# pg_dump runs inside the db container, which already has POSTGRES_USER/DB set.
ssh "$SIGIL_SSH" "cd '$SIGIL_REMOTE_DIR' && $COMPOSE exec -T db sh -c 'pg_dump -U \"\$POSTGRES_USER\" \"\$POSTGRES_DB\"'" \
	| gzip > "$OUT"

log "Saved $OUT ($(du -h "$OUT" | cut -f1))"
