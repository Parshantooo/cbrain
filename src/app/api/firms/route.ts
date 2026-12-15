import { getDb, listFirms } from '@/lib/db';
import { toErrorResponse } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return Response.json(listFirms(getDb()));
  } catch (err) {
    return toErrorResponse(err);
  }
}
