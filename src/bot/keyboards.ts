import { InlineKeyboard, Keyboard } from 'grammy';
import type { Category } from '../db/schema.js';

export const MENU_BUTTONS = {
  ADD_EXPENSE: '➕ Xarajat',
  ADD_INCOME: '💰 Daromad',
  REPORT: '📊 Hisobot',
  GOALS: '🎯 Maqsadlar',
  SETTINGS: '⚙️ Sozlamalar',
} as const;

export type ReportPeriodKey = 'today' | 'week' | 'month';

export function buildMainMenuKeyboard(): Keyboard {
  return new Keyboard()
    .text(MENU_BUTTONS.ADD_EXPENSE)
    .text(MENU_BUTTONS.ADD_INCOME)
    .row()
    .text(MENU_BUTTONS.REPORT)
    .text(MENU_BUTTONS.GOALS)
    .row()
    .text(MENU_BUTTONS.SETTINGS)
    .resized()
    .persistent();
}

export function buildExpenseActionsKeyboard(transactionId: number): InlineKeyboard {
  return new InlineKeyboard()
    .text('🏷 Kategoriya', `tx:cat_menu:${transactionId}`)
    .text('✏️ Tahrirlash', `tx:edit:${transactionId}`)
    .text("🗑 O'chirish", `tx:del:${transactionId}`);
}

export function buildCategoryPickerKeyboard(
  transactionId: number,
  categoryList: Category[],
): InlineKeyboard {
  const kb = new InlineKeyboard();

  categoryList.forEach((cat, idx) => {
    kb.text(`${cat.emoji} ${cat.name}`, `tx:set_cat:${transactionId}:${cat.id}`);
    if (idx % 2 === 1) {
      kb.row();
    }
  });

  if (categoryList.length % 2 === 1) {
    kb.row();
  }

  kb.text('⬅️ Orqaga', `tx:back:${transactionId}`);
  return kb;
}

export function buildAddExpenseCategoryKeyboard(categoryList: Category[]): InlineKeyboard {
  const kb = new InlineKeyboard();

  categoryList.forEach((cat, idx) => {
    kb.text(`${cat.emoji} ${cat.name}`, `add:cat:${cat.id}`);
    if (idx % 2 === 1) {
      kb.row();
    }
  });

  if (categoryList.length % 2 === 1) {
    kb.row();
  }

  kb.text('❌ Bekor qilish', 'flow:cancel');
  return kb;
}

export function buildCancelFlowKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('❌ Bekor qilish', 'flow:cancel');
}

export function buildReportPeriodKeyboard(active?: ReportPeriodKey): InlineKeyboard {
  const label = (key: ReportPeriodKey, text: string) =>
    active === key ? `• ${text} •` : text;

  return new InlineKeyboard()
    .text(label('today', 'Bugun'), 'rep:today')
    .text(label('week', 'Shu hafta'), 'rep:week')
    .text(label('month', 'Shu oy'), 'rep:month');
}
