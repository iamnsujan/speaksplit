#!/usr/bin/env bash
set -euo pipefail

# Deploy speaksplit with docker compose.
# Assumes:
# - Repo is present at /var/www/speaksplit
# - DNS points speaksplit.sujanneupane.com.np to this server

APP_DIR="/var/www/speaksplit"
ENV_FILE="${APP_DIR}/.env.production"

if [[ ! -d "$APP_DIR" ]]; then
  echo "Missing $APP_DIR. Create it and clone your repo there first."
  exit 1
fi

cd "$APP_DIR"

echo "[1/4] Ensuring production env file exists"
if [[ ! -f "$ENV_FILE" ]]; then
  if [[ -f "${APP_DIR}/.env.production.example" ]]; then
    cp "${APP_DIR}/.env.production.example" "$ENV_FILE"
  else
    echo "Missing .env.production.example in repo."
    exit 1
  fi
  echo "Created $ENV_FILE. Edit it now (set NEXTAUTH_URL + NEXTAUTH_SECRET, optionally OAuth creds) and re-run."
  exit 2
fi

echo "[2/4] Building + starting containers"
docker compose --env-file "$ENV_FILE" up -d --build

echo "[3/4] Syncing DB schema (first-time safe)"
docker compose --env-file "$ENV_FILE" exec -T web npx prisma db push

echo "[4/4] Showing status"
docker compose ps

echo "Done. App should be reachable via nginx reverse proxy once enabled."
