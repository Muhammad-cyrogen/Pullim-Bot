import type { Context } from 'grammy';
import type { CurrencyCode, SavingsGoal } from '../../db/schema.js';
import {
  claimPeriodRolloverNotification,
  formatBudgetSummaryLines,
  getBudgetStatus,
  type PeriodRolloverInfo,
} from '../../services/budget.js';
import { parseAmountOnly } from '../../services/expense-parser.js';
import {
  calculateGoalProgress,
  cancelSavingsGoal,
  createSavingsGoal,
  depositToSavingsGoal,
  formatGoalStatusBadge,
  getSavingsGoalForUser,
  listActiveSavingsGoals,
  listSavingsGoals,
  parseGoalCreationText,
  transferClosedPeriodSurplusToGoal,
  withdrawFromSavingsGoal,
} from '../../services/goals.js';
import { ensureUser, getUserByTelegramId } from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildCancelFlowKeyboard,
  buildGoalCancelConfirmKeyboard,
  buildGoalDetailKeyboard,
  buildGoalsListKeyboard,
  buildPeriodRolloverKeyboard,
} from '../keyboards.js';
import {
  clearUserState,
  setUserState,
  type UserPendingState,
} from '../state.js';

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function formatGoalsOverviewText(
  goals: SavingsGoal[],
  remainingMonthlyBudget: number,
  currency: CurrencyCode,
): string {
  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed');
  const cancelledGoals = goals.filter((g) => g.status === 'cancelled');

  const lines: string[] = [
    "🎯 Jamg'arma maqsadlari",
    `🏦 Joriy oylik qoldiq: ${formatCurrency(remainingMonthlyBudget, currency)}`,
  ];

  if (activeGoals.length === 0) {
    lines.push(
      '',
      "Hozircha faol maqsad yo'q. Yangi maqsad yaratib, oylik qoldiqdan pul ajratishingiz mumkin.",
    );
  } else {
    lines.push('', `Faol maqsadlar (${activeGoals.length} ta):`);
    for (const goal of activeGoals) {
      const p = calculateGoalProgress(goal.savedAmount, goal.targetAmount);
      lines.push(
        `• ${goal.title} — ${formatCurrency(p.savedAmount, currency)} / ${formatCurrency(p.targetAmount, currency)} (${Math.round(p.percentage)}%)`,
        `  ${p.progressBar}`,
      );
    }
  }

  if (completedGoals.length > 0) {
    lines.push('', `🏆 Yakunlangan (${completedGoals.length} ta):`);
    for (const goal of completedGoals.slice(0, 5)) {
      lines.push(`• ${goal.title} — ${formatCurrency(goal.targetAmount, currency)}`);
    }
  }

  if (cancelledGoals.length > 0) {
    lines.push('', `⚪️ Bekor qilingan: ${cancelledGoals.length} ta`);
  }

  return lines.join('\n');
}

export function formatGoalDetailText(
  goal: SavingsGoal,
  currency: CurrencyCode,
  remainingMonthlyBudget?: number,
  header?: string,
): string {
  const p = calculateGoalProgress(goal.savedAmount, goal.targetAmount);
  const lines: string[] = [];

  if (header) {
    lines.push(header, '');
  }

  lines.push(
    `🎯 ${goal.title}`,
    `Holati: ${formatGoalStatusBadge(goal.status)}`,
    `${p.progressBar} ${Math.round(p.percentage)}%`,
    '',
    `💰 Yig'ilgan: ${formatCurrency(p.savedAmount, currency)}`,
    `🏁 Maqsad: ${formatCurrency(p.targetAmount, currency)}`,
  );

  if (goal.status === 'active') {
    lines.push(`📌 Qoldi: ${formatCurrency(p.remainingAmount, currency)}`);
  }

  if (remainingMonthlyBudget !== undefined) {
    lines.push(`🏦 Oylik qoldiq: ${formatCurrency(remainingMonthlyBudget, currency)}`);
  }

  return lines.join('\n');
}

export function formatRolloverNotificationText(
  surplus: number,
  currency: CurrencyCode,
  activeGoalsCount: number,
): string {
  if (surplus <= 0) {
    return '🗓 Yangi oylik byudjet davri boshlandi! Eski davr yopildi.';
  }

  return [
    '🎉 Yangi oylik byudjet davri boshlandi!',
    '',
    `O'tgan davrdan ${formatCurrency(surplus, currency)} ortib qoldi.`,
    activeGoalsCount > 0
      ? "Ushbu qoldiqni jamg'arma maqsadingizga o'tkazasizmi?"
      : "Uni jamg'armaga qo'yish uchun yangi maqsad yaratishingiz mumkin:",
  ].join('\n');
}

