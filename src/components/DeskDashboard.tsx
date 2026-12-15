'use client';

import { useEffect, useState } from 'react';
import PriceChart from './PriceChart';
import FlagLog from './FlagLog';
import type { DeskData } from '@/lib/desk-data';

const money = (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1e12 ? `${(a / 1e12).toFixed(2)}T` : a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a.toFixed(0);
  return `${v < 0 ? '-' : ''}$${s}`;
};
const pct = (v: number, d = 1) => `${v.toFixed(d)}%`;
const fyLabel = (fy: string, end: string) => `FY${fy.slice(2)}`
  + ` · ${new Date(end + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}`;

function Card({ title, sub, children, className = '' }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
        {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="font-mono text-sm font-semibold text-slate-900">{value}</div>
      {hint && <div className="text-[10px] text-slate-400">{hint}</div>}
    </div>
  );
}

function RangeBar({ low, high, marks }: { low: number; high: number; marks: { v: number; label: string; tone: string; below?: boolean }[] }) {
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - low) / (high - low || 1)) * 100))}%`;
  return (
    <div className="pt-5">
      <div className="relative h-1.5 rounded-full bg-slate-100">
        {marks.map((m) => (
          m.below ? (
            <div key={m.label} className="absolute -top-0.5 -translate-x-1/2 text-center" style={{ left: pos(m.v) }}>
              <div className={`mx-auto h-3 w-0.5 rounded ${m.tone.replace('text-', 'bg-')}`} />
              <div className={`mt-0.5 whitespace-nowrap text-[10px] font-medium ${m.tone}`}>{m.label}</div>
            </div>
          ) : (
            <div key={m.label} className="absolute -top-5 -translate-x-1/2 text-center" style={{ left: pos(m.v) }}>
              <div className={`whitespace-nowrap text-[10px] font-medium ${m.tone}`}>{m.label}</div>
              <div className={`mx-auto mt-0.5 h-3 w-0.5 rounded ${m.tone.replace('text-', 'bg-')}`} />
            </div>
          )
        ))}
      </div>
      <div className={`flex justify-between font-mono text-[11px] text-slate-500 ${marks.some((m) => m.below) ? 'mt-5' : 'mt-1.5'}`}><span>${low.toFixed(0)}</span><span>${high.toFixed(0)}</span></div>
    </div>
  );
}

function Skeleton() {
  return <div className="grid gap-4 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={`h-40 animate-pulse rounded-xl bg-slate-100 ${i === 0 ? 'lg:col-span-2' : ''}`} />)}</div>;
}

export default function DeskDashboard({ ticker, companyName, firmName, refreshKey }: { ticker: string; companyName: string; firmName: string; refreshKey: number }) {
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
  const a = d?.annual ?? [];
  const r = d?.ratings;
  const totalRatings = r ? r.strongBuy + r.buy + r.hold + r.sell + r.strongSell : 0;
  const first = d?.prices[0]?.close, last = d?.prices[d.prices.length - 1]?.close;
  const sixMonth = first && last ? ((last - first) / first) * 100 : null;

  return (
    <div className="min-w-0 flex-1 overflow-y-auto bg-slate-50/60">
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{companyName}</h1>
              <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">{ticker}</span>
              {q?.exchange && <span className="text-xs text-slate-400">{q.exchange}</span>}
            </div>
            {q ? (
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-semibold text-slate-900">${q.price.toFixed(2)}</span>
                <span className={`font-mono text-sm font-medium ${up ? 'text-emerald-600' : 'text-red-600'}`}>{up ? '▲' : '▼'} {up ? '+' : ''}{q.change.toFixed(2)} ({up ? '+' : ''}{pct(q.changePct, 2)}) today</span>
              </div>
            ) : !failed && !d ? <div className="mt-2 h-8 w-48 animate-pulse rounded bg-slate-100" /> : null}
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">🔒 Desk memory: {firmName} only</span>
        </div>

        {failed && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Market data is unavailable right now. The chat still answers from desk memory.</div>}
        {!d && !failed && <Skeleton />}

        {d && (
          <div className="grid gap-4 xl:grid-cols-3">
            <Card title="Price · last 6 months" sub={sixMonth !== null ? `${sixMonth >= 0 ? '+' : ''}${pct(sixMonth)} over the period · FMP` : 'FMP'} className="xl:col-span-2">
              <PriceChart prices={d.prices} />
            </Card>

            <Card title="Key stats" sub="FMP quote">
              {q ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <Stat label="Market cap" value={money(q.marketCap)} />
                  <Stat label="Volume" value={`${(q.volume / 1e6).toFixed(1)}M`} />
                  <Stat label="Day range" value={`$${q.dayLow.toFixed(2)}–${q.dayHigh.toFixed(2)}`} />
                  <Stat label="Prev. close" value={`$${q.previousClose.toFixed(2)}`} />
                  <Stat label="50-day avg" value={`$${q.avg50.toFixed(2)}`} hint={q.price >= q.avg50 ? 'trading above' : 'trading below'} />
                  <Stat label="200-day avg" value={`$${q.avg200.toFixed(2)}`} hint={q.price >= q.avg200 ? 'trading above' : 'trading below'} />
                  <div className="col-span-2">
                    <div className="text-[11px] text-slate-500">52-week range</div>
                    <RangeBar low={q.yearLow} high={q.yearHigh} marks={[{ v: q.price, label: `$${q.price.toFixed(0)} now`, tone: 'text-indigo-600' }]} />
                  </div>
                </div>
              ) : <p className="text-xs text-slate-400">Quote unavailable.</p>}
            </Card>

            <Card title="Financials · annual" sub="FMP income + cash-flow statements" className="xl:col-span-2">
              {a.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead>
                      <tr className="text-[11px] text-slate-500"><th className="pb-2 text-left font-medium">Fiscal year · ended</th><th className="pb-2 font-medium">Revenue</th><th className="pb-2 font-medium">Growth</th><th className="pb-2 font-medium">Gross margin</th><th className="pb-2 font-medium">Op. margin</th><th className="pb-2 font-medium">Net income</th><th className="pb-2 font-medium">EPS</th><th className="pb-2 font-medium">Free cash flow</th></tr>
                    </thead>
                    <tbody className="font-mono">
                      {a.map((y, i) => {
                        const prev = a[i + 1];
                        const g = prev && prev.revenue ? ((y.revenue - prev.revenue) / prev.revenue) * 100 : null;
                        return (
                          <tr key={y.fy} className="border-t border-slate-100">
                            <td className="py-2 text-left font-sans text-slate-700">{fyLabel(y.fy, y.periodEnd)}</td>
                            <td className="py-2 text-slate-900">{money(y.revenue)}</td>
                            <td className={`py-2 ${g === null ? 'text-slate-300' : g >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{g === null ? '—' : `${g >= 0 ? '+' : ''}${pct(g)}`}</td>
                            <td className="py-2">{y.revenue ? pct((y.grossProfit / y.revenue) * 100) : '—'}</td>
                            <td className="py-2">{y.revenue ? pct((y.operatingIncome / y.revenue) * 100) : '—'}</td>
                            <td className="py-2">{money(y.netIncome)}</td>
                            <td className="py-2">${y.eps.toFixed(2)}</td>
                            <td className="py-2">{y.fcf === null ? '—' : money(y.fcf)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : <p className="text-xs text-slate-400">Financials unavailable.</p>}
            </Card>

            <Card title="Street view" sub="FMP analyst data">
              {r && totalRatings > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between"><span className="text-sm font-semibold text-slate-900">Consensus: {r.consensus}</span><span className="text-[11px] text-slate-400">{totalRatings} ratings</span></div>
                  <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                    {[
                      { n: r.strongBuy + r.buy, c: 'bg-emerald-500', l: 'Buy' },
                      { n: r.hold, c: 'bg-slate-300', l: 'Hold' },
                      { n: r.sell + r.strongSell, c: 'bg-red-500', l: 'Sell' },
                    ].filter((s) => s.n > 0).map((s) => <div key={s.l} className={s.c} style={{ width: `${(s.n / totalRatings) * 100}%` }} title={`${s.l}: ${s.n}`} />)}
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Buy {r.strongBuy + r.buy}</span><span>Hold {r.hold}</span><span>Sell {r.sell + r.strongSell}</span>
                  </div>
                </div>
              ) : <p className="text-xs text-slate-400">No ratings.</p>}
              {d.target && q && (
                <div className="mt-4">
                  <div className="text-[11px] text-slate-500">12-month price targets · consensus ${d.target.consensus.toFixed(0)} ({pct(((d.target.consensus - q.price) / q.price) * 100)} vs now)</div>
                  <RangeBar low={Math.min(d.target.low, q.price)} high={Math.max(d.target.high, q.price)} marks={[
                    { v: q.price, label: `now $${q.price.toFixed(0)}`, tone: 'text-indigo-600' },
                    { v: d.target.consensus, label: `target $${d.target.consensus.toFixed(0)}`, tone: 'text-slate-700', below: true },
                  ]} />
                </div>
              )}
            </Card>

            <div className="xl:col-span-3">
              <FlagLog ticker={ticker} firmName={firmName} refreshKey={refreshKey} variant="panel" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
