import bcrypt from 'bcryptjs';
import type { DB } from './db';

export const DEMO_PASSWORD = 'cbrain-demo';   // sample data only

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

export async function seedDemoData(db: DB, opts: { rounds?: number } = {}): Promise<void> {
  const rounds = opts.rounds ?? 12;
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
    const hash = await bcrypt.hash(DEMO_PASSWORD, rounds);
    insUser.run(username, u.displayName, hash, u.firm);
  }
}
