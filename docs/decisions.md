# Decisions

## Template — <short decision title>

### Decision

### What we tried

### What we learned

### What we changed

### Checkpoint ID

## Environment — Cognee MCP image (2026-12-15)

- Image: `cognee/cognee-mcp:main` at digest `sha256:4ea269657ec0f4a472c491af8557770d9f0c4df023ecb52bfa8aa1351bcb4f7f` (image built 2026-12-14). Inside: cognee 1.6.13, litellm 1.108.0.
- Recorded: 2026-12-15.
- Runs on `127.0.0.1:8000` only. `/health` gives `{"status":"ok"}`. `GET /mcp` gives 406 with no redirect, so `COGNEE_MCP_URL` stays `http://localhost:8000/mcp`.
- LLM provider: Gemini (`gemini/gemini-3.8-flash`, embeddings `gemini/gemini-embedding-2`, 3072 dimensions). See the Gemini decision below.

## Decision — use Gemini instead of OpenAI (2026-12-15)

### Decision
Gemini for chat (`gemini-3.8-flash` via `@ai-sdk/google`), Cognee extraction (`gemini/gemini-3.8-flash`) and embeddings (`gemini/gemini-embedding-2`, 3072). The user chose it before any memory was stored.

### What we tried
The plan's OpenAI stack (`gpt-6.2-sol`, `gpt-6-luna`, `text-embedding-3-large`).

### What we learned
Cognee passes model names to LiteLLM unchanged, so the `gemini/` prefix is required. The embedding key falls back to `LLM_API_KEY`. gitleaks' default rules miss this Gemini key format, so `check-secrets.sh` is the real check. Gemini 4's status was unclear, so we avoided it.

### What we changed
`cognee.env.example`, `check-secrets.sh`, `CLAUDE.md` and the plan copy (14 edits plus a deviation row). `.env.example` follows.

### Checkpoint ID
01M9XSFYXC9B5AJHZPMRYGFHY1 (commit b28c677)
