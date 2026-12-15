#!/usr/bin/env bash
# Usage: bash scripts/check-secrets.sh [checkpoint-id ...]   Prints CLEAN or LEAK <where>. Never prints a value.
set -euo pipefail
vals=$(mktemp); tr=$(mktemp); trap 'rm -f "$vals" "$tr"' EXIT
grep -hE '^(OPENAI_API_KEY|GOOGLE_GENERATIVE_AI_API_KEY|FMP_API_KEY|SESSION_SECRET|LLM_API_KEY|EMBEDDING_API_KEY)=' .env.local cognee.env 2>/dev/null \
  | cut -d= -f2- | sed 's/^"//; s/"$//' | grep -vE '^$|REPLACE' | sort -u > "$vals" || true
[ -s "$vals" ] || { echo "NOTHING TO CHECK (no real values in .env.local / cognee.env)"; exit 1; }
ids=("$@"); [ ${#ids[@]} -gt 0 ] || ids=($(entire checkpoint list --json | jq -r '.. | objects | (.checkpoint_id? // .id?) // empty' | sort -u))
[ ${#ids[@]} -gt 0 ] || { echo "NO CHECKPOINTS FOUND (pass checkpoint IDs as arguments)"; exit 1; }
for id in "${ids[@]}"; do
  entire checkpoint explain "$id" --full >> "$tr" 2>/dev/null || true
  entire checkpoint explain "$id" --raw-transcript >> "$tr" 2>/dev/null || true
done
[ -s "$tr" ] || { echo "NO TRANSCRIPTS READ (check entire checkpoint explain)"; exit 1; }
git grep -q -I -F -f "$vals" -- . && { echo "LEAK in working tree"; exit 2; }
git log -p --all | grep -q -F -f "$vals" && { echo "LEAK in git history"; exit 2; }
grep -q -F -f "$vals" "$tr" && { echo "LEAK in Entire transcripts"; exit 2; }
echo CLEAN
