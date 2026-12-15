'use client';

import { useCallback, useEffect, useState } from 'react';

type Flag = {
  id: string; ticker: string; aspect: string; stance: string; comment: string | null; excerpt: string;
  kind: string; status: 'indexing' | 'stored' | 'failed'; error: string | null; createdAt: string; username: string;
};

function Pill({ f }: { f: Flag }) {
  if (f.status === 'indexing') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
      <span className="h-2 w-2 animate-spin rounded-full border border-amber-700 border-t-transparent" /> indexing</span>;
  }
  if (f.status === 'failed') {
    return <span title={f.error ?? 'failed'} className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] text-red-800">failed</span>;
  }
  return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">stored</span>;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export default function FlagLog({ ticker, refreshKey }: { ticker: string; refreshKey: number }) {
  const [flags, setFlags] = useState<Flag[]>([]);
  const load = useCallback(
    () =>
      fetch(`/api/flags?ticker=${encodeURIComponent(ticker)}`, { cache: 'no-store' })
        .then((res) => (res.ok ? (res.json() as Promise<Flag[]>) : null))
        .then((list) => { if (list) setFlags(list); })
        .catch(() => {}),
    [ticker],
  );

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load, refreshKey]);

  const indexing = flags.some((f) => f.status === 'indexing');
  useEffect(() => {
    if (!indexing) return;   // FR-FLAG-8: poll every 3 seconds only while a flag is indexing
    const t = setInterval(() => void load(), 3_000);
    return () => clearInterval(t);
  }, [indexing, load]);

  return (
    <aside className="flex w-full flex-col border-l border-slate-200 bg-white md:w-80">
      <h2 className="border-b border-slate-200 px-4 py-2 text-xs font-semibold tracking-wide text-slate-500">DESK FLAG LOG · {ticker}</h2>
      <ul className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {flags.length === 0 && <li className="text-slate-500">No flags for {ticker} yet.</li>}
        {flags.map((f) => (
          <li key={f.id} className="space-y-1">
            <div className="font-medium">
              {f.username} · {f.aspect.replace('_', ' ')} · {f.stance === 'red_flag' ? 'RED FLAG' : f.stance}{f.kind !== 'flag' ? ` · ${f.kind}` : ''}
            </div>
            {f.comment && <div className="text-slate-600">&ldquo;{f.comment}&rdquo;</div>}
            <div className="flex items-center gap-2 text-slate-500">{when(f.createdAt)} <Pill f={f} /></div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
