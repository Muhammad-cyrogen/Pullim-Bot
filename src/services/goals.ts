import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  savingsGoals,
  transactions,
  type CurrencyCode,
  type SavingsGoal,
  type SavingsGoalStatus,
} from '../db/schema.js';
import { formatCurrency } from '../utils/format.js';
import {
  ensureCurrentBudgetPeriod,
  getBudgetStatus,
  getClosedPeriodSurplus,
  roundMoney,
  type BudgetStatus,
} from './budget.js';
import { parseExpenseText } from './expense-parser.js';
import { assertValidTelegramUserId } from './transactions.js';
import { ensureUser, type TelegramProfile } from './users.js';

export interface GoalProgress {
  savedAmount: number;
  targetAmount: number;
  remainingAmount: number;
  percentage: number;
  isCompleted: boolean;
  progressBar: string;
}

export type GoalValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; error: string };

export interface GoalActionResult {
  ok: true;
  goal: SavingsGoal;
  justCompleted?: boolean;
  refundedAmount?: number;
  transferredAmount?: number;
  budgetStatus?: BudgetStatus;
}

export interface GoalActionError {
  ok: false;
  code: string;
  error: string;
}

export type GoalMutationOutcome = GoalActionResult | GoalActionError;

export function buildProgressBar(percentage: number, width = 10): string {
  const clamped = Math.max(0, Math.min(100, percentage));
  const filled = Math.round((clamped / 100) * width);
  return `${'▓'.repeat(filled)}${'░'.repeat(width - filled)}`;
}

export function calculateGoalProgress(
  savedAmountRaw: number | string,
  targetAmountRaw: number | string,
): GoalProgress {
  const savedAmount = roundMoney(Math.max(0, Number(savedAmountRaw) || 0));
  const targetAmount = roundMoney(Math.max(0, Number(targetAmountRaw) || 0));
  const remainingAmount = roundMoney(Math.max(0, targetAmount - savedAmount));
  const rawPct = targetAmount > 0 ? (savedAmount / targetAmount) * 100 : 0;
  const percentage = Math.min(100, Math.round(rawPct * 10) / 10);

  return {
    savedAmount,
    targetAmount,
    remainingAmount,
    percentage,
    isCompleted: targetAmount > 0 && savedAmount >= targetAmount,
    progressBar: buildProgressBar(percentage),
  };
}

export function formatGoalStatusBadge(status: SavingsGoalStatus): string {
  switch (status) {
    case 'active':
      return '🟢 Faol';
    case 'completed':
      return '🏆 Yakunlandi';
    case 'cancelled':
      return '⚪️ Bekor qilindi';
  }
}

export function parseGoalCreationText(input: string): { title: string; targetAmount: number } | null {
  const parsed = parseExpenseText(input);
  if (!parsed) {
    return null;
  }
  const title = parsed.title.trim();
  if (title.length < 2 || title.length > 80) {
    return null;
  }
  return {
    title,
    targetAmount: parsed.amount,
  };
}

export function validateCreateGoalInput(
  titleRaw: string,
  targetAmount: number,
): GoalValidationResult<{ title: string; targetAmount: number }> {
  const title = titleRaw.trim().replace(/\s+/g, ' ');
  if (title.length < 2 || title.length > 80) {
    return {
      ok: false,
      code: 'INVALID_TITLE',
      error: "Maqsad nomi 2 dan 80 tagacha belgidan iborat bo'lishi kerak.",
    };
  }
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    return {
      ok: false,
      code: 'INVALID_AMOUNT',
      error: "Maqsad summasi 0 dan katta bo'lishi kerak.",
    };
  }

  return {
    ok: true,
    data: {
      title,
      targetAmount: roundMoney(targetAmount),
    },
  };
}

