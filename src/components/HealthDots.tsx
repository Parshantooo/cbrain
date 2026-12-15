'use client';

import { useEffect, useState } from 'react';

type Check = { ok: boolean; detail: string };
type Report = { cognee: Check; cogneeTools: Check & { tools: string[] }; market: Check };

function Dot({ label, ok, title }: { label: string; ok: boolean | null; title: string }) {
  const color = ok === null ? 'bg-slate-300' : ok ? 'bg-emerald-500' : 'bg-red-500';
  return (
    <span className="flex items-center gap-1 text-xs text-slate-600" title={title}>
      {label} <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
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
  const memTitle = r ? (memOk ? 'Memory OK' : `Memory down: ${r.cognee.ok ? r.cogneeTools.detail : r.cognee.detail}`) : 'Checking…';
  return (
    <span className="flex items-center gap-3">
      <Dot label="Memory" ok={memOk} title={memTitle} />
      <Dot label="Market data" ok={r ? r.market.ok : null} title={r ? (r.market.ok ? 'Market data OK' : `Market data down: ${r.market.detail}`) : 'Checking…'} />
    </span>
  );
}
