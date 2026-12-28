import type { Context } from 'grammy';
import { parseExpenseText } from '../../services/expense-parser.js';
import { createTransaction } from '../../services/transactions.js';
import { formatAmount } from '../../utils/format.js';

export async function handleExpenseMessage(ctx: Context): Promise<void> {
  const text = ctx.message?.text;
  const userId = ctx.from?.id;

  if (!text || !userId) {
    return;
  }

  const parsed = parseExpenseText(text);
  if (!parsed) {
    await ctx.reply(
      "Xarajat kiritish uchun nom va summani yozing.\nMasalan: `kofe 18000` yoki `18000 kofe`",
      { parse_mode: 'Markdown' },
    );
    return;
  }

  const saved = await createTransaction({
    telegramUserId: userId,
    title: parsed.title,
    amount: parsed.amount,
  });

  await ctx.reply(`✅ Saqlandi: ${saved.title} — ${formatAmount(saved.amount)}`);
}
