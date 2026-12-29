import type { Context } from 'grammy';
import { deleteUserAccount } from '../../services/users.js';
import {
  buildDeleteStep1Keyboard,
  buildDeleteStep2Keyboard,
} from '../keyboards.js';
import { clearUserState } from '../state.js';

const STEP_1_TEXT = [
  "⚠️ Barcha ma'lumotlaringizni o'chirish (1/2-bosqich)",
  '',
  "Bu amal sizning profilingiz, barcha xarajatlaringiz, daromadlaringiz, oylik byudjet davrlaringiz va jamg'arma maqsadlaringizni bazadan butunlay o'chiradi.",
  '',
  'Davom etishni xohlaysizmi?',
].join('\n');

const STEP_2_TEXT = [
  '🚨 Oxirgi tasdiq (2/2-bosqich)',
  '',
  "O'chirilgan ma'lumotlarni qayta tiklab bo'lmaydi. Haqiqatan ham barcha ma'lumotlaringizni o'chirmoqchimisiz?",
].join('\n');

export async function handleDeleteCommand(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  await clearUserState(userId);
  await ctx.reply(STEP_1_TEXT, {
    reply_markup: buildDeleteStep1Keyboard(),
  });
}

export async function handleDeleteCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const userId = ctx.from?.id;
  if (!data || !userId || !data.startsWith('del:')) {
    return;
  }

  if (data === 'del:step1') {
    await clearUserState(userId);
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(STEP_1_TEXT, {
      reply_markup: buildDeleteStep1Keyboard(),
    });
    return;
  }

  if (data === 'del:step2') {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(STEP_2_TEXT, {
      reply_markup: buildDeleteStep2Keyboard(),
    });
    return;
  }

  if (data === 'del:cancel') {
    await clearUserState(userId);
    await ctx.answerCallbackQuery('Bekor qilindi');
    try {
      await ctx.editMessageText("✅ Ma'lumotlaringiz saqlab qolindi.");
    } catch {
      // Ignore if message cannot be edited
    }
    return;
  }

  if (data === 'del:confirm') {
    await clearUserState(userId);
    const deleted = await deleteUserAccount(userId);
    await ctx.answerCallbackQuery(deleted ? "O'chirildi" : 'Topilmadi');

    const finalText = deleted
      ? [
          "✅ Barcha ma'lumotlaringiz (xarajatlar, byudjetlar, maqsadlar va profil) bazadan to'liq o'chirildi.",
          '',
          'Istalgan payt /start bosib botdan qaytadan foydalanishingiz mumkin.',
        ].join('\n')
      : "Sizga tegishli saqlangan ma'lumot topilmadi. Istalgan payt /start bosib boshlashingiz mumkin.";

    await ctx.editMessageText(finalText);
  }
}
