// npm run smoke [-- --no-probe]   PRD 13.9. Prints a summary and exits 1 on the first failed check.
// Never prints keys. Prints only tool names, schemas, timings and short recall excerpts.
import { createMCPClient } from '@ai-sdk/mcp';
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { env } from '../src/lib/env';
import { listCogneeTools } from '../src/lib/harness/cognee';
import { memory } from '../src/lib/harness/memory';

type Row = { check: string; ok: boolean; detail: string };
const rows: Row[] = [];
const noProbe = process.argv.includes('--no-probe');

function table() {
  console.log('\n| check | result | detail |\n|---|---|---|');
  for (const r of rows) console.log(`| ${r.check} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.detail.replace(/\|/g, '/').replace(/\n/g, ' ')} |`);
}
function pass(check: string, detail: string) { rows.push({ check, ok: true, detail }); console.log(`PASS ${check}: ${detail}`); }
function fail(check: string, detail: string): never {
  const key = env().FMP_API_KEY;
  const safe = key ? detail.split(key).join('[redacted]') : detail;
  rows.push({ check, ok: false, detail: safe.slice(0, 300) });
  console.log(`FAIL ${check}: ${safe.slice(0, 300)}`);
  table();
  process.exit(1);
}
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const props = (schema: unknown) => Object.keys((schema as { properties?: object })?.properties ?? {});

const PROBE = [
  'Analyst Smoke Tester (smoke) at Smoke Desk flagged Probe Corp (PRBE) risk as QUESTION on 2026-12-15.',
  'cbrain_record: flag',
  'record_id: smoke-probe-001',
  'firm: Smoke Desk',
  'analyst: smoke',
  'ticker: PRBE',
  'company: Probe Corp',
  'aspect: risk',
  'stance: question',
  'date: 2026-12-15T00:00:00Z',
  'source: cbrain smoke test',
  '---',
  'Analyst comment: The smoke probe checks that recall returns the record text. Probe Corp has a purple widget backlog.',
].join('\n');

async function main() {
  const e = env();

  // 1. Cognee health
  const healthUrl = new URL('/health', e.COGNEE_MCP_URL).toString();
  try {
    const r = await fetch(healthUrl);
    const body = await r.text();
    if (!r.ok || !body.includes('ok')) fail('cognee health', `${r.status} ${body.slice(0, 80)}`);
    pass('cognee health', body.trim().slice(0, 80));
  } catch (err) { fail('cognee health', msg(err)); }

  // 2-3. Cognee tools and remember schema
  let tools: Awaited<ReturnType<typeof listCogneeTools>> = [];
  try { tools = await listCogneeTools(); } catch (err) { fail('cognee tools', msg(err)); }
  const names = tools.map((t) => t.name);
  console.log('cognee tools:', names.join(', '));
  if (!names.includes('remember') || !names.includes('recall')) fail('cognee tools', `missing remember/recall in ${names.join(',')}`);
  pass('cognee tools', names.join(','));
  const rememberProps = props(tools.find((t) => t.name === 'remember')?.inputSchema);
  console.log('remember input schema properties:', rememberProps.join(', '));
  const nodeSet = rememberProps.includes('node_set');
  pass('node_set supported', nodeSet ? 'yes' : 'no');

  // 4. Probe
  if (noProbe) {
    pass('probe', 'skipped (--no-probe)');
  } else {
    const t0 = Date.now();
    try {
      const out = await memory.rememberText('smoke_test', PROBE, ['kind:smoke']);
      console.log('remember output:', out.slice(0, 200));
    } catch (err) { fail('probe remember', msg(err)); }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`remember elapsed: ${secs}s`);
    pass('probe remember', `${secs}s (blocking)`);

    const recallSchema = tools.find((t) => t.name === 'recall')?.inputSchema as { properties?: Record<string, { description?: string; enum?: string[] }> };
    const st = recallSchema?.properties?.search_type;
    const enumValues = st?.enum ?? [...new Set((st?.description ?? '').match(/\b[A-Z][A-Z_]{3,}\b/g) ?? [])];
    console.log('recall search_type values:', enumValues.join(', '));

    const modes: { label: string; opts: { onlyContext?: boolean; searchType?: string } }[] = [
      { label: 'only_context=true', opts: { onlyContext: true } },
      { label: 'only_context=false', opts: { onlyContext: false } },
      ...(enumValues.includes('CHUNKS') ? [{ label: 'search_type=CHUNKS', opts: { onlyContext: false, searchType: 'CHUNKS' } }] : []),
    ];
    const found: string[] = [];
    for (const m of modes) {
      try {
        const text = await memory.recallText(['smoke_test'], 'PRBE: what is the smoke probe about?', m.opts);
        console.log(`\n--- recall ${m.label} (first 300 chars) ---\n${text.slice(0, 300)}`);
        if (text.includes('record_id: smoke-probe-001')) found.push(m.label);
      } catch (err) { console.log(`--- recall ${m.label} failed: ${msg(err).slice(0, 200)}`); }
    }
    console.log(`\nprobe found in: ${found.length ? found.join(', ') : 'none'}`);
    pass('probe recall', `found in: ${found.length ? found.join(', ') : 'none'}`);

    let wholeFails = 'no';
    try {
      const out = await memory.recallText(['smoke_test', { firmSlug: 'does_not_exist' }], 'PRBE probe', { onlyContext: false, searchType: 'CHUNKS' });
      if (/^error\b/i.test(out.trim())) wholeFails = 'yes';
    } catch { wholeFails = 'yes'; }
    console.log(`missing dataset fails whole call: ${wholeFails}`);
    pass('missing dataset', `fails whole call: ${wholeFails}`);
  }

  // 5. FMP
  if (e.MARKET_DATA === 'fmp') {
    if (!e.FMP_API_KEY) fail('fmp', 'FMP_API_KEY is not set');
    let client: Awaited<ReturnType<typeof createMCPClient>> | undefined;
    try {
      client = await createMCPClient({ transport: { type: 'http', url: e.FMP_MCP_URL, headers: { 'X-API-Key': e.FMP_API_KEY! } } });
      const list = await client.listTools();
      console.log('fmp tools:', list.tools.map((t) => t.name).join(', '));
      const st = list.tools.find((t) => t.name === 'statements');
      if (!st) fail('fmp', 'no statements tool');
      console.log('fmp statements input properties:', props(st.inputSchema).join(', '));
      const res = await client.callTool({ name: 'statements', arguments: { endpoint: 'income-statement', symbol: 'AAPL', limit: 1 } });
      if (res.isError) fail('fmp', 'statements returned isError (check the FMP key or quota)');
      const text = JSON.stringify(res.content ?? '');
      pass('fmp', `statements income-statement AAPL ok (${text.length} chars)`);
    } catch (err) { fail('fmp', msg(err)); } finally { await client?.close().catch(() => {}); }
  } else {
    pass('fmp', `skipped (MARKET_DATA=${e.MARKET_DATA})`);
  }

  // 6. Gemini
  try {
    const { text } = await generateText({ model: google(e.GEMINI_MODEL), prompt: 'Reply with the single word OK.' });
    pass('gemini', `${e.GEMINI_MODEL}: ${text.trim().slice(0, 20)}`);
  } catch (err) { fail('gemini', msg(err)); }

  table();
  process.exit(0);
}

main().catch((err) => fail('smoke', msg(err)));
