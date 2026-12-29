import type { Context } from 'grammy';
import type { CurrencyCode, User } from '../../db/schema.js';
import { parseAmountOnly } from '../../services/expense-parser.js';
import {
  completeOnboarding,
  ensureUser,
  formatReminderTime,
  parseBudgetStartDay,
  parseReminderHour,
} from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';
import {
  buildBudgetPresetsKeyboard,
  buildCurrencyKeyboard,
  buildMainMenuKeyboard,
  buildOnboardingRestartKeyboard,
  buildReminderHourKeyboard,
  buildStartDayKeyboard,
} from '../keyboards.js';
import {
  clearUserState,
  getUserState,
  setUserState,
  type UserPendingState,
} from '../state.js';

function formatWelcomeBackText(user: User): string {
  return [
    'Assalomu alaykum! Pullim botiga xush kelibsiz.',
    '',
    `💵 Oylik byudjet: ${formatCurrency(user.monthlyBudget, user.currency)}`,
    `💱 Valyuta: ${user.currency}`,
    `📅 Boshlanish kuni: har oyning ${user.budgetStartDay}-kuni`,
    `⏰ Kunlik eslatma: ${formatReminderTime(user.reminderHour, user.reminderEnabled)}`,
    '',
    'Xarajat yozish uchun chatga qisqa matn yuboring (`kofe 18000`, `taksi 15k`) yoki pastdagi menyudan foydalaning.',
  ].join('\n');
}

function buildStep1Text(): string {
  return [
    'Assalomu alaykum! Men Pullim botiman.',
    'Keling, 4 ta qisqa qadamda oylik byudjetingizni sozlab olamiz.',
    '',
    '1/4-qadam: Asosiy valyutani tanlang:',
  ].join('\n');
}

function buildStep2Text(currency: CurrencyCode): string {
  const example = currency === 'USD' ? '`250`' : '`1500000` yoki `1.5 mln`';
  return [
    `✅ Valyuta: ${currency}`,
    '',
    `2/4-qadam: Oylik byudjet summangizni tanlang yoki chatga yozing (masalan: ${example}):`,
  ].join('\n');
}

function buildStep3Text(currency: CurrencyCode, monthlyBudget: number): string {
  return [
    `✅ Oylik byudjet: ${formatCurrency(monthlyBudget, currency)}`,
    '',
    "3/4-qadam: Oylik byudjet har oyning qaysi kunidan boshlansin? (1–28 oralig'ida son yozing yoki tanlang):",
  ].join('\n');
}

function buildStep4Text(budgetStartDay: number): string {
  return [
    `✅ Boshlanish kuni: har oyning ${budgetStartDay}-kuni`,
    '',
    "4/4-qadam: Kunlik xarajat eslatmasi soat nechada kelsin? (0–23 oralig'ida soat yozing, masalan `21` yoki `21:00`, yoki tanlang):",
  ].join('\n');
}

async function finalizeOnboarding(
  ctx: Context,
  userId: number,
  data: {
    currency: CurrencyCode;
    monthlyBudget: number;
    budgetStartDay: number;
    reminderHour: number | null;
    reminderEnabled: boolean;
  },
  editExistingMessage: boolean,
): Promise<void> {
  const updated = await completeOnboarding(userId, data);
  await clearUserState(userId);

  const summary = [
    '🎉 Sozlash yakunlandi!',
    '',
    `💱 Valyuta: ${updated.currency}`,
    `💵 Oylik byudjet: ${formatCurrency(updated.monthlyBudget, updated.currency)}`,
    `📅 Boshlanish kuni: har oyning ${updated.budgetStartDay}-kuni`,
    `⏰ Kunlik eslatma: ${formatReminderTime(updated.reminderHour, updated.reminderEnabled)}`,
  ].join('\n');

  if (editExistingMessage) {
    try {
      await ctx.editMessageText(summary);
    } catch {
      await ctx.reply(summary);
    }
  } else {
    await ctx.reply(summary);
  }

  await ctx.reply(
    [
      'Endi xarajat yozishingiz mumkin! Chatga qisqa matn yuboring:',
      '• `kofe 18000`',
      '• `taksi 15k`',
      '• `lavash 25 ming`',
      '',
      "Sozlamalarni istalgan payt `⚙️ Sozlamalar` bo'limidan o'zgartira olasiz.",
    ].join('\n'),
    {
      parse_mode: 'Markdown',
      reply_markup: buildMainMenuKeyboard(),
    },
  );
}

