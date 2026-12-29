import type { Context } from 'grammy';
import { formatBudgetSummaryLines, getBudgetStatus } from '../../services/budget.js';
import { getCategoryById, listCategories } from '../../services/categories.js';
import {
  deleteTransaction,
  getTransactionByIdForUser,
  updateTransactionCategory,
} from '../../services/transactions.js';
import { getUserByTelegramId } from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildCancelFlowKeyboard,
  buildCategoryPickerKeyboard,
  buildExpenseActionsKeyboard,
} from '../keyboards.js';
import { clearUserState, setUserState } from '../state.js';
import { formatExpenseCard } from './expense.js';

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) {
    return null;
  }
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export async function handleExpenseCallbacks(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const userId = ctx.from?.id;

  if (!data || !userId) {
    return;
  }

  if (data === 'flow:cancel') {
    await clearUserState(userId);
    await ctx.answerCallbackQuery('Bekor qilindi');
    try {
      await ctx.editMessageText('❌ Amal bekor qilindi.');
    } catch {
      // Ignore if message cannot be edited
    }
    return;
  }

  // Tugma orqali xarajat kiritish: kategoriya tanlandi
  if (data.startsWith('add:cat:')) {
    const categoryId = parsePositiveInt(data.split(':')[2]);
    if (!categoryId) {
      await ctx.answerCallbackQuery("Noto'g'ri kategoriya");
      return;
    }

    const category = await getCategoryById(categoryId);
    if (!category) {
      await ctx.answerCallbackQuery('Kategoriya topilmadi');
      return;
    }

    await setUserState(userId, {
      mode: 'add_expense_input',
      categoryId: category.id,
      categoryName: category.name,
      categoryEmoji: category.emoji,
    });

    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `Tanlandi: ${category.emoji} ${category.name}\n\nXarajat nomi va summasini yoki faqat summani yozing:\nMasalan: \`taksi 15000\`, \`lavash 25k\` yoki \`15000\``,
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return;
  }

  const user = await getUserByTelegramId(userId);
  const currency = user?.currency ?? 'UZS';

  // Inline: Kategoriya menyusini ochish
  if (data.startsWith('tx:cat_menu:')) {
    const txId = parsePositiveInt(data.split(':')[2]);
    if (!txId) {
      await ctx.answerCallbackQuery("Noto'g'ri so'rov");
      return;
    }

    const tx = await getTransactionByIdForUser(txId, userId);
    if (!tx) {
      await ctx.answerCallbackQuery('Xarajat topilmadi');
      return;
    }

    const allCategories = await listCategories();
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `${formatExpenseCard(tx, '✅ Saqlandi', currency)}\n\nYangi kategoriyani tanlang:`,
      {
        reply_markup: buildCategoryPickerKeyboard(tx.id, allCategories),
      },
    );
    return;
  }

  // Inline: Yangi kategoriyani saqlash
  if (data.startsWith('tx:set_cat:')) {
    const parts = data.split(':');
    const txId = parsePositiveInt(parts[2]);
    const categoryId = parsePositiveInt(parts[3]);
    if (!txId || !categoryId) {
      await ctx.answerCallbackQuery("Noto'g'ri so'rov");
      return;
    }

    const updated = await updateTransactionCategory(txId, userId, categoryId);
    if (!updated) {
      await ctx.answerCallbackQuery('Xarajat yoki kategoriya topilmadi');
      return;
    }

    const budgetStatus = await getBudgetStatus(userId);
    await ctx.answerCallbackQuery('Kategoriya yangilandi');
    await ctx.editMessageText(
      formatExpenseCard(updated, '✅ Kategoriya yangilandi', budgetStatus.currency, budgetStatus),
      {
        reply_markup: buildExpenseActionsKeyboard(updated.id),
      },
    );
    return;
  }

  // Inline: Kategoriya tanlashdan orqaga qaytish
  if (data.startsWith('tx:back:')) {
    const txId = parsePositiveInt(data.split(':')[2]);
    if (!txId) {
      await ctx.answerCallbackQuery();
      return;
    }

    const tx = await getTransactionByIdForUser(txId, userId);
    if (!tx) {
      await ctx.answerCallbackQuery('Xarajat topilmadi');
      return;
    }

    const budgetStatus = await getBudgetStatus(userId);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      formatExpenseCard(tx, '✅ Saqlandi', budgetStatus.currency, budgetStatus),
      {
        reply_markup: buildExpenseActionsKeyboard(tx.id),
      },
    );
    return;
  }

  // Inline: Tahrirlashni boshlash
  if (data.startsWith('tx:edit:')) {
    const txId = parsePositiveInt(data.split(':')[2]);
    const chatId = ctx.chat?.id;
    const messageId = ctx.callbackQuery.message?.message_id;

    if (!txId || !chatId || !messageId) {
      await ctx.answerCallbackQuery("Tahrirlashni boshlab bo'lmadi");
      return;
    }

    const tx = await getTransactionByIdForUser(txId, userId);
    if (!tx) {
      await ctx.answerCallbackQuery('Xarajat topilmadi');
      return;
    }

    await setUserState(userId, {
      mode: 'edit_expense',
      transactionId: tx.id,
      chatId,
      messageId,
    });

    await ctx.answerCallbackQuery();
    await ctx.reply(
      `✏️ Tahrirlash: *${tx.title}* — ${formatCurrency(tx.amount, currency)}\n\nYangi nom va summani (masalan: \`kofe 20000\`) yoki faqat yangi summani (masalan: \`20000\`) yuboring:`,
      {
        parse_mode: 'Markdown',
        reply_markup: buildCancelFlowKeyboard(),
      },
    );
    return;
  }

  // Inline: O'chirish
  if (data.startsWith('tx:del:')) {
    const txId = parsePositiveInt(data.split(':')[2]);
    if (!txId) {
      await ctx.answerCallbackQuery("Noto'g'ri so'rov");
      return;
    }

    const deleted = await deleteTransaction(txId, userId);
    if (!deleted) {
      await ctx.answerCallbackQuery("Allaqachon o'chirilgan");
      return;
    }

    await clearUserState(userId);
    const budgetStatus = await getBudgetStatus(userId);
    const summaryLines = formatBudgetSummaryLines(budgetStatus, budgetStatus.currency);
    await ctx.answerCallbackQuery("O'chirildi");
    await ctx.editMessageText(
      [
        `🗑 O'chirildi: ${deleted.title} — ${formatCurrency(deleted.amount, budgetStatus.currency)}`,
        '',
        ...summaryLines,
      ].join('\n'),
    );
  }
}
