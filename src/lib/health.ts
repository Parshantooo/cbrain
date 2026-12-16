import { env } from './env';
import { listCogneeTools } from './harness/cognee';
import { openMarketData } from './harness/market';

export type Check = { ok: boolean; detail: string };
export type HealthReport = { cognee: Check; cogneeTools: Check & { tools: string[] }; market: Check };

const short = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 120);

export function createHealthChecker(d: {
  checkCognee(): Promise<Check>;
  checkCogneeTools(): Promise<Check & { tools: string[] }>;
  checkMarket(): Promise<Check>;
  now?: () => number;
  marketTtlMs?: number;
}) {
  const now = d.now ?? Date.now;
  const ttl = d.marketTtlMs ?? 600_000;   // FR-HEALTH-2: protect the FMP 250-calls-a-day limit
  let market: { at: number; value: Check } | undefined;
  const safe = async <T extends Check>(fn: () => Promise<T>, fallback: Omit<T, keyof Check>): Promise<T> => {
    try { return await fn(); } catch (err) { return { ...fallback, ok: false, detail: short(err) } as T; }
  };
  return {
    async check(): Promise<HealthReport> {
      const t = now();
      const marketP = market && t - market.at <= ttl
        ? Promise.resolve(market.value)
        : safe(d.checkMarket, {}).then((value) => { market = { at: t, value }; return value; });
      const [cognee, cogneeTools, m] = await Promise.all([
        safe(d.checkCognee, {}),
        safe(d.checkCogneeTools, { tools: [] as string[] }),
        marketP,
      ]);
      return { cognee, cogneeTools, market: m };
    },
  };
}

async function checkCognee(): Promise<Check> {
  const url = new URL('/health', env().COGNEE_MCP_URL);
  const token = env().COGNEE_MCP_TOKEN;
  const res = await fetch(url, { signal: AbortSignal.timeout(8_000), cache: 'no-store', headers: token ? { 'x-cbrain-token': token } : {} });
  const body = (await res.text()).slice(0, 120);
  return { ok: res.ok && body.includes('ok'), detail: res.ok ? 'ok' : `HTTP ${res.status}` };
}

async function checkCogneeTools(): Promise<Check & { tools: string[] }> {
  const tools = (await listCogneeTools()).map((t) => t.name);
  const ok = tools.includes('recall') && tools.includes('remember');
  return { ok, detail: ok ? `${tools.length} tools` : 'recall or remember missing', tools };
}

async function checkMarket(): Promise<Check> {
  const m = await openMarketData();
  if (!m.available) return { ok: false, detail: m.reason.slice(0, 120) };
  try {
    // FR-HEALTH-2: a real call, because FMP accepts a bad key at connect time.
    const st = m.tools.statements as { execute?: (input: unknown, opts: unknown) => Promise<{ isError?: boolean }> } | undefined;
    if (!st?.execute) return { ok: false, detail: 'statements tool missing' };
    const res = await st.execute({ endpoint: 'income-statement', symbol: 'AAPL', limit: 1 }, { toolCallId: 'health', messages: [] });
    return res?.isError ? { ok: false, detail: 'FMP returned an error (key or quota)' } : { ok: true, detail: 'ok' };
  } finally {
    await m.close();
  }
}

const g = globalThis as unknown as { __health?: ReturnType<typeof createHealthChecker> };
export function healthChecker() {
  g.__health ??= createHealthChecker({ checkCognee, checkCogneeTools, checkMarket });
  return g.__health;
}
