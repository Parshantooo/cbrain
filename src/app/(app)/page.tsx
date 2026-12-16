import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUserForPage } from '@/lib/auth-page';
import { getDb, recentFlags } from '@/lib/db';
import { DEMO_TICKERS, normalizeTicker, companyName } from '@/lib/tickers';
import Pipeline from '@/components/Pipeline';
import { STANCE_STYLE, stanceLabel, aspectLabel } from '@/components/ui';

async function openCompany(formData: FormData) {
  'use server';
  const t = normalizeTicker(String(formData.get('ticker') ?? ''));
  redirect(t ? `/company/${t}` : '/');
}

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86_400) return `${Math.round(s / 3600)}h ago`;
  if (s < 14 * 86_400) return `${Math.round(s / 86_400)}d ago`;
  return `${Math.round(s / (7 * 86_400))}w ago`;
}

export default async function HomePage() {
  const user = await requireUserForPage();
  const flags = recentFlags(getDb(), user.firm.id);
  const first = user.displayName.split(' ')[0];
  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8">
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
            🔒 {user.firm.name} memory · visible to {user.firm.name} analysts only
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Welcome back, {first}.</h1>
          <p className="max-w-2xl text-slate-600">Open a company. Every answer starts from your desk&apos;s notes and flags, then adds live FMP data.</p>
          <Link href="/company/AAPL" className="mt-2 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500">✦ Ask the Research Agent about AAPL →</Link>
        </div>
        <form action={openCompany} className="flex w-full max-w-sm items-center gap-2">
          <input name="ticker" placeholder="Ticker, e.g. AAPL" maxLength={10} required aria-label="Ticker"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-500">Open</button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Coverage</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {DEMO_TICKERS.map((t) => {
            const n = flags.filter((f) => f.ticker === t).length;
            return (
              <Link key={t} href={`/company/${t}`} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
                <div className="font-mono text-lg font-semibold text-slate-900 group-hover:text-indigo-700">{t}</div>
                <div className="truncate text-xs text-slate-500">{companyName(t)}</div>
                <div className="mt-3 text-[11px] text-slate-400">{n ? `${n} recent desk item${n > 1 ? 's' : ''}` : 'No recent desk items'}</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">How every answer is built</h2>
          <Link href="/how-it-works" className="text-sm text-indigo-600 hover:underline">See the architecture →</Link>
        </div>
        <Pipeline compact />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Recent desk memory · {user.firm.name}</h2>
        {flags.length === 0 ? <p className="text-sm text-slate-500">No flags yet.</p> : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {flags.map((f) => (
              <li key={f.id}>
                <Link href={`/company/${f.ticker}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50">
                  <span className="w-14 font-mono font-semibold text-slate-900">{f.ticker}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${STANCE_STYLE[f.stance] ?? STANCE_STYLE.neutral}`}>{stanceLabel(f.stance)}</span>
                  <span className="text-slate-700">{aspectLabel(f.aspect)}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600">{f.displayName}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">{f.kind === 'note' ? 'desk note' : f.kind}</span>
                  <span className="ml-auto text-xs text-slate-400">{ago(f.createdAt)}</span>
                  <span className={`text-xs ${f.status === 'stored' ? 'text-emerald-600' : f.status === 'failed' ? 'text-red-600' : 'text-amber-600'}`}>● {f.status === 'stored' ? 'in memory' : f.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
