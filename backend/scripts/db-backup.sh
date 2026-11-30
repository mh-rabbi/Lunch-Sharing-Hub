#!/usr/bin/env bash
# Logical backup of the LunchShare database (custom format, restorable with db-restore.sh).
# Uses the postgres:16 Docker image, so no local pg_dump install is needed.
#
# Usage (from backend/):
#   DIRECT_URL='postgresql://USER:PASS@ep-xxx.REGION.aws.neon.tech/lunchshare?sslmode=require' \
#     ./scripts/db-backup.sh [output-dir]      # default: ./backups
#
# Backups contain employee names, emails and password hashes — store them privately.
set -euo pipefail

URL="${DIRECT_URL:?Set DIRECT_URL (Neon DIRECT, non-pooled connection string)}"
OUT_DIR="$(mkdir -p "${1:-./backups}" && cd "${1:-./backups}" && pwd)"
FILE="lunchshare-$(date +%Y%m%d-%H%M%S).dump"

docker run --rm --network host \
  -e PGURL="$URL" \
  -v "$OUT_DIR":/backups \
  postgres:16 \
  sh -c 'pg_dump "$PGURL" --format=custom --no-owner --no-privileges --file="/backups/'"$FILE"'"'

echo "Backup written: $OUT_DIR/$FILE"
