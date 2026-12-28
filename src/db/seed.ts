import { eq } from 'drizzle-orm';
import { closeDb, getDb } from './index.js';
import { SEED_USER_ID, transactions } from './schema.js';

const SAMPLE_TRANSACTIONS = [
  { telegramUserId: SEED_USER_ID, title: 'tushlik osh', amount: '35000.00' },
  { telegramUserId: SEED_USER_ID, title: "metro yo'lkira", amount: '3000.00' },
  { telegramUserId: SEED_USER_ID, title: 'daftar va ruchka', amount: '14000.00' },
  { telegramUserId: SEED_USER_ID, title: 'fastfud lavash', amount: '32000.00' },
];

async function seed() {
  const db = getDb();

  const existing = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.telegramUserId, SEED_USER_ID));

  if (existing.length >= SAMPLE_TRANSACTIONS.length) {
    console.log(`Seed allaqachon mavjud (${existing.length} ta namuna yozuv).`);
    return;
  }

  if (existing.length > 0) {
    await db.delete(transactions).where(eq(transactions.telegramUserId, SEED_USER_ID));
  }

  const inserted = await db.insert(transactions).values(SAMPLE_TRANSACTIONS).returning();
  console.log(`${inserted.length} ta namuna seed yozuvi qo'shildi.`);
}

seed()
  .catch((error) => {
    console.error('Seed xatosi:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
