import { and, eq, gte, isNull, lt, lte, or } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  SEED_USER_ID,
  budgetPeriods,
  transactions,
  users,
  type BudgetPeriod,
  type CurrencyCode,
  type TransactionType,
} from '../db/schema.js';
import { formatCurrency } from '../utils/format.js';
import { getReportDateRange, TASHKENT_OFFSET_MINUTES } from './reports.js';
import { calculateBudgetPeriodBounds } from './users.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type LimitWarningLevel = 'none' | 'warning_80' | 'exceeded_100';

export interface PeriodTransactionSummary {
  totalExpense: number;
  totalIncome: number;
  totalSavingsDeposit: number;
  totalSavingsWithdraw: number;
  todayExpense: number;
}

export interface DailyBudgetMetrics {
  hasBudget: boolean;
  initialBudget: number;
  totalIncome: number;
  totalExpense: number;
  totalSavingsDeposit: number;
  totalSavingsWithdraw: number;
  effectiveBudget: number;
  remainingPeriodBudget: number;
  remainingDays: number;
  todaySpent: number;
  dailyLimit: number;
  dailyRemaining: number;
  dailyUsagePercent: number;
  warningLevel: LimitWarningLevel;
}

export interface PeriodRolloverInfo {
  closedPeriodId: number;
  surplus: number;
  startsAt: Date;
  endsAt: Date;
}

export interface EnsurePeriodResult {
  activePeriod: BudgetPeriod;
  rollover: PeriodRolloverInfo | null;
}

export interface BudgetStatus extends DailyBudgetMetrics {
  currency: CurrencyCode;
  periodId: number;
  startsAt: Date;
  endsAt: Date;
  rollover: PeriodRolloverInfo | null;
}