export async function notifyPeriodRollover(
  ctx: Context,
  userId: number,
  rollover: PeriodRolloverInfo | null | undefined,
  currency: CurrencyCode,
): Promise<void> {
  if (!rollover) {
    return;
  }

  const claimed = await claimPeriodRolloverNotification(rollover.closedPeriodId, userId);
  if (!claimed) {
    return;
  }

  if (rollover.surplus <= 0) {
    await ctx.reply(formatRolloverNotificationText(0, currency, 0));
    return;
  }

  const activeGoals = await listActiveSavingsGoals(userId);
  const text = formatRolloverNotificationText(rollover.surplus, currency, activeGoals.length);

  await ctx.reply(text, {
    reply_markup: buildPeriodRolloverKeyboard(rollover.closedPeriodId, activeGoals),
  });
}

export async function handleGoalsMenu(ctx: Context): Promise<void> {
  const from = ctx.from;
  if (!from) {
    return;
  }

  await clearUserState(from.id);
  await ensureUser({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
  });

  const [budgetStatus, goals] = await Promise.all([
    getBudgetStatus(from.id),
    listSavingsGoals(from.id),
  ]);

  await notifyPeriodRollover(ctx, from.id, budgetStatus.rollover, budgetStatus.currency);

  await ctx.reply(
    formatGoalsOverviewText(goals, budgetStatus.remainingPeriodBudget, budgetStatus.currency),
    {
      reply_markup: buildGoalsListKeyboard(goals),
    },
  );
}

