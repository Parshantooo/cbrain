// npm run recall -- --firm <slug> "<question>"   Prints the sanitized RecallResult for the first analyst of the firm.
import { getDb, getAnalystById } from '../src/lib/db';
import { memory } from '../src/lib/harness/memory';

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--firm');
  const firm = i >= 0 ? args[i + 1] : undefined;
  const question = args.filter((_, k) => k !== i && k !== i + 1).join(' ').trim();
  if (!firm || question.length < 3) {
    console.error('Usage: npm run recall -- --firm <jane_street|rbc_capital_markets> "<question>"');
    process.exit(2);
  }
  const db = getDb();
  const row = db.prepare(`SELECT u.id FROM users u JOIN firms f ON f.id = u.firm_id WHERE f.slug = ? ORDER BY u.id LIMIT 1`).get(firm) as { id: number } | undefined;
  if (!row) { console.error(`Unknown firm: ${firm}. Run npm run seed:db first.`); process.exit(2); }
  const user = getAnalystById(db, row.id)!;
  const result = await memory.recallFirmMemory(user, question);
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((err) => { console.error('recall failed:', err instanceof Error ? err.message : String(err)); process.exit(1); });
