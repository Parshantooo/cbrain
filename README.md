# cBrain: Company Brain for research desks

**Agentic AI Hackathon 2.0, Track 5.** cBrain is a private research memory for capital-markets analysts. An analyst opens a company (for example AAPL) and asks a question. Every answer starts from **what their own desk already thinks**: notes and flags stored in Cognee memory. Then it adds **fresh financial data** from FMP. Each firm sees only its own memory.

**Live demo:** https://cbrain-five.vercel.app · sign in as `alice` / `cbrain-demo` (Jane Street) · **Track 5: Company Brain** · **Decision checkpoint:** `01M9XX2JDVVD7QF0FDP180WYDD`

> All data is sample data. "Jane Street" and "RBC Capital Markets" are demo firm names; their notes are made up.

## What the demo shows
1. **Sign in** as `alice` (Jane Street). Open **AAPL** and ask: *"What is our desk's view on Apple's margins? Any red flags?"*
   - A **"Memory used"** card shows the desk notes the answer used, for example Bob's note.
   - **FMP chips** show the live market-data calls, for example `FMP · statements · income-statement`.
   - The answer has three parts: **Desk memory**, **Fresh data** and **Synthesis**.
2. **Flag** the answer (for example *profitability · red flag*). The flag log shows `indexing`, then `stored`. The flag is now in Jane Street's memory.
3. Sign in as `bob` (same firm) and start a **new chat**. His answer cites **Alice's flag**. The memory comes from Cognee, not from the chat history, and it survives a restart.
4. Sign in as `carol` (RBC). She sees **only RBC's notes**, never Jane Street's. Firm isolation is enforced on the server.

| Firm | Users | Password |
|---|---|---|
| Jane Street | `alice`, `bob` | `cbrain-demo` |
| RBC Capital Markets | `carol`, `dave` | `cbrain-demo` |

## How it works
```
Browser (Next.js UI) ──► /api/chat ──► harness (Vercel AI SDK v7 + Gemini)
                                         ├─ step 0 (forced): recall_firm_memory ──► Cognee MCP (firm dataset + public_financials)
                                         └─ then: FMP MCP tools (statements, quote, news, ...)
                         /api/flags ──► SQLite (flag log) + background Cognee remember (firm dataset)
```
- **Memory:** Cognee MCP server in Docker, with one dataset per firm. Only `src/lib/harness/memory.ts` names datasets. The model never sees or picks one.
- **Market data:** the hosted FMP MCP server, limited to an allow-list of read-only tools.
- **LLM:** Google Gemini through `@ai-sdk/google`.
- **Auth:** SQLite users, bcrypt, a signed httpOnly session cookie. The firm always comes from the session, never from the request.

## Run it locally
Prerequisites: Node 22 or later, Docker, a Gemini API key and a free FMP key.
```bash
cp .env.example .env.local && cp cognee.env.example cognee.env   # add your keys; set SESSION_SECRET and DEMO_PASSWORD
docker compose up -d cognee-mcp        # Cognee MCP on 127.0.0.1:8000
npm install
npm run seed:db && npm run seed:memory # demo users, then sample notes and FMP snapshots into Cognee
npm run dev                            # http://localhost:3000
```
Checks: `npm test` (76 tests), `npm run smoke` (Cognee, FMP and Gemini), `npm run verify` (memory recall and firm isolation, AT-2/4/6).

## Docs
- `docs/PRD.md`: product spec. `docs/superpowers/plans/2026-12-15-cbrain.md`: build plan.
- `docs/decisions.md`: design decisions with their Entire checkpoints, and the acceptance results.
- `docs/security.md`: security self-review and Snyk results.

**Demo checkpoint (Entire):** `01M9XX2JDVVD7QF0FDP180WYDD`. It is the decision to save flags in the background, after a blocking Cognee `remember` measured 126 s.
