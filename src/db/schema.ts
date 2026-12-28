import { bigint, index, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const SEED_USER_ID = 0;

export const transactions = pgTable(
  'transactions',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    telegramUserId: bigint('telegram_user_id', { mode: 'number' }).notNull(),
    title: text('title').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('transactions_user_created_idx').on(table.telegramUserId, table.createdAt)],
).enableRLS();

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
