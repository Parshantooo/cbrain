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
