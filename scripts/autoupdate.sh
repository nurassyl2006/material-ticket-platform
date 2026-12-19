#!/usr/bin/env bash
# ==============================================================================
# EduOps Platform - Automatic Server Updater
# Periodically checks GitHub origin/main for new commits.
# If changes are found, automatically pulls, builds, and restarts the service.
# ==============================================================================

set -e

# Target repository directory (defaults to ~/material-ticket-platform)
REPO_DIR="${1:-$HOME/material-ticket-platform}"
LOG_FILE="$HOME/autoupdate.log"
LOCK_FILE="/tmp/eduops-autoupdate.lock"

# Prevent overlapping cron executions during slow builds
exec 9>"$LOCK_FILE"
if command -v flock >/dev/null 2>&1 && ! flock -n 9; then
  exit 0
fi

# Keep log file size manageable (keep last 500 lines if over 1MB)
if [ -f "$LOG_FILE" ] && [ $(wc -c < "$LOG_FILE") -gt 1048576 ]; then
  tail -n 500 "$LOG_FILE" > "${LOG_FILE}.tmp" && mv "${LOG_FILE}.tmp" "$LOG_FILE"
fi

if [ ! -d "$REPO_DIR" ]; then
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: Directory $REPO_DIR does not exist." >> "$LOG_FILE"
  exit 1
fi

cd "$REPO_DIR"

# Ensure git safe directory for cron environments
git config --global --add safe.directory "$REPO_DIR" 2>/dev/null || true

# Fetch latest changes from GitHub without touching current working tree
if ! git fetch origin main > /dev/null 2>&1; then
  # Network unreachable or git fetch failed; exit silently to retry on next cycle
  exit 0
fi

LOCAL_HASH=$(git rev-parse HEAD 2>/dev/null || echo "")
REMOTE_HASH=$(git rev-parse origin/main 2>/dev/null || echo "")

