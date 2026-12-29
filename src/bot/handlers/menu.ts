import type { Context } from 'grammy';
import { listCategories } from '../../services/categories.js';
import {
  MENU_BUTTONS,
  buildAddExpenseCategoryKeyboard,
} from '../keyboards.js';
import { clearUserState } from '../state.js';
import { handleReportMenu } from './report.js';
import { handleSettingsMenu, handleSupportMenu } from './settings.js';

export async function handleAddExpenseMenu(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  clearUserState(userId);
  const allCategories = await listCategories();

  await ctx.reply(
    '➕ Yangi xarajat uchun kategoriyani tanlang (yoki shunchaki matn yozing, masalan: `taksi 15k`):',
    {
      parse_mode: 'Markdown',
      reply_markup: buildAddExpenseCategoryKeyboard(allCategories),
    },
  );
}

export async function handleIncomeMenu(ctx: Context): Promise<void> {
  if (ctx.from?.id) {
    clearUserState(ctx.from.id);
  }
  await ctx.reply(
    `💰 ${MENU_BUTTONS.ADD_INCOME} bo'limi keyingi bosqichda (byudjet va kunlik limit bilan birga) ishga tushadi.`,
  );
}

export async function handleGoalsMenu(ctx: Context): Promise<void> {
  if (ctx.from?.id) {
    clearUserState(ctx.from.id);
  }
  await ctx.reply(
    `🎯 ${MENU_BUTTONS.GOALS} bo'limi keyingi bosqichda (maqsadli jamg'armalar bilan birga) ishga tushadi.`,
  );
}

export { handleReportMenu, handleSettingsMenu, handleSupportMenu };
