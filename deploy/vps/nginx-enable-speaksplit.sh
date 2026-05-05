#!/usr/bin/env bash
set -euo pipefail

# Enables nginx site for speaksplit.sujanneupane.com.np.

CONF_SRC="/var/www/speaksplit/deploy/nginx/speaksplit.conf"
CONF_DST="/etc/nginx/sites-available/speaksplit.conf"
LINK_DST="/etc/nginx/sites-enabled/speaksplit.conf"

if [[ ! -f "$CONF_SRC" ]]; then
  echo "Missing $CONF_SRC. Ensure repo is deployed to /var/www/speaksplit."
  exit 1
fi

cp "$CONF_SRC" "$CONF_DST"

if [[ ! -e "$LINK_DST" ]]; then
  ln -s "$CONF_DST" "$LINK_DST"
fi

nginx -t
systemctl reload nginx

echo "nginx enabled for speaksplit. Next: certbot --nginx -d speaksplit.sujanneupane.com.np"