export async function handleStartCommand(ctx: Context): Promise<void> {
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

  if (user.onboardingCompleted) {
    await ctx.reply(formatWelcomeBackText(user), {
      parse_mode: 'Markdown',
      reply_markup: buildMainMenuKeyboard(),
    });
    await ctx.reply('Byudjet sozlamalarini qaytadan boshlashni xohlaysizmi?', {
      reply_markup: buildOnboardingRestartKeyboard(),
    });
    return;
  }

  await ctx.reply(buildStep1Text(), {
    reply_markup: buildCurrencyKeyboard('ob'),
  });
}

export async function handleOnboardingCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const from = ctx.from;
  if (!data || !from || !data.startsWith('ob:')) {
    return;
  }

  await ensureUser({
    telegramUserId: from.id,
    username: from.username,
    firstName: from.first_name,
  });

  if (data === 'ob:restart') {
    await clearUserState(from.id);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(buildStep1Text(), {
      reply_markup: buildCurrencyKeyboard('ob'),
    });
    return;
  }

  if (data === 'ob:cur:UZS' || data === 'ob:cur:USD') {
    const currency: CurrencyCode = data.endsWith('USD') ? 'USD' : 'UZS';
    await setUserState(from.id, {
      mode: 'onboarding_budget',
      currency,
    });

    await ctx.answerCallbackQuery();
    await ctx.editMessageText(buildStep2Text(currency), {
      parse_mode: 'Markdown',
      reply_markup: buildBudgetPresetsKeyboard('ob', currency),
    });
    return;
  }

  if (data.startsWith('ob:bgt:')) {
    const amount = Number(data.split(':')[2]);
    if (!Number.isFinite(amount) || amount <= 0) {
      await ctx.answerCallbackQuery("Noto'g'ri summa");
      return;
    }

    const current = await getUserState(from.id);
    const currency: CurrencyCode =
      current?.mode === 'onboarding_budget'
        ? current.currency
        : amount <= 10_000
          ? 'USD'
          : 'UZS';
    await setUserState(from.id, {
      mode: 'onboarding_start_day',
      currency,
      monthlyBudget: amount,
    });

    await ctx.answerCallbackQuery();
    await ctx.editMessageText(buildStep3Text(currency, amount), {
      reply_markup: buildStartDayKeyboard('ob'),
    });
    return;
  }

  if (data.startsWith('ob:day:')) {
    const day = parseBudgetStartDay(data.split(':')[2] ?? '');
    if (day === null) {
      await ctx.answerCallbackQuery("Noto'g'ri kun");
      return;
    }

    const pending = await getSafeStartDayState(from.id);
    if (!pending) {
      await ctx.answerCallbackQuery('Sessiya tugagan, /start bosing');
      return;
    }

    await setUserState(from.id, {
      mode: 'onboarding_reminder',
      currency: pending.currency,
      monthlyBudget: pending.monthlyBudget,
      budgetStartDay: day,
    });

    await ctx.answerCallbackQuery();
    await ctx.editMessageText(buildStep4Text(day), {
      parse_mode: 'Markdown',
      reply_markup: buildReminderHourKeyboard('ob'),
    });
    return;
  }

  if (data.startsWith('ob:rem:')) {
    const rawHour = data.split(':')[2] ?? '';
    const pending = await getSafeReminderState(from.id);
    if (!pending) {
      await ctx.answerCallbackQuery('Sessiya tugagan, /start bosing');
      return;
    }

    if (rawHour === 'off') {
      await ctx.answerCallbackQuery('Saqlandi');
      await finalizeOnboarding(
        ctx,
        from.id,
        {
          currency: pending.currency,
          monthlyBudget: pending.monthlyBudget,
          budgetStartDay: pending.budgetStartDay,
          reminderHour: null,
          reminderEnabled: false,
        },
        true,
      );
      return;
    }

    const hour = parseReminderHour(rawHour);
    if (hour === null) {
      await ctx.answerCallbackQuery("Noto'g'ri soat");
      return;
    }

    await ctx.answerCallbackQuery('Saqlandi');
    await finalizeOnboarding(
      ctx,
      from.id,
      {
        currency: pending.currency,
        monthlyBudget: pending.monthlyBudget,
        budgetStartDay: pending.budgetStartDay,
        reminderHour: hour,
        reminderEnabled: true,
      },
      true,
    );
  }
}

