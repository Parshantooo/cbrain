import bcrypt from 'bcryptjs';
import type { DB } from './db';

// The demo password comes from the environment (DEMO_PASSWORD), not from code (Snyk Code finding).
function demoPassword(explicit?: string): string {
  const pw = explicit ?? process.env.DEMO_PASSWORD;
  if (!pw || pw.length < 8) throw new Error('Set DEMO_PASSWORD (8 or more characters) before seeding.');
  return pw;
}

export const DEMO_FIRMS = [
  { slug: 'jane_street', name: 'Jane Street' },
  { slug: 'rbc_capital_markets', name: 'RBC Capital Markets' },
] as const;

export const DEMO_USERS = [
  { username: 'alice', displayName: 'Alice Chen', firm: 'jane_street' },
  { username: 'bob', displayName: 'Bob Patel', firm: 'jane_street' },
  { username: 'carol', displayName: 'Carol Nguyen', firm: 'rbc_capital_markets' },
  { username: 'dave', displayName: 'Dave Okafor', firm: 'rbc_capital_markets' },
] as const;

export async function seedDemoData(db: DB, opts: { rounds?: number; password?: string } = {}): Promise<void> {
  const rounds = opts.rounds ?? 12;
  const password = demoPassword(opts.password);
  const insFirm = db.prepare('INSERT OR IGNORE INTO firms (slug, name, cognee_dataset) VALUES (?, ?, ?)');
  for (const f of DEMO_FIRMS) insFirm.run(f.slug, f.name, `firm_${f.slug}`);

  const exists = db.prepare(`SELECT 1 FROM users u JOIN firms f ON f.id = u.firm_id WHERE f.slug = ? AND u.username = ?`);
  const insUser = db.prepare(
    `INSERT OR IGNORE INTO users (firm_id, username, display_name, password_hash)
     SELECT id, ?, ?, ? FROM firms WHERE slug = ?`,
  );
  for (const u of DEMO_USERS) {
    const username = u.username.toLowerCase();
    if (exists.get(u.firm, username)) continue;
    const hash = await bcrypt.hash(password, rounds);
    insUser.run(username, u.displayName, hash, u.firm);
  }
}

// Synchronous variant for serverless cold starts (Vercel): the database in /tmp starts empty.
export function seedDemoDataSync(db: DB, password: string, rounds = 10): void {
  const insFirm = db.prepare('INSERT OR IGNORE INTO firms (slug, name, cognee_dataset) VALUES (?, ?, ?)');
  for (const f of DEMO_FIRMS) insFirm.run(f.slug, f.name, `firm_${f.slug}`);
  const exists = db.prepare(`SELECT 1 FROM users u JOIN firms f ON f.id = u.firm_id WHERE f.slug = ? AND u.username = ?`);
  const insUser = db.prepare(`INSERT OR IGNORE INTO users (firm_id, username, display_name, password_hash) SELECT id, ?, ?, ? FROM firms WHERE slug = ?`);
  for (const u of DEMO_USERS) {
    if (exists.get(u.firm, u.username)) continue;
    insUser.run(u.username, u.displayName, bcrypt.hashSync(password, rounds), u.firm);
  }
}
