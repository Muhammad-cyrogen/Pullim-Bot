import type { Context } from 'grammy';
import { listCategories } from '../../services/categories.js';
import { buildAddExpenseCategoryKeyboard } from '../keyboards.js';
import { clearUserState } from '../state.js';
import { handleGoalsMenu } from './goals.js';
import { handleIncomeMenu } from './income.js';
import { handleReportMenu } from './report.js';
import { handleSettingsMenu, handleSupportMenu } from './settings.js';

export async function handleAddExpenseMenu(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  await clearUserState(userId);
  const allCategories = await listCategories();

  await ctx.reply(
    '➕ Yangi xarajat uchun kategoriyani tanlang (yoki shunchaki matn yozing, masalan: `taksi 15k`):',
    {
      parse_mode: 'Markdown',
      reply_markup: buildAddExpenseCategoryKeyboard(allCategories),
    },
  );
}

export {
  handleGoalsMenu,
  handleIncomeMenu,
  handleReportMenu,
  handleSettingsMenu,
  handleSupportMenu,
};
