#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/var/www/bch-rc
WORK=/root/bch-rc-build
SHA="$(date +%Y%m%d%H%M%S)"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null
export PATH="$HOME/.npm-global/bin:/usr/local/bin:$PATH"

echo "Node: $(node -v) — Building $SHA"

rm -rf "$WORK"
mkdir -p "$WORK/public"
tar -xzf /tmp/code.tar.gz -C "$WORK"
cd "$WORK"

# Copy public directory from current release without nesting
if [ -d "$APP_DIR/current/public" ]; then
  cp -rn "$APP_DIR/current/public/." "$WORK/public/" 2>/dev/null || cp -r "$APP_DIR/current/public/." "$WORK/public/"
fi

# Ensure package-lock.json exists for npm ci
if [ ! -f "$WORK/package-lock.json" ] && [ -f /tmp/package-lock.json ]; then
  cp /tmp/package-lock.json "$WORK/package-lock.json"
fi

echo "Installing npm dependencies (with linux-x64 sharp)..."
npm ci --no-audit --no-fund --include=optional

grep -vE '^(export +)?VERCEL(_[A-Z0-9_]*)?=' "$APP_DIR/shared/.env" > .env.production

echo "Running Next.js build..."
NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=3072 nice -n 10 npm run build

B=.next/standalone
cp -r public "$B/public"
mkdir -p "$B/.next"
cp -r .next/static "$B/.next/static"
cp deploy/vps/ecosystem.config.cjs deploy/vps/cron.sh "$B/"

# Verify CSS size: Tailwind styles must be > 100 KB
CSS_SIZE="$(wc -c < "$B/.next/static/chunks/"*.css 2>/dev/null | head -1 | awk '{print $1}')"
echo "Generated CSS size: $CSS_SIZE bytes"
if [ "$CSS_SIZE" -lt 100000 ]; then
  echo "ABORT: CSS size is $CSS_SIZE bytes, which is too small (Tailwind failed). Not deploying!"
  exit 1
fi

# Ensure sharp native binaries
if ! (cd "$B" && node -e "require('sharp')"); then
  echo "Copying linux-x64 sharp into standalone bundle..."
  mkdir -p "$B/node_modules/@img"
  cp -r node_modules/sharp "$B/node_modules/sharp"
  cp -r node_modules/@img/. "$B/node_modules/@img/"
  (cd "$B" && node -e "require('sharp'); console.log('SHARP OK')") || { echo "ABORT: sharp failed"; exit 1; }
fi
echo "SHARP OK"

find "$B" -maxdepth 1 -name '.env*' -delete
rm -f .env.production
echo "$SHA" > "$B/REVISION"

mkdir -p "$APP_DIR/incoming"
tar -czf "$APP_DIR/incoming/release.tgz" -C "$B" .
cp deploy/vps/remote-deploy.sh "$APP_DIR/incoming/"
dos2unix "$APP_DIR/incoming/remote-deploy.sh" 2>/dev/null || sed -i 's/\r$//' "$APP_DIR/incoming/remote-deploy.sh"

echo "Activating release..."
APP_DIR="$APP_DIR" APP_PORT=3000 INSTALL_CRONS=true bash "$APP_DIR/incoming/remote-deploy.sh" "$SHA"

echo "Testing tracking health check..."
curl -fsS "http://127.0.0.1:3000/api/support/track?id=PRC-6227VLFX" > /dev/null
echo "Tracking endpoint healthy!"

rm -rf "$WORK" /tmp/code.tar.gz
echo "SUCCESS: $SHA is live and fully styled!"
