#!/usr/bin/env bash
# ==============================================================================
# EduOps Platform - One-Time Passwordless Deploy & Auto-Update Setup
# Run once: npm run deploy:setup
#   1. Creates an SSH key (~/.ssh/id_ed25519) if missing
#   2. Copies it to service@10.1.13.50 (asks for SSH password one final time)
#   3. Installs the server-side autoupdate cron job (every 2 minutes)
# ==============================================================================

set -euo pipefail

REMOTE_HOST="${DEPLOY_HOST:-service@10.1.13.50}"
KEY_PATH="$HOME/.ssh/id_ed25519"

mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"

if [ ! -f "$KEY_PATH" ]; then
  echo "🔑 Generating SSH key at $KEY_PATH..."
  ssh-keygen -t ed25519 -N "" -f "$KEY_PATH" -C "eduops-deploy@$(hostname)"
else
  echo "ℹ️  SSH key already exists at $KEY_PATH."
fi

echo "📤 Installing SSH public key on $REMOTE_HOST (enter the server password once)..."
ssh-copy-id -i "${KEY_PATH}.pub" "$REMOTE_HOST"

echo "✅ Testing passwordless SSH connection..."
ssh -o BatchMode=yes "$REMOTE_HOST" "echo 'SSH key authentication works!'"

echo "⏰ Installing/updating server-side autoupdate cron job..."
ssh -o BatchMode=yes "$REMOTE_HOST" "cd ~/material-ticket-platform && git fetch origin main && git reset --hard origin/main && bash scripts/install-autoupdate-cron.sh"

echo ""
echo "🎉 All set! From now on:"
echo "   • Run 'npm run ship -- \"your message\"' for instant one-command deploy (no password)."
echo "   • Or simply 'git push' and the server will auto-update within 2 minutes."
