#!/usr/bin/env bash
# Run by a person, not by Claude Code. Copies the app's secrets from .env.local (and the Cognee proxy
# token) into the linked Vercel project's production env. Prints names only, never values.
# Usage: bash scripts/vercel-env.sh <public Cognee proxy URL, e.g. https://xxxx.lhr.life>
set -euo pipefail
[ $# -eq 1 ] || { echo "usage: bash scripts/vercel-env.sh https://<cognee-proxy-tunnel>"; exit 1; }
add() { printf '%s' "$2" | npx --yes vercel@latest env add "$1" production --force >/dev/null 2>&1 && echo "set $1" || echo "FAILED $1"; }
val() { grep -E "^$1=" .env.local | head -1 | cut -d= -f2- | sed 's/^"//; s/"$//'; }
for k in GOOGLE_GENERATIVE_AI_API_KEY FMP_API_KEY SESSION_SECRET GEMINI_MODEL; do v=$(val "$k"); [ -n "$v" ] && add "$k" "$v" || echo "missing $k in .env.local"; done
add DEMO_PASSWORD "cbrain-demo"
add COGNEE_MCP_URL "${1%/}/mcp"
add COGNEE_MCP_TOKEN "$(cat .cognee-proxy-token)"
add COGNEE_RECALL_SEARCH_TYPE "CHUNKS"
add COGNEE_RECALL_ONLY_CONTEXT "false"
add COGNEE_USE_NODE_SET "true"
echo done