export function validateGoalDeposit(
  amount: number,
  availableMonthlyBalance: number,
  goal: { status: SavingsGoalStatus; savedAmount: number; targetAmount: number },
  currency: CurrencyCode = 'UZS',
): GoalValidationResult<{ newSavedAmount: number; willComplete: boolean }> {
  if (goal.status !== 'active') {
    return {
      ok: false,
      code: 'GOAL_NOT_ACTIVE',
      error: "Faqat faol maqsadga pul ajratish mumkin.",
    };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      code: 'INVALID_AMOUNT',
      error: "Ajratiladigan summa 0 dan katta bo'lishi kerak.",
    };
  }

  const normalizedAmount = roundMoney(amount);
  const available = roundMoney(availableMonthlyBalance);

  if (available <= 0) {
    return {
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      error: `Joriy oylik qoldig'ingiz yetarli emas (${formatCurrency(available, currency)}). Avval byudjet yoki qo'shimcha daromad qo'shing.`,
    };
  }

  if (normalizedAmount > available) {
    return {
      ok: false,
      code: 'INSUFFICIENT_BALANCE',
      error: `Oylik qoldiqdan ko'p pul ajratib bo'lmaydi.\nMavjud oylik qoldiq: ${formatCurrency(available, currency)}`,
    };
  }

  const newSavedAmount = roundMoney(goal.savedAmount + normalizedAmount);
  const willComplete = newSavedAmount >= roundMoney(goal.targetAmount);

  return {
    ok: true,
    data: {
      newSavedAmount,
      willComplete,
    },
  };
}

export function validateGoalWithdraw(
  amount: number,
  goal: { status: SavingsGoalStatus; savedAmount: number },
  currency: CurrencyCode = 'UZS',
): GoalValidationResult<{ newSavedAmount: number }> {
  if (goal.status !== 'active') {
    return {
      ok: false,
      code: 'GOAL_NOT_ACTIVE',
      error: 'Faqat faol maqsaddan pul qaytarib olish mumkin.',
    };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      code: 'INVALID_AMOUNT',
      error: "Qaytarib olinadigan summa 0 dan katta bo'lishi kerak.",
    };
  }

  const normalizedAmount = roundMoney(amount);
  const saved = roundMoney(goal.savedAmount);

  if (saved <= 0) {
    return {
      ok: false,
      code: 'EMPTY_GOAL',
      error: "Bu maqsadda hali yig'ilgan pul yo'q.",
    };
  }

  if (normalizedAmount > saved) {
    return {
      ok: false,
      code: 'EXCEEDS_SAVED',
      error: `Maqsadda faqat ${formatCurrency(saved, currency)} bor, undan ko'p qaytarib ololmaysiz.`,
    };
  }

  return {
    ok: true,
    data: {
      newSavedAmount: roundMoney(saved - normalizedAmount),
    },
  };
}

export function validateGoalCancel(
  goal: { status: SavingsGoalStatus; savedAmount: number },
  refundToBalance: boolean,
): GoalValidationResult<{ refundAmount: number; nextSavedAmount: number }> {
  if (goal.status !== 'active') {
    return {
      ok: false,
      code: 'GOAL_NOT_ACTIVE',
      error: 'Bu maqsad allaqachon yopilgan.',
    };
  }

  const saved = roundMoney(Math.max(0, goal.savedAmount));
  return {
    ok: true,
    data: {
      refundAmount: refundToBalance ? saved : 0,
      nextSavedAmount: refundToBalance ? 0 : saved,
    },
  };
}

export async function listSavingsGoals(telegramUserId: number): Promise<SavingsGoal[]> {
  assertValidTelegramUserId(telegramUserId);
  const db = getDb();

  const rows = await db
    .select()
    .from(savingsGoals)
    .where(eq(savingsGoals.telegramUserId, telegramUserId))
    .orderBy(desc(savingsGoals.createdAt), desc(savingsGoals.id));

  const order: Record<SavingsGoalStatus, number> = {
    active: 0,
    completed: 1,
    cancelled: 2,
  };

  return rows.sort((a, b) => order[a.status] - order[b.status]);
}

export async function listActiveSavingsGoals(telegramUserId: number): Promise<SavingsGoal[]> {
  assertValidTelegramUserId(telegramUserId);
  const db = getDb();

  return db
    .select()
    .from(savingsGoals)
    .where(
      and(
        eq(savingsGoals.telegramUserId, telegramUserId),
        eq(savingsGoals.status, 'active'),
      ),
    )
    .orderBy(desc(savingsGoals.createdAt), desc(savingsGoals.id));
}

export async function getSavingsGoalForUser(
  goalId: number,
  telegramUserId: number,
): Promise<SavingsGoal | null> {
  assertValidTelegramUserId(telegramUserId);
  const db = getDb();

  const [goal] = await db
    .select()
    .from(savingsGoals)
    .where(
      and(
        eq(savingsGoals.id, goalId),
        eq(savingsGoals.telegramUserId, telegramUserId),
      ),
    )
    .limit(1);

  return goal ?? null;
}

