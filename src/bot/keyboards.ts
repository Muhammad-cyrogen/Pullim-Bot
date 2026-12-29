import { InlineKeyboard, Keyboard } from 'grammy';
import type { Category, CurrencyCode, SavingsGoal } from '../db/schema.js';
import { formatCurrency } from '../utils/format.js';

export const MENU_BUTTONS = {
  ADD_EXPENSE: '➕ Xarajat',
  ADD_INCOME: '💰 Daromad',
  REPORT: '📊 Hisobot',
  GOALS: '🎯 Maqsadlar',
  SETTINGS: '⚙️ Sozlamalar',
  SUPPORT: '💬 Yordam / Aloqa',
} as const;

export type ReportPeriodKey = 'today' | 'week' | 'month';

const UZS_BUDGET_PRESETS = [1_000_000, 1_500_000, 2_000_000, 3_000_000];
const USD_BUDGET_PRESETS = [100, 200, 300, 500];
const START_DAY_PRESETS = [1, 5, 10, 15, 20, 25];
const REMINDER_HOUR_PRESETS = [19, 20, 21, 22];

export function buildMainMenuKeyboard(): Keyboard {
  return new Keyboard()
    .text(MENU_BUTTONS.ADD_EXPENSE)
    .text(MENU_BUTTONS.ADD_INCOME)
    .row()
    .text(MENU_BUTTONS.REPORT)
    .text(MENU_BUTTONS.GOALS)
    .row()
    .text(MENU_BUTTONS.SETTINGS)
    .text(MENU_BUTTONS.SUPPORT)
    .resized()
    .persistent();
}

export function buildExpenseActionsKeyboard(transactionId: number): InlineKeyboard {
  return new InlineKeyboard()
    .text('🏷 Kategoriya', `tx:cat_menu:${transactionId}`)
    .text('✏️ Tahrirlash', `tx:edit:${transactionId}`)
    .text("🗑 O'chirish", `tx:del:${transactionId}`);
}

export function buildIncomeActionsKeyboard(transactionId: number): InlineKeyboard {
  return new InlineKeyboard().text("🗑 O'chirish", `tx:del:${transactionId}`);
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

export function buildOnboardingRestartKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('🔄 Qayta sozlash', 'ob:restart');
}

export function buildCurrencyKeyboard(prefix: 'ob' | 'set'): InlineKeyboard {
  const kb = new InlineKeyboard()
    .text("🇺🇿 So'm (UZS)", `${prefix}:cur:UZS`)
    .text('🇺🇸 Dollar (USD)', `${prefix}:cur:USD`);

  if (prefix === 'set') {
    kb.row().text('⬅️ Orqaga', 'set:menu');
  }

  return kb;
}

export function buildBudgetPresetsKeyboard(
  prefix: 'ob' | 'set',
  currency: CurrencyCode,
): InlineKeyboard {
  const presets = currency === 'USD' ? USD_BUDGET_PRESETS : UZS_BUDGET_PRESETS;
  const kb = new InlineKeyboard();

  presets.forEach((amount, idx) => {
    kb.text(formatCurrency(amount, currency), `${prefix}:bgt:${amount}`);
    if (idx % 2 === 1) {
      kb.row();
    }
  });

  if (prefix === 'set') {
    kb.text('⬅️ Orqaga', 'set:menu');
  }

  return kb;
}

export function buildStartDayKeyboard(prefix: 'ob' | 'set'): InlineKeyboard {
  const kb = new InlineKeyboard();

  START_DAY_PRESETS.forEach((day, idx) => {
    kb.text(`${day}-kun`, `${prefix}:day:${day}`);
    if (idx % 3 === 2) {
      kb.row();
    }
  });

  if (prefix === 'set') {
    kb.text('⬅️ Orqaga', 'set:menu');
  }

  return kb;
}

export function buildReminderHourKeyboard(prefix: 'ob' | 'set'): InlineKeyboard {
  const kb = new InlineKeyboard();

  REMINDER_HOUR_PRESETS.forEach((hour, idx) => {
    kb.text(`${String(hour).padStart(2, '0')}:00`, `${prefix}:rem:${hour}`);
    if (idx % 2 === 1) {
      kb.row();
    }
  });

  kb.text("🔕 Eslatmasiz", `${prefix}:rem:off`);

  if (prefix === 'set') {
    kb.row().text('⬅️ Orqaga', 'set:menu');
  }

  return kb;
}

