'use client';

import { useMemo, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import MemoryCard from './MemoryCard';
import ToolChip from './ToolChip';
import Markdown from './Markdown';
import type { RecallResult } from '@/lib/harness/types';
import { chatRequestBody } from '@/lib/chat-request';

type AnyPart = { type: string; text?: string; state?: string; input?: unknown; output?: unknown; toolName?: string; toolCallId?: string; errorText?: string };

function messageText(m: UIMessage): string {
  return (m.parts as AnyPart[]).filter((p) => p.type === 'text').map((p) => p.text ?? '').join('\n').trim();
}

function Step({ n, title, sub, tone, children, last }: { n: number; title: string; sub?: string; tone: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className="relative flex gap-3">
      <div className="flex flex-col items-center">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white ${tone}`}>{n}</span>
        {!last && <span className="mt-1 w-px flex-1 bg-slate-200" />}
      </div>
      <div className="min-w-0 flex-1 pb-4">
        <div className="mb-1.5 flex items-baseline gap-2"><span className="text-xs font-semibold text-slate-800">{title}</span>{sub && <span className="text-[11px] text-slate-400">{sub}</span>}</div>
        {children}
      </div>
    </div>
  );
}

function AssistantTurn({ m, firmName, live, onFlag }: { m: UIMessage; firmName: string; live: boolean; onFlag?: (excerpt: string) => void }) {
  const parts = m.parts as AnyPart[];
  const recall = parts.find((p) => p.type === 'tool-recall_firm_memory');
  const market = parts.filter((p) => p.type === 'dynamic-tool' || (p.type.startsWith('tool-') && p.type !== 'tool-recall_firm_memory'));
  const text = messageText(m);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <Step n={1} title="Recall desk memory" sub="Cognee · forced first step" tone="bg-indigo-600">
        <MemoryCard firmName={firmName} result={recall?.state === 'output-available' ? (recall.output as RecallResult) : undefined} />
      </Step>
      <Step n={2} title="Fetch live market data" sub="FMP MCP · read-only" tone="bg-sky-600">
        {market.length ? (
          <div className="flex flex-wrap gap-1.5">
            {market.map((p, i) => <ToolChip key={i} name={p.toolName ?? p.type.replace(/^tool-/, '')} input={p.input} done={p.state === 'output-available' || p.state === 'output-error' ? true : false} />)}
          </div>
        ) : <p className="text-xs text-slate-400">{live && !text ? 'Waiting…' : 'Answered from desk memory; no market call needed.'}</p>}
      </Step>
      <Step n={3} title="Answer" sub="Gemini · desk memory → fresh data → synthesis" tone="bg-violet-600" last>
        {text ? <Markdown text={text} /> : <p className="text-xs text-slate-400">{live ? 'Writing…' : ''}</p>}
        {!live && onFlag && text && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <span className="text-[11px] text-slate-400">Worth keeping? Save it to {firmName} memory.</span>
            <button type="button" onClick={() => onFlag(text)}
              className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">⚑ Flag to desk memory</button>
          </div>
        )}
      </Step>
    </div>
  );
}

export default function Chat({ ticker, companyName, firmName, onFlag }: { ticker: string; companyName: string; firmName: string; onFlag?: (excerpt: string) => void }) {
  const transport = useMemo(
    () => new DefaultChatTransport({
      api: '/api/chat',
      prepareSendMessagesRequest: ({ messages }) => ({ body: chatRequestBody(messages, ticker) }),
    }),
    [ticker],
  );
  const { messages, sendMessage, status, setMessages, error, stop } = useChat({ transport });
  const [input, setInput] = useState('');
  const busy = status === 'submitted' || status === 'streaming';

  const suggestions = [
    `What is our desk's view on ${companyName}? Any red flags?`,
    `How have ${ticker}'s gross margin and free cash flow moved over the last 3 years?`,
    `Does the latest annual data support or contradict the desk view on ${ticker}?`,
  ];

  function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    void sendMessage({ text: t });
    setInput('');
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Research chat</h2>
        <button type="button" onClick={() => { stop(); setMessages([]); }}
          className="rounded-lg px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">＋ New chat</button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 px-5 py-5">
        {messages.length === 0 && (
          <div className="mx-auto max-w-2xl space-y-5 py-6 text-center">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-slate-900">Ask about {companyName}</h3>
              <p className="text-sm text-slate-500">cBrain first recalls what {firmName} already thinks about {ticker}, then checks live FMP data, then answers. You&apos;ll see each step.</p>
            </div>
            <div className="grid gap-2 text-left">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700">{s}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => m.role === 'user' ? (
          <div key={m.id} className="flex justify-end">
            <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-sm text-white shadow-sm">{messageText(m)}</div>
          </div>
        ) : (
          <AssistantTurn key={m.id} m={m} firmName={firmName} live={busy && idx === messages.length - 1} onFlag={onFlag} />
        ))}
        {status === 'submitted' && (
          <div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" /> Starting… recalling {firmName} memory first</div>
        )}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error.message || 'The answer could not be completed. Try again.'}</div>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-slate-200 bg-white p-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Ask about ${ticker}…`} maxLength={2000}
          className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        <button type="submit" disabled={busy || !input.trim()}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40">{busy ? '…' : 'Ask'}</button>
      </form>
    </div>
  );
}
