import { notFound, redirect } from 'next/navigation';
import { requireUserForPage } from '@/lib/auth-page';
import { normalizeTicker, companyName } from '@/lib/tickers';
import CompanyWorkspace from '@/components/CompanyWorkspace';

export default async function CompanyPage({ params }: { params: Promise<{ ticker: string }> }) {
  const user = await requireUserForPage();
  const { ticker: raw } = await params;
  const decoded = (() => { try { return decodeURIComponent(raw); } catch { return ''; } })();
  const ticker = normalizeTicker(decoded);
  if (!ticker) notFound();
  if (ticker !== decoded) redirect(`/company/${ticker}`);
  const name = companyName(ticker);
  return (
    <div className="flex h-[calc(100vh-57px)] flex-col">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 font-mono text-xs font-bold text-white">{ticker.slice(0, 4)}</span>
          <div className="leading-tight">
            <h1 className="text-lg font-semibold text-slate-900">{name}</h1>
            <p className="font-mono text-xs text-slate-500">{ticker}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">🔒 Answers use {user.firm.name} memory only</span>
        </div>
      </div>
      <CompanyWorkspace ticker={ticker} companyName={name} firmName={user.firm.name} />
    </div>
  );
}
