#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Activates a built API release on the server. Run by GitHub Actions over SSH:
#
#   bash release.sh <release-id> <path-to-release.tar.gz>
#
# Layout (APP_ROOT=/var/www/ghumo-northeast/api):
#   releases/<id>/        one folder per deploy (dist, prisma, package.json, …)
#   shared/.env           production secrets — created once by hand
#   shared/uploads/       uploaded images (served by Nginx at /uploads)
#   shared/logs/          PM2 logs
#   current -> releases/<id>   the live release (switched atomically)
#
# Steps: unpack → install prod deps → migrate DB → switch symlink → reload PM2
#        → health check → roll back the code if the health check fails.
# ─────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

RELEASE_ID="${1:?release id required}"
ARCHIVE="${2:?archive path required}"
APP_ROOT="${APP_ROOT:-/var/www/ghumo-northeast/api}"
PM2_APP="ghumone-api"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/health/ready}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"

RELEASES_DIR="$APP_ROOT/releases"
SHARED_DIR="$APP_ROOT/shared"
RELEASE_DIR="$RELEASES_DIR/$RELEASE_ID"
CURRENT_LINK="$APP_ROOT/current"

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

[ -f "$SHARED_DIR/.env" ] || fail "$SHARED_DIR/.env is missing — create it first (see docs/deployment.md)"
mkdir -p "$RELEASES_DIR" "$SHARED_DIR/uploads" "$SHARED_DIR/logs"

PREVIOUS_RELEASE=""
[ -L "$CURRENT_LINK" ] && PREVIOUS_RELEASE="$(readlink -f "$CURRENT_LINK")"

log "Unpacking release $RELEASE_ID"
rm -rf "$RELEASE_DIR"
mkdir -p "$RELEASE_DIR"
tar -xzf "$ARCHIVE" -C "$RELEASE_DIR"
rm -f "$ARCHIVE"
ln -sfn "$SHARED_DIR/.env" "$RELEASE_DIR/.env"

cd "$RELEASE_DIR"
if [ -n "$PREVIOUS_RELEASE" ] && [ -d "$PREVIOUS_RELEASE/node_modules" ] \
  && cmp -s "$PREVIOUS_RELEASE/package-lock.json" "$RELEASE_DIR/package-lock.json"; then
  log "Dependencies unchanged — reusing node_modules from $(basename "$PREVIOUS_RELEASE")"
  cp -al "$PREVIOUS_RELEASE/node_modules" "$RELEASE_DIR/node_modules"
else
  log "Installing production dependencies"
  npm ci --omit=dev --no-audit --no-fund
fi

log "Applying database migrations"
npx --no-install prisma migrate deploy

log "Switching current → $RELEASE_ID"
ln -sfn "$RELEASE_DIR" "$APP_ROOT/current.tmp"
mv -Tf "$APP_ROOT/current.tmp" "$CURRENT_LINK"

reload_pm2() {
  if pm2 describe "$PM2_APP" >/dev/null 2>&1; then
    pm2 reload "$RELEASE_DIR/deploy/pm2/ecosystem.config.cjs" --update-env
  else
    pm2 start "$RELEASE_DIR/deploy/pm2/ecosystem.config.cjs"
  fi
  pm2 save >/dev/null
}

log "Reloading PM2"
reload_pm2

log "Health check: $HEALTH_URL"
for attempt in $(seq 1 30); do
  if curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
    log "Healthy after ${attempt} attempt(s)"
    break
  fi
  if [ "$attempt" -eq 30 ]; then
    pm2 logs "$PM2_APP" --lines 60 --nostream || true
    if [ -n "$PREVIOUS_RELEASE" ] && [ -d "$PREVIOUS_RELEASE" ]; then
      log "Rolling back to $(basename "$PREVIOUS_RELEASE")"
      ln -sfn "$PREVIOUS_RELEASE" "$APP_ROOT/current.tmp"
      mv -Tf "$APP_ROOT/current.tmp" "$CURRENT_LINK"
      RELEASE_DIR="$PREVIOUS_RELEASE" reload_pm2
    fi
    fail "New release failed its health check (database migrations, if any, were kept)"
  fi
  sleep 2
done

log "Pruning old releases (keeping $KEEP_RELEASES)"
ls -1dt "$RELEASES_DIR"/*/ 2>/dev/null | tail -n +"$((KEEP_RELEASES + 1))" | while read -r old; do
  [ "$(readlink -f "$old")" = "$(readlink -f "$CURRENT_LINK")" ] || rm -rf "$old"
done

log "Release $RELEASE_ID is live"
