import { eq, isNull } from 'drizzle-orm';
import {
  DEFAULT_CATEGORIES,
  detectCategoryFromList,
} from '../services/categories.js';
import { closeDb, getDb } from './index.js';
import { SEED_USER_ID, categories, transactions, users } from './schema.js';

const SAMPLE_TRANSACTIONS = [
  { telegramUserId: SEED_USER_ID, title: 'tushlik osh', amount: '35000.00' },
  { telegramUserId: SEED_USER_ID, title: "metro yo'lkira", amount: '3000.00' },
  { telegramUserId: SEED_USER_ID, title: 'daftar va ruchka', amount: '14000.00' },
  { telegramUserId: SEED_USER_ID, title: 'fastfud lavash', amount: '32000.00' },
];

async function seed() {
  const db = getDb();

  // 1. Seed system user for sample data
  await db
    .insert(users)
    .values({
      telegramUserId: SEED_USER_ID,
      firstName: 'Namuna',
      role: 'user',
    })
    .onConflictDoNothing({ target: users.telegramUserId });

  // 2. Upsert default categories & keywords
  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values({
        slug: cat.slug,
        name: cat.name,
        emoji: cat.emoji,
        color: cat.color,
        keywords: cat.keywords,
        sortOrder: cat.sortOrder,
        isSystem: true,
      })
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          name: cat.name,
          emoji: cat.emoji,
          color: cat.color,
          keywords: cat.keywords,
          sortOrder: cat.sortOrder,
        },
      });
  }

  const allCategories = await db.select().from(categories);
  console.log(`${allCategories.length} ta kategoriya bazada tayyor.`);

  // 3. Ensure sample S1 transactions exist
  const existing = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.telegramUserId, SEED_USER_ID));

  if (existing.length < SAMPLE_TRANSACTIONS.length) {
    if (existing.length > 0) {
      await db.delete(transactions).where(eq(transactions.telegramUserId, SEED_USER_ID));
    }

    const toInsert = SAMPLE_TRANSACTIONS.map((sample) => {
      const matched = detectCategoryFromList(sample.title, allCategories);
      return {
        ...sample,
        type: 'expense' as const,
        categoryId: matched?.id ?? null,
      };
    });

    const inserted = await db.insert(transactions).values(toInsert).returning();
    console.log(`${inserted.length} ta namuna seed yozuvi qo'shildi.`);
  } else {
    console.log(`Namuna xarajatlar allaqachon mavjud (${existing.length} ta).`);
  }

  // 4. Backfill category_id for any existing S1 transactions missing a category
  const uncategorized = await db
    .select({ id: transactions.id, title: transactions.title })
    .from(transactions)
    .where(isNull(transactions.categoryId));

  let backfilled = 0;
  for (const row of uncategorized) {
    const matched = detectCategoryFromList(row.title, allCategories);
    if (matched) {
      await db
        .update(transactions)
        .set({ categoryId: matched.id })
        .where(eq(transactions.id, row.id));
      backfilled += 1;
    }
  }

  if (backfilled > 0) {
    console.log(`${backfilled} ta eski yozuvga avtomatik kategoriya biriktirildi.`);
  }
}

seed()
  .catch((error) => {
    console.error('Seed xatosi:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
