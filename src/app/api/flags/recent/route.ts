import { requireUserFromRequest } from '@/lib/auth';
import { getDb, recentFlags } from '@/lib/db';
import { toErrorResponse } from '@/lib/http';
import { publicFlag } from '@/lib/flags';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const user = await requireUserFromRequest(req);
    return Response.json(recentFlags(getDb(), user.firm.id).map(publicFlag));
  } catch (err) {
    return toErrorResponse(err);
  }
}
