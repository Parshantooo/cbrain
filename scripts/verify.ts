// npm run verify   AT-2, AT-4 and AT-6 at the memory level (PRD 15). Exits 1 on any failure.
import { getDb, getAnalystById } from '../src/lib/db';
import { memory } from '../src/lib/harness/memory';
import type { Analyst } from '../src/lib/harness/types';

function userNamed(username: string): Analyst {
  const db = getDb();
  const row = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as { id: number } | undefined;
  if (!row) throw new Error(`User ${username} not found. Run npm run seed:db first.`);
  return getAnalystById(db, row.id)!;
}

async function main() {
  const bob = userNamed('bob');
  const carol = userNamed('carol');
  let failed = false;
  const check = (id: string, ok: boolean, detail: string) => {
    console.log(`${id} ${ok ? 'PASS' : 'FAIL'}  ${detail}`);
    if (!ok) failed = true;
  };
  const has = (s: string, any: string[]) => any.some((x) => s.includes(x));

  const at2 = JSON.stringify(await memory.recallFirmMemory(bob, 'Apple AAPL services and financials'));
  check('AT-2', has(at2, ['seed-js-bob-aapl-001', 'Bob Patel']) && has(at2, ['Public financial snapshot', 'financial_snapshot']),
    'bob: Jane Street note and a public financial snapshot');

  const at4 = JSON.stringify(await memory.recallFirmMemory(bob, 'desk view on Apple services'));
  check('AT-4', has(at4, ['seed-js-bob-aapl-001', 'Bob Patel']), "bob: recall names Bob's services note");

  const at6 = JSON.stringify(await memory.recallFirmMemory(carol, 'desk view on Apple services'));
  const leaked = ['Jane Street', 'Bob Patel', 'Alice Chen', 'seed-js-'].filter((x) => at6.includes(x));
  check('AT-6', leaked.length === 0, leaked.length ? `carol saw: ${leaked.join(', ')}` : 'carol: no Jane Street content');

  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error('verify failed:', err instanceof Error ? err.message : String(err)); process.exit(1); });
