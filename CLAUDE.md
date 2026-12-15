# cBrain — Claude Code instructions

Read docs/superpowers/plans/2026-12-15-cbrain.md and docs/PRD.md before each task. Where they differ, the plan wins.

## Stack
- Next.js App Router, TypeScript, Tailwind. Node runtime for all API routes.
- Harness: src/lib/harness (Vercel AI SDK v7 + @ai-sdk/google, model from GEMINI_MODEL, key from GEMINI_API_KEY).
- LLM provider is Gemini, not OpenAI (see "Provider change" in the plan). Cognee also runs on Gemini.
- Memory: Cognee MCP at COGNEE_MCP_URL, called only from src/lib/harness/cognee.ts and memory.ts.
- Market data: FMP MCP via @ai-sdk/mcp in src/lib/harness/market.ts.
- DB: SQLite via better-sqlite3 in src/lib/db.ts. Auth in src/lib/auth.ts.

## Hard rules
- Only memory.ts sets Cognee dataset names. The model never sees or picks a dataset.
- Get the firm from requireUser(), never from the request body.
- Never read or print .env.local or cognee.env. Never put a key in code, a prompt or a log.
- Do not hard-code answers. All desk knowledge must come from a Cognee recall.
- Check installed type definitions for ai / @ai-sdk/* v7 names before you use an API.
- Validate every API body with zod. Use bound SQL parameters.

## Commands
- npm run dev | build | seed:db | seed:memory | recall | smoke | verify
- docker compose up -d cognee-mcp ; docker compose logs -f cognee-mcp

## Workflow
- Small commits, one per plan task. Each commit makes an Entire checkpoint.
- When we make a real design decision, add it to docs/decisions.md (decision, tried, learned, changed).
- Run npm run build before each commit.
