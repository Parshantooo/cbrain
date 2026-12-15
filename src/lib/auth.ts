import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { env } from './env';
import { getDb, getAnalystById, type DB } from './db';
import { HttpError } from './http';
import type { Analyst } from './harness/types';

export const SESSION_COOKIE = 'cbrain_session';
const ISSUER = 'cbrain';
const SESSION_SECONDS = 28_800;

export function hashPassword(pw: string, rounds = 12): Promise<string> {
  return bcrypt.hash(pw, rounds);
}

export function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

// Hash of a random string. Used when the user does not exist, so the timing matches a real check.
export const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), 12);

// The origin the browser used. Behind a tunnel or proxy, req.url is the local http URL, so the
// public origin comes from X-Forwarded-Proto / X-Forwarded-Host (a cross-site page cannot set
// those headers on a browser request without a CORS preflight, which we never allow).
export function publicOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim();
  const host = req.headers.get('x-forwarded-host')?.split(',')[0].trim();
  if (!proto && !host) return url.origin;
  return `${proto || url.protocol.replace(':', '')}://${host || url.host}`;
}

export function cookieOptions(req: Request) {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    secure: publicOrigin(req).startsWith('https:'),
    path: '/' as const,
    maxAge: SESSION_SECONDS,
  };
}

const key = () => new TextEncoder().encode(env().SESSION_SECRET);

export async function createSessionToken(a: Analyst, opts: { expiresInSec?: number } = {}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ usr: a.username, firm: a.firm.slug })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(a.id))
    .setIssuer(ISSUER)
    .setIssuedAt(now)
    .setExpirationTime(now + (opts.expiresInSec ?? SESSION_SECONDS))
    .sign(key());
}

export async function readSession(token: string | undefined, db: DB = getDb()): Promise<Analyst | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { issuer: ISSUER, algorithms: ['HS256'] });
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) return null;
    const a = getAnalystById(db, id);
    if (!a || a.username !== payload.usr || a.firm.slug !== payload.firm) return null;
    return a;
  } catch {
    return null;
  }
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export function sessionUserFromRequest(req: Request, db: DB = getDb()): Promise<Analyst | null> {
  return readSession(readCookie(req.headers.get('cookie'), SESSION_COOKIE), db);
}

export async function requireUserFromRequest(req: Request, db: DB = getDb()): Promise<Analyst> {
  const user = await sessionUserFromRequest(req, db);
  if (!user) throw new HttpError(401, 'Not signed in.');
  return user;
}

export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get('origin');
  if (!origin) throw new HttpError(403, 'Forbidden.');
  if (origin === new URL(req.url).origin || origin === publicOrigin(req)) return;
  // Proxies differ in which forwarded headers they send. The Host the request arrived on cannot be
  // set by a cross-site page, so an Origin whose host equals it is same-origin.
  let originHost: string;
  try { originHost = new URL(origin).host; } catch { throw new HttpError(403, 'Forbidden.'); }
  const arrivedOn = req.headers.get('x-forwarded-host')?.split(',')[0].trim() || req.headers.get('host') || new URL(req.url).host;
  if (originHost !== arrivedOn) throw new HttpError(403, 'Forbidden.');
}
