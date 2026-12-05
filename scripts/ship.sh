#!/usr/bin/env bash
# ==============================================================================
# EduOps Platform - One-Command Ship & Deploy Script
# Usage:
#   npm run ship -- "Describe your change"
#   npm run ship               (uses an automatic timestamped commit message)
#   npm run ship -- --no-ssh "Commit & push only (let server cron deploy)"
# ==============================================================================

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_DIR"

REMOTE_HOST="${DEPLOY_HOST:-service@10.1.13.50}"
SKIP_SSH=0
COMMIT_MSG=""

for arg in "$@"; do
  if [ "$arg" = "--no-ssh" ]; then
    SKIP_SSH=1
  elif [ -z "$COMMIT_MSG" ]; then
    COMMIT_MSG="$arg"
  else
    COMMIT_MSG="$COMMIT_MSG $arg"
  fi
done

# Ensure Node/npm are available even in minimal shells
export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck source=/dev/null
  \. "$NVM_DIR/nvm.sh" >/dev/null 2>&1 || true
fi

BRANCH="$(git branch --show-current)"
if [ "$BRANCH" != "main" ]; then
  echo "❌ Refusing to deploy from branch '$BRANCH'. Switch to 'main' first."
  exit 1
fi

echo "🔍 Checking server syntax & building client bundle..."
node --check server/db.js
node --check server/index.js
npm run build

echo "📦 Staging changes..."
git add -A

if git diff --cached --quiet; then
  echo "ℹ️  No new local changes to commit."
else
  if [ -z "$COMMIT_MSG" ]; then
    COMMIT_MSG="Deploy update ($(date '+%Y-%m-%d %H:%M'))"
  fi
  echo "📝 Committing: $COMMIT_MSG"
  git commit -m "$COMMIT_MSG"
fi

echo "🚀 Pushing to origin/main..."
git push origin main

if [ "$SKIP_SSH" -eq 1 ]; then
  echo "✅ Pushed to origin/main (--no-ssh set; server autoupdate cron will deploy it)."
  exit 0
fi

echo "🔄 Updating live server ($REMOTE_HOST)..."
npm run update:server
echo "✅ Live server is updated and healthy!"
