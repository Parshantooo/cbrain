import { requireUserFromRequest } from '@/lib/auth';
import { HttpError, toErrorResponse } from '@/lib/http';
import { normalizeTicker } from '@/lib/tickers';
import { getDeskData } from '@/lib/desk-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, ctx: { params: Promise<{ ticker: string }> }) {
  try {
    await requireUserFromRequest(req);
    const ticker = normalizeTicker((await ctx.params).ticker);
    if (!ticker) throw new HttpError(400, 'Invalid ticker.');
    return Response.json(await getDeskData(ticker));
  } catch (err) {
    return toErrorResponse(err);
  }
}
