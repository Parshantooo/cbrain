// The only module that names Cognee datasets. The model never sees a dataset name.
import { CogneeToolError } from './cognee';
import { companyName as companyNameFor } from '../tickers';
import type { FlagRow } from '../db';
import type { Analyst, MemoryItem, RecallResult } from './types';

export const PUBLIC_DATASET = 'public_financials';

export type ScriptDataset = { firmSlug: string } | 'public_financials' | 'cbrain_dev' | 'smoke_test';
const FIXED = new Set(['public_financials', 'cbrain_dev', 'smoke_test']);

export function datasetFor(t: ScriptDataset): string {
  if (typeof t === 'string') {
    if (!FIXED.has(t)) throw new Error('Unknown dataset target.');
    return t;
  }
  if (!/^[a-z0-9_]+$/.test(t.firmSlug)) throw new Error('Unsafe firm slug.');
  return `firm_${t.firmSlug}`;
}

// ---------- record format (PRD 9.3) ----------

const stanceWords = (s: string) => s.replace(/_/g, ' ').toUpperCase();
const words = (s: string) => s.replace(/_/g, ' ');

export function nodeSetFor(user: Analyst, rec: FlagRow): string[] {
  return [`firm:${user.firm.slug}`, `analyst:${user.username}`, `ticker:${rec.ticker}`,
    `aspect:${rec.aspect}`, `stance:${rec.stance}`, `kind:${rec.kind}`];
}

export function formatMemoryRecord(user: Analyst, rec: FlagRow): string {
  const company = rec.companyName ?? companyNameFor(rec.ticker);
  const day = rec.createdAt.slice(0, 10);
  const who = `Analyst ${user.displayName} (${user.username}) at ${user.firm.name}`;
  const what = `${company} (${rec.ticker}) ${words(rec.aspect)}`;
  const prose =
    rec.kind === 'flag' ? `${who} flagged ${what} as ${stanceWords(rec.stance)} on ${day}.`
    : rec.kind === 'correction' ? `${who} filed a correction on ${what}, stance ${stanceWords(rec.stance)}, on ${day}.`
    : `${who} wrote a note on ${what}, stance ${stanceWords(rec.stance)}, on ${day}.`;
  const source = rec.kind === 'flag' ? 'cbrain chat flag' : rec.kind === 'correction' ? 'cbrain memory correction' : 'cbrain desk note';
  const lines = [
    prose,
    `cbrain_record: ${rec.kind}`,
    `record_id: ${rec.id}`,
    ...(rec.kind === 'correction' && rec.correctsRecordId ? [`corrects: ${rec.correctsRecordId}`] : []),
    `firm: ${user.firm.name}`,
    `analyst: ${user.username}`,
    `ticker: ${rec.ticker}`,
    `company: ${company}`,
    `aspect: ${rec.aspect}`,
    `stance: ${rec.stance}`,
    `date: ${rec.createdAt}`,
    `source: ${source}`,
    '---',
    ...(rec.comment ? [`Analyst comment: ${rec.comment}`] : []),
    rec.kind === 'correction' ? `Correction: ${rec.excerpt}` : `Answer excerpt: ${rec.excerpt}`,
  ];
  return lines.join('\n');
}

// ---------- recall parsing (PRD 10.4) ----------

const EMPTY: RecallResult = { state: 'empty', items: [] };
const OFFLINE: RecallResult = { state: 'offline', items: [], message: 'MEMORY_OFFLINE' };
const EMPTY_ERR = /DatasetNotFoundError|RecallPreconditionError|no matching memories/i;
const DATASET_WORD = /firm_|public_financials|cbrain_dev|smoke_test/;
const SUMMARY = /^\s*\d+\s+memor(y|ies)\s+found/i;

function sanitize(text: string): string {
  return text
    .split('\n')
    .filter((l) => !/^\s*refs:/i.test(l) && !DATASET_WORD.test(l))
    .join('\n')
    .trim();
}

const HEADER_KEYS: Record<string, keyof MemoryItem> = {
  cbrain_record: 'kind', record_id: 'recordId', analyst: 'analyst', ticker: 'ticker',
  aspect: 'aspect', stance: 'stance', date: 'date',
};

function parseBlock(block: string): MemoryItem {
  const item: MemoryItem = { text: block, scope: 'firm' };
  for (const line of block.split('\n')) {
    if (line.trim() === '---') break;
    const m = /^(\w+):\s*(.+)$/.exec(line.trim());
    if (!m) continue;
    const key = HEADER_KEYS[m[1]];
    if (key && key !== 'text' && key !== 'scope') (item as Record<string, string>)[key] = m[2].trim();
  }
  if (item.kind === 'financial_snapshot') item.scope = 'public';
  return item;
}

function splitBlocks(text: string): { preamble: string; blocks: string[] } {
  const lines = text.split('\n');
  const starts: number[] = [];
  lines.forEach((l, i) => {
    if (/^\s*cbrain_record:/.test(l)) {
      // Keep the prose sentence that sits right above the header with its own record.
      const prev = lines[i - 1];
      starts.push(prev !== undefined && /^\s*(Analyst |Public financial snapshot)/.test(prev) ? i - 1 : i);
    }
  });
  if (starts.length === 0) return { preamble: text, blocks: [] };
  const blocks = starts.map((s, k) => lines.slice(s, starts[k + 1] ?? lines.length).join('\n').trim());
  return { preamble: lines.slice(0, starts[0]).join('\n').trim(), blocks };
}

export function parseRecall(text: string, opts: { ticker?: string; companyName?: string }): RecallResult {
  const raw = (text ?? '').trim();
  if (!raw || /^no matching memories/i.test(raw)) return EMPTY;
  if (/^error\b/i.test(raw)) return EMPTY_ERR.test(raw) ? EMPTY : OFFLINE;
  if (/still indexing/i.test(raw)) return { state: 'indexing', items: [] };

  const clean = sanitize(raw);
  const { preamble, blocks } = splitBlocks(clean);

  if (blocks.length === 0) {
    const body = clean.split('\n').filter((l) => !SUMMARY.test(l)).join('\n').trim();
    return body ? { state: 'ok', items: [{ text: body, scope: 'firm' }] } : EMPTY;
  }

  const items: MemoryItem[] = [];
  const pre = preamble.split('\n').filter((l) => !SUMMARY.test(l)).join('\n').trim();
  if (pre) items.push({ text: pre, scope: 'firm' });
  items.push(...blocks.map(parseBlock));

  let kept = items;
  if (opts.ticker) {
    const t = opts.ticker.toUpperCase();
    const name = opts.companyName?.toLowerCase();
    kept = items.filter((it) =>
      it.ticker ? it.ticker.toUpperCase() === t
        : it.text.toUpperCase().includes(t) || (!!name && it.text.toLowerCase().includes(name)));
  }
  return kept.length ? { state: 'ok', items: kept } : EMPTY;
}

export function classifyRecallError(err: unknown): RecallResult {
  if (err instanceof CogneeToolError && EMPTY_ERR.test(err.detail)) return EMPTY;
  return OFFLINE;
}