export async function createSavingsGoal(
  profile: TelegramProfile,
  input: { title: string; targetAmount: number },
): Promise<GoalMutationOutcome> {
  assertValidTelegramUserId(profile.telegramUserId);

  const validation = validateCreateGoalInput(input.title, input.targetAmount);
  if (!validation.ok) {
    return validation;
  }

  await ensureUser(profile);
  const db = getDb();
  const [created] = await db
    .insert(savingsGoals)
    .values({
      telegramUserId: profile.telegramUserId,
      title: validation.data.title,
      targetAmount: validation.data.targetAmount.toFixed(2),
      savedAmount: '0.00',
      status: 'active',
    })
    .returning();

  if (!created) {
    return { ok: false, code: 'DB_ERROR', error: 'Maqsad yaratilmadi.' };
  }

  return { ok: true, goal: created };
}

export async function depositToSavingsGoal(
  telegramUserId: number,
  goalId: number,
  amount: number,
  now: Date = new Date(),
): Promise<GoalMutationOutcome> {
  assertValidTelegramUserId(telegramUserId);

  const [goal, currentBudget] = await Promise.all([
    getSavingsGoalForUser(goalId, telegramUserId),
    getBudgetStatus(telegramUserId, now),
  ]);

  if (!goal) {
    return { ok: false, code: 'NOT_FOUND', error: 'Maqsad topilmadi.' };
  }

  const validation = validateGoalDeposit(
    amount,
    currentBudget.remainingPeriodBudget,
    {
      status: goal.status,
      savedAmount: Number(goal.savedAmount),
      targetAmount: Number(goal.targetAmount),
    },
    currentBudget.currency,
  );

  if (!validation.ok) {
    return validation;
  }

  const normalizedAmount = roundMoney(amount);
  const db = getDb();

  const updatedGoal = await db.transaction(async (tx) => {
    await tx.insert(transactions).values({
      telegramUserId,
      type: 'savings_deposit',
      budgetPeriodId: currentBudget.periodId,
      savingsGoalId: goal.id,
      title: `Maqsadga: ${goal.title}`,
      amount: normalizedAmount.toFixed(2),
    });

    const [updated] = await tx
      .update(savingsGoals)
      .set({
        savedAmount: validation.data.newSavedAmount.toFixed(2),
        status: validation.data.willComplete ? 'completed' : 'active',
        completedAt: validation.data.willComplete ? now : null,
        updatedAt: now,
      })
      .where(
        and(
          eq(savingsGoals.id, goal.id),
          eq(savingsGoals.telegramUserId, telegramUserId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Maqsad yangilanmadi.');
    }

    return updated;
  });

  const nextBudget = await getBudgetStatus(telegramUserId, now);

  return {
    ok: true,
    goal: updatedGoal,
    justCompleted: validation.data.willComplete,
    budgetStatus: nextBudget,
  };
}

export async function withdrawFromSavingsGoal(
  telegramUserId: number,
  goalId: number,
  amount: number,
  now: Date = new Date(),
): Promise<GoalMutationOutcome> {
  assertValidTelegramUserId(telegramUserId);

  const [goal, currentBudget] = await Promise.all([
    getSavingsGoalForUser(goalId, telegramUserId),
    getBudgetStatus(telegramUserId, now),
  ]);

  if (!goal) {
    return { ok: false, code: 'NOT_FOUND', error: 'Maqsad topilmadi.' };
  }

  const validation = validateGoalWithdraw(
    amount,
    {
      status: goal.status,
      savedAmount: Number(goal.savedAmount),
    },
    currentBudget.currency,
  );

  if (!validation.ok) {
    return validation;
  }

  const normalizedAmount = roundMoney(amount);
  const db = getDb();

  const updatedGoal = await db.transaction(async (tx) => {
    await tx.insert(transactions).values({
      telegramUserId,
      type: 'savings_withdraw',
      budgetPeriodId: currentBudget.periodId,
      savingsGoalId: goal.id,
      title: `Maqsaddan qaytarildi: ${goal.title}`,
      amount: normalizedAmount.toFixed(2),
    });

    const [updated] = await tx
      .update(savingsGoals)
      .set({
        savedAmount: validation.data.newSavedAmount.toFixed(2),
        updatedAt: now,
      })
      .where(
        and(
          eq(savingsGoals.id, goal.id),
          eq(savingsGoals.telegramUserId, telegramUserId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Maqsad yangilanmadi.');
    }

    return updated;
  });

  const nextBudget = await getBudgetStatus(telegramUserId, now);

  return {
    ok: true,
    goal: updatedGoal,
    refundedAmount: normalizedAmount,
    budgetStatus: nextBudget,
  };
}

export async function cancelSavingsGoal(
  telegramUserId: number,
  goalId: number,
  refundToBalance: boolean,
  now: Date = new Date(),
): Promise<GoalMutationOutcome> {
  assertValidTelegramUserId(telegramUserId);

  const goal = await getSavingsGoalForUser(goalId, telegramUserId);
  if (!goal) {
    return { ok: false, code: 'NOT_FOUND', error: 'Maqsad topilmadi.' };
  }

  const validation = validateGoalCancel(
    { status: goal.status, savedAmount: Number(goal.savedAmount) },
    refundToBalance,
  );

  if (!validation.ok) {
    return validation;
  }

  const { activePeriod } = await ensureCurrentBudgetPeriod(telegramUserId, now);
  const db = getDb();

  const updatedGoal = await db.transaction(async (tx) => {
    if (validation.data.refundAmount > 0) {
      await tx.insert(transactions).values({
        telegramUserId,
        type: 'savings_withdraw',
        budgetPeriodId: activePeriod.id,
        savingsGoalId: goal.id,
        title: `Bekor qilingan maqsad: ${goal.title}`,
        amount: validation.data.refundAmount.toFixed(2),
      });
    }

    const [updated] = await tx
      .update(savingsGoals)
      .set({
        savedAmount: validation.data.nextSavedAmount.toFixed(2),
        status: 'cancelled',
        cancelledAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(savingsGoals.id, goal.id),
          eq(savingsGoals.telegramUserId, telegramUserId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error('Maqsadni bekor qilib bolmadi.');
    }

    return updated;
  });

  const nextBudget = await getBudgetStatus(telegramUserId, now);

  return {
    ok: true,
    goal: updatedGoal,
    refundedAmount: validation.data.refundAmount,
    budgetStatus: nextBudget,
  };
}

export async function transferClosedPeriodSurplusToGoal(
  telegramUserId: number,
  closedPeriodId: number,
  goalId: number,
  now: Date = new Date(),
): Promise<GoalMutationOutcome> {
  assertValidTelegramUserId(telegramUserId);

  const [closedInfo, goal] = await Promise.all([
    getClosedPeriodSurplus(telegramUserId, closedPeriodId),
    getSavingsGoalForUser(goalId, telegramUserId),
  ]);

  if (!closedInfo) {
    return { ok: false, code: 'PERIOD_NOT_FOUND', error: 'Yopilgan byudjet davri topilmadi.' };
  }

  if (closedInfo.surplus <= 0) {
    return {
      ok: false,
      code: 'NO_SURPLUS',
      error: "O'tgan davrdan o'tkazish uchun musbat qoldiq qolmagan yoki allaqachon o'tkazilgan.",
    };
  }

  if (!goal || goal.status !== 'active') {
    return {
      ok: false,
      code: 'GOAL_NOT_ACTIVE',
      error: 'Tanlangan faol maqsad topilmadi.',
    };
  }

  const transferAmount = closedInfo.surplus;
  const newSavedAmount = roundMoney(Number(goal.savedAmount) + transferAmount);
  const willComplete = newSavedAmount >= roundMoney(Number(goal.targetAmount));
  const db = getDb();

  const updatedGoal = await db.transaction(async (tx) => {
    // Yopilgan davrga bog'lanadi: yangi oy byudjetidan ayrilmaydi va takroriy o'tkazishni oldini oladi
    await tx.insert(transactions).values({
      telegramUserId,
      type: 'savings_deposit',
      budgetPeriodId: closedInfo.period.id,
      savingsGoalId: goal.id,
      title: `O'tgan oy qoldig'i -> ${goal.title}`,
      amount: transferAmount.toFixed(2),
    });

    const [updated] = await tx
      .update(savingsGoals)
      .set({
        savedAmount: newSavedAmount.toFixed(2),
        status: willComplete ? 'completed' : 'active',
        completedAt: willComplete ? now : null,
        updatedAt: now,
      })
      .where(
        and(
          eq(savingsGoals.id, goal.id),
          eq(savingsGoals.telegramUserId, telegramUserId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error("Qoldiqni maqsadga o'tkazib bo'lmadi.");
    }

    return updated;
  });

  return {
    ok: true,
    goal: updatedGoal,
    transferredAmount: transferAmount,
    justCompleted: willComplete,
  };
}