export function roundMoney(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function countRemainingDays(
  endsAt: Date,
  now: Date = new Date(),
  offsetMinutes: number = TASHKENT_OFFSET_MINUTES,
): number {
  const offsetMs = offsetMinutes * 60 * 1000;
  const shiftedNow = new Date(now.getTime() + offsetMs);
  const shiftedEnd = new Date(endsAt.getTime() + offsetMs);

  const todayMidnightMs = Date.UTC(
    shiftedNow.getUTCFullYear(),
    shiftedNow.getUTCMonth(),
    shiftedNow.getUTCDate(),
  );
  const endMidnightMs = Date.UTC(
    shiftedEnd.getUTCFullYear(),
    shiftedEnd.getUTCMonth(),
    shiftedEnd.getUTCDate(),
  );

  const diffDays = Math.round((endMidnightMs - todayMidnightMs) / MS_PER_DAY);
  return Math.max(1, diffDays);
}

export function summarizePeriodTransactions(
  rows: ReadonlyArray<{ type: TransactionType; amount: number | string; createdAt?: Date }>,
  todayRange?: { start: Date; end: Date },
): PeriodTransactionSummary {
  let totalExpense = 0;
  let totalIncome = 0;
  let totalSavingsDeposit = 0;
  let totalSavingsWithdraw = 0;
  let todayExpense = 0;

  for (const row of rows) {
    const amount = Number(row.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }

    switch (row.type) {
      case 'expense': {
        totalExpense += amount;
        if (
          todayRange &&
          row.createdAt &&
          row.createdAt.getTime() >= todayRange.start.getTime() &&
          row.createdAt.getTime() < todayRange.end.getTime()
        ) {
          todayExpense += amount;
        }
        break;
      }
      case 'income':
        totalIncome += amount;
        break;
      case 'savings_deposit':
        totalSavingsDeposit += amount;
        break;
      case 'savings_withdraw':
        totalSavingsWithdraw += amount;
        break;
    }
  }

  return {
    totalExpense: roundMoney(totalExpense),
    totalIncome: roundMoney(totalIncome),
    totalSavingsDeposit: roundMoney(totalSavingsDeposit),
    totalSavingsWithdraw: roundMoney(totalSavingsWithdraw),
    todayExpense: roundMoney(todayExpense),
  };
}

export function calculateDailyBudgetMetrics(input: {
  initialBudget: number;
  totalIncome: number;
  totalExpense: number;
  totalSavingsDeposit: number;
  totalSavingsWithdraw: number;
  todaySpent: number;
  remainingDays: number;
}): DailyBudgetMetrics {
  const safeDays = Math.max(1, Math.trunc(input.remainingDays));
  const initialBudget = roundMoney(Math.max(0, input.initialBudget));
  const totalIncome = roundMoney(Math.max(0, input.totalIncome));
  const totalExpense = roundMoney(Math.max(0, input.totalExpense));
  const totalSavingsDeposit = roundMoney(Math.max(0, input.totalSavingsDeposit));
  const totalSavingsWithdraw = roundMoney(Math.max(0, input.totalSavingsWithdraw));
  const todaySpent = roundMoney(Math.max(0, input.todaySpent));

  const hasBudget = initialBudget > 0 || totalIncome > 0;
  const effectiveBudget = roundMoney(
    initialBudget + totalIncome - totalSavingsDeposit + totalSavingsWithdraw,
  );
  const remainingPeriodBudget = roundMoney(effectiveBudget - totalExpense);

  if (!hasBudget) {
    return {
      hasBudget: false,
      initialBudget,
      totalIncome,
      totalExpense,
      totalSavingsDeposit,
      totalSavingsWithdraw,
      effectiveBudget,
      remainingPeriodBudget,
      remainingDays: safeDays,
      todaySpent,
      dailyLimit: 0,
      dailyRemaining: 0,
      dailyUsagePercent: 0,
      warningLevel: 'none',
    };
  }

  const spentBeforeToday = Math.max(0, roundMoney(totalExpense - todaySpent));
  const budgetAtStartOfToday = roundMoney(effectiveBudget - spentBeforeToday);

  let dailyLimit: number;
  let dailyRemaining: number;
  let dailyUsagePercent: number;
  let warningLevel: LimitWarningLevel = 'none';

  if (budgetAtStartOfToday <= 0) {
    dailyLimit = 0;
    dailyRemaining = roundMoney(budgetAtStartOfToday - todaySpent);
    dailyUsagePercent = todaySpent > 0 || budgetAtStartOfToday < 0 ? 100 : 0;
    if (todaySpent > 0 || remainingPeriodBudget < 0) {
      warningLevel = 'exceeded_100';
    }
  } else {
    dailyLimit = roundMoney(budgetAtStartOfToday / safeDays);
    dailyRemaining = roundMoney(dailyLimit - todaySpent);
    dailyUsagePercent =
      dailyLimit > 0 ? Math.round((todaySpent / dailyLimit) * 1000) / 10 : 100;

    if (todaySpent >= dailyLimit || dailyRemaining < 0 || remainingPeriodBudget < 0) {
      warningLevel = 'exceeded_100';
    } else if (dailyUsagePercent >= 80) {
      warningLevel = 'warning_80';
    }
  }

  return {
    hasBudget: true,
    initialBudget,
    totalIncome,
    totalExpense,
    totalSavingsDeposit,
    totalSavingsWithdraw,
    effectiveBudget,
    remainingPeriodBudget,
    remainingDays: safeDays,
    todaySpent,
    dailyLimit,
    dailyRemaining,
    dailyUsagePercent,
    warningLevel,
  };
}

export function formatLimitWarning(
  metrics: DailyBudgetMetrics,
  currency: CurrencyCode,
): string | null {
  if (!metrics.hasBudget || metrics.warningLevel === 'none') {
    return null;
  }

  if (metrics.warningLevel === 'exceeded_100') {
    const pctText =
      metrics.dailyLimit > 0 ? ` (${Math.round(metrics.dailyUsagePercent)}%)` : '';
    return `🚨 Kunlik limitdan oshdingiz${pctText}! Kunlik qoldiq: ${formatCurrency(metrics.dailyRemaining, currency)}`;
  }

  return `⚠️ Diqqat: bugungi limitning ${Math.round(metrics.dailyUsagePercent)}% ini sarfladingiz!`;
}

export function formatBudgetSummaryLines(
  metrics: DailyBudgetMetrics,
  currency: CurrencyCode,
): string[] {
  if (!metrics.hasBudget) {
    return [
      "💡 Kunlik limit uchun /start yoki ⚙️ Sozlamalar orqali oylik byudjet belgilang.",
    ];
  }

  const lines = [
    `📊 Bugungi limit: ${formatCurrency(metrics.dailyLimit, currency)} (qoldiq: ${formatCurrency(metrics.dailyRemaining, currency)})`,
    `🏦 Oylik qoldiq: ${formatCurrency(metrics.remainingPeriodBudget, currency)} (${metrics.remainingDays} kun qoldi)`,
  ];

  const warning = formatLimitWarning(metrics, currency);
  if (warning) {
    lines.push(warning);
  }

  return lines;
}

async function computePeriodBalanceInternal(
  period: BudgetPeriod,
): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({
      type: transactions.type,
      amount: transactions.amount,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.telegramUserId, period.telegramUserId),
        eq(transactions.budgetPeriodId, period.id),
      ),
    );

  const summary = summarizePeriodTransactions(rows);
  return roundMoney(
    Number(period.initialBudget) +
      summary.totalIncome -
      summary.totalExpense -
      summary.totalSavingsDeposit +
      summary.totalSavingsWithdraw,
  );
}

