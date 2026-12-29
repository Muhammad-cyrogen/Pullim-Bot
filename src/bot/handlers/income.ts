import type { Context } from 'grammy';
import {
  formatBudgetSummaryLines,
  getBudgetStatus,
  type BudgetStatus,
} from '../../services/budget.js';
import {
  parseIncomeInput,
  parseIncomeText,
  type ParsedExpense,
} from '../../services/expense-parser.js';
import {
  createTransaction,
  type TransactionWithCategory,
} from '../../services/transactions.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildCancelFlowKeyboard,
  buildIncomeActionsKeyboard,
} from '../keyboards.js';
import {
  clearUserState,
  setUserState,
  type UserPendingState,
} from '../state.js';
import { notifyPeriodRollover } from './goals.js';

export function formatIncomeCard(
  tx: TransactionWithCategory,
  budgetStatus: BudgetStatus,
): string {
  return [
    "💰 Qo'shimcha daromad qo'shildi",
    '',
    `📝 ${tx.title}`,
    `💵 +${formatCurrency(tx.amount, budgetStatus.currency)}`,
    '',
    ...formatBudgetSummaryLines(budgetStatus, budgetStatus.currency),
  ].join('\n');
}

async function saveAndReplyIncome(
  ctx: Context,
  parsed: ParsedExpense,
): Promise<void> {
  const from = ctx.from;
  if (!from) {
    return;
  }

  const saved = await createTransaction({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
    title: parsed.title,
    amount: parsed.amount,
    type: 'income',
  });

  const budgetStatus = await getBudgetStatus(from.id);
  await notifyPeriodRollover(
    ctx,
    from.id,
    saved.rollover ?? budgetStatus.rollover,
    budgetStatus.currency,
  );

  await ctx.reply(formatIncomeCard(saved, budgetStatus), {
    reply_markup: buildIncomeActionsKeyboard(saved.id),
  });
}

export async function handleIncomeMenu(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  await setUserState(userId, { mode: 'add_income_input' });
  await ctx.reply(
    "💰 Qo'shimcha daromad summasi va nomini yozing.\nMasalan: `150000 stipendiya`, `200k freelance` yoki faqat `150000`\n\nTezkor usul: istalgan vaqt chatga `+150000 stipendiya` deb yozishingiz ham mumkin.",
    {
      parse_mode: 'Markdown',
      reply_markup: buildCancelFlowKeyboard(),
    },
  );
}

export async function handleIncomeTextInput(
  ctx: Context,
  pending: UserPendingState,
  text: string,
): Promise<boolean> {
  const from = ctx.from;
  if (!from || pending.mode !== 'add_income_input') {
    return false;
  }

  const parsed = parseIncomeInput(text);
  if (!parsed) {
    await ctx.reply(
      "Daromad summasini to'g'ri kiriting (0 dan katta bo'lishi kerak).\nMasalan: `150000 stipendiya`, `200k freelance` yoki `150000`",
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return true;
  }

  await clearUserState(from.id);
  await saveAndReplyIncome(ctx, parsed);
  return true;
}

export async function handleQuickIncomeMessage(
  ctx: Context,
  text: string,
): Promise<boolean> {
  const trimmed = text.trim();
  if (!trimmed.startsWith('+')) {
    return false;
  }

  const parsed = parseIncomeText(trimmed);
  if (!parsed) {
    await ctx.reply(
      "Qo'shimcha daromadni to'g'ri formatda yozing (summa 0 dan katta bo'lishi kerak).\nMasalan: `+150000 stipendiya`, `+200k freelance` yoki `+150000`",
      { parse_mode: 'Markdown' },
    );
    return true;
  }

  await saveAndReplyIncome(ctx, parsed);
  return true;
}