export async function handleGoalCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const from = ctx.from;
  if (!data || !from || !data.startsWith('goal:')) {
    return;
  }

  await ensureUser({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
  });

  if (data === 'goal:list') {
    await clearUserState(from.id);
    const [budgetStatus, goals] = await Promise.all([
      getBudgetStatus(from.id),
      listSavingsGoals(from.id),
    ]);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      formatGoalsOverviewText(goals, budgetStatus.remainingPeriodBudget, budgetStatus.currency),
      { reply_markup: buildGoalsListKeyboard(goals) },
    );
    return;
  }

  if (data === 'goal:new') {
    await setUserState(from.id, { mode: 'goal_create_input' });
    await ctx.answerCallbackQuery();
    await ctx.reply(
      "🎯 Yangi maqsad nomi va maqsad summasini yozing.\nMasalan: `Noutbuk 5 mln`, `Telefon 3000000` yoki `Kurs 800k`",
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return;
  }

  const parts = data.split(':');
  const action = parts[1];
  const goalId = parsePositiveInt(parts[2]);

  if (!goalId) {
    await ctx.answerCallbackQuery("Noto'g'ri maqsad so'rovi");
    return;
  }

  const [goal, budgetStatus] = await Promise.all([
    getSavingsGoalForUser(goalId, from.id),
    getBudgetStatus(from.id),
  ]);

  if (!goal) {
    await ctx.answerCallbackQuery('Maqsad topilmadi');
    return;
  }

  const currency = budgetStatus.currency;

  if (action === 'view') {
    await clearUserState(from.id);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      formatGoalDetailText(goal, currency, budgetStatus.remainingPeriodBudget),
      { reply_markup: buildGoalDetailKeyboard(goal) },
    );
    return;
  }

  if (action === 'dep') {
    if (goal.status !== 'active') {
      await ctx.answerCallbackQuery('Bu maqsad faol emas');
      return;
    }

    if (budgetStatus.remainingPeriodBudget <= 0) {
      await ctx.answerCallbackQuery({
        text: "Oylik qoldig'ingiz yetarli emas",
        show_alert: true,
      });
      return;
    }

    const p = calculateGoalProgress(goal.savedAmount, goal.targetAmount);
    await setUserState(from.id, {
      mode: 'goal_deposit_amount',
      goalId: goal.id,
      goalTitle: goal.title,
    });

    await ctx.answerCallbackQuery();
    await ctx.reply(
      [
        `➕ "${goal.title}" maqsadiga qancha pul ajratasiz?`,
        `🏦 Mavjud oylik qoldiq: ${formatCurrency(budgetStatus.remainingPeriodBudget, currency)}`,
        `📌 Maqsadga qoldi: ${formatCurrency(p.remainingAmount, currency)}`,
        '',
        "Summani yozing (masalan: `100000` yoki `150k`):",
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return;
  }

  if (action === 'wd') {
    if (goal.status !== 'active') {
      await ctx.answerCallbackQuery('Bu maqsad faol emas');
      return;
    }

    const saved = Number(goal.savedAmount);
    if (saved <= 0) {
      await ctx.answerCallbackQuery({
        text: "Bu maqsadda hali yig'ilgan pul yo'q",
        show_alert: true,
      });
      return;
    }

    await setUserState(from.id, {
      mode: 'goal_withdraw_amount',
      goalId: goal.id,
      goalTitle: goal.title,
    });

    await ctx.answerCallbackQuery();
    await ctx.reply(
      [
        `↩️ "${goal.title}" maqsadidan qancha pulni oylik balansga qaytarasiz?`,
        `💰 Maqsadda bor: ${formatCurrency(saved, currency)}`,
        '',
        "Summani yozing (masalan: `50000` yoki `50k`):",
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return;
  }

  if (action === 'cancel_ask') {
    if (goal.status !== 'active') {
      await ctx.answerCallbackQuery('Bu maqsad allaqachon yopilgan');
      return;
    }

    const saved = Number(goal.savedAmount);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      [
        `⚠️ "${goal.title}" maqsadini bekor qilmoqchimisiz?`,
        saved > 0
          ? `Maqsadda ${formatCurrency(saved, currency)} yig'ilgan. Pulni joriy oylik balansga qaytarish yoki qaytarmasdan yopishni tanlang:`
          : "Maqsad bekor qilindi holatiga o'tadi.",
      ].join('\n\n'),
      { reply_markup: buildGoalCancelConfirmKeyboard(goal, currency) },
    );
    return;
  }

  if (action === 'cancel_refund' || action === 'cancel_norefund') {
    const refund = action === 'cancel_refund';
    const result = await cancelSavingsGoal(from.id, goal.id, refund);
    await clearUserState(from.id);

    if (!result.ok) {
      await ctx.answerCallbackQuery({ text: result.error, show_alert: true });
      return;
    }

    await ctx.answerCallbackQuery('Maqsad bekor qilindi');
    const summaryLines = result.budgetStatus
      ? formatBudgetSummaryLines(result.budgetStatus, result.budgetStatus.currency)
      : [];

    const note =
      refund && (result.refundedAmount ?? 0) > 0
        ? `💰 ${formatCurrency(result.refundedAmount ?? 0, currency)} joriy oylik balansga qaytarildi.`
        : "Maqsad balansga qaytarilmasdan yopildi.";

    await ctx.editMessageText(
      [
        `⚪️ "${result.goal.title}" maqsadi bekor qilindi.`,
        note,
        ...(summaryLines.length > 0 ? ['', ...summaryLines] : []),
      ].join('\n'),
      { reply_markup: buildGoalDetailKeyboard(result.goal) },
    );
  }
}

export async function handleGoalTextInput(
  ctx: Context,
  pending: UserPendingState,
  text: string,
): Promise<boolean> {
  const from = ctx.from;
  if (!from) {
    return false;
  }

  if (pending.mode === 'goal_create_input') {
    const parsed = parseGoalCreationText(text);
    if (!parsed) {
      await ctx.reply(
        "Maqsad nomi va summasini to'g'ri yozing (summa 0 dan katta bo'lishi kerak).\nMasalan: `Noutbuk 5 mln` yoki `Telefon 3000000`",
        {
          parse_mode: 'Markdown',
          reply_markup: buildCancelFlowKeyboard(),
        },
      );
      return true;
    }

    const result = await createSavingsGoal(
      {
        telegramUserId: from.id,
        username: from.username,
        firstName: from.first_name,
      },
      parsed,
    );

    if (!result.ok) {
      await ctx.reply(result.error, { reply_markup: buildCancelFlowKeyboard() });
      return true;
    }

    await clearUserState(from.id);
    const budgetStatus = await getBudgetStatus(from.id);

    await ctx.reply(
      formatGoalDetailText(
        result.goal,
        budgetStatus.currency,
        budgetStatus.remainingPeriodBudget,
        '✅ Yangi maqsad yaratildi!',
      ),
      { reply_markup: buildGoalDetailKeyboard(result.goal) },
    );
    return true;
  }

  if (pending.mode === 'goal_deposit_amount') {
    const amount = parseAmountOnly(text);
    if (amount === null) {
      await ctx.reply(
        "Ajratiladigan summani to'g'ri kiriting (0 dan katta son, masalan `100000` yoki `100k`):",
        {
          parse_mode: 'Markdown',
          reply_markup: buildCancelFlowKeyboard(),
        },
      );
      return true;
    }

    const result = await depositToSavingsGoal(from.id, pending.goalId, amount);
    if (!result.ok) {
      await ctx.reply(`⚠️ ${result.error}`, {
        reply_markup: buildCancelFlowKeyboard(),
      });
      return true;
    }

    await clearUserState(from.id);
    const budgetStatus = result.budgetStatus!;
    const header = result.justCompleted
      ? `🎉 Tabriklaymiz! "${result.goal.title}" maqsadi 100% ga yetdi va Yakunlandi!`
      : `✅ Maqsadga ${formatCurrency(amount, budgetStatus.currency)} ajratildi`;

    await ctx.reply(
      [
        formatGoalDetailText(result.goal, budgetStatus.currency, undefined, header),
        '',
        ...formatBudgetSummaryLines(budgetStatus, budgetStatus.currency),
      ].join('\n'),
      { reply_markup: buildGoalDetailKeyboard(result.goal) },
    );
    return true;
  }

  if (pending.mode === 'goal_withdraw_amount') {
    const amount = parseAmountOnly(text);
    if (amount === null) {
      await ctx.reply(
        "Qaytarib olinadigan summani to'g'ri kiriting (0 dan katta son, masalan `50000` yoki `50k`):",
        {
          parse_mode: 'Markdown',
          reply_markup: buildCancelFlowKeyboard(),
        },
      );
      return true;
    }

    const result = await withdrawFromSavingsGoal(from.id, pending.goalId, amount);
    if (!result.ok) {
      await ctx.reply(`⚠️ ${result.error}`, {
        reply_markup: buildCancelFlowKeyboard(),
      });
      return true;
    }

    await clearUserState(from.id);
    const budgetStatus = result.budgetStatus!;
    const header = `↩️ ${formatCurrency(amount, budgetStatus.currency)} oylik balansga qaytarildi`;

    await ctx.reply(
      [
        formatGoalDetailText(result.goal, budgetStatus.currency, undefined, header),
        '',
        ...formatBudgetSummaryLines(budgetStatus, budgetStatus.currency),
      ].join('\n'),
      { reply_markup: buildGoalDetailKeyboard(result.goal) },
    );
    return true;
  }

  return false;
}

export async function handlePeriodRolloverCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const from = ctx.from;
  if (!data || !from || !data.startsWith('per:')) {
    return;
  }

  const parts = data.split(':');
  const action = parts[1];

  if (action === 'skip') {
    await ctx.answerCallbackQuery("O'tkazib yuborildi");
    await ctx.editMessageText(
      "👍 O'tgan davr qoldig'i o'tkazilmadi. Istalgan vaqt 🎯 Maqsadlar bo'limidan foydalanishingiz mumkin.",
    );
    return;
  }

  if (action === 'to_goal') {
    const closedPeriodId = parsePositiveInt(parts[2]);
    const goalId = parsePositiveInt(parts[3]);
    if (!closedPeriodId || !goalId) {
      await ctx.answerCallbackQuery("Noto'g'ri so'rov");
      return;
    }

    const result = await transferClosedPeriodSurplusToGoal(from.id, closedPeriodId, goalId);
    if (!result.ok) {
      await ctx.answerCallbackQuery({ text: result.error, show_alert: true });
      return;
    }

    const user = await getUserByTelegramId(from.id);
    const currency: CurrencyCode = user?.currency ?? 'UZS';
    const transferred = result.transferredAmount ?? 0;
    const header = result.justCompleted
      ? `🎉 ${formatCurrency(transferred, currency)} o'tkazildi va "${result.goal.title}" maqsadi Yakunlandi!`
      : `✅ O'tgan davr qoldig'i (${formatCurrency(transferred, currency)}) maqsadga o'tkazildi!`;

    await ctx.answerCallbackQuery("Maqsadga o'tkazildi");
    await ctx.editMessageText(formatGoalDetailText(result.goal, currency, undefined, header), {
      reply_markup: buildGoalDetailKeyboard(result.goal),
    });
  }
}
