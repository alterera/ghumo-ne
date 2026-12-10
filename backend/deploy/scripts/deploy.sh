#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Deploys a built API archive straight into one folder. Run by GitHub Actions over SSH:
#
#   bash deploy.sh <path-to-api.tar.gz>
#
# Layout (APP_ROOT=/var/www/ghumo-ne/api):
#   .env            production secrets — created once by hand, never touched here
#   dist/ prisma/ deploy/ package.json …   replaced on every deploy
#   node_modules/   reinstalled only when package-lock.json changes
#   logs/           PM2 logs
#
# Steps: unpack → install prod deps (if needed) → migrate DB → reload PM2 → health check.
# There is no automatic rollback: to roll back, re-run the workflow on an older commit.
# ─────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

ARCHIVE="${1:?archive path required}"
APP_ROOT="${APP_ROOT:-/var/www/ghumo-ne/api}"
PM2_APP="ghumone-api"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/health/ready}"
STAGING="$APP_ROOT/.incoming"

log() { printf '\n\033[1;34m▶ %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

# Non-interactive SSH sessions do not load the login profile: find Node/PM2 (nvm or system).
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null
export PATH="/usr/local/bin:/usr/bin:$PATH"
command -v node >/dev/null || fail "node not found on PATH"
command -v pm2 >/dev/null || fail "pm2 not found — run: npm install -g pm2"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 22 ] || fail "Node 22+ required, found $(node -v)"

[ -f "$APP_ROOT/.env" ] || fail "$APP_ROOT/.env is missing — create it first (see docs/deployment.md)"
mkdir -p "$APP_ROOT/logs"

log "Unpacking $(basename "$ARCHIVE")"
rm -rf "$STAGING"
mkdir -p "$STAGING"
tar -xzf "$ARCHIVE" -C "$STAGING"
rm -f "$ARCHIVE"

cd "$APP_ROOT"
NEED_INSTALL=1
if [ -d node_modules ] && [ -f package-lock.json ] && cmp -s package-lock.json "$STAGING/package-lock.json"; then
  NEED_INSTALL=0
fi

log "Replacing application files"
for item in dist prisma deploy prisma.config.ts package.json package-lock.json; do
  rm -rf "${APP_ROOT:?}/$item"
  mv "$STAGING/$item" "$APP_ROOT/$item"
done
rm -rf "$STAGING"

if [ "$NEED_INSTALL" -eq 1 ]; then
  log "Installing production dependencies"
  npm ci --omit=dev --no-audit --no-fund
else
  log "Dependencies unchanged — keeping node_modules"
fi

log "Applying database migrations"
npx --no-install prisma migrate deploy

log "Reloading PM2"
if pm2 describe "$PM2_APP" >/dev/null 2>&1; then
  pm2 reload "$APP_ROOT/deploy/pm2/ecosystem.config.cjs" --update-env
else
  pm2 start "$APP_ROOT/deploy/pm2/ecosystem.config.cjs"
fi
pm2 save >/dev/null

log "Health check: $HEALTH_URL"
for attempt in $(seq 1 30); do
  if curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
    log "Healthy after ${attempt} attempt(s) — deploy is live"
    exit 0
  fi
  sleep 2
done
pm2 logs "$PM2_APP" --lines 60 --nostream || true
fail "The API failed its health check. Fix and push again, or re-run the workflow on the last good commit."
