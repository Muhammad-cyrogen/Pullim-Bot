import type { Context } from 'grammy';
import { config } from '../../config.js';
import type { CurrencyCode, User } from '../../db/schema.js';
import { parseAmountOnly } from '../../services/expense-parser.js';
import {
  ensureUser,
  formatReminderTime,
  parseBudgetStartDay,
  parseReminderHour,
  updateUserSettings,
} from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildBudgetPresetsKeyboard,
  buildCurrencyKeyboard,
  buildReminderHourKeyboard,
  buildSettingsKeyboard,
  buildStartDayKeyboard,
  buildSupportKeyboard,
} from '../keyboards.js';
import {
  clearUserState,
  setUserState,
  type UserPendingState,
} from '../state.js';

export function formatSettingsText(user: User, header = '⚙️ Sozlamalar'): string {
  return [
    header,
    '',
    `💵 Oylik byudjet: ${formatCurrency(user.monthlyBudget, user.currency)}`,
    `💱 Asosiy valyuta: ${user.currency}`,
    `📅 Boshlanish kuni: har oyning ${user.budgetStartDay}-kuni`,
    `⏰ Kunlik eslatma: ${formatReminderTime(user.reminderHour, user.reminderEnabled)}`,
    '',
    "O'zgartirmoqchi bo'lgan bo'limni tanlang:",
  ].join('\n');
}

function buildSupportMessage(supportUsername: string | null): string {
  if (supportUsername) {
    return [
      '💬 Yordam / Aloqa',
      '',
      `Savol, taklif yoki muammo bo'lsa adminga yozing: @${supportUsername}`,
      `Havola: https://t.me/${supportUsername}`,
    ].join('\n');
  }

  return [
    '💬 Yordam / Aloqa',
    '',
    "Admin Telegram manzili hali sozlanmagan (.env faylida `SUPPORT_USERNAME` ko'rsatilishi kerak).",
  ].join('\n');
}

export async function handleSettingsMenu(ctx: Context): Promise<void> {
  const from = ctx.from;
  if (!from) {
    return;
  }

  await clearUserState(from.id);
  const user = await ensureUser({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
  });

  await ctx.reply(formatSettingsText(user), {
    reply_markup: buildSettingsKeyboard(config.supportUsername),
  });
}

export async function handleSupportMenu(ctx: Context): Promise<void> {
  const from = ctx.from;
  if (from) {
    await clearUserState(from.id);
  }

  const supportUsername = config.supportUsername;
  await ctx.reply(buildSupportMessage(supportUsername), {
    reply_markup: buildSupportKeyboard(supportUsername),
  });
}

export async function handleHelpCommand(ctx: Context): Promise<void> {
  const from = ctx.from;
  if (from) {
    await clearUserState(from.id);
  }

  const supportUsername = config.supportUsername;
  const lines = [
    "❓ Pullim — qisqa qo'llanma",
    '',
    '• Xarajat yozish: `kofe 18000`, `taksi 15k`, `lavash 25 ming`',
    "• Qo'shimcha daromad: `+150000 stipendiya` yoki `+200k`",
    '• /report — Bugun / Shu hafta / Shu oy hisoboti va grafik',
    "• /goals — Jamg'arma maqsadlarini yaratish va boshqarish",
    '• /settings — Oylik byudjet, valyuta, boshlanish kuni va eslatma',
    "• /delete — Barcha shaxsiy ma'lumotlarni o'chirish",
    '',
    supportUsername
      ? `💬 Yordam va aloqa: @${supportUsername}`
      : "💬 Savol va takliflar uchun pastdagi `Yordam / Aloqa` tugmasidan foydalaning.",
  ];

  await ctx.reply(lines.join('\n'), {
    parse_mode: 'Markdown',
    reply_markup: buildSupportKeyboard(supportUsername),
  });
}