# Only proceed if there is an actual new commit on remote
if [ -n "$REMOTE_HASH" ] && [ "$LOCAL_HASH" != "$REMOTE_HASH" ]; then
  echo "==================================================" >> "$LOG_FILE"
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🚀 New update detected on origin/main!" >> "$LOG_FILE"
  echo "Current commit: $LOCAL_HASH" >> "$LOG_FILE"
  echo "Target commit:  $REMOTE_HASH" >> "$LOG_FILE"

  # Pre-update Database Safety Backup (Protect live tickets, inventory, books, and loans)
  BACKUP_DIR="$HOME/db-backups/$(date '+%Y%m%d_%H%M%S')"
  mkdir -p "$BACKUP_DIR"
  if [ -f server/data/platform.db ]; then
    cp server/data/platform.db "$BACKUP_DIR/platform.db"
    [ -f server/data/platform.db-wal ] && cp server/data/platform.db-wal "$BACKUP_DIR/platform.db-wal" 2>/dev/null || true
  fi
  if [ -f library-system/server/data/library.db ]; then
    cp library-system/server/data/library.db "$BACKUP_DIR/library.db"
    [ -f library-system/server/data/library.db-wal ] && cp library-system/server/data/library.db-wal "$BACKUP_DIR/library.db-wal" 2>/dev/null || true
  fi
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 💾 Pre-update safety backup of databases created in $BACKUP_DIR" >> "$LOG_FILE"
  # Retain the last 20 backups to manage disk space
  find "$HOME/db-backups" -mindepth 1 -maxdepth 1 -type d | sort -r | tail -n +21 | xargs rm -rf 2>/dev/null || true

  # Reset cleanly to origin/main (avoids merge conflict prompts; ignores SQLite db)
  git reset --hard origin/main >> "$LOG_FILE" 2>&1

  # Load Node & npm in cron non-interactive environment
  export NVM_DIR="$HOME/.nvm"
  if [ -s "$NVM_DIR/nvm.sh" ]; then
    # shellcheck source=/dev/null
    \. "$NVM_DIR/nvm.sh"
  fi
  export PATH="$PATH:/usr/local/bin:/usr/bin:/bin:$HOME/.nvm/versions/node/$(ls $HOME/.nvm/versions/node 2>/dev/null | tail -n 1)/bin"

  # Install any new dependencies if package.json changed
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 📦 Running npm install..." >> "$LOG_FILE"
  npm install --no-audit --no-fund >> "$LOG_FILE" 2>&1

  # Rebuild the production frontend client bundle
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🔨 Building client bundle (npm run build)..." >> "$LOG_FILE"
  npm run build >> "$LOG_FILE" 2>&1

  # Rebuild Athenaeum Library System client bundle
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 📚 Building Library client bundle (npm run library:build)..." >> "$LOG_FILE"
  npm run library:build >> "$LOG_FILE" 2>&1 || true

  # Ensure CSV catalog & loan records are seeded in library database
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 📖 Seeding CSV library catalog & circulation data..." >> "$LOG_FILE"
  node scripts/import_all_library_data.js >> "$LOG_FILE" 2>&1 || true

  # Restart service cleanly
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🔄 Reloading EduOps server process..." >> "$LOG_FILE"
  if command -v pm2 >/dev/null 2>&1 && pm2 describe eduops >/dev/null 2>&1; then
    pm2 reload eduops >> "$LOG_FILE" 2>&1
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] PM2 process 'eduops' reloaded." >> "$LOG_FILE"
    if pm2 describe school-clubs >/dev/null 2>&1; then
      pm2 restart school-clubs --update-env >> "$LOG_FILE" 2>&1 || true
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] PM2 process 'school-clubs' restarted." >> "$LOG_FILE"
    fi
    if pm2 describe school-visitors >/dev/null 2>&1; then
      pm2 restart school-visitors --update-env >> "$LOG_FILE" 2>&1 || true
      echo "[$(date '+%Y-%m-%d %H:%M:%S')] PM2 process 'school-visitors' restarted." >> "$LOG_FILE"
    fi
  elif command -v pm2 >/dev/null 2>&1; then
    pm2 restart all >> "$LOG_FILE" 2>&1 || pm2 start server/index.js --name eduops >> "$LOG_FILE" 2>&1
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] PM2 process reloaded." >> "$LOG_FILE"
  elif systemctl --user is-active --quiet eduops 2>/dev/null; then
    systemctl --user restart eduops >> "$LOG_FILE" 2>&1
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] systemd user service 'eduops' restarted." >> "$LOG_FILE"
  elif sudo systemctl is-active --quiet eduops 2>/dev/null; then
    sudo systemctl restart eduops >> "$LOG_FILE" 2>&1
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] systemd system service 'eduops' restarted." >> "$LOG_FILE"
  else
    pkill -f 'node.*server/index.js' || true
    sleep 1
    setsid env NODE_ENV=production ALLOWED_ORIGINS='https://support.ardingly.edu.kz' node server/index.js </dev/null >> "$HOME/server.log" 2>&1 &
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] Standalone server restarted with setsid (PID $!)." >> "$LOG_FILE"
  fi

  # Verify local health endpoint
  sleep 2
  if curl -sf http://127.0.0.1:5001/api/health >> "$LOG_FILE" 2>&1; then
    echo "" >> "$LOG_FILE"
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🩺 Health check passed on 127.0.0.1:5001." >> "$LOG_FILE"
  else
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ⚠️ Health check failed on 127.0.0.1:5001!" >> "$LOG_FILE"
  fi

  # Restart or ensure Athenaeum Library service
  if systemctl --user is-active --quiet athenaeum-library 2>/dev/null; then
    systemctl --user restart athenaeum-library >> "$LOG_FILE" 2>&1
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] systemd user service 'athenaeum-library' restarted." >> "$LOG_FILE"
  fi

  echo "[$(date '+%Y-%m-%d %H:%M:%S')] ✅ Auto-update successfully completed to $REMOTE_HASH" >> "$LOG_FILE"
fi
