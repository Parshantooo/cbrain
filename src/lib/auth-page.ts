import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { readSession, SESSION_COOKIE } from './auth';
import type { Analyst } from './harness/types';

export async function requireUserForPage(): Promise<Analyst> {
  const store = await cookies();
  const user = await readSession(store.get(SESSION_COOKIE)?.value);
  if (!user) redirect('/login');
  return user;
}
