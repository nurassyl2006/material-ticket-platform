#!/usr/bin/env bash
# ==============================================================================
# Safe SQLite Database Sync Utility (Local -> Production Server)
# Uses SQLite Online Backup API to merge WAL transactions cleanly into a single
# consistent snapshot before syncing platform.db and library.db over SSH/SCP.
#
# Usage:
#   npm run sync:db
#   bash scripts/sync-dbs-to-server.sh [user@host] [remote_dir]
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
REMOTE_HOST="${1:-service@10.1.13.50}"
REMOTE_DIR="${2:-~/material-ticket-platform}"
TIMESTAMP="$(date '+%Y%m%d_%H%M%S')"
TMP_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

echo "============================================================"
echo "🔄 EduOps & Library SQLite Database Sync"
echo "Target: ${REMOTE_HOST}:${REMOTE_DIR}"
echo "============================================================"

# 1. Create clean WAL-merged local snapshots via Python sqlite3.backup()
python3 - "$ROOT_DIR" "$TMP_DIR" <<'PY'
import os, sys, sqlite3

root_dir, tmp_dir = sys.argv[1], sys.argv[2]

dbs = [
    ("platform.db", os.path.join(root_dir, "server/data/platform.db")),
    ("library.db", os.path.join(root_dir, "library-system/server/data/library.db")),
]

for name, src_path in dbs:
    if not os.path.exists(src_path):
        print(f"⚠️  Skipping {name}: not found at {src_path}")
        continue
    dst_path = os.path.join(tmp_dir, name)
    src = sqlite3.connect(src_path)
    dst = sqlite3.connect(dst_path)
    with dst:
        src.backup(dst)
    dst.execute("PRAGMA journal_mode=DELETE;")
    dst.commit()

    # Print quick integrity & row counts
    tables = [r[0] for r in dst.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall()]
    counts = []
    for tbl in tables:
        c = dst.execute(f'SELECT COUNT(*) FROM "{tbl}"').fetchone()[0]
        counts.append(f"{tbl}={c}")
    src.close()
    dst.close()
    size_kb = os.path.getsize(dst_path) / 1024
    print(f"✅ Snapshot ready: {name} ({size_kb:.1f} KB) | " + ", ".join(counts))
PY

# 2. Backup existing remote DBs and stop running server processes cleanly
echo ""
echo "📦 Backing up existing remote databases and preparing target directories..."
ssh -t "$REMOTE_HOST" "set -e
  export NVM_DIR=\"\$HOME/.nvm\"
  [ -s \"\$NVM_DIR/nvm.sh\" ] && . \"\$NVM_DIR/nvm.sh\"
  export PATH=\"\$PATH:/usr/local/bin:/usr/bin:/bin:\$HOME/.nvm/versions/node/\$(ls \$HOME/.nvm/versions/node 2>/dev/null | tail -n 1)/bin\"
  mkdir -p ${REMOTE_DIR}/server/data ${REMOTE_DIR}/library-system/server/data ~/db-backups/pre-sync-${TIMESTAMP}
  [ -f ${REMOTE_DIR}/server/data/platform.db ] && cp ${REMOTE_DIR}/server/data/platform.db* ~/db-backups/pre-sync-${TIMESTAMP}/ 2>/dev/null || true
  [ -f ${REMOTE_DIR}/library-system/server/data/library.db ] && cp ${REMOTE_DIR}/library-system/server/data/library.db* ~/db-backups/pre-sync-${TIMESTAMP}/ 2>/dev/null || true
  (pm2 stop all 2>/dev/null || true)
  (systemctl --user stop eduops 2>/dev/null || true)
  (pkill -f 'node.*server/index.js' 2>/dev/null || true)
  sleep 1
  rm -f ${REMOTE_DIR}/server/data/platform.db-wal ${REMOTE_DIR}/server/data/platform.db-shm
  rm -f ${REMOTE_DIR}/library-system/server/data/library.db-wal ${REMOTE_DIR}/library-system/server/data/library.db-shm
"

# 3. Upload merged clean SQLite snapshots
echo ""
echo "⬆️  Uploading databases to ${REMOTE_HOST}..."
if [ -f "$TMP_DIR/platform.db" ]; then
  scp "$TMP_DIR/platform.db" "${REMOTE_HOST}:${REMOTE_DIR}/server/data/platform.db"
  echo "✅ Uploaded platform.db"
fi
if [ -f "$TMP_DIR/library.db" ]; then
  scp "$TMP_DIR/library.db" "${REMOTE_HOST}:${REMOTE_DIR}/library-system/server/data/library.db"
  echo "✅ Uploaded library.db"
fi

# 4. Restart server cleanly with NVM/PM2/systemd/detached nohup + health check
echo ""
echo "🚀 Restarting remote server..."
ssh -t "$REMOTE_HOST" "set -e
  export NVM_DIR=\"\$HOME/.nvm\"
  [ -s \"\$NVM_DIR/nvm.sh\" ] && . \"\$NVM_DIR/nvm.sh\"
  export PATH=\"\$PATH:/usr/local/bin:/usr/bin:/bin:\$HOME/.nvm/versions/node/\$(ls \$HOME/.nvm/versions/node 2>/dev/null | tail -n 1)/bin\"
  cd ${REMOTE_DIR}
  if command -v pm2 >/dev/null 2>&1 && pm2 list | grep -Eq 'online|stopped|errored'; then
    pm2 restart all --update-env
  elif systemctl --user is-enabled --quiet eduops 2>/dev/null; then
    systemctl --user restart eduops
  elif sudo -n systemctl is-enabled --quiet eduops 2>/dev/null; then
    sudo -n systemctl restart eduops
  else
    setsid env NODE_ENV=production ALLOWED_ORIGINS='https://support.ardingly.edu.kz' node server/index.js </dev/null >> ~/server.log 2>&1 &
    disown 2>/dev/null || true
  fi
  sleep 2
  if curl -sf http://127.0.0.1:5001/api/health; then
    echo ''
    echo '✅ Remote EduOps backend is UP on port 5001!'
  else
    echo '❌ Backend did not respond on port 5001. Last 30 lines of ~/server.log:'
    tail -n 30 ~/server.log 2>/dev/null || true
    exit 1
  fi
"

echo "============================================================"
echo "🎉 All databases synchronized and server restarted!"
echo "============================================================"
