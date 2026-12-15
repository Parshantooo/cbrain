'use client';

import { useState } from 'react';
import { ASPECTS, STANCES, type Aspect, type Stance } from '@/lib/harness/types';
import { toExcerpt, COMMENT_MAX } from '@/lib/flags';

const stanceLabel = (s: string) => s.replace('_', ' ');

export default function FlagDialog({ ticker, companyName, firmName, excerpt, onClose, onSaved }: {
  ticker: string; companyName: string; firmName: string; excerpt: string; onClose: () => void; onSaved: () => void;
}) {
  const [aspect, setAspect] = useState<Aspect | ''>('');
  const [stance, setStance] = useState<Stance | ''>('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const text = toExcerpt(excerpt);

  async function save() {
    if (!aspect || !stance || saving) return;
    setSaving(true);   // disables Save, so a double click makes one flag
    setError(null);
    try {
      const res = await fetch('/api/flags', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ticker, aspect, stance, ...(comment.trim() ? { comment: comment.trim() } : {}), excerpt: text }),
      });
      if (res.status !== 202) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error ?? 'The flag could not be saved.');
        setSaving(false);
        return;
      }
      onSaved();
    } catch {
      setError('The flag could not be saved.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <div><h3 className="text-lg font-semibold">⚑ Save to {firmName} memory</h3><p className="text-xs text-slate-500">Colleagues&apos; future answers on {ticker} will recall this. It is written to your firm&apos;s Cognee dataset in the background.</p></div>
        <p className="text-sm"><span className="text-slate-500">Company</span> {ticker} — {companyName}</p>
        <label className="block text-sm">
          <span className="text-slate-700">Aspect (required)</span>
          <select value={aspect} onChange={(e) => setAspect(e.target.value as Aspect)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200">
            <option value="">Choose…</option>
            {ASPECTS.map((a) => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
          </select>
        </label>
        <fieldset className="text-sm">
          <legend className="text-slate-700">Stance (required)</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {STANCES.map((s) => (
              <label key={s} className="flex items-center gap-1">
                <input type="radio" name="stance" value={s} checked={stance === s} onChange={() => setStance(s)} /> {stanceLabel(s)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm">
          <span className="text-slate-700">Comment</span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))} rows={3}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          <span className="text-xs text-slate-500">{comment.length}/{COMMENT_MAX}</span>
        </label>
        <div className="text-sm">
          <span className="text-slate-700">Excerpt (read-only, first {text.length} characters)</span>
          <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs text-slate-600">{text}</pre>
        </div>
        <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">🔒 Visible to: {firmName} analysts only</p>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={save} disabled={!aspect || !stance || saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-40">{saving ? 'Saving…' : 'Save to memory'}</button>
        </div>
      </div>
    </div>
  );
}
