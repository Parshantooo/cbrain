import { assertSameOrigin, requireUserFromRequest } from '@/lib/auth';
import { getDb, insertFlag, listFlags, setFlagStatus } from '@/lib/db';
import { HttpError, toErrorResponse } from '@/lib/http';
import { FlagBody, createFlag, publicFlag } from '@/lib/flags';
import { memory } from '@/lib/harness/memory';
import { normalizeTicker } from '@/lib/tickers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUserFromRequest(req);
    const body = FlagBody.parse(await req.json());
    const db = getDb();
    const { row } = createFlag(user, body, {
      insert: (n) => insertFlag(db, n),
      setStatus: (id, s, e) => setFlagStatus(db, id, s, e),
      remember: (u, r) => memory.rememberRecord(u, r),
    });
    console.info('[flags] saved', row.id, row.ticker, 'indexing');
    return Response.json(publicFlag(row), { status: 202 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function GET(req: Request) {
  try {
    const user = await requireUserFromRequest(req);
    const ticker = normalizeTicker(new URL(req.url).searchParams.get('ticker') ?? '');
    if (!ticker) throw new HttpError(400, 'Invalid ticker.');
    return Response.json(listFlags(getDb(), user.firm.id, ticker).map(publicFlag));
  } catch (err) {
    return toErrorResponse(err);
  }
}
