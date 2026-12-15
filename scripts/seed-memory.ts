// npm run seed:memory [-- --force]   Loads data/notes/<firm>/*.md into the firm dataset and
// data/financials/*.md into public_financials. Run `npm run seed:db` first.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDb, findLoginUser, insertFlag } from '../src/lib/db';
import { memory, datasetFor, type ScriptDataset } from '../src/lib/harness/memory';
import { ASPECTS, STANCES, type Aspect, type Stance } from '../src/lib/harness/types';

const force = process.argv.includes('--force');
const ROOT = path.join(process.cwd(), 'data');

function headers(text: string): { head: Record<string, string>; body: string } {
  const [top, ...rest] = text.split('\n---\n');
  const head: Record<string, string> = {};
  for (const line of top.split('\n')) {
    const m = /^(\w+):\s*(.+)$/.exec(line.trim());
    if (m) head[m[1]] = m[2].trim();
  }
  return { head, body: rest.join('\n---\n').trim() };
}

function listMd(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => path.join(dir, f));
}

type Job = { file: string; target: ScriptDataset; nodeSet: string[]; after?: () => void };

async function main() {
  const db = getDb();
  const jobs: Job[] = [];

  for (const firmDir of fs.existsSync(path.join(ROOT, 'notes')) ? fs.readdirSync(path.join(ROOT, 'notes')).sort() : []) {
    for (const file of listMd(path.join(ROOT, 'notes', firmDir))) {
      const { head, body } = headers(fs.readFileSync(file, 'utf8'));
      const user = findLoginUser(db, firmDir, (head.analyst ?? '').toLowerCase());
      if (!user) throw new Error(`${file}: analyst ${head.analyst} not found in ${firmDir}. Run npm run seed:db first.`);
      const firmId = (db.prepare('SELECT id FROM firms WHERE slug = ?').get(firmDir) as { id: number }).id;
      if (!ASPECTS.includes(head.aspect as Aspect) || !STANCES.includes(head.stance as Stance)) throw new Error(`${file}: bad aspect or stance`);
      jobs.push({
        file,
        target: { firmSlug: firmDir },
        nodeSet: [`firm:${firmDir}`, `analyst:${head.analyst}`, `ticker:${head.ticker}`, `aspect:${head.aspect}`, `stance:${head.stance}`, 'kind:note'],
        after: () => {
          db.prepare('DELETE FROM flags WHERE id = ? AND firm_id = ?').run(head.record_id, firmId);
          insertFlag(db, {
            id: head.record_id, firmId, userId: user.id, ticker: head.ticker, companyName: head.company,
            aspect: head.aspect as Aspect, stance: head.stance as Stance, excerpt: body.slice(0, 2000),
            dataset: datasetFor({ firmSlug: firmDir }), kind: 'note', status: 'stored',
            createdAt: /^\d{4}-\d{2}-\d{2}$/.test(head.date) ? `${head.date}T00:00:00Z` : head.date,
          });
        },
      });
    }
  }
  for (const file of listMd(path.join(ROOT, 'financials'))) {
    const { head } = headers(fs.readFileSync(file, 'utf8'));
    jobs.push({ file, target: 'public_financials', nodeSet: [`ticker:${head.ticker}`, 'kind:financial_snapshot'] });
  }

  const seen = db.prepare('SELECT sha256 FROM seed_log WHERE path = ?');
  const log = db.prepare('INSERT OR REPLACE INTO seed_log (path, dataset, sha256, stored_at) VALUES (?, ?, ?, ?)');
  for (const job of jobs) {
    const rel = path.relative(process.cwd(), job.file);
    const text = fs.readFileSync(job.file, 'utf8');
    const sha = crypto.createHash('sha256').update(text).digest('hex');
    const dataset = datasetFor(job.target);
    const prev = seen.get(rel) as { sha256: string } | undefined;
    if (!force && prev?.sha256 === sha) { console.log(`${rel} → ${dataset} skipped`); continue; }
    const t0 = Date.now();
    await memory.rememberText(job.target, text, job.nodeSet);
    job.after?.();
    log.run(rel, dataset, sha, new Date().toISOString());
    console.log(`${rel} → ${dataset} stored (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('seed-memory failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
