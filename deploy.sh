#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "==> Menarik update dari git..."
git pull --ff-only

COMPOSE_FILES="-f docker-compose.yml"
if grep -q '^N8N_ENABLED=true' .env 2>/dev/null; then
  COMPOSE_FILES="$COMPOSE_FILES -f docker-compose.n8n.yml"
  echo "==> n8n aktif."
fi
if grep -q '^CF_TUNNEL_TOKEN=.\+' .env 2>/dev/null; then
  COMPOSE_FILES="$COMPOSE_FILES -f docker-compose.tunnel.yml"
  echo "==> Cloudflare Tunnel (token) aktif."
fi

echo "==> Build & jalankan container..."
docker compose $COMPOSE_FILES up -d --build

echo "==> Bersihkan image lama..."
docker image prune -f

echo "==> Status:"
docker compose $COMPOSE_FILES ps

echo "Selesai. Aplikasi berjalan di port 3000."