export async function getClosedPeriodSurplus(
  telegramUserId: number,
  periodId: number,
): Promise<{ period: BudgetPeriod; surplus: number } | null> {
  const db = getDb();
  const [period] = await db
    .select()
    .from(budgetPeriods)
    .where(
      and(
        eq(budgetPeriods.id, periodId),
        eq(budgetPeriods.telegramUserId, telegramUserId),
        eq(budgetPeriods.status, 'closed'),
      ),
    )
    .limit(1);

  if (!period) {
    return null;
  }

  const balance = await computePeriodBalanceInternal(period);
  return {
    period,
    surplus: Math.max(0, roundMoney(balance)),
  };
}

export async function ensureCurrentBudgetPeriod(
  telegramUserId: number,
  now: Date = new Date(),
): Promise<EnsurePeriodResult> {
  const db = getDb();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.telegramUserId, telegramUserId))
    .limit(1);

  if (!user) {
    throw new Error('Foydalanuvchi topilmadi.');
  }

  const monthlyBudget = Number(user.monthlyBudget);
  const bounds = calculateBudgetPeriodBounds(user.budgetStartDay, now);

  const [activePeriod] = await db
    .select()
    .from(budgetPeriods)
    .where(
      and(
        eq(budgetPeriods.telegramUserId, telegramUserId),
        eq(budgetPeriods.status, 'active'),
      ),
    )
    .limit(1);

  if (!activePeriod) {
    const [created] = await db
      .insert(budgetPeriods)
      .values({
        telegramUserId,
        startsAt: bounds.startsAt,
        endsAt: bounds.endsAt,
        initialBudget: monthlyBudget.toFixed(2),
        status: 'active',
      })
      .returning();

    if (!created) {
      throw new Error('Yangi byudjet davri yaratilmadi.');
    }

    return { activePeriod: created, rollover: null };
  }

  if (activePeriod.endsAt.getTime() > now.getTime()) {
    return { activePeriod, rollover: null };
  }

  // Eski davr muddati tugagan — yopamiz va yangi davr ochamiz
  const closingBalance = await computePeriodBalanceInternal(activePeriod);
  const surplus = Math.max(0, roundMoney(closingBalance));

  const newPeriod = await db.transaction(async (tx) => {
    await tx
      .update(budgetPeriods)
      .set({
        status: 'closed',
        closedAt: now,
      })
      .where(
        and(
          eq(budgetPeriods.id, activePeriod.id),
          eq(budgetPeriods.telegramUserId, telegramUserId),
        ),
      );

    const [created] = await tx
      .insert(budgetPeriods)
      .values({
        telegramUserId,
        startsAt: bounds.startsAt,
        endsAt: bounds.endsAt,
        initialBudget: monthlyBudget.toFixed(2),
        status: 'active',
      })
      .returning();

    if (!created) {
      throw new Error('Yangi byudjet davri ochilmadi.');
    }

    return created;
  });

  return {
    activePeriod: newPeriod,
    rollover: {
      closedPeriodId: activePeriod.id,
      surplus,
      startsAt: activePeriod.startsAt,
      endsAt: activePeriod.endsAt,
    },
  };
}

