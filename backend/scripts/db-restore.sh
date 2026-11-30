#!/usr/bin/env bash
# Restores a db-backup.sh dump INTO the target database, replacing existing objects.
#
# Usage (from backend/):
#   DIRECT_URL='postgresql://…' ./scripts/db-restore.sh ./backups/lunchshare-YYYYMMDD-HHMMSS.dump
set -euo pipefail

URL="${DIRECT_URL:?Set DIRECT_URL (target database, DIRECT connection string)}"
DUMP="${1:?Pass the .dump file to restore}"
[ -f "$DUMP" ] || { echo "No such file: $DUMP" >&2; exit 1; }

HOST="$(echo "$URL" | sed -E 's#^[a-z]+://[^@]*@([^/:?]+).*#\1#')"
echo "This will OVERWRITE data in database on host: $HOST"
read -r -p "Type 'restore' to continue: " CONFIRM
[ "$CONFIRM" = "restore" ] || { echo "Aborted."; exit 1; }

DIR="$(cd "$(dirname "$DUMP")" && pwd)"
NAME="$(basename "$DUMP")"
docker run --rm --network host \
  -e PGURL="$URL" \
  -v "$DIR":/backups:ro \
  postgres:16 \
  sh -c 'pg_restore --dbname="$PGURL" --clean --if-exists --no-owner --no-privileges "/backups/'"$NAME"'"'

echo "Restore complete."
