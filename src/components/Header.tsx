import Link from 'next/link';
import type { Analyst } from '@/lib/harness/types';
import SignOutButton from './SignOutButton';
import HealthDots from './HealthDots';
import Logo from './Logo';
import { initials } from './ui';

export default function Header({ analyst }: { analyst: Analyst }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
        <Link href="/"><Logo /></Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link href="/" className="rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">Coverage</Link>
          <Link href="/how-it-works" className="rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900">How it works</Link>
        </nav>
        <span className="ml-auto" />
        <HealthDots />
        <span className="flex items-center gap-2 border-l border-slate-200 pl-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{initials(analyst.displayName)}</span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-medium text-slate-900">{analyst.displayName}</span>
            <span className="block text-xs text-slate-500">{analyst.firm.name}</span>
          </span>
          <SignOutButton />
        </span>
      </div>
    </header>
  );
}
