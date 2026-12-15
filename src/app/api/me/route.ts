import { requireUserFromRequest } from '@/lib/auth';
import { toErrorResponse } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const u = await requireUserFromRequest(req);
    return Response.json({ username: u.username, displayName: u.displayName, firm: { slug: u.firm.slug, name: u.firm.name } });
  } catch (err) {
    return toErrorResponse(err);
  }
}
