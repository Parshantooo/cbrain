'use client';

import { useCallback, useEffect, useState } from 'react';
import { STANCE_STYLE, stanceLabel, aspectLabel } from './ui';

type Flag = {
  id: string; ticker: string; aspect: string; stance: string; comment: string | null; excerpt: string;
  kind: string; status: 'indexing' | 'stored' | 'failed'; error: string | null; createdAt: string; username: string; displayName: string;
};

function Pill({ f }: { f: Flag }) {
  if (f.status === 'indexing') {
    return <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
      <span className="h-2 w-2 animate-spin rounded-full border border-amber-700 border-t-transparent" /> writing to memory…</span>;
  }
  if (f.status === 'failed') {
    return <span title={f.error ?? 'failed'} className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] text-red-800">failed</span>;
  }
  return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">✓ in memory</span>;
}

// Seed notes carry a date only (stored as T00:00:00Z); show those as a plain date, not shifted to local time.
const when = (iso: string) =>
  iso.endsWith('T00:00:00Z')
    ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
    : new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export default function FlagLog({ ticker, firmName, refreshKey, variant = 'aside' }: { ticker: string; firmName: string; refreshKey: number; variant?: 'aside' | 'panel' | 'card' }) {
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
    <aside className={variant === 'card' ? 'flex w-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm' : variant === 'panel' ? 'flex w-full flex-col rounded-xl border border-slate-200 bg-white shadow-sm' : 'flex w-full flex-col border-t border-slate-200 bg-white lg:w-96 lg:border-l lg:border-t-0'}>
      <div className="border-b border-slate-200 px-5 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Desk memory log · {ticker}</h2>
        <p className="text-[11px] text-slate-400">Notes and flags stored in {firmName} memory. New flags appear here live.</p>
      </div>
      <ul className={variant === 'panel' ? 'grid gap-2.5 p-4 md:grid-cols-2 xl:grid-cols-3' : 'flex-1 space-y-2.5 overflow-y-auto p-4'}>
        {flags.length === 0 && <li className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">No desk memory for {ticker} yet. Flag an answer to start it.</li>}
        {flags.map((f) => (
          <li key={f.id} className="rounded-xl border border-slate-200 p-3 text-xs shadow-sm">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 ring-1 ${STANCE_STYLE[f.stance] ?? STANCE_STYLE.neutral}`}>{stanceLabel(f.stance)}</span>
              <span className="font-medium text-slate-800">{aspectLabel(f.aspect)}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{f.kind === 'note' ? 'desk note' : f.kind}</span>
            </div>
            {f.comment && <p className="mb-1.5 text-slate-700">&ldquo;{f.comment}&rdquo;</p>}
            {!f.comment && f.kind === 'note' && <p className="mb-1.5 line-clamp-2 text-slate-500">{f.excerpt.replace(/^SAMPLE DATA\.\s*/, '')}</p>}
            <div className="flex items-center gap-2 text-slate-500"><span>{f.displayName}</span><span>·</span><span>{when(f.createdAt)}</span><span className="ml-auto"><Pill f={f} /></span></div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
