#!/usr/bin/env bash
# ==============================================================================
# School Clubs Portal - Automated Daily Database Backup
# Copies data/db.json into backups/ (retains last 30 backups)
# ==============================================================================
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_FILE="$APP_DIR/data/db.json"
BACKUP_DIR="${1:-$APP_DIR/backups}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

if [ ! -f "$DB_FILE" ]; then
  echo "No database file found at $DB_FILE yet."
  exit 0
fi

STAMP="$(date '+%Y%m%d_%H%M%S')"
OUT="$BACKUP_DIR/clubs-db-$STAMP.json"
cp "$DB_FILE" "$OUT"
chmod 600 "$OUT"

# Keep the 30 most recent backups
ls -1t "$BACKUP_DIR"/clubs-db-*.json 2>/dev/null | tail -n +31 | xargs -r rm -f

echo "✅ Backup saved to $OUT"