export async function handleSettingsCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const from = ctx.from;
  if (!data || !from || !data.startsWith('set:')) {
    return;
  }

  const user = await ensureUser({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
  });

  if (data === 'set:menu') {
    await clearUserState(from.id);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(formatSettingsText(user), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return;
  }

  if (data === 'set:support') {
    await clearUserState(from.id);
    await ctx.answerCallbackQuery();
    await ctx.reply(buildSupportMessage(config.supportUsername), {
      reply_markup: buildSupportKeyboard(config.supportUsername),
    });
    return;
  }

  if (data === 'set:currency') {
    await clearUserState(from.id);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `💱 Joriy valyuta: ${user.currency}\n\nYangi asosiy valyutani tanlang:`,
      {
        reply_markup: buildCurrencyKeyboard('set'),
      },
    );
    return;
  }

  if (data === 'set:cur:UZS' || data === 'set:cur:USD') {
    const currency: CurrencyCode = data.endsWith('USD') ? 'USD' : 'UZS';
    const updated = await updateUserSettings(from.id, { currency });
    await clearUserState(from.id);

    if (!updated) {
      await ctx.answerCallbackQuery('Foydalanuvchi topilmadi');
      return;
    }

    await ctx.answerCallbackQuery(`Valyuta: ${currency}`);
    await ctx.editMessageText(formatSettingsText(updated, '✅ Valyuta yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return;
  }

  if (data === 'set:budget') {
    await setUserState(from.id, { mode: 'settings_edit_budget' });
    const example = user.currency === 'USD' ? '`250`' : '`1500000` yoki `1.5 mln`';
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `💵 Joriy oylik byudjet: ${formatCurrency(user.monthlyBudget, user.currency)}\n\nYangi summani tanlang yoki chatga yozing (masalan: ${example}):`,
      {
        parse_mode: 'Markdown',
        reply_markup: buildBudgetPresetsKeyboard('set', user.currency),
      },
    );
    return;
  }

  if (data.startsWith('set:bgt:')) {
    const amount = Number(data.split(':')[2]);
    if (!Number.isFinite(amount) || amount <= 0) {
      await ctx.answerCallbackQuery("Noto'g'ri summa");
      return;
    }

    const updated = await updateUserSettings(from.id, { monthlyBudget: amount });
    await clearUserState(from.id);

    if (!updated) {
      await ctx.answerCallbackQuery('Foydalanuvchi topilmadi');
      return;
    }

    await ctx.answerCallbackQuery('Byudjet yangilandi');
    await ctx.editMessageText(formatSettingsText(updated, '✅ Oylik byudjet yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return;
  }

  if (data === 'set:start_day') {
    await setUserState(from.id, { mode: 'settings_edit_start_day' });
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `📅 Joriy boshlanish kuni: har oyning ${user.budgetStartDay}-kuni\n\nYangi kunni tanlang yoki 1–28 oralig'ida son yozing:`,
      {
        reply_markup: buildStartDayKeyboard('set'),
      },
    );
    return;
  }

  if (data.startsWith('set:day:')) {
    const day = parseBudgetStartDay(data.split(':')[2] ?? '');
    if (day === null) {
      await ctx.answerCallbackQuery("Noto'g'ri kun");
      return;
    }

    const updated = await updateUserSettings(from.id, { budgetStartDay: day });
    await clearUserState(from.id);

    if (!updated) {
      await ctx.answerCallbackQuery('Foydalanuvchi topilmadi');
      return;
    }

    await ctx.answerCallbackQuery(`Boshlanish kuni: ${day}`);
    await ctx.editMessageText(formatSettingsText(updated, '✅ Boshlanish kuni yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return;
  }

  if (data === 'set:reminder') {
    await setUserState(from.id, { mode: 'settings_edit_reminder' });
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      `⏰ Joriy eslatma vaqti: ${formatReminderTime(user.reminderHour, user.reminderEnabled)}\n\nYangi soatni tanlang yoki 0–23 oralig'ida son yozing (masalan \`21\` yoki \`21:00\`):`,
      {
        parse_mode: 'Markdown',
        reply_markup: buildReminderHourKeyboard('set'),
      },
    );
    return;
  }

  if (data.startsWith('set:rem:')) {
    const rawHour = data.split(':')[2] ?? '';
    let updated: User | null = null;

    if (rawHour === 'off') {
      updated = await updateUserSettings(from.id, {
        reminderEnabled: false,
        reminderHour: null,
      });
    } else {
      const hour = parseReminderHour(rawHour);
      if (hour === null) {
        await ctx.answerCallbackQuery("Noto'g'ri soat");
        return;
      }
      updated = await updateUserSettings(from.id, {
        reminderEnabled: true,
        reminderHour: hour,
      });
    }

    await clearUserState(from.id);
    if (!updated) {
      await ctx.answerCallbackQuery('Foydalanuvchi topilmadi');
      return;
    }

    await ctx.answerCallbackQuery('Eslatma vaqti yangilandi');
    await ctx.editMessageText(formatSettingsText(updated, '✅ Eslatma vaqti yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
  }
}

export async function handleSettingsTextInput(
  ctx: Context,
  pending: UserPendingState,
  text: string,
): Promise<boolean> {
  const from = ctx.from;
  if (!from) {
    return false;
  }

  if (pending.mode === 'settings_edit_budget') {
    const amount = parseAmountOnly(text);
    if (amount === null || amount <= 0) {
      await ctx.reply(
        "Summani to'g'ri kiriting (masalan: `1500000`, `1.5 mln` yoki `250`):",
        { parse_mode: 'Markdown' },
      );
      return true;
    }

    const updated = await updateUserSettings(from.id, { monthlyBudget: amount });
    await clearUserState(from.id);
    if (!updated) {
      await ctx.reply('Profil topilmadi. /start bosing.');
      return true;
    }

    await ctx.reply(formatSettingsText(updated, '✅ Oylik byudjet yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return true;
  }

  if (pending.mode === 'settings_edit_start_day') {
    const day = parseBudgetStartDay(text);
    if (day === null) {
      await ctx.reply("Iltimos, 1 dan 28 gacha bo'lgan butun son kiriting (masalan: `1` yoki `15`):", {
        parse_mode: 'Markdown',
      });
      return true;
    }

    const updated = await updateUserSettings(from.id, { budgetStartDay: day });
    await clearUserState(from.id);
    if (!updated) {
      await ctx.reply('Profil topilmadi. /start bosing.');
      return true;
    }

    await ctx.reply(formatSettingsText(updated, '✅ Boshlanish kuni yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return true;
  }

  if (pending.mode === 'settings_edit_reminder') {
    const hour = parseReminderHour(text);
    if (hour === null) {
      await ctx.reply(
        "Iltimos, 0 dan 23 gacha bo'lgan soatni kiriting (masalan: `21` yoki `21:00`):",
        { parse_mode: 'Markdown' },
      );
      return true;
    }

    const updated = await updateUserSettings(from.id, {
      reminderEnabled: true,
      reminderHour: hour,
    });
    await clearUserState(from.id);
    if (!updated) {
      await ctx.reply('Profil topilmadi. /start bosing.');
      return true;
    }

    await ctx.reply(formatSettingsText(updated, '✅ Eslatma vaqti yangilandi'), {
      reply_markup: buildSettingsKeyboard(config.supportUsername),
    });
    return true;
  }

  return false;
}
