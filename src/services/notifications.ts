import { and, count, eq, gte, isNull, lt, ne, or } from 'drizzle-orm';
import { Api, type InlineKeyboard } from 'grammy';
import { formatRolloverNotificationText } from '../bot/handlers/goals.js';
import { buildPeriodRolloverKeyboard } from '../bot/keyboards.js';
import { config } from '../config.js';
import { getDb } from '../db/index.js';
import {
  SEED_USER_ID,
  transactions,
  users,
  type CurrencyCode,
  type SavingsGoal,
} from '../db/schema.js';
import { formatCurrency } from '../utils/format.js';
import {
  claimPeriodRolloverNotification,
  formatBudgetSummaryLines,
  getBudgetStatus,
  listUnnotifiedClosedRollovers,
  releasePeriodRolloverNotification,
  rolloverDueBudgetPeriods,
  type DailyBudgetMetrics,
  type DueRolloverOutcome,
} from './budget.js';
import { listActiveSavingsGoals } from './goals.js';
import { getReportDateRange, TASHKENT_OFFSET_MINUTES } from './reports.js';
import { defaultSleep, sendTelegramWithRetry } from './telegram-errors.js';

export const TASHKENT_TIMEZONE = 'Asia/Tashkent';
export const NOTIFICATION_DELAY_MS = 40;

export interface TashkentDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  dateKey: string; // YYYY-MM-DD (UTC+5)
}

export interface TelegramMessageSender {
  sendMessage(
    chatId: number,
    text: string,
    options?: { reply_markup?: InlineKeyboard },
  ): Promise<unknown>;
}

export interface ReminderCandidate {
  telegramUserId: number;
  currency: CurrencyCode;
  lastReminderSentDate: string | null;
}

export interface ReminderUserSummary {
  todayExpenseCount: number;
  todaySpent: number;
  budgetMetrics: DailyBudgetMetrics | null;
  currency: CurrencyCode;
}

export interface HourlyRemindersReport {
  timezone: string;
  dateKey: string;
  hour: number;
  eligible: number;
  sent: number;
  sentRecap: number;
  sentPrompt: number;
  skipped: number;
  blocked: number;
  failed: number;
}

export interface DailyRolloverReport {
  timezone: string;
  dateKey: string;
  newlyClosed: number;
  candidates: number;
  notifiedWithSurplus: number;
  notifiedWithoutSurplus: number;
  skipped: number;
  blocked: number;
  failed: number;
}

export function getTashkentDateParts(
  now: Date = new Date(),
  offsetMinutes: number = TASHKENT_OFFSET_MINUTES,
): TashkentDateParts {
  const shifted = new Date(now.getTime() + offsetMinutes * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, hour, dateKey };
}

export function buildDailyReminderText(summary: ReminderUserSummary): string {
  const lines: string[] = [];

  if (summary.todayExpenseCount > 0) {
    lines.push(
      '🌙 Kunlik yakun — Pullim',
      '',
      `✅ Bugun ${summary.todayExpenseCount} ta xarajat kiritdingiz: ${formatCurrency(summary.todaySpent, summary.currency)}.`,
    );

    if (summary.budgetMetrics) {
      lines.push('', ...formatBudgetSummaryLines(summary.budgetMetrics, summary.currency));
    }

    lines.push('', "Unutilgan mayda xarajat qolgan bo'lsa, hozir qisqa yozib qo'ying (masalan: kofe 15k).");
    return lines.join('\n');
  }

  lines.push(
    '⏰ Kunlik eslatma — Pullim',
    '',
    'Bugun hali xarajat kiritmadingiz. Mayda xarajatlar ham hisobda tursa, oy oxirida hammasi aniq ko\'rinadi!',
  );

  if (summary.budgetMetrics) {
    lines.push('', ...formatBudgetSummaryLines(summary.budgetMetrics, summary.currency));
  }

  lines.push('', 'Chatga shunchaki yozing: kofe 18000 yoki taksi 15k.');
  return lines.join('\n');
}

export function buildRolloverNotificationPayload(
  outcome: DueRolloverOutcome,
  activeGoals: SavingsGoal[],
): { text: string; replyMarkup?: InlineKeyboard } {
  const { rollover, currency } = outcome;
  const text = formatRolloverNotificationText(
    rollover.surplus,
    currency,
    activeGoals.length,
  );

  if (rollover.surplus <= 0) {
    return { text };
  }

  return {
    text,
    replyMarkup: buildPeriodRolloverKeyboard(rollover.closedPeriodId, activeGoals),
  };
}

