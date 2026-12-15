import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUserForPage } from '@/lib/auth-page';
import { getDb, recentFlags } from '@/lib/db';
import { DEMO_TICKERS, normalizeTicker } from '@/lib/tickers';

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
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 p-6">
      <section className="space-y-3">
        <form action={openCompany} className="flex items-center gap-2">
          <label htmlFor="ticker" className="text-sm text-slate-700">Open a company</label>
          <input id="ticker" name="ticker" placeholder="AAPL" maxLength={10} required
            className="w-32 rounded border border-slate-300 px-2 py-1.5 text-sm uppercase" />
          <button type="submit" className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white">Open</button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-700">Coverage list:</span>
          {DEMO_TICKERS.map((t) => (
            <Link key={t} href={`/company/${t}`} className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono hover:bg-slate-100">{t}</Link>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold">Recent desk flags ({user.firm.name})</h2>
        {flags.length === 0 ? <p className="text-sm text-slate-500">No flags yet.</p> : (
          <ul className="divide-y divide-slate-200 rounded border border-slate-200 bg-white text-sm">
            {flags.map((f) => (
              <li key={f.id} className="px-3 py-2">
                <Link href={`/company/${f.ticker}`} className="font-mono font-medium">{f.ticker}</Link>
                {' · '}{f.aspect} · {f.stance === 'red_flag' ? 'RED FLAG' : f.stance} · {f.username}
                {f.kind !== 'flag' ? ` · ${f.kind}` : ''} · {ago(f.createdAt)} · <span className={f.status === 'stored' ? 'text-emerald-700' : f.status === 'failed' ? 'text-red-700' : 'text-amber-700'}>{f.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
