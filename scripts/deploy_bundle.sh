#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/var/www/bch-rc
RELEASE_ID="$(date +%Y%m%d%H%M%S)"
TARGET="$APP_DIR/releases/$RELEASE_ID"
CURRENT_GOOD="/var/www/bch-rc/releases/0f4834b926e0ef5925520abd574b2a7b5d487ce3"

echo "Deploying release: $RELEASE_ID"
mkdir -p "$TARGET"

tar -xzf /tmp/release-bundle.tar.gz -C "$TARGET"

# Copy public directory from current good release
cp -r "$CURRENT_GOOD/public" "$TARGET/public"

# Copy full linux node_modules from current good release
cp -r "$CURRENT_GOOD/node_modules" "$TARGET/node_modules"

dos2unix "$TARGET/cron.sh" 2>/dev/null || sed -i 's/\r$//' "$TARGET/cron.sh"
chmod +x "$TARGET/cron.sh"

echo "Verifying sharp in $TARGET..."
(cd "$TARGET" && node -e "require('sharp'); console.log('SHARP OK')")

echo "Verifying CSS files in $TARGET..."
ls -lh "$TARGET/.next/static/chunks/"*.css

echo "Switching symlink..."
ln -sfn "$TARGET" "$APP_DIR/current"

echo "Reloading PM2..."
pm2 reload bch-rc

echo "Waiting for app..."
sleep 2

echo "Health check..."
curl -fsS "http://127.0.0.1:3000/api/support/track?id=PRC-6227VLFX" > /dev/null
echo "Tracking endpoint OK!"

rm -f /tmp/release-bundle.tar.gz
echo "SUCCESS: $RELEASE_ID is live!"
