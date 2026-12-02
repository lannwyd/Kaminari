#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$SERVER_DIR/.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing .env file at $ENV_FILE" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is not set in .env" >&2
  exit 1
fi

BACKUP_DIR="$SERVER_DIR/backups"
mkdir -p "$BACKUP_DIR"

FILENAME="$BACKUP_DIR/kaminari-$(date +%Y%m%d-%H%M%S).dump"
pg_dump -Fc "$DATABASE_URL" -f "$FILENAME"
echo "Backup saved: $FILENAME"

# Keep only the last 14 backups
ls -1t "$BACKUP_DIR"/kaminari-*.dump 2>/dev/null | tail -n +15 | xargs -r rm -f