async function getSafeStartDayState(
  userId: number,
): Promise<{ currency: CurrencyCode; monthlyBudget: number } | null> {
  const current = await getUserState(userId);
  if (current?.mode === 'onboarding_start_day') {
    return {
      currency: current.currency,
      monthlyBudget: current.monthlyBudget,
    };
  }
  return null;
}

async function getSafeReminderState(
  userId: number,
): Promise<{ currency: CurrencyCode; monthlyBudget: number; budgetStartDay: number } | null> {
  const current = await getUserState(userId);
  if (current?.mode === 'onboarding_reminder') {
    return {
      currency: current.currency,
      monthlyBudget: current.monthlyBudget,
      budgetStartDay: current.budgetStartDay,
    };
  }
  return null;
}

export async function handleOnboardingTextInput(
  ctx: Context,
  pending: UserPendingState,
  text: string,
): Promise<boolean> {
  const from = ctx.from;
  if (!from) {
    return false;
  }

  if (pending.mode === 'onboarding_budget') {
    const amount = parseAmountOnly(text);
    if (amount === null || amount <= 0) {
      const example = pending.currency === 'USD' ? '`250`' : '`1500000` yoki `1.5 mln`';
      await ctx.reply(
        `Summani to'g'ri kiriting (masalan: ${example}) yoki yuqoridagi tugmalardan birini tanlang:`,
        {
          parse_mode: 'Markdown',
          reply_markup: buildBudgetPresetsKeyboard('ob', pending.currency),
        },
      );
      return true;
    }

    await setUserState(from.id, {
      mode: 'onboarding_start_day',
      currency: pending.currency,
      monthlyBudget: amount,
    });

    await ctx.reply(buildStep3Text(pending.currency, amount), {
      reply_markup: buildStartDayKeyboard('ob'),
    });
    return true;
  }

  if (pending.mode === 'onboarding_start_day') {
    const day = parseBudgetStartDay(text);
    if (day === null) {
      await ctx.reply(
        "Iltimos, 1 dan 28 gacha bo'lgan butun son yozing (masalan: `1` yoki `15`) yoki tugmadan tanlang:",
        {
          parse_mode: 'Markdown',
          reply_markup: buildStartDayKeyboard('ob'),
        },
      );
      return true;
    }

    await setUserState(from.id, {
      mode: 'onboarding_reminder',
      currency: pending.currency,
      monthlyBudget: pending.monthlyBudget,
      budgetStartDay: day,
    });

    await ctx.reply(buildStep4Text(day), {
      parse_mode: 'Markdown',
      reply_markup: buildReminderHourKeyboard('ob'),
    });
    return true;
  }

  if (pending.mode === 'onboarding_reminder') {
    const hour = parseReminderHour(text);
    if (hour === null) {
      await ctx.reply(
        "Iltimos, 0 dan 23 gacha bo'lgan soatni kiriting (masalan: `21` yoki `21:00`) yoki pastdagi tugmalardan tanlang:",
        {
          parse_mode: 'Markdown',
          reply_markup: buildReminderHourKeyboard('ob'),
        },
      );
      return true;
    }

    await finalizeOnboarding(
      ctx,
      from.id,
      {
        currency: pending.currency,
        monthlyBudget: pending.monthlyBudget,
        budgetStartDay: pending.budgetStartDay,
        reminderHour: hour,
        reminderEnabled: true,
      },
      false,
    );
    return true;
  }

  return false;
}
