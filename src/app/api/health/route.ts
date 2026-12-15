import { requireUserFromRequest } from '@/lib/auth';
import { toErrorResponse } from '@/lib/http';
import { healthChecker } from '@/lib/health';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Plan deviation: auth required, because the report shows tool names and error details.
export async function GET(req: Request) {
  try {
    await requireUserFromRequest(req);
    return Response.json(await healthChecker().check(), { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    return toErrorResponse(err);
  }
}
