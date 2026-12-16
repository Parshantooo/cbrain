'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { UIMessage } from 'ai';
import Markdown from './Markdown';
import { DEMO_TICKERS } from '@/lib/tickers';

export type AnyPart = { type: string; text?: string; state?: string; input?: unknown; output?: unknown; toolName?: string };

export function messageText(m: UIMessage): string {
  return (m.parts as AnyPart[]).filter((p) => p.type === 'text').map((p) => p.text ?? '').join('\n').trim();
}

const Spark = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z" /></svg>
);

function TurnMeta({ m }: { m: UIMessage }) {
  const parts = m.parts as AnyPart[];
  const recall = parts.find((p) => p.type === 'tool-recall_firm_memory');
  const out = recall?.state === 'output-available' ? (recall.output as { state?: string; items?: unknown[] }) : undefined;
  const fmp = parts.filter((p) => p.type === 'dynamic-tool' || (p.type.startsWith('tool-') && p.type !== 'tool-recall_firm_memory')).length;
  const mem = !out ? 'Recalling desk memory…' : out.state === 'offline' ? 'Memory offline' : out.state === 'empty' ? 'No desk memory for this' : `${out.items?.length ?? 0} desk memories recalled`;
  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className={`rounded-full px-2 py-0.5 ring-1 ${out?.state === 'offline' ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-indigo-50 text-indigo-700 ring-indigo-200'}`}>① {mem}</span>
      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700 ring-1 ring-sky-200">② {fmp ? `${fmp} live FMP call${fmp > 1 ? 's' : ''}` : 'no market call'}</span>
      <span className="text-slate-400">→ details in Evidence</span>
    </div>
  );
}

export default function Chat({ ticker, companyName, firmName, messages, status, error, onSend, onNewSession, onFlag }: {
  ticker: string; companyName: string; firmName: string; messages: UIMessage[]; status: string; error?: Error;
  onSend: (text: string) => void; onNewSession: () => void; onFlag?: (excerpt: string) => void;
}) {
  const router = useRouter();
  const [input, setInput] = useState('');
  const busy = status === 'submitted' || status === 'streaming';
  const session = messages[0]?.id ? messages[0].id.slice(0, 8).toLowerCase() : 'new';
  const suggestions = [
    `What is our desk's view on ${companyName}? Any red flags?`,
    `How have ${ticker}'s margins and free cash flow moved?`,
    `How fast did ${ticker} revenue grow in the latest quarter?`,
  ];
  function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    onSend(t);
    setInput('');
  }

  return (
    <section className="flex h-[78vh] min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-auto lg:min-h-0 lg:flex-1">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm"><Spark /></span>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-slate-900">Research Agent</div>
          <div className="font-mono text-[11px] text-slate-500">Session {session}</div>
        </div>
        <span className="ml-auto text-xs text-slate-600">{companyName}</span>
        <select value={ticker} onChange={(e) => router.push(`/company/${e.target.value}`)} aria-label="Company"
          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-800">
          {[...new Set([ticker, ...DEMO_TICKERS])].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button type="button" onClick={onNewSession}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50">↻ Fresh session</button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-md"><Spark className="h-6 w-6" /></span>
            <h3 className="mt-4 text-xl font-semibold text-slate-900">Ask the Research Agent</h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">Answers start from the memory {firmName} analysts have shared, then add live FMP data. Other firms never see it.</p>
          </div>
        )}
        {messages.map((m, idx) => m.role === 'user' ? (
          <div key={m.id} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-sm text-white shadow-sm">{messageText(m)}</div>
          </div>
        ) : (
          <div key={m.id} className="flex gap-3">
            <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><Spark className="h-3.5 w-3.5" /></span>
            <div className="min-w-0 flex-1">
              <TurnMeta m={m} />
              {messageText(m) ? <Markdown text={messageText(m)} /> : <p className="text-sm text-slate-400">Thinking…</p>}
              {!(busy && idx === messages.length - 1) && onFlag && messageText(m) && (
                <div className="mt-2">
                  <button type="button" onClick={() => onFlag(messageText(m))}
                    className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">⚑ Save to {firmName} memory</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {status === 'submitted' && <div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" /> Recalling {firmName} memory first…</div>}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error.message || 'The answer could not be completed. Try again.'}</div>}
      </div>

      <div className="space-y-3 border-t border-slate-100 px-5 pb-5 pt-3">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/60 px-3.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"><Spark className="h-3 w-3" />{s}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex items-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white py-1.5 pl-4 pr-1.5 focus-within:border-indigo-500">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Research Agent…" maxLength={2000}
            className="flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-slate-400" />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send"
            className="grid h-9 w-9 place-items-center rounded-full bg-indigo-600 text-white disabled:bg-slate-300">↑</button>
        </form>
      </div>
    </section>
  );
}
