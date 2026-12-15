import Link from 'next/link';
import type { Analyst } from '@/lib/harness/types';
import SignOutButton from './SignOutButton';
import HealthDots from './HealthDots';
import Logo from './Logo';
import { initials } from './ui';

export default function Header({ analyst, otherFirms, model }: { analyst: Analyst; otherFirms: string[]; model: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex items-center gap-x-3 px-5 py-2.5">
        <Link href="/"><Logo /></Link>
        <span className="flex shrink-0 items-center gap-2.5 rounded-full border border-slate-200 py-1 pl-1 pr-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-600 text-xs font-semibold text-white">{initials(analyst.displayName)}</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-slate-900">{analyst.displayName}</span>
            <span className="block text-[11px] text-slate-500">{analyst.firm.name} · Analyst</span>
          </span>
        </span>
        <span className="hidden items-center gap-2 text-xs text-slate-500 xl:flex">
          Model <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-slate-800">{model}</span>
        </span>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/" className="rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">Coverage</Link>
          <Link href="/how-it-works" className="rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">How it works</Link>
        </nav>
        <span className="ml-auto" />
        <HealthDots />
        <span className="hidden max-w-[22rem] items-center gap-1.5 truncate rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 ring-1 ring-indigo-100 lg:inline-flex" title="Firm memory is isolated per tenant">
          🛡️ Tenant: {analyst.firm.name}{otherFirms.length ? ` — isolated from ${otherFirms.join(', ')}` : ''}
        </span>
        <SignOutButton />
      </div>
    </header>
  );
}
