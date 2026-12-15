export default function ToolChip({ name, input }: { name: string; input?: unknown }) {
  const endpoint = input && typeof input === 'object' && 'endpoint' in input ? String((input as { endpoint: unknown }).endpoint) : undefined;
  return (
    <span className="inline-flex items-center rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
      FMP · {name}{endpoint ? ` · ${endpoint}` : ''}
    </span>
  );
}
