#!/usr/bin/env bash
# ==============================================================================
# EduOps Platform - Auto-Update Cron Installer
# Sets up a 5-minute recurring crontab entry for autoupdate.sh on the server
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AUTOUPDATE_SCRIPT="$SCRIPT_DIR/autoupdate.sh"

if [ ! -f "$AUTOUPDATE_SCRIPT" ]; then
  echo "❌ Error: autoupdate.sh not found at $AUTOUPDATE_SCRIPT"
  exit 1
fi

chmod +x "$AUTOUPDATE_SCRIPT"

# Define the cron schedule line (runs every 2 minutes)
CRON_CMD="*/2 * * * * /bin/bash $AUTOUPDATE_SCRIPT >/dev/null 2>&1"

# Check if cron job already exists in crontab (update schedule if changed)
CURRENT_CRON=$(crontab -l 2>/dev/null || true)

if echo "$CURRENT_CRON" | grep -Fqx "$CRON_CMD"; then
  echo "ℹ️  EduOps autoupdate cron job is already installed:"
  echo "$CRON_CMD"
else
  FILTERED_CRON=$(echo "$CURRENT_CRON" | grep -Fv "$AUTOUPDATE_SCRIPT" || true)
  ( [ -n "$FILTERED_CRON" ] && echo "$FILTERED_CRON"; echo "$CRON_CMD" ) | crontab -
  echo "✅ Successfully installed EduOps autoupdate cron job!"
  echo "📅 Schedule: Every 2 minutes (*/2 * * * *)"
  echo "📜 Target:   $AUTOUPDATE_SCRIPT"
  echo "🪵 Log file:  $HOME/autoupdate.log"
fi
