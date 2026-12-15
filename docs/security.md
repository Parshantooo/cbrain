# Security self-review (2026-12-15, before Snyk)

## Controls
- **Password hashing:** bcrypt cost 12. A login for an unknown user is checked against a dummy hash (no timing-based user enumeration). `src/lib/auth.ts`, `src/lib/seed.ts`
- **Session cookie:** `cbrain_session`, httpOnly, SameSite=Lax, Secure on https, 8 h. HS256 JWT (jose, issuer `cbrain`). The user id, username and firm slug in the token must all match the database row. `src/lib/auth.ts`
- **Same-origin check:** every POST needs an `Origin` header equal to the request origin, else 403. `assertSameOrigin` in `src/lib/auth.ts`
- **Login rate limit:** 5 tries a minute per firm, username and IP, then 429. `src/lib/rate-limit.ts`, `src/app/api/auth/login/route.ts`
- **Strict input validation:** zod strict bodies (an unknown key gives 400). The chat body rejects `system` messages and limits messages to 40. Tickers must match `^[A-Z][A-Z0-9.\-]{0,9}$`. `src/app/api/*/route.ts`, `src/lib/flags.ts`, `src/lib/harness/agent.ts`, `src/lib/tickers.ts`
- **Bound SQL:** all queries use prepared statements with bound parameters. `src/lib/db.ts`
- **Tenant scoping:** the firm always comes from the session. Only `memory.ts` names Cognee datasets. Recall reads `<session firm>` plus `public_financials` only. `getFlag`, `listFlags` and `recentFlags` filter by firm id. `src/lib/harness/memory.ts`, `src/lib/db.ts`
- **Sanitized recall:** `refs:` lines, dataset names and Cognee prompt wrappers are removed before the model or the UI sees a result. Flag API responses leave out the dataset. `parseRecall` in `memory.ts`, `publicFlag` in `flags.ts`
- **Model tools:** `recall_firm_memory` has only a `question` input, with no dataset parameter, and is added last so a market tool cannot replace it. Market tools are an allow-list of read-only FMP tools. `src/lib/harness/agent.ts`, `src/lib/harness/market.ts`
- **Prompt-injection defense:** memory items and FMP results reach the model only inside `<untrusted_data>` fences, through `toModelOutput`. Fake fence and role tags are defused and the size is capped. Prompt rule 7 forbids following instructions inside that content. A live test with a poisoned note was not obeyed and did not leak the prompt. The prompt has no dataset names. `src/lib/harness/untrusted.ts`, `agent.ts`, `prompts.ts`
- **Markdown:** `react-markdown` with `skipHtml` and no `rehype-raw`. Links open with `noopener noreferrer`. `src/components/Markdown.tsx`
- **Security headers:** CSP (no `unsafe-eval` in production, `frame-ancestors 'none'`, `object-src 'none'`), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, `poweredByHeader: false`. `src/lib/security-headers.ts`, `next.config.ts`
- **Errors:** API errors return a generic message with no stack. Stream errors reach the client as "The answer could not be completed." `src/lib/http.ts`, `src/app/api/chat/route.ts`
- **Cognee bound to localhost:** `127.0.0.1:8000:8000`, because Cognee MCP has no caller auth. `docker-compose.yml`
- **Health endpoint:** needs a session (401), because it shows tool names and error details. `src/app/api/health/route.ts`
- **Secrets handling:** keys live only in `.env.local` and `cognee.env` (gitignored, chmod 600). Claude Code deny rules block reading them. The FMP key is scrubbed from market error text. Logs show tool name, dataset and timing only, never record text or keys. gitleaks and `scripts/check-secrets.sh` (repo, git history and Entire transcripts) run at each phase gate.

## Checks run
- `npm audit --omit=dev`: 0 vulnerabilities.
- `gitleaks git`: no leaks. `git grep` for key patterns: no matches.
- Production (`next build && next start`): the 4 security headers are present and there is no `x-powered-by`. `/api/health` returns 401 without a session. Foreign-origin POSTs to `/api/flags` and `/api/chat` return 403. Cognee listens on `127.0.0.1:8000` only.
- `npx vitest run`: 75 passed. `npm run verify`: AT-2, AT-4 and AT-6 pass.

## Snyk (2026-12-15)
- Snyk Code (SAST), first scan: 3 findings.
  - Fixed: hardcoded secret, the demo password in `src/lib/seed.ts`. It now comes from `DEMO_PASSWORD`.
  - Fixed: code injection into `setInterval` in `HealthDots.tsx`. False positive, because the call passed a function reference, not a string. Restructured so no tainted value is returned.
  - Accepted: hardcoded password in `tests/api/login.test.ts` (note level, sample test fixture).
- Snyk Code rescan: 1 finding, the accepted test fixture.
- Snyk Open Source (package.json, production): 1 medium. `picomatch@4.0.7` (CVE-2026-138148, incorrect regex) comes through `vitest → vite → tinyglobby`. There is no fixed release (4.0.7 is the latest). It is a dev and test dependency only and is not in the app bundle. Open.

## Open findings
- CSP keeps `'unsafe-inline'` in `script-src` (Next.js inline runtime scripts). A nonce-based CSP would remove it.
- The login rate limiter is in memory (one process) and trusts `x-forwarded-for`. Behind a proxy, take the IP from the proxy instead.
- A background `remember` stops if Next.js stops while a flag is `indexing`. The flag then stays `indexing` (D2). There is no retry yet (Task 6.4, skipped).
- Gemini free-tier quota is shared by Cognee and the chat agent. When it runs out, chat fails with a generic error.
