import type { Context } from 'grammy';
import { SEED_USER_ID } from '../../db/schema.js';
import { formatCategoryLabel } from '../../services/categories.js';
import { listRecentTransactions } from '../../services/transactions.js';
import { formatCurrency } from '../../utils/format.js';

export async function handleListCommand(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  const rows = await listRecentTransactions(userId, 20);
  if (rows.length === 0) {
    await ctx.reply("Hozircha xarajatlar yo'q. Masalan, `kofe 18000` deb yozing.", {
      parse_mode: 'Markdown',
    });
    return;
  }

  const lines = rows.map((row, index) => {
    const tag = row.telegramUserId === SEED_USER_ID ? ' (namuna)' : '';
    const cat = formatCategoryLabel(row.category);
    return `${index + 1}. ${cat} · ${row.title} — ${formatCurrency(row.amount)}${tag}`;
  });

  const total = rows.reduce((sum, row) => sum + Number(row.amount), 0);

  await ctx.reply(
    `Oxirgi xarajatlar (${rows.length} ta):\n\n${lines.join('\n')}\n\nJami: ${formatCurrency(total)}`,
  );
}
