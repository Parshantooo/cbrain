export default function ToolChip({ name, input, done }: { name: string; input?: unknown; done?: boolean }) {
  const o = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const endpoint = typeof o.endpoint === 'string' ? o.endpoint : undefined;
  const symbol = typeof o.symbol === 'string' ? o.symbol : undefined;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 font-mono text-[11px] text-sky-800 ring-1 ring-sky-200">
      {done === false ? <span className="h-2.5 w-2.5 animate-spin rounded-full border border-sky-500 border-t-transparent" /> : <span>⚡</span>}
      FMP · {name}{endpoint ? ` · ${endpoint}` : ''}{symbol ? ` · ${symbol}` : ''}
    </span>
  );
}
