import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const SEED_USER_ID = 0;

export type UserRole = 'user' | 'admin';
export type CurrencyCode = 'UZS' | 'USD';
export type BudgetPeriodStatus = 'active' | 'closed';
export type SavingsGoalStatus = 'active' | 'completed' | 'cancelled';
export type TransactionType = 'expense' | 'income' | 'savings_deposit' | 'savings_withdraw';

export const users = pgTable(
  'users',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    telegramUserId: bigint('telegram_user_id', { mode: 'number' }).notNull().unique(),
    username: text('username'),
    firstName: text('first_name'),
    role: text('role').$type<UserRole>().notNull().default('user'),
    currency: text('currency').$type<CurrencyCode>().notNull().default('UZS'),
    monthlyBudget: numeric('monthly_budget', { precision: 14, scale: 2 }).notNull().default('0.00'),
    budgetStartDay: smallint('budget_start_day').notNull().default(1),
    reminderHour: smallint('reminder_hour').default(21),
    reminderEnabled: boolean('reminder_enabled').notNull().default(true),
    lastReminderSentDate: date('last_reminder_sent_date'),
    timezone: text('timezone').notNull().default('Asia/Tashkent'),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('users_reminder_lookup_idx').on(
      table.reminderEnabled,
      table.reminderHour,
      table.lastReminderSentDate,
    ),
    check('users_role_check', sql`${table.role} in ('user', 'admin')`),
    check('users_currency_check', sql`${table.currency} in ('UZS', 'USD')`),
    check('users_budget_start_day_check', sql`${table.budgetStartDay} between 1 and 28`),
    check(
      'users_reminder_hour_check',
      sql`${table.reminderHour} is null or (${table.reminderHour} >= 0 and ${table.reminderHour} <= 23)`,
    ),
  ],
).enableRLS();

export const budgetPeriods = pgTable(
  'budget_periods',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    telegramUserId: bigint('telegram_user_id', { mode: 'number' })
      .notNull()
      .references(() => users.telegramUserId, { onDelete: 'cascade' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    initialBudget: numeric('initial_budget', { precision: 14, scale: 2 }).notNull().default('0.00'),
    status: text('status').$type<BudgetPeriodStatus>().notNull().default('active'),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    rolloverNotifiedAt: timestamp('rollover_notified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('budget_periods_user_status_idx').on(table.telegramUserId, table.status),
    index('budget_periods_user_starts_idx').on(table.telegramUserId, table.startsAt),
    index('budget_periods_status_ends_idx').on(table.status, table.endsAt),
    check('budget_periods_status_check', sql`${table.status} in ('active', 'closed')`),
  ],
).enableRLS();

export const categories = pgTable('categories', {
  id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  emoji: text('emoji').notNull(),
  color: text('color').notNull(),
  keywords: text('keywords')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  sortOrder: smallint('sort_order').notNull().default(0),
  isSystem: boolean('is_system').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}).enableRLS();

export const savingsGoals = pgTable(
  'savings_goals',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    telegramUserId: bigint('telegram_user_id', { mode: 'number' })
      .notNull()
      .references(() => users.telegramUserId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    targetAmount: numeric('target_amount', { precision: 14, scale: 2 }).notNull(),
    savedAmount: numeric('saved_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
    status: text('status').$type<SavingsGoalStatus>().notNull().default('active'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('savings_goals_user_status_idx').on(table.telegramUserId, table.status),
    check('savings_goals_status_check', sql`${table.status} in ('active', 'completed', 'cancelled')`),
    check('savings_goals_target_positive_check', sql`${table.targetAmount} > 0`),
    check('savings_goals_saved_nonnegative_check', sql`${table.savedAmount} >= 0`),
  ],
).enableRLS();

export const transactions = pgTable(
  'transactions',
  {
    id: bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity().primaryKey(),
    telegramUserId: bigint('telegram_user_id', { mode: 'number' })
      .notNull()
      .references(() => users.telegramUserId, { onDelete: 'cascade' }),
    type: text('type').$type<TransactionType>().notNull().default('expense'),
    categoryId: bigint('category_id', { mode: 'number' }).references(() => categories.id, {
      onDelete: 'set null',
    }),
    budgetPeriodId: bigint('budget_period_id', { mode: 'number' }).references(
      () => budgetPeriods.id,
      { onDelete: 'set null' },
    ),
    savingsGoalId: bigint('savings_goal_id', { mode: 'number' }).references(() => savingsGoals.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('transactions_user_created_idx').on(table.telegramUserId, table.createdAt),
    index('transactions_user_type_created_idx').on(
      table.telegramUserId,
      table.type,
      table.createdAt,
    ),
    index('transactions_category_idx').on(table.categoryId),
    index('transactions_period_idx').on(table.budgetPeriodId),
    check(
      'transactions_type_check',
      sql`${table.type} in ('expense', 'income', 'savings_deposit', 'savings_withdraw')`,
    ),
    check('transactions_amount_positive_check', sql`${table.amount} > 0`),
  ],
).enableRLS();

export const userStates = pgTable(
  'user_states',
  {
    telegramUserId: bigint('telegram_user_id', { mode: 'number' }).primaryKey(),
    state: jsonb('state').$type<Record<string, unknown>>().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('user_states_expires_at_idx').on(table.expiresAt)],
).enableRLS();

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type BudgetPeriod = typeof budgetPeriods.$inferSelect;
export type NewBudgetPeriod = typeof budgetPeriods.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type NewSavingsGoal = typeof savingsGoals.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type UserStateRow = typeof userStates.$inferSelect;
