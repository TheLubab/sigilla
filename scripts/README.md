# Deploy scripts

Thin SSH wrappers around `docker compose -f docker-compose.prod.yml` on the
VPS. No orchestrator, no agent on the box, just compose. Run them from your
laptop.

## One-time setup

1. `cp scripts/deploy.env.example scripts/deploy.env` and set `SIGIL_SSH`,
   `SIGIL_REMOTE_DIR`, `SIGIL_BRANCH`.
2. `cp .env.production.example .env.production` and fill in secrets
   (`AUTH_SECRET`, `CUSTODY_MASTER_KEY`, `POSTGRES_PASSWORD`, `SIGIL_DOMAIN`, …).
3. Point your domain's DNS A record at the VPS (Caddy needs it resolving to
   issue a TLS cert).
4. `./scripts/provision.sh <git-repo-url>` — installs Docker, firewall, clones repo.
5. `./scripts/sync-env.sh` — uploads `.env.production` to the server.
6. `./scripts/deploy.sh` — build + start everything.

## Day-to-day

| Command                       | What it does                                                          |
| ----------------------------- | --------------------------------------------------------------------- |
| `./scripts/deploy.sh`         | Pull branch, rebuild image, `up -d --build --wait` (runs migrations)  |
| `./scripts/logs.sh [service]` | Tail logs (all, or one of: web worker indexer db redis caddy migrate) |
| `./scripts/migrate.sh`        | Re-run DB migrations only                                             |
| `./scripts/sync-env.sh`       | Re-upload `.env.production` after editing secrets                     |
| `./scripts/backup.sh`         | Dump Postgres to `backups/*.sql.gz` locally                           |

After editing secrets: `sync-env.sh` then `deploy.sh` (a rebuild picks up new
env). Changing `NEXT_PUBLIC_NETWORK` requires a rebuild since it's inlined.

## Optional niceties on the box

- `lazydocker` — TUI to watch containers/logs (`ssh` in, run it).
- A nightly cron on the VPS calling `pg_dump` if you want server-side backups
  in addition to `backup.sh`.
