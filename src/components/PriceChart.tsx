'use client';

import { useState } from 'react';

// Single-series 6-month close chart: one hue, 2px line, faint area, recessive axis, crosshair tooltip.
export default function PriceChart({ prices }: { prices: { date: string; close: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (prices.length < 2) return <div className="grid h-48 place-items-center text-xs text-slate-400">No price history</div>;
  const W = 640, H = 200, P = { l: 8, r: 48, t: 10, b: 22 };
  const closes = prices.map((p) => p.close);
  const min = Math.min(...closes), max = Math.max(...closes);
  const pad = (max - min) * 0.08 || 1;
  const lo = min - pad, hi = max + pad;
  const x = (i: number) => P.l + (i / (prices.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);
  const line = prices.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join('');
  const area = `${line}L${x(prices.length - 1)},${H - P.b}L${x(0)},${H - P.b}Z`;
  const up = closes[closes.length - 1] >= closes[0];
  const stroke = up ? '#4f46e5' : '#4f46e5';
  const ticks = [hi - pad, (hi + lo) / 2, lo + pad];
  const months = prices.map((p, i) => ({ i, d: p.date })).filter((p, k, arr) => k === 0 || p.d.slice(5, 7) !== arr[k - 1].d.slice(5, 7));
  const h = hover !== null ? prices[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" role="img" aria-label="Closing price over the last six months"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (prices.length - 1));
          setHover(Math.max(0, Math.min(prices.length - 1, i)));
        }}>
        <defs>
          <linearGradient id="pc-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.14" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="2 4" />
            <text x={W - P.r + 6} y={y(t) + 3} fontSize="10" fill="#94a3b8">${t.toFixed(0)}</text>
          </g>
        ))}
        {months.map((m) => (
          <text key={m.i} x={x(m.i)} y={H - 6} fontSize="10" fill="#94a3b8">
            {new Date(m.d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
          </text>
        ))}
        <path d={area} fill="url(#pc-fill)" />
        <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#94a3b8" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(h.close)} r="4.5" fill={stroke} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white shadow"
          style={{ left: `calc(${(x(hover) / W) * 100}% - 48px)` }}>
          <div className="font-semibold">${h.close.toFixed(2)}</div>
          <div className="text-slate-300">{new Date(h.date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}</div>
        </div>
      )}
    </div>
  );
}
