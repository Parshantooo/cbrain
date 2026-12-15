export const DEMO_TICKERS = ['AAPL', 'NVDA', 'MSFT', 'AMZN', 'TSLA'] as const;

const NAMES: Record<string, string> = {
  AAPL: 'Apple Inc.',
  NVDA: 'NVIDIA Corporation',
  MSFT: 'Microsoft Corporation',
  AMZN: 'Amazon.com, Inc.',
  TSLA: 'Tesla, Inc.',
};

export const TICKER_RE = /^[A-Z][A-Z0-9.\-]{0,9}$/;

export function normalizeTicker(input: string): string | null {
  if (typeof input !== 'string') return null;
  const t = input.trim().toUpperCase();
  return TICKER_RE.test(t) ? t : null;
}

export function companyName(ticker: string): string {
  return NAMES[ticker] ?? ticker;
}
