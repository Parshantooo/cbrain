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
    <div className="flex flex-col lg:h-[calc(100vh-61px)]">
      <CompanyWorkspace ticker={ticker} companyName={name} firmName={user.firm.name} />
    </div>
  );
}
