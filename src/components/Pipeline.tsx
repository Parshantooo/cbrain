// The four steps of every answer. Used on the home page and on /how-it-works.
const STEPS = [
  { n: 1, title: 'Ask', who: 'Analyst', body: 'A question on one company. The firm comes from the signed-in session, never from the browser.', tone: 'bg-slate-900 text-white' },
  { n: 2, title: 'Recall desk memory', who: 'Cognee MCP', body: 'Forced first step: the harness searches only your firm’s dataset plus public snapshots. The model never picks a dataset.', tone: 'bg-indigo-600 text-white' },
  { n: 3, title: 'Fetch fresh data', who: 'FMP MCP', body: 'The agent calls read-only market tools (statements, quote, news) and cites the period and source for every figure.', tone: 'bg-sky-600 text-white' },
  { n: 4, title: 'Answer & remember', who: 'Gemini + Cognee', body: 'Desk memory, then fresh data, then a synthesis. Flag the answer and it is written back to your firm’s memory.', tone: 'bg-violet-600 text-white' },
];

export default function Pipeline({ compact = false }: { compact?: boolean }) {
  return (
    <ol className={`grid gap-3 ${compact ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 xl:grid-cols-4'}`}>
      {STEPS.map((s, i) => (
        <li key={s.n} className="relative rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${s.tone}`}>{s.n}</span>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-slate-900">{s.title}</div>
              <div className="text-[11px] uppercase tracking-wide text-slate-400">{s.who}</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">{s.body}</p>
          {i < STEPS.length - 1 && <span className="absolute -right-2.5 top-1/2 hidden -translate-y-1/2 text-slate-300 xl:block">›</span>}
        </li>
      ))}
    </ol>
  );
}