export function createTelegramNotificationSender(
  botToken: string = config.botToken,
): TelegramMessageSender {
  const api = new Api(botToken);
  return {
    sendMessage: (chatId, text, options) => api.sendMessage(chatId, text, options),
  };
}

export interface ProcessReminderBatchDeps {
  dateKey: string;
  hour: number;
  claimForToday: (telegramUserId: number, dateKey: string) => Promise<boolean>;
  releaseClaim: (telegramUserId: number, dateKey: string) => Promise<void>;
  loadUserSummary: (candidate: ReminderCandidate) => Promise<ReminderUserSummary>;
  sender: TelegramMessageSender;
  skipIfLoggedToday?: boolean;
  delayMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
}

export async function processReminderBatch(
  candidates: readonly ReminderCandidate[],
  deps: ProcessReminderBatchDeps,
): Promise<HourlyRemindersReport> {
  const delayMs = deps.delayMs ?? NOTIFICATION_DELAY_MS;
  const sleepFn = deps.sleepFn ?? defaultSleep;
  const skipIfLoggedToday = deps.skipIfLoggedToday ?? false;

  const report: HourlyRemindersReport = {
    timezone: TASHKENT_TIMEZONE,
    dateKey: deps.dateKey,
    hour: deps.hour,
    eligible: candidates.length,
    sent: 0,
    sentRecap: 0,
    sentPrompt: 0,
    skipped: 0,
    blocked: 0,
    failed: 0,
  };

  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i]!;

    if (candidate.lastReminderSentDate === deps.dateKey) {
      report.skipped += 1;
      continue;
    }

    const claimed = await deps.claimForToday(candidate.telegramUserId, deps.dateKey);
    if (!claimed) {
      report.skipped += 1;
      continue;
    }

    try {
      const summary = await deps.loadUserSummary(candidate);
      if (skipIfLoggedToday && summary.todayExpenseCount > 0) {
        report.skipped += 1;
        continue;
      }

      const text = buildDailyReminderText(summary);
      const delivery = await sendTelegramWithRetry(
        () => deps.sender.sendMessage(candidate.telegramUserId, text),
        { sleepFn },
      );

      if (delivery.status === 'sent') {
        report.sent += 1;
        if (summary.todayExpenseCount > 0) {
          report.sentRecap += 1;
        } else {
          report.sentPrompt += 1;
        }
      } else if (delivery.status === 'blocked') {
        report.blocked += 1;
      } else {
        report.failed += 1;
        await deps.releaseClaim(candidate.telegramUserId, deps.dateKey);
      }
    } catch {
      report.failed += 1;
      await deps.releaseClaim(candidate.telegramUserId, deps.dateKey);
    }

    if (i < candidates.length - 1 && delayMs > 0) {
      await sleepFn(delayMs);
    }
  }

  return report;
}

export interface ProcessRolloverBatchDeps {
  dateKey: string;
  newlyClosed: number;
  claimNotification: (periodId: number, telegramUserId: number) => Promise<boolean>;
  releaseNotification: (periodId: number, telegramUserId: number) => Promise<void>;
  loadActiveGoals: (telegramUserId: number) => Promise<SavingsGoal[]>;
  sender: TelegramMessageSender;
  delayMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
}

export async function processRolloverBatch(
  outcomes: readonly DueRolloverOutcome[],
  deps: ProcessRolloverBatchDeps,
): Promise<DailyRolloverReport> {
  const delayMs = deps.delayMs ?? NOTIFICATION_DELAY_MS;
  const sleepFn = deps.sleepFn ?? defaultSleep;

  const report: DailyRolloverReport = {
    timezone: TASHKENT_TIMEZONE,
    dateKey: deps.dateKey,
    newlyClosed: deps.newlyClosed,
    candidates: outcomes.length,
    notifiedWithSurplus: 0,
    notifiedWithoutSurplus: 0,
    skipped: 0,
    blocked: 0,
    failed: 0,
  };

  for (let i = 0; i < outcomes.length; i += 1) {
    const outcome = outcomes[i]!;
    const periodId = outcome.rollover.closedPeriodId;

    const claimed = await deps.claimNotification(periodId, outcome.telegramUserId);
    if (!claimed) {
      report.skipped += 1;
      continue;
    }

    try {
      const activeGoals =
        outcome.rollover.surplus > 0
          ? await deps.loadActiveGoals(outcome.telegramUserId)
          : [];
      const payload = buildRolloverNotificationPayload(outcome, activeGoals);

      const delivery = await sendTelegramWithRetry(
        () =>
          deps.sender.sendMessage(
            outcome.telegramUserId,
            payload.text,
            payload.replyMarkup ? { reply_markup: payload.replyMarkup } : undefined,
          ),
        { sleepFn },
      );

      if (delivery.status === 'sent') {
        if (outcome.rollover.surplus > 0) {
          report.notifiedWithSurplus += 1;
        } else {
          report.notifiedWithoutSurplus += 1;
        }
      } else if (delivery.status === 'blocked') {
        report.blocked += 1;
      } else {
        report.failed += 1;
        await deps.releaseNotification(periodId, outcome.telegramUserId);
      }
    } catch {
      report.failed += 1;
      await deps.releaseNotification(periodId, outcome.telegramUserId);
    }

    if (i < outcomes.length - 1 && delayMs > 0) {
      await sleepFn(delayMs);
    }
  }

  return report;
}

