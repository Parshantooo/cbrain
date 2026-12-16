'use client';

import { useEffect, useState } from 'react';
import type { UIMessage } from 'ai';
import PriceChart from './PriceChart';
import FlagLog from './FlagLog';
import MemoryCard from './MemoryCard';
import ToolChip from './ToolChip';
import type { AnyPart } from './Chat';
import type { DeskData } from '@/lib/desk-data';
import type { RecallResult } from '@/lib/harness/types';

const money = (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1e12 ? `${(a / 1e12).toFixed(2)}T` : a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a.toFixed(0);
  return `${v < 0 ? '-' : ''}$${s}`;
};

function Card({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-50 text-sm">{icon}</span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {sub && <span className="ml-auto text-[11px] text-slate-400">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function Evidence({ message, firmName }: { message?: UIMessage; firmName: string }) {
  if (!message) return <p className="text-sm text-slate-500">Evidence for the latest answer appears here: the desk memories it recalled and the live market data it fetched.</p>;
  const parts = message.parts as AnyPart[];
  const recall = parts.find((p) => p.type === 'tool-recall_firm_memory');
  const market = parts.filter((p) => p.type === 'dynamic-tool' || (p.type.startsWith('tool-') && p.type !== 'tool-recall_firm_memory'));
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-600">① Desk memory · Cognee</div>
        <MemoryCard firmName={firmName} result={recall?.state === 'output-available' ? (recall.output as RecallResult) : undefined} />
      </div>
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-600">② Live market data · FMP MCP</div>
        {market.length ? (
          <div className="flex flex-wrap gap-1.5">{market.map((p, i) => <ToolChip key={i} name={p.toolName ?? p.type.replace(/^tool-/, '')} input={p.input} done={p.state === 'output-available' || p.state === 'output-error'} />)}</div>
        ) : <p className="text-xs text-slate-400">No market call for this answer.</p>}
      </div>
    </div>
  );
}

export default function CompanyBrain({ ticker, firmName, latest, refreshKey }: { ticker: string; firmName: string; latest?: UIMessage; refreshKey: number }) {
  const [d, setD] = useState<DeskData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`/api/desk/${encodeURIComponent(ticker)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<DeskData>) : Promise.reject(new Error(String(r.status)))))
      .then((j) => { if (alive) setD(j); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [ticker]);
  const q = d?.quote;
  const up = (q?.change ?? 0) >= 0;
  const r = d?.ratings;
  const total = r ? r.strongBuy + r.buy + r.hold + r.sell + r.strongSell : 0;

  return (
    <aside className="flex w-full flex-col gap-4 lg:min-h-0 lg:w-[460px] lg:shrink-0 lg:overflow-y-auto xl:w-[520px]">
      <div className="flex items-center gap-2 px-1 pt-1">
        <span className="text-indigo-600">⌬</span>
        <h2 className="text-lg font-semibold text-slate-900">Company Brain</h2>
        <span className="ml-auto rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-100">🔒 {firmName} only</span>
      </div>

      <Card icon="📈" title={`${ticker} snapshot`} sub="FMP · live">
        {failed && <p className="text-xs text-amber-700">Market data is unavailable right now.</p>}
        {!d && !failed && <div className="h-40 animate-pulse rounded-xl bg-slate-100" />}
        {q && (
          <>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-slate-900">${q.price.toFixed(2)}</span>
              <span className={`font-mono text-xs font-medium ${up ? 'text-emerald-600' : 'text-red-600'}`}>{up ? '▲ +' : '▼ '}{q.change.toFixed(2)} ({up ? '+' : ''}{q.changePct.toFixed(2)}%)</span>
              <span className="ml-auto text-[11px] text-slate-400">6 months</span>
            </div>
            <PriceChart prices={d?.prices ?? []} />
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Market cap</div><div className="font-mono font-semibold text-slate-900">{money(q.marketCap)}</div></div>
              <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">52-wk range</div><div className="font-mono font-semibold text-slate-900">${q.yearLow.toFixed(0)}–{q.yearHigh.toFixed(0)}</div></div>
              <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Street</div><div className="font-semibold text-slate-900">{r?.consensus || '—'}{d?.target ? ` · $${d.target.consensus.toFixed(0)}` : ''}</div></div>
            </div>
            {r && total > 0 && (
              <div className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full" title={`Buy ${r.strongBuy + r.buy} · Hold ${r.hold} · Sell ${r.sell + r.strongSell}`}>
                <div className="bg-emerald-500" style={{ width: `${((r.strongBuy + r.buy) / total) * 100}%` }} />
                <div className="bg-slate-300" style={{ width: `${(r.hold / total) * 100}%` }} />
                <div className="bg-red-500" style={{ width: `${((r.sell + r.strongSell) / total) * 100}%` }} />
              </div>
            )}
          </>
        )}
      </Card>

      <Card icon="🧾" title="Evidence" sub="latest answer">
        <Evidence message={latest} firmName={firmName} />
      </Card>

      {d && d.annual.length > 0 && (
        <Card icon="📊" title="Financials" sub="annual · FMP">
          <table className="w-full text-right text-xs">
            <thead><tr className="text-[10px] uppercase tracking-wide text-slate-400"><th className="pb-1.5 text-left font-medium">Fiscal year</th><th className="pb-1.5 font-medium">Revenue</th><th className="pb-1.5 font-medium">Growth</th><th className="pb-1.5 font-medium">Gross mgn</th><th className="pb-1.5 font-medium">FCF</th></tr></thead>
            <tbody className="font-mono">
              {d.annual.map((y, i) => {
                const prev = d.annual[i + 1];
                const g = prev?.revenue ? ((y.revenue - prev.revenue) / prev.revenue) * 100 : null;
                return (
                  <tr key={y.fy} className="border-t border-slate-100">
                    <td className="py-1.5 text-left font-sans text-slate-700">FY{y.fy} <span className="text-slate-400">· {new Date(y.periodEnd + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</span></td>
                    <td className="py-1.5 text-slate-900">{money(y.revenue)}</td>
                    <td className={`py-1.5 ${g === null ? 'text-slate-300' : g >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{g === null ? '—' : `${g >= 0 ? '+' : ''}${g.toFixed(1)}%`}</td>
                    <td className="py-1.5">{y.revenue ? `${((y.grossProfit / y.revenue) * 100).toFixed(1)}%` : '—'}</td>
                    <td className="py-1.5">{y.fcf === null ? '—' : money(y.fcf)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <FlagLog ticker={ticker} firmName={firmName} refreshKey={refreshKey} variant="card" />
    </aside>
  );
}