export async function getBudgetStatus(
  telegramUserId: number,
  now: Date = new Date(),
): Promise<BudgetStatus> {
  const db = getDb();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.telegramUserId, telegramUserId))
    .limit(1);

  if (!user) {
    throw new Error('Foydalanuvchi topilmadi.');
  }

  const { activePeriod, rollover } = await ensureCurrentBudgetPeriod(telegramUserId, now);
  const todayRange = getReportDateRange('today', now);

  // Joriy davrga bog'langan yoki eski (budgetPeriodId=null) shu davrdagi yozuvlar
  const combinedRows = await db
    .select({
      type: transactions.type,
      amount: transactions.amount,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.telegramUserId, telegramUserId),
        or(
          eq(transactions.budgetPeriodId, activePeriod.id),
          and(
            isNull(transactions.budgetPeriodId),
            gte(transactions.createdAt, activePeriod.startsAt),
            lt(transactions.createdAt, activePeriod.endsAt),
          ),
        ),
      ),
    );

  const summary = summarizePeriodTransactions(combinedRows, todayRange);
  const remainingDays = countRemainingDays(activePeriod.endsAt, now);

  const metrics = calculateDailyBudgetMetrics({
    initialBudget: Number(activePeriod.initialBudget),
    totalIncome: summary.totalIncome,
    totalExpense: summary.totalExpense,
    totalSavingsDeposit: summary.totalSavingsDeposit,
    totalSavingsWithdraw: summary.totalSavingsWithdraw,
    todaySpent: summary.todayExpense,
    remainingDays,
  });

  return {
    ...metrics,
    currency: user.currency,
    periodId: activePeriod.id,
    startsAt: activePeriod.startsAt,
    endsAt: activePeriod.endsAt,
    rollover,
  };
}

export interface DueRolloverOutcome {
  telegramUserId: number;
  currency: CurrencyCode;
  rollover: PeriodRolloverInfo;
}

export async function rolloverDueBudgetPeriods(
  now: Date = new Date(),
): Promise<DueRolloverOutcome[]> {
  const db = getDb();
  const duePeriods = await db
    .select({
      telegramUserId: budgetPeriods.telegramUserId,
      currency: users.currency,
    })
    .from(budgetPeriods)
    .innerJoin(users, eq(users.telegramUserId, budgetPeriods.telegramUserId))
    .where(
      and(
        eq(budgetPeriods.status, 'active'),
        lte(budgetPeriods.endsAt, now),
      ),
    );

  const results: DueRolloverOutcome[] = [];
  for (const row of duePeriods) {
    const ensured = await ensureCurrentBudgetPeriod(row.telegramUserId, now);
    if (ensured.rollover) {
      results.push({
        telegramUserId: row.telegramUserId,
        currency: row.currency,
        rollover: ensured.rollover,
      });
    }
  }

  return results;
}

export async function claimPeriodRolloverNotification(
  periodId: number,
  telegramUserId: number,
  now: Date = new Date(),
): Promise<boolean> {
  const db = getDb();
  const [updated] = await db
    .update(budgetPeriods)
    .set({ rolloverNotifiedAt: now })
    .where(
      and(
        eq(budgetPeriods.id, periodId),
        eq(budgetPeriods.telegramUserId, telegramUserId),
        eq(budgetPeriods.status, 'closed'),
        isNull(budgetPeriods.rolloverNotifiedAt),
      ),
    )
    .returning({ id: budgetPeriods.id });

  return Boolean(updated);
}

export async function releasePeriodRolloverNotification(
  periodId: number,
  telegramUserId: number,
): Promise<void> {
  const db = getDb();
  await db
    .update(budgetPeriods)
    .set({ rolloverNotifiedAt: null })
    .where(
      and(
        eq(budgetPeriods.id, periodId),
        eq(budgetPeriods.telegramUserId, telegramUserId),
        eq(budgetPeriods.status, 'closed'),
      ),
    );
}

export async function listUnnotifiedClosedRollovers(): Promise<DueRolloverOutcome[]> {
  const db = getDb();
  const rows = await db
    .select({
      period: budgetPeriods,
      currency: users.currency,
    })
    .from(budgetPeriods)
    .innerJoin(users, eq(users.telegramUserId, budgetPeriods.telegramUserId))
    .where(
      and(
        eq(budgetPeriods.status, 'closed'),
        isNull(budgetPeriods.rolloverNotifiedAt),
        eq(users.onboardingCompleted, true),
      ),
    );

  const outcomes: DueRolloverOutcome[] = [];
  for (const row of rows) {
    if (row.period.telegramUserId === SEED_USER_ID) {
      continue;
    }

    const balance = await computePeriodBalanceInternal(row.period);
    outcomes.push({
      telegramUserId: row.period.telegramUserId,
      currency: row.currency,
      rollover: {
        closedPeriodId: row.period.id,
        surplus: Math.max(0, roundMoney(balance)),
        startsAt: row.period.startsAt,
        endsAt: row.period.endsAt,
      },
    });
  }

  return outcomes;
}