export function buildSettingsKeyboard(supportUsername: string | null): InlineKeyboard {
  const kb = new InlineKeyboard()
    .text('💵 Oylik byudjet', 'set:budget')
    .text('💱 Valyuta', 'set:currency')
    .row()
    .text('📅 Boshlanish kuni', 'set:start_day')
    .text('⏰ Eslatma vaqti', 'set:reminder')
    .row();

  if (supportUsername) {
    kb.url('💬 Yordam / Aloqa', `https://t.me/${supportUsername}`);
  } else {
    kb.text('💬 Yordam / Aloqa', 'set:support');
  }

  kb.row().text("🗑 Barcha ma'lumotlarni o'chirish", 'del:step1');
  return kb;
}

export function buildSupportKeyboard(supportUsername: string | null): InlineKeyboard | undefined {
  if (!supportUsername) {
    return undefined;
  }
  return new InlineKeyboard().url('💬 Adminga yozish', `https://t.me/${supportUsername}`);
}

export function buildDeleteStep1Keyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('⚠️ Ha, davom etish', 'del:step2')
    .text('❌ Bekor qilish', 'del:cancel');
}

export function buildDeleteStep2Keyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🗑 HA, HAMMASINI O'CHIRISH", 'del:confirm')
    .row()
    .text("❌ Yo'q, qoldirish", 'del:cancel');
}

export function buildAdminMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('🔄 Statistikani yangilash', 'adm:refresh')
    .row()
    .text("📢 E'lon yuborish (Broadcast)", 'adm:broadcast');
}

export function buildAdminBroadcastCancelKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('❌ Bekor qilish', 'adm:cancel');
}

export function buildAdminBroadcastConfirmKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('✅ Barchaga yuborish', 'adm:broadcast_send')
    .text('❌ Bekor qilish', 'adm:cancel');
}

export function buildGoalsListKeyboard(goals: SavingsGoal[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  const activeGoals = goals.filter((g) => g.status === 'active');

  for (const goal of activeGoals) {
    const saved = Number(goal.savedAmount);
    const target = Number(goal.targetAmount);
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
    kb.text(`🎯 ${goal.title} (${pct}%)`, `goal:view:${goal.id}`).row();
  }

  kb.text('➕ Yangi maqsad yaratish', 'goal:new');
  return kb;
}

export function buildGoalDetailKeyboard(goal: SavingsGoal): InlineKeyboard {
  const kb = new InlineKeyboard();
  const saved = Number(goal.savedAmount);

  if (goal.status === 'active') {
    kb.text('➕ Pul ajratish', `goal:dep:${goal.id}`);
    if (saved > 0) {
      kb.text('↩️ Qaytarib olish', `goal:wd:${goal.id}`);
    }
    kb.row();
    kb.text('❌ Maqsadni bekor qilish', `goal:cancel_ask:${goal.id}`).row();
  }

  kb.text('⬅️ Maqsadlar', 'goal:list');
  return kb;
}

export function buildGoalCancelConfirmKeyboard(
  goal: SavingsGoal,
  currency: CurrencyCode,
): InlineKeyboard {
  const saved = Number(goal.savedAmount);
  const kb = new InlineKeyboard();

  if (saved > 0) {
    kb.text(
      `💰 Balansga qaytarib yopish (+${formatCurrency(saved, currency)})`,
      `goal:cancel_refund:${goal.id}`,
    ).row();
    kb.text("🗑 Qaytarmasdan yopish", `goal:cancel_norefund:${goal.id}`).row();
  } else {
    kb.text('✅ Ha, bekor qilish', `goal:cancel_norefund:${goal.id}`).row();
  }

  kb.text('⬅️ Orqaga', `goal:view:${goal.id}`);
  return kb;
}

export function buildPeriodRolloverKeyboard(
  closedPeriodId: number,
  activeGoals: SavingsGoal[],
): InlineKeyboard {
  const kb = new InlineKeyboard();

  if (activeGoals.length > 0) {
    for (const goal of activeGoals.slice(0, 6)) {
      kb.text(`🎯 ${goal.title} ga o'tkazish`, `per:to_goal:${closedPeriodId}:${goal.id}`).row();
    }
  } else {
    kb.text('➕ Yangi maqsad yaratish', 'goal:new').row();
  }

  kb.text("⏭ O'tkazib yuborish", `per:skip:${closedPeriodId}`);
  return kb;
}
