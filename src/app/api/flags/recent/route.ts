import { requireUserFromRequest } from '@/lib/auth';
import { getDb, recentFlags } from '@/lib/db';
import { toErrorResponse } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const user = await requireUserFromRequest(req);
    return Response.json(recentFlags(getDb(), user.firm.id));
  } catch (err) {
    return toErrorResponse(err);
  }
}
