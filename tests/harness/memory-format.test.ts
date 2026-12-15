import { formatMemoryRecord, nodeSetFor, parseRecall, classifyRecallError, datasetFor } from '@/lib/harness/memory';
import { CogneeToolError } from '@/lib/harness/cognee';
import { alice, flagRow } from '../fixtures';
const block = (o: { kind?: string; id?: string; analyst?: string; ticker?: string; body?: string }) =>
  [`cbrain_record: ${o.kind ?? 'note'}`, `record_id: ${o.id ?? 'seed-js-bob-aapl-001'}`, 'firm: Jane Street',
   `analyst: ${o.analyst ?? 'bob'}`, `ticker: ${o.ticker ?? 'AAPL'}`, 'aspect: competition', 'stance: bearish',
   'date: 2026-11-20', '---', o.body ?? 'Services is the main driver.'].join('\n');

test('formatMemoryRecord starts with the prose sentence and has every header line', () => {
  const lines = formatMemoryRecord(alice, flagRow({ comment: 'Watch FY26 guidance.' })).split('\n');
  expect(lines[0]).toBe('Analyst Alice Chen (alice) at Jane Street flagged Apple Inc. (AAPL) profitability as RED FLAG on 2026-12-15.');
  for (const l of ['cbrain_record: flag', 'record_id: 6f1c2e0a-0000-4000-8000-000000000001', 'firm: Jane Street',
    'analyst: alice', 'ticker: AAPL', 'company: Apple Inc.', 'aspect: profitability', 'stance: red_flag',
    'date: 2026-12-15T19:05:12Z', 'source: cbrain chat flag', '---', 'Analyst comment: Watch FY26 guidance.'])
    expect(lines).toContain(l);
  expect(lines.join('\n')).not.toMatch(/firm_jane_street|public_financials/);
});
test('a correction record names the record it corrects', () => {
  expect(formatMemoryRecord(alice, flagRow({ kind: 'correction', correctsRecordId: 'seed-js-bob-aapl-001' })))
    .toContain('corrects: seed-js-bob-aapl-001');
});
test('nodeSetFor tags firm, analyst, ticker, aspect, stance and kind', () => {
  expect(nodeSetFor(alice, flagRow())).toEqual(['firm:jane_street', 'analyst:alice', 'ticker:AAPL',
    'aspect:profitability', 'stance:red_flag', 'kind:flag']);
});
test('datasetFor maps targets and rejects unsafe slugs', () => {
  expect(datasetFor({ firmSlug: 'jane_street' })).toBe('firm_jane_street');
  expect(datasetFor('public_financials')).toBe('public_financials');
  expect(() => datasetFor({ firmSlug: 'Bad Name.x' })).toThrow();
});
test('empty and indexing outputs map to their states', () => {
  expect(parseRecall('no matching memories', {})).toEqual({ state: 'empty', items: [] });
  expect(parseRecall('still indexing — retry shortly', {}).state).toBe('indexing');
});
test('labeled blocks become items with headers and scope', () => {
  const r = parseRecall(`2 memories found\n${block({})}\n${block({ kind: 'financial_snapshot', id: 'snap-aapl' })}`, { ticker: 'AAPL' });
  expect(r.state).toBe('ok');
  expect(r.items[0]).toMatchObject({ kind: 'note', analyst: 'bob', ticker: 'AAPL', recordId: 'seed-js-bob-aapl-001', scope: 'firm' });
  expect(r.items[1]).toMatchObject({ kind: 'financial_snapshot', scope: 'public' });
});
test('refs lines and dataset names never leave parseRecall', () => {
  const r = parseRecall(`1 memories found\nrefs: dataset=firm_jane_street data_id=123\n${block({})}\nfrom public_financials and cbrain_dev`, {});
  expect(JSON.stringify(r)).not.toMatch(/firm_|public_financials|cbrain_dev|refs:/);
});
test('ticker filter keeps matches and returns empty when none match', () => {
  const two = `${block({ ticker: 'AAPL' })}\n${block({ ticker: 'NVDA', id: 'n1' })}`;
  expect(parseRecall(two, { ticker: 'AAPL', companyName: 'Apple Inc.' }).items).toHaveLength(1);
  expect(parseRecall(two, { ticker: 'MSFT', companyName: 'Microsoft Corporation' })).toEqual({ state: 'empty', items: [] });
});
test('text with no headers becomes one unlabeled firm item and skips the filter', () => {
  expect(parseRecall('Desk discussed Apple services risk.', { ticker: 'MSFT' }))
    .toEqual({ state: 'ok', items: [{ text: 'Desk discussed Apple services risk.', scope: 'firm' }] });
});
test('classifyRecallError: empty-dataset errors are empty, others are offline', () => {
  expect(classifyRecallError(new CogneeToolError('recall', 'DatasetNotFoundError: x'))).toEqual({ state: 'empty', items: [] });
  expect(classifyRecallError(new CogneeToolError('recall', 'RecallPreconditionError'))).toEqual({ state: 'empty', items: [] });
  expect(classifyRecallError(new Error('ECONNREFUSED'))).toEqual({ state: 'offline', items: [], message: 'MEMORY_OFFLINE' });
});
// Live Cognee 1.6 returns some errors as normal text, not isError (seen in Task 2.1).
test('an error returned as plain text is classified, not shown as memory', () => {
  expect(parseRecall("Error: Recall failed: DatasetNotFoundError: Dataset(s) not found: 'firm_x'", {})).toEqual({ state: 'empty', items: [] });
  expect(parseRecall('Error: Recall failed: LLM timeout', {})).toEqual({ state: 'offline', items: [], message: 'MEMORY_OFFLINE' });
});
// Live CHUNKS output (Task 2.4 probe) prefixes each hit with "[graph] ".
test('a [graph] prefix on the prose line stays with its own record', () => {
  const live = `2 memories found (2 from firm_jane_street)\n[graph] Analyst Bob Patel (bob) at Jane Street wrote a note.\n${block({})}\n[graph] Analyst Alice Chen (alice) at Jane Street wrote a note.\n${block({ analyst: 'alice', id: 'a1' })}`;
  const r = parseRecall(live, {});
  expect(r.items).toHaveLength(2);
  expect(r.items[1].text.startsWith('Analyst Alice Chen')).toBe(true);
  expect(JSON.stringify(r)).not.toMatch(/\[graph\]|firm_/);
});
// Live only_context=true output wraps the hits in a prompt (seen in Task 2.5).
test('the only_context prompt wrapper is not returned as a memory item', () => {
  const live = "1 memory found\nThe question is: `AAPL: view?`\nAnswer using this sectioned context. Do not use information outside the context.\n\nContext:\n`## Relevant passages\n" + block({});
  const r = parseRecall(live, { ticker: 'AAPL' });
  expect(r.items).toHaveLength(1);
  expect(r.items[0].recordId).toBe('seed-js-bob-aapl-001');
});
