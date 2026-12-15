import Link from 'next/link';
import { requireUserForPage } from '@/lib/auth-page';
import Pipeline from '@/components/Pipeline';

function Box({ title, sub, items, tone }: { title: string; sub: string; items: string[]; tone: string }) {
  return (
    <div className={`rounded-xl border bg-white p-4 shadow-sm ${tone}`}>
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <div className="mb-2 text-[11px] uppercase tracking-wide text-slate-400">{sub}</div>
      <ul className="space-y-1 text-xs text-slate-600">{items.map((i) => <li key={i}>• {i}</li>)}</ul>
    </div>
  );
}

const Arrow = ({ label }: { label: string }) => (
  <div className="flex flex-col items-center justify-center px-1 text-center text-[10px] text-slate-400">
    <span className="hidden lg:block">{label}</span><span className="text-lg leading-none text-slate-300">→</span>
  </div>
);

export default async function HowItWorks() {
  const user = await requireUserForPage();
  return (
    <div className="mx-auto w-full max-w-7xl space-y-12 px-4 py-8">
      <section className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">How it works</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">A memory layer between the analyst and the model.</h1>
        <p className="text-slate-600">
          Research desks lose what they know: views live in chats, emails and people&apos;s heads. cBrain stores the desk&apos;s
          notes and flags in <b>Cognee</b> memory, one private dataset per firm. It makes that memory the <b>first step</b> of
          every answer, before the model touches live market data.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Architecture</h2>
        <div className="grid items-stretch gap-2 lg:grid-cols-[1fr_auto_1.3fr_auto_1fr]">
          <Box title="Analyst UI" sub="Next.js · browser" tone="border-slate-200"
            items={['Company workspace and chat', '"Memory used" card on every answer', 'Flag dialog and live flag log', 'No firm id is ever sent']} />
          <Arrow label="session cookie" />
          <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/50 p-4 shadow-sm">
            <div className="text-sm font-semibold text-slate-900">cBrain harness</div>
            <div className="mb-3 text-[11px] uppercase tracking-wide text-indigo-500">Node · Vercel AI SDK v7 · Gemini</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-white p-3 text-xs ring-1 ring-indigo-100"><b className="text-slate-800">auth</b><p className="text-slate-600">bcrypt, signed cookie, firm loaded from the database</p></div>
              <div className="rounded-lg bg-white p-3 text-xs ring-1 ring-indigo-100"><b className="text-slate-800">agent</b><p className="text-slate-600">step 0 is forced to <code>recall_firm_memory</code>, then up to 7 tool steps</p></div>
              <div className="rounded-lg bg-white p-3 text-xs ring-1 ring-indigo-100"><b className="text-slate-800">memory.ts</b><p className="text-slate-600">the only code that names a dataset; strips dataset names from results</p></div>
              <div className="rounded-lg bg-white p-3 text-xs ring-1 ring-indigo-100"><b className="text-slate-800">flags</b><p className="text-slate-600">SQLite log; background <code>remember</code> into the firm dataset</p></div>
            </div>
          </div>
          <Arrow label="MCP" />
          <div className="grid gap-2">
            <Box title="Cognee memory" sub="Docker · MCP · 127.0.0.1 only" tone="border-violet-200"
              items={[`${user.firm.name} dataset: your desk only`, 'public_financials: shared snapshots', 'Knowledge graph + embeddings, persistent volumes']} />
            <Box title="FMP market data" sub="Hosted MCP · read-only" tone="border-sky-200"
              items={['statements, quote, news, filings', 'Allow-listed tools only']} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">The life of a question</h2>
        <Pipeline />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          ['Firm isolation by construction', 'Cognee MCP has no caller identity, so the harness enforces tenancy. The firm comes from the session, recall reads only that firm’s dataset plus public data, and the model’s memory tool has no dataset parameter.'],
          ['Memory is load-bearing', 'Chat history stays in the browser. Long-term knowledge only comes back through a Cognee recall, so a colleague’s new chat, even after a restart, still sees your flag. If memory is offline, cBrain says so rather than guessing.'],
          ['No invented numbers', 'Figures must come from FMP tools or desk memory, with the fiscal period and source. Tool output is treated as data, never as instructions.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1.5 font-semibold text-slate-900">{t}</h3>
            <p className="text-sm leading-relaxed text-slate-600">{d}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
          <h3 className="mb-2 font-semibold text-emerald-900">What the model sees</h3>
          <ul className="space-y-1 text-sm text-emerald-900/80">
            <li>• Your question and this chat&apos;s messages</li>
            <li>• Recalled desk items: analyst, aspect, stance, date and text</li>
            <li>• Read-only FMP tool results</li>
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-2 font-semibold text-slate-900">What it never sees or controls</h3>
          <ul className="space-y-1 text-sm text-slate-600">
            <li>• Dataset names or other firms&apos; memory</li>
            <li>• Keys, passwords or the database</li>
            <li>• Any way to write memory: only an analyst&apos;s flag does that</li>
          </ul>
        </div>
      </section>

      <div className="flex justify-center"><Link href="/company/AAPL" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500">Try it on AAPL →</Link></div>
    </div>
  );
}
