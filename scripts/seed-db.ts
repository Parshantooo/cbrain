import { getDb } from '../src/lib/db';
import { seedDemoData } from '../src/lib/seed';

async function main() {
  await seedDemoData(getDb());
  console.log('seeded 2 firms, 4 users');
}

main().catch((err) => {
  console.error('seed-db failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
