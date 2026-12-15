# Decisions

<!-- Copy this template for each real design decision. Fill the Checkpoint ID after the commit (entire checkpoint list). -->

## Template: <short decision title> (YYYY-MM-DD)

### Decision

### What we tried

### What we learned

### What we changed

### Checkpoint ID

## LLM provider is Gemini, not OpenAI (2026-12-15)

### Decision
Use one Gemini API key for Cognee and the chat agent, instead of OpenAI.

### What we tried
Read the Gemini adapter and embedding config inside the pinned image (Cognee 1.6.13), and listed the Gemini models its LiteLLM knows.

### What we learned
Cognee supports `LLM_PROVIDER=gemini`. LiteLLM knows `gemini-3.5-flash-lite`, `gemini-3.8-flash` and `gemini-embedding-001` (3072 dimensions, same as the plan). Embeddings reuse `LLM_API_KEY`.

### What we changed
`cognee.env.example`, `.env.example` (`GEMINI_API_KEY`, `GEMINI_MODEL`), `CLAUDE.md`, `scripts/check-secrets.sh`, and a "Provider change" section in the plan. Done before the first `remember`, so no re-embedding.

### Checkpoint ID
01M9XT7DQE3PAKZE8SY2C77C0W (commit a90a2b1)
