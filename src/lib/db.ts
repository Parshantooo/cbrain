import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { env } from './env';
import { seedDemoDataSync } from './seed';
import type { Analyst, Aspect, Stance } from './harness/types';

export type DB = Database.Database;

export type FlagKind = 'note' | 'flag' | 'correction';
export type FlagStatus = 'indexing' | 'stored' | 'failed';

export type NewFlag = {
  firmId: number; userId: number; ticker: string; companyName?: string; aspect: Aspect; stance: Stance;
  comment?: string; excerpt: string; dataset: string; kind?: FlagKind; status: 'indexing' | 'stored';
  id?: string; createdAt?: string; correctsRecordId?: string;
};

export type FlagRow = {
  id: string; firmId: number; userId: number; ticker: string; companyName: string | null; aspect: Aspect;
  stance: Stance; comment: string | null; excerpt: string; dataset: string; kind: FlagKind; status: FlagStatus;
  error: string | null; createdAt: string; correctsRecordId: string | null;
};

export type FlagView = FlagRow & { username: string; displayName: string };

const SCHEMA_PATH = path.join(process.cwd(), 'db', 'schema.sql');

export function openDb(file: string): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  if (file !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  return db;
}

const g = globalThis as unknown as { __cbrainDb?: DB };
export function getDb(): DB {
  if (!g.__cbrainDb) {
    const db = openDb(env().DATABASE_PATH);
    // Vercel: /tmp starts empty on each cold start, so seed the demo users from DEMO_PASSWORD.
    if (env().VERCEL && process.env.DEMO_PASSWORD) seedDemoDataSync(db, process.env.DEMO_PASSWORD);
    g.__cbrainDb = db;
  }
  return g.__cbrainDb;
}

export function listFirms(db: DB): { slug: string; name: string }[] {
  return db.prepare('SELECT slug, name FROM firms ORDER BY id').all() as { slug: string; name: string }[];
}

export function findLoginUser(db: DB, firmSlug: string, username: string): { id: number; passwordHash: string } | null {
  const row = db
    .prepare(`SELECT u.id AS id, u.password_hash AS passwordHash FROM users u
              JOIN firms f ON f.id = u.firm_id WHERE f.slug = ? AND u.username = ?`)
    .get(firmSlug, username) as { id: number; passwordHash: string } | undefined;
  return row ?? null;
}

type AnalystRow = { id: number; username: string; displayName: string; firmId: number; slug: string; name: string; dataset: string };
export function getAnalystById(db: DB, id: number): Analyst | null {
  const r = db
    .prepare(`SELECT u.id, u.username, u.display_name AS displayName, f.id AS firmId, f.slug, f.name,
                     f.cognee_dataset AS dataset
              FROM users u JOIN firms f ON f.id = u.firm_id WHERE u.id = ?`)
    .get(id) as AnalystRow | undefined;
  if (!r) return null;
  return { id: r.id, username: r.username, displayName: r.displayName,
    firm: { id: r.firmId, slug: r.slug, name: r.name, dataset: r.dataset } };
}

const FLAG_COLS = `fl.id, fl.firm_id AS firmId, fl.user_id AS userId, fl.ticker, fl.company_name AS companyName,
  fl.aspect, fl.stance, fl.comment, fl.excerpt, fl.cognee_dataset AS dataset, fl.kind, fl.status, fl.error,
  fl.created_at AS createdAt, fl.corrects_record_id AS correctsRecordId`;

export function insertFlag(db: DB, n: NewFlag): FlagRow {
  const id = n.id ?? crypto.randomUUID();
  db.prepare(
    `INSERT INTO flags (id, firm_id, user_id, ticker, company_name, aspect, stance, comment, excerpt,
       cognee_dataset, kind, status, corrects_record_id, created_at)
     VALUES (@id, @firmId, @userId, @ticker, @companyName, @aspect, @stance, @comment, @excerpt,
       @dataset, @kind, @status, @correctsRecordId, COALESCE(@createdAt, strftime('%Y-%m-%dT%H:%M:%SZ','now')))`,
  ).run({
    id, firmId: n.firmId, userId: n.userId, ticker: n.ticker, companyName: n.companyName ?? null,
    aspect: n.aspect, stance: n.stance, comment: n.comment ?? null, excerpt: n.excerpt, dataset: n.dataset,
    kind: n.kind ?? 'flag', status: n.status, correctsRecordId: n.correctsRecordId ?? null, createdAt: n.createdAt ?? null,
  });
  return db.prepare(`SELECT ${FLAG_COLS} FROM flags fl WHERE fl.id = ?`).get(id) as FlagRow;
}

export function setFlagStatus(db: DB, id: string, status: 'stored' | 'failed', error?: string): void {
  db.prepare('UPDATE flags SET status = ?, error = ? WHERE id = ?').run(status, error ?? null, id);
}

const VIEW_SQL = `SELECT ${FLAG_COLS}, u.username, u.display_name AS displayName
  FROM flags fl JOIN users u ON u.id = fl.user_id`;

export function listFlags(db: DB, firmId: number, ticker: string, limit = 50): FlagView[] {
  return db
    .prepare(`${VIEW_SQL} WHERE fl.firm_id = ? AND fl.ticker = ? ORDER BY fl.created_at DESC, fl.rowid DESC LIMIT ?`)
    .all(firmId, ticker, limit) as FlagView[];
}

export function recentFlags(db: DB, firmId: number, limit = 10): FlagView[] {
  return db
    .prepare(`${VIEW_SQL} WHERE fl.firm_id = ? ORDER BY fl.created_at DESC, fl.rowid DESC LIMIT ?`)
    .all(firmId, limit) as FlagView[];
}

export function getFlag(db: DB, firmId: number, id: string): FlagRow | null {
  const r = db.prepare(`SELECT ${FLAG_COLS} FROM flags fl WHERE fl.firm_id = ? AND fl.id = ?`).get(firmId, id) as FlagRow | undefined;
  return r ?? null;
}