async function claimDailyReminderInDb(
  telegramUserId: number,
  dateKey: string,
): Promise<boolean> {
  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({
      lastReminderSentDate: dateKey,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(users.telegramUserId, telegramUserId),
        or(isNull(users.lastReminderSentDate), lt(users.lastReminderSentDate, dateKey)),
      ),
    )
    .returning({ telegramUserId: users.telegramUserId });

  return Boolean(updated);
}

async function releaseDailyReminderInDb(
  telegramUserId: number,
  dateKey: string,
): Promise<void> {
  const db = getDb();
  await db
    .update(users)
    .set({
      lastReminderSentDate: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(users.telegramUserId, telegramUserId),
        eq(users.lastReminderSentDate, dateKey),
      ),
    );
}

export async function runHourlyReminders(
  sender: TelegramMessageSender = createTelegramNotificationSender(),
  options?: {
    now?: Date;
    skipIfLoggedToday?: boolean;
    delayMs?: number;
  },
): Promise<HourlyRemindersReport> {
  const now = options?.now ?? new Date();
  const parts = getTashkentDateParts(now);
  const todayRange = getReportDateRange('today', now);
  const db = getDb();

  const candidates = await db
    .select({
      telegramUserId: users.telegramUserId,
      currency: users.currency,
      lastReminderSentDate: users.lastReminderSentDate,
    })
    .from(users)
    .where(
      and(
        ne(users.telegramUserId, SEED_USER_ID),
        eq(users.onboardingCompleted, true),
        eq(users.reminderEnabled, true),
        eq(users.reminderHour, parts.hour),
        or(isNull(users.lastReminderSentDate), lt(users.lastReminderSentDate, parts.dateKey)),
      ),
    );

  return processReminderBatch(candidates, {
    dateKey: parts.dateKey,
    hour: parts.hour,
    claimForToday: claimDailyReminderInDb,
    releaseClaim: releaseDailyReminderInDb,
    loadUserSummary: async (candidate) => {
      const [todayCountRow, budgetStatus] = await Promise.all([
        db
          .select({ total: count() })
          .from(transactions)
          .where(
            and(
              eq(transactions.telegramUserId, candidate.telegramUserId),
              eq(transactions.type, 'expense'),
              gte(transactions.createdAt, todayRange.start),
              lt(transactions.createdAt, todayRange.end),
            ),
          ),
        getBudgetStatus(candidate.telegramUserId, now).catch(() => null),
      ]);

      return {
        todayExpenseCount: Number(todayCountRow[0]?.total ?? 0),
        todaySpent: budgetStatus?.todaySpent ?? 0,
        budgetMetrics: budgetStatus,
        currency: budgetStatus?.currency ?? candidate.currency,
      };
    },
    sender,
    skipIfLoggedToday: options?.skipIfLoggedToday,
    delayMs: options?.delayMs,
  });
}

export async function runDailyRolloverNotifications(
  sender: TelegramMessageSender = createTelegramNotificationSender(),
  options?: {
    now?: Date;
    delayMs?: number;
  },
): Promise<DailyRolloverReport> {
  const now = options?.now ?? new Date();
  const parts = getTashkentDateParts(now);

  const newlyClosed = await rolloverDueBudgetPeriods(now);
  const unnotified = await listUnnotifiedClosedRollovers();

  return processRolloverBatch(unnotified, {
    dateKey: parts.dateKey,
    newlyClosed: newlyClosed.length,
    claimNotification: (periodId, userId) =>
      claimPeriodRolloverNotification(periodId, userId, now),
    releaseNotification: releasePeriodRolloverNotification,
    loadActiveGoals: listActiveSavingsGoals,
    sender,
    delayMs: options?.delayMs,
  });
}
