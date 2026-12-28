import { desc, inArray } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { SEED_USER_ID, transactions, type Transaction } from '../db/schema.js';

export interface CreateTransactionInput {
  telegramUserId: number;
  title: string;
  amount: number;
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const db = getDb();
  const [created] = await db
    .insert(transactions)
    .values({
      telegramUserId: input.telegramUserId,
      title: input.title,
      amount: input.amount.toFixed(2),
    })
    .returning();

  if (!created) {
    throw new Error("Xarajat bazaga saqlanmadi.");
  }

  return created;
}

export async function listRecentTransactions(
  telegramUserId: number,
  limit = 20,
): Promise<Transaction[]> {
  const db = getDb();
  return db
    .select()
    .from(transactions)
    .where(inArray(transactions.telegramUserId, [telegramUserId, SEED_USER_ID]))
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(limit);
}
