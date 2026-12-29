import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { closeDb, getDb } from './index.js';

async function runMigrations() {
  const db = getDb();
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Drizzle migratsiyalari muvaffaqiyatli bajarildi.');
}

runMigrations()
  .catch((error) => {
    console.error('Migratsiya xatosi:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
