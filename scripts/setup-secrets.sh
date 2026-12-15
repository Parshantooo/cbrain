#!/usr/bin/env bash
# One-step secret setup. Asks for the Gemini and FMP keys without showing them,
# writes .env.local and cognee.env (mode 600), generates SESSION_SECRET,
# restarts Cognee and runs the secret check. Never prints a key.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077

if [ -f .env.local ] && ! grep -qE '^GEMINI_API_KEY=(REPLACE_ME)?$' .env.local; then
  read -r -p ".env.local already has a Gemini key. Overwrite it? [y/N] " ok
  [ "$ok" = "y" ] || { echo "Nothing changed."; exit 0; }
fi

read -r -s -p "Paste your Gemini API key, then press Enter: " GEMINI; echo
read -r -s -p "Paste your FMP API key, then press Enter: " FMP; echo
[ -n "$GEMINI" ] && [ -n "$FMP" ] || { echo "A key was empty. Nothing changed."; exit 1; }
SECRET=$(openssl rand -base64 32)

chmod 600 .env.local cognee.env 2>/dev/null || true
while IFS= read -r line; do
  case "$line" in
    GEMINI_API_KEY=*) printf 'GEMINI_API_KEY=%s\n' "$GEMINI" ;;
    FMP_API_KEY=*)    printf 'FMP_API_KEY=%s\n' "$FMP" ;;
    SESSION_SECRET=*) printf 'SESSION_SECRET=%s\n' "$SECRET" ;;
    *)                printf '%s\n' "$line" ;;
  esac
done < .env.example > .env.local
while IFS= read -r line; do
  case "$line" in
    LLM_API_KEY=*) printf 'LLM_API_KEY=%s\n' "$GEMINI" ;;
    *)             printf '%s\n' "$line" ;;
  esac
done < cognee.env.example > cognee.env
chmod 600 .env.local cognee.env
unset GEMINI FMP SECRET
echo "Wrote .env.local and cognee.env."

[ "${SKIP_DOCKER:-}" = "1" ] && exit 0
echo "Restarting Cognee with the new key..."
docker compose up -d --force-recreate cognee-mcp >/dev/null
for i in $(seq 1 30); do curl -fs http://localhost:8000/health >/dev/null 2>&1 && break; sleep 2; done
curl -fs http://localhost:8000/health >/dev/null && echo "Cognee: ok" || echo "Cognee: NOT healthy (run: docker compose logs cognee-mcp | tail -30)"
echo -n "Secret check: "; bash scripts/check-secrets.sh || true
