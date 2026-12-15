'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type FirmOption = { slug: string; name: string };

export default function LoginPage() {
  const router = useRouter();
  const [firms, setFirms] = useState<FirmOption[]>([]);
  const [firmSlug, setFirmSlug] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/firms')
      .then((r) => (r.ok ? r.json() : []))
      .then((list: FirmOption[]) => {
        setFirms(list);
        if (list[0]) setFirmSlug((s) => s || list[0].slug);
      })
      .catch(() => setFirms([]));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ firmSlug, username, password }),
      });
      if (res.ok) {
        router.push('/');
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? 'Firm, username or password is incorrect.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid flex-1 lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.35),transparent_60%)]" />
        <div className="relative"><span className="inline-flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 font-bold">c</span><span className="text-xl font-semibold">cBrain</span></span></div>
        <div className="relative space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">Your desk&apos;s memory,<br />in every answer.</h1>
            <p className="max-w-md text-slate-300">A firm-private research brain for capital-markets analysts. Every answer starts from what your desk already knows, then adds fresh market data.</p>
          </div>
          <ol className="space-y-4 text-sm">
            {[
              ['Recall', 'Each question first pulls your desk\'s prior notes and flags from Cognee memory. Your firm\'s memory only.'],
              ['Ground', 'Live financials come from FMP over MCP, read-only, with the period and source for every figure.'],
              ['Remember', 'Flag an answer and it becomes desk memory that a colleague\'s next question builds on.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold">{i + 1}</span>
                <span><span className="font-medium text-white">{t}.</span> <span className="text-slate-300">{d}</span></span>
              </li>
            ))}
          </ol>
        </div>
        <p className="relative text-xs text-slate-500">Sample data only · Agentic AI Hackathon 2.0</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <form onSubmit={onSubmit} className="w-full max-w-sm space-y-5">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
            <p className="text-sm text-slate-500">Choose your firm. You only ever see your firm&apos;s memory.</p>
          </div>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Firm</span>
            <select value={firmSlug} onChange={(e) => setFirmSlug(e.target.value)} required
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200">
              {firms.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-600">
            <p className="mb-1 font-medium text-slate-700">Demo accounts · password <code className="rounded bg-slate-100 px-1">cbrain-demo</code></p>
            <p>Jane Street: <code>alice</code>, <code>bob</code> · RBC Capital Markets: <code>carol</code>, <code>dave</code></p>
          </div>
        </form>
      </section>
    </main>
  );
}
