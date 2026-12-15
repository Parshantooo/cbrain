'use client';

import { useState } from 'react';
import type { MemoryItem, RecallResult } from '@/lib/harness/types';

function label(it: MemoryItem, i: number): string {
  if (it.scope === 'public') return `${it.ticker ?? 'snapshot'} · public`;
  const parts = [it.analyst, it.aspect, it.stance, it.date?.slice(0, 10)].filter(Boolean);
  return parts.length ? parts.join(' · ') : `desk memory ${i + 1}`;
}

export default function MemoryCard({ result }: { result?: RecallResult }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!result) {
    return <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">▸ Recalling desk memory…</div>;
  }
  if (result.state === 'offline') {
    return <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">▸ Memory offline</div>;
  }
  if (result.state === 'empty') {
    return <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">▸ Memory used (0) · No prior desk views</div>;
  }
  return (
    <div className="space-y-2 rounded border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs">
      <div className="font-medium text-indigo-900">▸ Memory used ({result.items.length})</div>
      {result.state === 'indexing' && (
        <div className="text-amber-700">Memory is indexing a new flag. Ask again in 30 seconds.</div>
      )}
      <div className="flex flex-wrap gap-1">
        {result.items.map((it, i) => (
          <button key={i} type="button" onClick={() => setOpen(open === i ? null : i)}
            className={`rounded border px-2 py-0.5 ${it.scope === 'public' ? 'border-slate-300 bg-white text-slate-700' : 'border-indigo-300 bg-white text-indigo-800'} ${open === i ? 'ring-1 ring-indigo-400' : ''}`}>
            [{label(it, i)}]
          </button>
        ))}
      </div>
      {open !== null && result.items[open] && (
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded bg-white p-2 font-mono text-[11px] text-slate-700">{result.items[open].text}</pre>
      )}
    </div>
  );
}
