'use client';

import { useState } from 'react';
import type { MemoryItem, RecallResult } from '@/lib/harness/types';
import { STANCE_STYLE, stanceLabel, aspectLabel, friendlyDate } from './ui';

function Chip({ it, i, active, onClick }: { it: MemoryItem; i: number; active: boolean; onClick: () => void }) {
  const isPublic = it.scope === 'public';
  const style = isPublic ? 'bg-white text-slate-600 ring-slate-200' : (STANCE_STYLE[it.stance ?? ''] ?? 'bg-white text-indigo-700 ring-indigo-200');
  return (
    <button type="button" onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ring-1 transition hover:shadow-sm ${style} ${active ? 'ring-2' : ''}`}>
      {isPublic ? (
        <><span>📊</span><span className="font-medium">{it.ticker ?? 'Public'} financial snapshot</span><span className="text-slate-400">· public · FMP</span></>
      ) : it.analyst ? (
        <><span className="font-semibold">{it.analyst}</span><span>· {aspectLabel(it.aspect)}</span><span>· {stanceLabel(it.stance)}</span>{it.date && <span className="opacity-70">· {friendlyDate(it.date)}</span>}{it.kind && <span className="opacity-60">· {it.kind === 'note' ? 'note' : it.kind}</span>}</>
      ) : (
        <span className="font-medium">Desk memory {i + 1}</span>
      )}
    </button>
  );
}

export default function MemoryCard({ result, firmName }: { result?: RecallResult; firmName: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!result) {
    return <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs text-indigo-700">
      <span className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" /> Searching {firmName} memory…</div>;
  }
  if (result.state === 'offline') {
    return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">Memory offline: no desk view is used for this answer.</div>;
  }
  if (result.state === 'empty') {
    return <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">No prior desk views in {firmName} memory for this company.</div>;
  }
  const firmItems = result.items.filter((i) => i.scope === 'firm').length;
  const publicItems = result.items.length - firmItems;
  return (
    <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-indigo-900">{result.items.length} memories recalled</span>
        <span className="text-indigo-700/70">{firmItems} from {firmName} (private) · {publicItems} public</span>
        <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-600 ring-1 ring-indigo-200">🔒 {firmName} only</span>
      </div>
      {result.state === 'indexing' && <div className="text-xs text-amber-700">Memory is indexing a new flag. Ask again in 30 seconds.</div>}
      <div className="flex flex-wrap gap-1.5">
        {result.items.map((it, i) => <Chip key={i} it={it} i={i} active={open === i} onClick={() => setOpen(open === i ? null : i)} />)}
      </div>
      {open !== null && result.items[open] && (
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700 ring-1 ring-slate-200">{result.items[open].text}</pre>
      )}
      {open === null && <p className="text-[11px] text-indigo-700/60">Click a memory to see the stored record.</p>}
    </div>
  );
}
