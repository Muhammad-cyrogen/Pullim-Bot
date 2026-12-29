import type { Context } from 'grammy';
import type { CurrencyCode } from '../../db/schema.js';
import { formatCategoryLabel } from '../../services/categories.js';
import { parseAmountOnly, parseExpenseText } from '../../services/expense-parser.js';
import {
  createTransaction,
  getTransactionByIdForUser,
  updateTransactionDetails,
  type TransactionWithCategory,
} from '../../services/transactions.js';
import { getUserByTelegramId } from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildCancelFlowKeyboard,
  buildExpenseActionsKeyboard,
} from '../keyboards.js';
import { clearUserState, getUserState } from '../state.js';
import { handleAdminTextInput } from './admin.js';
import { handleOnboardingTextInput } from './onboarding.js';
import { handleSettingsTextInput } from './settings.js';

export function formatExpenseCard(
  tx: TransactionWithCategory,
  header = '✅ Saqlandi',
  currency: CurrencyCode = 'UZS',
): string {
  return [
    header,
    '',
    `${formatCategoryLabel(tx.category)}`,
    `📝 ${tx.title}`,
    `💵 ${formatCurrency(tx.amount, currency)}`,
  ].join('\n');
}

export async function handleExpenseMessage(ctx: Context): Promise<void> {
  const text = ctx.message?.text;
  const from = ctx.from;

  if (!text || !from) {
    return;
  }

  const pending = getUserState(from.id);

  // 0. Faol admin, onboarding yoki sozlamalar matn oqimlari
  if (pending) {
    if (await handleAdminTextInput(ctx, pending, text)) {
      return;
    }
    if (await handleOnboardingTextInput(ctx, pending, text)) {
      return;
    }
    if (await handleSettingsTextInput(ctx, pending, text)) {
      return;
    }
  }

  // 1. Tugma orqali xarajat kiritish oqimi: kategoriya tanlangan, nom/summa kutilmoqda
  if (pending?.mode === 'add_expense_input') {
    const parsedFull = parseExpenseText(text);
    const parsedAmountOnly = parsedFull ? null : parseAmountOnly(text);

    if (!parsedFull && parsedAmountOnly === null) {
      await ctx.reply(
        `Kategoriya: ${pending.categoryEmoji} ${pending.categoryName}\nXarajat nomi va summasini yoki faqat summani yozing.\nMasalan: \`taksi 15000\`, \`lavash 25k\` yoki \`15000\``,
        {
          parse_mode: 'Markdown',
          reply_markup: buildCancelFlowKeyboard(),
        },
      );
      return;
    }

    const title = parsedFull ? parsedFull.title : pending.categoryName.toLowerCase();
    const amount = parsedFull ? parsedFull.amount : (parsedAmountOnly as number);

    clearUserState(from.id);

    const saved = await createTransaction({
      telegramUserId: from.id,
      username: from.username,
      firstName: from.first_name,
      title,
      amount,
      type: 'expense',
      categoryId: pending.categoryId,
    });
    const user = await getUserByTelegramId(from.id);
    const currency = user?.currency ?? 'UZS';

    await ctx.reply(formatExpenseCard(saved, '✅ Saqlandi', currency), {
      reply_markup: buildExpenseActionsKeyboard(saved.id),
    });
    return;
  }

  // 2. Mavjud xarajatni tahrirlash oqimi
  if (pending?.mode === 'edit_expense') {
    const existing = await getTransactionByIdForUser(pending.transactionId, from.id);
    if (!existing) {
      clearUserState(from.id);
      await ctx.reply("Bu xarajat topilmadi yoki allaqachon o'chirilgan.");
      return;
    }

    const parsedFull = parseExpenseText(text);
    const parsedAmountOnly = parsedFull ? null : parseAmountOnly(text);

    if (!parsedFull && parsedAmountOnly === null) {
      await ctx.reply(
        "Yangi nom va summani yoki faqat yangi summani yozing.\nMasalan: `kofe 20000`, `25k lavash` yoki `20000`",
        {
          parse_mode: 'Markdown',
          reply_markup: buildCancelFlowKeyboard(),
        },
      );
      return;
    }

    const updatedTitle = parsedFull ? parsedFull.title : existing.title;
    const updatedAmount = parsedFull ? parsedFull.amount : (parsedAmountOnly as number);

    const updated = await updateTransactionDetails(pending.transactionId, from.id, {
      title: updatedTitle,
      amount: updatedAmount,
    });

    clearUserState(from.id);

    if (!updated) {
      await ctx.reply("Xarajatni yangilab bo'lmadi.");
      return;
    }

    const user = await getUserByTelegramId(from.id);
    const currency = user?.currency ?? 'UZS';
    const cardText = formatExpenseCard(updated, '✏️ Yangilandi', currency);

    try {
      await ctx.api.editMessageText(pending.chatId, pending.messageId, cardText, {
        reply_markup: buildExpenseActionsKeyboard(updated.id),
      });
      await ctx.reply('✅ Xarajat muvaffaqiyatli yangilandi.');
    } catch {
      await ctx.reply(cardText, {
        reply_markup: buildExpenseActionsKeyboard(updated.id),
      });
    }
    return;
  }

  // 3. Oddiy tezkor xarajat kiritish ("kofe 18000", "taksi 15k", "25 ming lavash")
  const parsed = parseExpenseText(text);
  if (!parsed) {
    await ctx.reply(
      "Xarajat kiritish uchun nom va summani yozing.\nMasalan: `kofe 18000`, `taksi 15k` yoki `lavash 25 ming`\nYoki pastdagi `➕ Xarajat` tugmasidan foydalaning.",
      { parse_mode: 'Markdown' },
    );
    return;
  }

  const saved = await createTransaction({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
    title: parsed.title,
    amount: parsed.amount,
    type: 'expense',
  });
  const user = await getUserByTelegramId(from.id);
  const currency = user?.currency ?? 'UZS';

  await ctx.reply(formatExpenseCard(saved, '✅ Saqlandi', currency), {
    reply_markup: buildExpenseActionsKeyboard(saved.id),
  });
}
