import Link from 'next/link';
import type { Analyst } from '@/lib/harness/types';
import { companyName } from '@/lib/tickers';
import SignOutButton from './SignOutButton';
import HealthDots from './HealthDots';

export default function Header({ analyst, ticker }: { analyst: Analyst; ticker?: string }) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 text-sm">
      <Link href="/" className="font-semibold">cBrain</Link>
      <span className="text-slate-600">{analyst.firm.name} · {analyst.displayName}</span>
      {ticker && <span className="font-medium">{ticker} — {companyName(ticker)}</span>}
      <span className="ml-auto" />
      <HealthDots />
      <SignOutButton />
    </header>
  );
}
