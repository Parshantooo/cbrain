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

export default function Chat({ ticker, companyName, onFlag }: { ticker: string; companyName: string; onFlag?: (excerpt: string) => void }) {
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
    `What changed in ${ticker}'s latest annual results versus the desk view?`,
  ];

  function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    void sendMessage({ text: t });
    setInput('');
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
        <h2 className="text-xs font-semibold tracking-wide text-slate-500">CHAT</h2>
        <button type="button" onClick={() => { stop(); setMessages([]); }}
          className="rounded border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">New chat</button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">Ask about {ticker}. Every answer starts from your desk&apos;s memory.</p>
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => send(s)}
                className="block w-full rounded border border-slate-200 bg-white px-3 py-2 text-left text-sm hover:bg-slate-50">{s}</button>
            ))}
          </div>
        )}

        {messages.map((m, idx) => {
          const finished = m.role === 'assistant' && !(busy && idx === messages.length - 1);
          return (
            <div key={m.id} className={m.role === 'user' ? 'ml-auto max-w-[85%] rounded-lg bg-slate-900 px-3 py-2 text-sm text-white' : 'space-y-2'}>
              {m.role === 'user' ? messageText(m) : (
                <>
                  {(m.parts as AnyPart[]).map((p, i) => {
                    if (p.type === 'tool-recall_firm_memory') {
                      return <MemoryCard key={i} result={p.state === 'output-available' ? (p.output as RecallResult) : undefined} />;
                    }
                    if (p.type === 'dynamic-tool' || (p.type.startsWith('tool-') && p.type !== 'tool-recall_firm_memory')) {
                      const name = p.toolName ?? p.type.replace(/^tool-/, '');
                      return <div key={i}><ToolChip name={name} input={p.input} /></div>;
                    }
                    if (p.type === 'text' && p.text) {
                      return <div key={i} className="rounded-lg border border-slate-200 bg-white px-3 py-2"><Markdown text={p.text} /></div>;
                    }
                    return null;
                  })}
                  {finished && onFlag && messageText(m) && (
                    <div className="flex justify-end">
                      <button type="button" onClick={() => onFlag(messageText(m))}
                        className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800 hover:bg-amber-100">Flag</button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
        {status === 'submitted' && <div className="text-xs text-slate-500">Thinking…</div>}
        {error && <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error.message || 'The answer could not be completed. Try again.'}</div>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-slate-200 p-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Ask about ${ticker}…`} maxLength={2000}
          className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" disabled={busy || !input.trim()}
          className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Send</button>
      </form>
    </div>
  );
}
