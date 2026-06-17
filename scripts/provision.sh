#!/usr/bin/env bash
# One-time setup for a fresh Debian/Ubuntu VPS: installs Docker Engine + the
# compose plugin, opens the firewall for web traffic, and clones the repo.
#
# Run from your laptop (reads scripts/deploy.env for the SSH target):
#   ./scripts/provision.sh https://github.com/you/Sigil.git
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_common.sh"

REPO_URL="${1:-}"
[[ -n "$REPO_URL" ]] || { echo "usage: $0 <git-repo-url>" >&2; exit 1; }

log "Provisioning $SIGIL_SSH ..."

ssh "$SIGIL_SSH" REPO_URL="$REPO_URL" REMOTE_DIR="$SIGIL_REMOTE_DIR" BRANCH="$SIGIL_BRANCH" 'bash -s' <<'REMOTE'
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
	echo "▶ Installing Docker Engine + compose plugin..."
	curl -fsSL https://get.docker.com | sh
else
	echo "▶ Docker already installed: $(docker --version)"
fi

# IPv6-only host: the Docker daemon must have IPv6 + ip6tables on, or containers
# get no outbound IPv6 and the published 80/443 won't bind on [::]. Write a
# daemon.json only if absent (don't clobber an existing one).
if [[ ! -f /etc/docker/daemon.json ]]; then
	echo "▶ Enabling IPv6 in the Docker daemon..."
	mkdir -p /etc/docker
	cat > /etc/docker/daemon.json <<'JSON'
{
  "ipv6": true,
  "ip6tables": true,
  "fixed-cidr-v6": "fd00:5161:0::/64"
}
JSON
	systemctl restart docker
else
	echo "⚠ /etc/docker/daemon.json already exists — ensure it has:"
	echo '    "ipv6": true, "ip6tables": true, "fixed-cidr-v6": "fd00:5161:0::/64"'
	echo "  then: systemctl restart docker"
fi

# Firewall: allow SSH + HTTP/HTTPS only (skip if ufw isn't present).
if command -v ufw >/dev/null 2>&1; then
	echo "▶ Configuring ufw (22, 80, 443)..."
	ufw allow OpenSSH      || true
	ufw allow 80/tcp       || true
	ufw allow 443/tcp      || true
	ufw --force enable     || true
fi

if [[ ! -d "$REMOTE_DIR/.git" ]]; then
	echo "▶ Cloning $REPO_URL -> $REMOTE_DIR"
	git clone --branch "$BRANCH" "$REPO_URL" "$REMOTE_DIR"
else
	echo "▶ Repo already present at $REMOTE_DIR"
fi
echo "✓ Provisioned."
REMOTE

log "Done. Next: copy your secrets up with ./scripts/sync-env.sh, then ./scripts/deploy.sh"
