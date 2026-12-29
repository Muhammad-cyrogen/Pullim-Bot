import { and, desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  SEED_USER_ID,
  categories,
  transactions,
  type Category,
  type Transaction,
  type TransactionType,
} from '../db/schema.js';
import { detectCategory, getCategoryById } from './categories.js';
import { ensureUser, type TelegramProfile } from './users.js';

export interface TransactionWithCategory extends Transaction {
  category: Category | null;
}

export interface CreateTransactionInput {
  telegramUserId: number;
  username?: string | null;
  firstName?: string | null;
  title: string;
  amount: number;
  type?: TransactionType;
  categoryId?: number | null;
  note?: string | null;
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<TransactionWithCategory> {
  const profile: TelegramProfile = {
    telegramUserId: input.telegramUserId,
    username: input.username,
    firstName: input.firstName,
  };
  await ensureUser(profile);

  const txType: TransactionType = input.type ?? 'expense';
  let resolvedCategory: Category | null = null;

  if (input.categoryId !== undefined && input.categoryId !== null) {
    resolvedCategory = (await getCategoryById(input.categoryId)) ?? null;
  } else if (txType === 'expense') {
    resolvedCategory = (await detectCategory(input.title)) ?? null;
  }

  const db = getDb();
  const [created] = await db
    .insert(transactions)
    .values({
      telegramUserId: input.telegramUserId,
      type: txType,
      categoryId: resolvedCategory?.id ?? null,
      title: input.title,
      amount: input.amount.toFixed(2),
      note: input.note ?? null,
    })
    .returning();

  if (!created) {
    throw new Error('Xarajat bazaga saqlanmadi.');
  }

  return {
    ...created,
    category: resolvedCategory,
  };
}

export async function getTransactionByIdForUser(
  id: number,
  telegramUserId: number,
): Promise<TransactionWithCategory | null> {
  const db = getDb();
  const [row] = await db
    .select({
      tx: transactions,
      category: categories,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(eq(transactions.id, id), eq(transactions.telegramUserId, telegramUserId)))
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    ...row.tx,
    category: row.category,
  };
}

export async function updateTransactionCategory(
  id: number,
  telegramUserId: number,
  categoryId: number,
): Promise<TransactionWithCategory | null> {
  const category = await getCategoryById(categoryId);
  if (!category) {
    return null;
  }

  const db = getDb();
  const [updated] = await db
    .update(transactions)
    .set({
      categoryId: category.id,
      updatedAt: new Date(),
    })
    .where(and(eq(transactions.id, id), eq(transactions.telegramUserId, telegramUserId)))
    .returning();

  if (!updated) {
    return null;
  }

  return {
    ...updated,
    category,
  };
}

export async function updateTransactionDetails(
  id: number,
  telegramUserId: number,
  patch: { title: string; amount: number },
): Promise<TransactionWithCategory | null> {
  const db = getDb();
  const [updated] = await db
    .update(transactions)
    .set({
      title: patch.title,
      amount: patch.amount.toFixed(2),
      updatedAt: new Date(),
    })
    .where(and(eq(transactions.id, id), eq(transactions.telegramUserId, telegramUserId)))
    .returning();

  if (!updated) {
    return null;
  }

  const category = updated.categoryId ? ((await getCategoryById(updated.categoryId)) ?? null) : null;
  return {
    ...updated,
    category,
  };
}

export async function deleteTransaction(
  id: number,
  telegramUserId: number,
): Promise<Transaction | null> {
  const db = getDb();
  const [deleted] = await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.telegramUserId, telegramUserId)))
    .returning();

  return deleted ?? null;
}

export async function listRecentTransactions(
  telegramUserId: number,
  limit = 20,
): Promise<TransactionWithCategory[]> {
  const db = getDb();
  const rows = await db
    .select({
      tx: transactions,
      category: categories,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(inArray(transactions.telegramUserId, [telegramUserId, SEED_USER_ID]))
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(limit);

  return rows.map((row) => ({
    ...row.tx,
    category: row.category,
  }));
}
