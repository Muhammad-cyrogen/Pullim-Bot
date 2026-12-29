import type { Context } from 'grammy';
import {
  formatAdminStatsText,
  getAdminStats,
  listBroadcastRecipientIds,
} from '../../services/admin.js';
import {
  DEFAULT_BROADCAST_DELAY_MS,
  formatBroadcastReportText,
  sendBroadcast,
} from '../../services/broadcast.js';
import { isAdminUser } from '../../services/users.js';
import {
  buildAdminBroadcastCancelKeyboard,
  buildAdminBroadcastConfirmKeyboard,
  buildAdminMenuKeyboard,
} from '../keyboards.js';
import {
  clearUserState,
  getUserState,
  setUserState,
  type UserPendingState,
} from '../state.js';

const UNAUTHORIZED_TEXT = '⛔ Bu buyruq faqat administratorlar uchun.';

export async function handleAdminCommand(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  if (!isAdminUser(userId)) {
    await ctx.reply(UNAUTHORIZED_TEXT);
    return;
  }

  await clearUserState(userId);
  const stats = await getAdminStats();

  await ctx.reply(formatAdminStatsText(stats), {
    reply_markup: buildAdminMenuKeyboard(),
  });
}

export async function handleAdminCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const userId = ctx.from?.id;
  if (!data || !userId || !data.startsWith('adm:')) {
    return;
  }

  if (!isAdminUser(userId)) {
    await ctx.answerCallbackQuery("Ruxsat yo'q");
    return;
  }

  if (data === 'adm:refresh') {
    await clearUserState(userId);
    const stats = await getAdminStats();
    await ctx.answerCallbackQuery('Yangilandi');
    try {
      await ctx.editMessageText(formatAdminStatsText(stats), {
        reply_markup: buildAdminMenuKeyboard(),
      });
    } catch {
      await ctx.reply(formatAdminStatsText(stats), {
        reply_markup: buildAdminMenuKeyboard(),
      });
    }
    return;
  }

  if (data === 'adm:cancel') {
    await clearUserState(userId);
    await ctx.answerCallbackQuery('Bekor qilindi');
    try {
      await ctx.editMessageText("❌ E'lon yuborish bekor qilindi.");
    } catch {
      // Ignore if message cannot be edited
    }
    return;
  }

  if (data === 'adm:broadcast') {
    await setUserState(userId, { mode: 'admin_broadcast_text' });
    await ctx.answerCallbackQuery();
    await ctx.reply(
      "📢 Barcha foydalanuvchilarga yuboriladigan e'lon matnini yozing:",
      {
        reply_markup: buildAdminBroadcastCancelKeyboard(),
      },
    );
    return;
  }

  if (data === 'adm:broadcast_send') {
    const pending = await getUserState(userId);
    if (pending?.mode !== 'admin_broadcast_confirm') {
      await ctx.answerCallbackQuery("E'lon sessiyasi tugagan");
      return;
    }

    const messageText = pending.text;
    await clearUserState(userId);

    const recipients = await listBroadcastRecipientIds();
    await ctx.answerCallbackQuery('Yuborilmoqda...');

    if (recipients.length === 0) {
      await ctx.editMessageText("ℹ️ Hozircha e'lon yuborish uchun foydalanuvchilar yo'q.");
      return;
    }

    await ctx.editMessageText(`⏳ E'lon ${recipients.length} ta foydalanuvchiga yuborilmoqda...`);

    const report = await sendBroadcast({
      recipients,
      messageText,
      sendMessage: (recipientId, formattedText) =>
        ctx.api.sendMessage(recipientId, formattedText),
      delayMs: DEFAULT_BROADCAST_DELAY_MS,
    });

    await ctx.editMessageText(formatBroadcastReportText(report));
  }
}

export async function handleAdminTextInput(
  ctx: Context,
  pending: UserPendingState,
  text: string,
): Promise<boolean> {
  const userId = ctx.from?.id;
  if (!userId || pending.mode !== 'admin_broadcast_text') {
    return false;
  }

  if (!isAdminUser(userId)) {
    await clearUserState(userId);
    await ctx.reply(UNAUTHORIZED_TEXT);
    return true;
  }

  const trimmed = text.trim();
  if (!trimmed) {
    await ctx.reply("E'lon matni bo'sh bo'lishi mumkin emas. Qayta yozing:", {
      reply_markup: buildAdminBroadcastCancelKeyboard(),
    });
    return true;
  }

  await setUserState(userId, {
    mode: 'admin_broadcast_confirm',
    text: trimmed,
  });

  const recipients = await listBroadcastRecipientIds();
  await ctx.reply(
    [
      "📢 E'lon ko'rinishi:",
      '',
      trimmed,
      '',
      `Jami qabul qiluvchilar: ${recipients.length} ta foydalanuvchi. Yuborilsinmi?`,
    ].join('\n'),
    {
      reply_markup: buildAdminBroadcastConfirmKeyboard(),
    },
  );
  return true;
}
