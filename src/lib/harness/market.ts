import { createMCPClient } from '@ai-sdk/mcp';
import { env } from '../env';

// Confirmed against the live FMP tool list in Task 2.4. Read-only tools only (NFR-10).
export const FMP_TOOLS = ['statements', 'company', 'quote', 'news', 'secFilings', 'analyst'] as const;
export const EDGAR_TOOLS = ['edgar_company', 'edgar_filing', 'edgar_compare', 'edgar_trends', 'edgar_read'] as const;

export function pickTools<T>(all: Record<string, T>, allow: readonly string[]): Record<string, T> {
  // Keep the allow-list order so tool order is stable.
  const out: Record<string, T> = {};
  for (const name of Object.keys(all)) if (allow.includes(name)) out[name] = all[name];
  return out;
}

type Conn = { tools(): Promise<Record<string, unknown>>; close(): Promise<void> };
type Connect = (cfg: { url: string; headers?: Record<string, string> }) => Promise<Conn>;

export type MarketData =
  | { available: true; tools: Record<string, unknown>; close(): Promise<void> }
  | { available: false; reason: string };

const defaultConnect: Connect = async ({ url, headers }) => {
  const client = await createMCPClient({ transport: { type: 'http', url, headers } });
  return { tools: () => client.tools() as Promise<Record<string, unknown>>, close: () => client.close() };
};

function scrub(text: string): string {
  const key = env().FMP_API_KEY;
  const clean = key ? text.split(key).join('[redacted]') : text;
  return clean.slice(0, 200);
}

export async function openMarketData(deps: { connect?: Connect } = {}): Promise<MarketData> {
  const e = env();
  const connect = deps.connect ?? defaultConnect;
  const fmp = e.MARKET_DATA === 'fmp';
  if (fmp && !e.FMP_API_KEY) return { available: false, reason: 'FMP_API_KEY is not set' };
  let conn: Conn | undefined;
  try {
    conn = await connect(fmp
      ? { url: e.FMP_MCP_URL, headers: { 'X-API-Key': e.FMP_API_KEY! } }   // FMP rejects Bearer
      : { url: e.EDGAR_MCP_URL });
    const tools = pickTools(await conn.tools(), fmp ? FMP_TOOLS : EDGAR_TOOLS);
    const c = conn;
    return { available: true, tools, close: () => c.close().catch(() => {}) };
  } catch (err) {
    await conn?.close().catch(() => {});
    return { available: false, reason: scrub(err instanceof Error ? err.message : String(err)) };
  }
}
