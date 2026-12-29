import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  categories,
  transactions,
  type Category,
  type Transaction,
  type TransactionType,
} from '../db/schema.js';
import { ensureCurrentBudgetPeriod, type PeriodRolloverInfo } from './budget.js';
import { detectCategory, getCategoryById } from './categories.js';
import { ensureUser, type TelegramProfile } from './users.js';

export interface TransactionWithCategory extends Transaction {
  category: Category | null;
  rollover?: PeriodRolloverInfo | null;
}

export interface CreateTransactionInput {
  telegramUserId: number;
  username?: string | null;
  firstName?: string | null;
  title: string;
  amount: number;
  type?: TransactionType;
  categoryId?: number | null;
  budgetPeriodId?: number | null;
  savingsGoalId?: number | null;
  note?: string | null;
}

export function assertValidTelegramUserId(telegramUserId: number): void {
  if (!Number.isSafeInteger(telegramUserId) || telegramUserId <= 0) {
    throw new Error("Noto'g'ri foydalanuvchi identifikatori.");
  }
}

export async function createTransaction(
  input: CreateTransactionInput,
): Promise<TransactionWithCategory> {
  assertValidTelegramUserId(input.telegramUserId);

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("Summa 0 dan katta bo'lishi kerak.");
  }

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

  let targetPeriodId = input.budgetPeriodId ?? null;
  let rollover: PeriodRolloverInfo | null = null;

  if (targetPeriodId === null) {
    const ensured = await ensureCurrentBudgetPeriod(input.telegramUserId);
    targetPeriodId = ensured.activePeriod.id;
    rollover = ensured.rollover;
  }

  const db = getDb();
  const [created] = await db
    .insert(transactions)
    .values({
      telegramUserId: input.telegramUserId,
      type: txType,
      categoryId: resolvedCategory?.id ?? null,
      budgetPeriodId: targetPeriodId,
      savingsGoalId: input.savingsGoalId ?? null,
      title: input.title,
      amount: input.amount.toFixed(2),
      note: input.note ?? null,
    })
    .returning();

  if (!created) {
    throw new Error('Yozuv bazaga saqlanmadi.');
  }

  return {
    ...created,
    category: resolvedCategory,
    rollover,
  };
}

export async function getTransactionByIdForUser(
  id: number,
  telegramUserId: number,
): Promise<TransactionWithCategory | null> {
  assertValidTelegramUserId(telegramUserId);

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
  assertValidTelegramUserId(telegramUserId);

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
  assertValidTelegramUserId(telegramUserId);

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
  assertValidTelegramUserId(telegramUserId);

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
  assertValidTelegramUserId(telegramUserId);

  const db = getDb();
  const rows = await db
    .select({
      tx: transactions,
      category: categories,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(eq(transactions.telegramUserId, telegramUserId))
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(limit);

  return rows.map((row) => ({
    ...row.tx,
    category: row.category,
  }));
}
