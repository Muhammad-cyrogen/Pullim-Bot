import type { Context } from 'grammy';
import { formatCategoryLabel } from '../../services/categories.js';
import { listRecentTransactions } from '../../services/transactions.js';
import { getUserByTelegramId } from '../../services/users.js';
import { formatCurrency } from '../../utils/format.js';

export async function handleListCommand(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  const [user, rows] = await Promise.all([
    getUserByTelegramId(userId),
    listRecentTransactions(userId, 20),
  ]);
  const currency = user?.currency ?? 'UZS';

  if (rows.length === 0) {
    await ctx.reply("Hozircha xarajatlar yo'q. Masalan, `kofe 18000` deb yozing.", {
      parse_mode: 'Markdown',
    });
    return;
  }

  const lines = rows.map((row, index) => {
    if (row.type === 'income') {
      return `${index + 1}. 💰 Daromad · ${row.title} — +${formatCurrency(row.amount, currency)}`;
    }
    if (row.type === 'savings_deposit') {
      return `${index + 1}. 🎯 Jamg'arma · ${row.title} — ${formatCurrency(row.amount, currency)}`;
    }
    if (row.type === 'savings_withdraw') {
      return `${index + 1}. ↩️ Qaytarish · ${row.title} — +${formatCurrency(row.amount, currency)}`;
    }
    const cat = formatCategoryLabel(row.category);
    return `${index + 1}. ${cat} · ${row.title} — ${formatCurrency(row.amount, currency)}`;
  });

  const totalExpense = rows
    .filter((row) => row.type === 'expense')
    .reduce((sum, row) => sum + Number(row.amount), 0);

  await ctx.reply(
    `Oxirgi yozuvlar (${rows.length} ta):\n\n${lines.join('\n')}\n\nJami xarajat: ${formatCurrency(totalExpense, currency)}`,
  );
}
