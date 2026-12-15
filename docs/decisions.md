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
