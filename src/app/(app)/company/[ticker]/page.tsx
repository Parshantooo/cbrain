import { notFound, redirect } from 'next/navigation';
import { requireUserForPage } from '@/lib/auth-page';
import { normalizeTicker, companyName } from '@/lib/tickers';
import Chat from '@/components/Chat';

export default async function CompanyPage({ params }: { params: Promise<{ ticker: string }> }) {
  await requireUserForPage();
  const { ticker: raw } = await params;
  const decoded = (() => { try { return decodeURIComponent(raw); } catch { return ''; } })();
  const ticker = normalizeTicker(decoded);
  if (!ticker) notFound();
  if (ticker !== decoded) redirect(`/company/${ticker}`);
  const name = companyName(ticker);
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-2 text-sm font-medium">{ticker} — {name}</div>
      <div className="flex min-h-0 flex-1">
        <Chat ticker={ticker} companyName={name} />
      </div>
    </div>
  );
}
