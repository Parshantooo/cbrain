import { z } from 'zod';
import { ASPECTS, STANCES, type Analyst } from './harness/types';
import { companyName, normalizeTicker } from './tickers';
import type { FlagRow, NewFlag } from './db';

export const EXCERPT_MAX = 2000;
export const COMMENT_MAX = 1000;

export const tickerField = z
  .string()
  .max(20)
  .transform((t, ctx) => {
    const n = normalizeTicker(t);
    if (!n) {
      ctx.addIssue({ code: 'custom', message: 'Invalid ticker.' });
      return z.NEVER;
    }
    return n;
  });

// Strict: the client cannot send firmId, dataset, userId or status.
export const FlagBody = z.strictObject({
  ticker: tickerField,
  aspect: z.enum(ASPECTS),
  stance: z.enum(STANCES),
  comment: z.string().trim().max(COMMENT_MAX).optional(),
  excerpt: z.string().min(1).max(EXCERPT_MAX),
});
export type FlagInput = z.infer<typeof FlagBody>;

// API responses leave out the internal Cognee dataset name. The browser has no use for it.
export function publicFlag<T extends { dataset: string }>(row: T): Omit<T, 'dataset'> {
  const { dataset: _dataset, ...rest } = row;
  void _dataset;
  return rest;
}

export function toExcerpt(text: string): string {
  return text.length > EXCERPT_MAX ? text.slice(0, EXCERPT_MAX) : text;
}

export type FlagDeps = {
  insert(n: NewFlag): FlagRow;
  setStatus(id: string, s: 'stored' | 'failed', e?: string): void;
  remember(u: Analyst, r: FlagRow): Promise<void>;
};

const errorText = (err: unknown) =>
  (err instanceof Error ? err.message : String(err))
    .replace(/firm_[a-z0-9_]+|public_financials|cbrain_dev|smoke_test/g, '[dataset]')
    .slice(0, 500);

// Firm, user and dataset come from the session user only (FR-AUTH-4, FR-MEM-2).
export function createFlag(user: Analyst, body: FlagInput, deps: FlagDeps): { row: FlagRow; done: Promise<void> } {
  const row = deps.insert({
    firmId: user.firm.id,
    userId: user.id,
    ticker: body.ticker,
    companyName: companyName(body.ticker),
    aspect: body.aspect,
    stance: body.stance,
    comment: body.comment || undefined,
    excerpt: toExcerpt(body.excerpt),
    dataset: user.firm.dataset,
    kind: 'flag',
    status: 'indexing',
  });
  // D2: remember runs in the background (it took 126 s in the Task 2.4 probe).
  const done = deps
    .remember(user, row)
    .then(() => deps.setStatus(row.id, 'stored'))
    .catch((err) => deps.setStatus(row.id, 'failed', errorText(err)));
  return { row, done };
}
