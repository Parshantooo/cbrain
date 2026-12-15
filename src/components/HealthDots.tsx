'use client';

import { useEffect, useState } from 'react';

type Check = { ok: boolean; detail: string };
type Report = { cognee: Check; cogneeTools: Check & { tools: string[] }; market: Check };

function Pill({ label, sub, ok, title }: { label: string; sub: string; ok: boolean | null; title: string }) {
  const dot = ok === null ? 'bg-slate-300' : ok ? 'bg-emerald-500' : 'bg-red-500';
  const ring = ok === false ? 'ring-red-200 bg-red-50' : 'ring-slate-200 bg-white';
  return (
    <span title={title} className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs ring-1 ${ring}`}>
      <span className="relative flex h-2 w-2">
        {ok && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      <span className="font-medium text-slate-700">{label}</span>
      <span className="hidden text-slate-400 2xl:inline">{sub}</span>
    </span>
  );
}

export default function HealthDots() {
  const [r, setR] = useState<Report | null>(null);
  useEffect(() => {
    let alive = true;
    function load(): void {
      fetch('/api/health', { cache: 'no-store' })
        .then((res) => (res.ok ? (res.json() as Promise<Report>) : null))
        .then((j) => { if (alive) setR(j); })
        .catch(() => { if (alive) setR(null); });
    }
    load();
    const t = setInterval(() => { load(); }, 30_000);   // PRD 11.2: poll every 30 seconds
    return () => { alive = false; clearInterval(t); };
  }, []);
  const memOk = r ? r.cognee.ok && r.cogneeTools.ok : null;
  return (
    <span className="flex items-center gap-2">
      <Pill label="Memory" sub="Cognee MCP" ok={memOk}
        title={r ? (memOk ? 'Firm memory online (Cognee MCP)' : `Memory down: ${r.cognee.ok ? r.cogneeTools.detail : r.cognee.detail}`) : 'Checking…'} />
      <Pill label="Market data" sub="FMP MCP" ok={r ? r.market.ok : null}
        title={r ? (r.market.ok ? 'Live market data online (FMP MCP)' : `Market data down: ${r.market.detail}`) : 'Checking…'} />
    </span>
  );
}
