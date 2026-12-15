// Analyst desk view for one ticker, from FMP over MCP. Cached per ticker for 15 minutes to protect
// the FMP free tier (250 calls a day): one dashboard load makes 6 read-only tool calls.
import { createMCPClient } from '@ai-sdk/mcp';
import { env } from './env';

export type Quote = { price: number; change: number; changePct: number; dayLow: number; dayHigh: number; yearLow: number; yearHigh: number; marketCap: number; avg50: number; avg200: number; volume: number; open: number; previousClose: number; exchange: string };
export type FiscalYear = { fy: string; periodEnd: string; revenue: number; grossProfit: number; operatingIncome: number; netIncome: number; eps: number; fcf: number | null };
export type DeskData = {
  ticker: string;
  asOf: string;
  quote: Quote | null;
  prices: { date: string; close: number }[];
  annual: FiscalYear[];
  target: { consensus: number; high: number; low: number; median: number } | null;
  ratings: { strongBuy: number; buy: number; hold: number; sell: number; strongSell: number; consensus: string } | null;
  errors: string[];
};

type Row = Record<string, unknown>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function rowsOf(raw: unknown): Row[] {
  const res = raw as { content?: unknown; isError?: boolean };
  if (res.isError) throw new Error('FMP returned an error');
  const text = Array.isArray(res.content)
    ? (res.content as { type: string; text?: string }[]).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('')
    : '';
  const parsed: unknown = JSON.parse(text || '[]');
  return Array.isArray(parsed) ? (parsed as Row[]) : [parsed as Row];
}

const g = globalThis as unknown as { __desk?: Map<string, { at: number; data: DeskData }> };
const TTL = 15 * 60_000;

export async function getDeskData(ticker: string): Promise<DeskData> {
  g.__desk ??= new Map();
  const hit = g.__desk.get(ticker);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const e = env();
  const data: DeskData = { ticker, asOf: new Date().toISOString(), quote: null, prices: [], annual: [], target: null, ratings: null, errors: [] };
  if (!e.FMP_API_KEY) { data.errors.push('Market data is unavailable right now.'); return data; }

  const from = new Date(Date.now() - 182 * 86_400_000).toISOString().slice(0, 10);
  const client = await createMCPClient({ transport: { type: 'http', url: e.FMP_MCP_URL, headers: { 'X-API-Key': e.FMP_API_KEY } } });
  try {
    const call = (name: string, args: Row) => client.callTool({ name, arguments: args }).then(rowsOf);
    const [quote, chart, income, cash, target, grades] = await Promise.allSettled([
      call('quote', { endpoint: 'quote', symbol: ticker }),
      call('chart', { endpoint: 'historical-price-eod-light', symbol: ticker, from_date: from }),
      call('statements', { endpoint: 'income-statement', symbol: ticker, period: 'annual', limit: 4 }),
      call('statements', { endpoint: 'cashflow-statement', symbol: ticker, period: 'annual', limit: 4 }),
      call('analyst', { endpoint: 'price-target-consensus', symbol: ticker }),
      call('analyst', { endpoint: 'grades-summary', symbol: ticker }),
    ]);
    if (quote.status === 'fulfilled' && quote.value[0]) {
      const q = quote.value[0];
      data.quote = { price: num(q.price), change: num(q.change), changePct: num(q.changePercentage), dayLow: num(q.dayLow), dayHigh: num(q.dayHigh),
        yearLow: num(q.yearLow), yearHigh: num(q.yearHigh), marketCap: num(q.marketCap), avg50: num(q.priceAvg50), avg200: num(q.priceAvg200),
        volume: num(q.volume), open: num(q.open), previousClose: num(q.previousClose), exchange: String(q.exchange ?? '') };
    } else data.errors.push('quote');
    if (chart.status === 'fulfilled') {
      data.prices = chart.value.map((r) => ({ date: String(r.date), close: num(r.price ?? r.close) })).filter((p) => p.close > 0).reverse();
    } else data.errors.push('chart');
    if (income.status === 'fulfilled') {
      const fcfBy = new Map<string, number>();
      if (cash.status === 'fulfilled') for (const r of cash.value) fcfBy.set(String(r.fiscalYear), num(r.freeCashFlow));
      data.annual = income.value.map((r) => ({ fy: String(r.fiscalYear), periodEnd: String(r.date), revenue: num(r.revenue), grossProfit: num(r.grossProfit),
        operatingIncome: num(r.operatingIncome), netIncome: num(r.netIncome), eps: num(r.epsDiluted), fcf: fcfBy.get(String(r.fiscalYear)) ?? null }));
    } else data.errors.push('financials');
    if (target.status === 'fulfilled' && target.value[0]) {
      const t = target.value[0];
      data.target = { consensus: num(t.targetConsensus), high: num(t.targetHigh), low: num(t.targetLow), median: num(t.targetMedian) };
    }
    if (grades.status === 'fulfilled' && grades.value[0]) {
      const r = grades.value[0];
      data.ratings = { strongBuy: num(r.strongBuy), buy: num(r.buy), hold: num(r.hold), sell: num(r.sell), strongSell: num(r.strongSell), consensus: String(r.consensus ?? '') };
    }
  } finally {
    await client.close().catch(() => {});
  }
  if (data.quote || data.annual.length) g.__desk.set(ticker, { at: Date.now(), data });
  return data;
}
