// Shared presentation helpers (no logic).
export const STANCE_STYLE: Record<string, string> = {
  red_flag: 'bg-red-50 text-red-700 ring-red-200',
  bearish: 'bg-orange-50 text-orange-700 ring-orange-200',
  bullish: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  question: 'bg-sky-50 text-sky-700 ring-sky-200',
};

export const stanceLabel = (s?: string) => (s === 'red_flag' ? 'Red flag' : s ? s[0].toUpperCase() + s.slice(1) : '');
export const aspectLabel = (a?: string) => (a ? (a[0].toUpperCase() + a.slice(1)).replace('_', ' ') : '');

export function initials(name: string): string {
  return name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

// "2026-12-15" or an ISO timestamp -> "Dec 15, 2026" (calendar date, no time-zone shift).
export function friendlyDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
