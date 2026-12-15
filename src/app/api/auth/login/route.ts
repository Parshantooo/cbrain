import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb, findLoginUser, getAnalystById } from '@/lib/db';
import { assertSameOrigin, verifyPassword, DUMMY_HASH, createSessionToken, cookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { createRateLimiter } from '@/lib/rate-limit';
import { toErrorResponse } from '@/lib/http';

export const runtime = 'nodejs';

const LoginBody = z.strictObject({
  firmSlug: z.string().min(1).max(100),
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(100),
});

const FAIL = 'Firm, username or password is incorrect.';
const g = globalThis as unknown as { __loginLimiter?: ReturnType<typeof createRateLimiter> };
const limiter = (g.__loginLimiter ??= createRateLimiter({ limit: 5, windowMs: 60_000 }));

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = LoginBody.parse(await req.json());
    const username = body.username.trim().toLowerCase();
    const firmSlug = body.firmSlug.trim();
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
    if (!limiter.hit(`${firmSlug}:${username}:${ip}`)) {
      return NextResponse.json({ error: 'Too many attempts. Try again in a minute.' }, { status: 429 });
    }

    const db = getDb();
    const found = findLoginUser(db, firmSlug, username);
    if (!found) {
      await verifyPassword(body.password, DUMMY_HASH);
      return NextResponse.json({ error: FAIL }, { status: 401 });
    }
    if (!(await verifyPassword(body.password, found.passwordHash))) {
      return NextResponse.json({ error: FAIL }, { status: 401 });
    }
    const user = getAnalystById(db, found.id);
    if (!user) return NextResponse.json({ error: FAIL }, { status: 401 });

    const res = NextResponse.json({
      user: { username: user.username, displayName: user.displayName, firm: { slug: user.firm.slug, name: user.firm.name } },
    });
    res.cookies.set(SESSION_COOKIE, await createSessionToken(user), cookieOptions(req));
    return res;
  } catch (err) {
    return toErrorResponse(err);
  }
}
