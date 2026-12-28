import { Bot } from 'grammy';
import { config } from '../config.js';
import { handleExpenseMessage } from './handlers/expense.js';
import { handleListCommand } from './handlers/list.js';

export function createBot(): Bot {
  const bot = new Bot(config.botToken);

  bot.command('start', async (ctx) => {
    await ctx.reply(
      "Assalomu alaykum! Men Pullim botiman.\n\nXarajat yozish uchun shunchaki matn yuboring:\n• kofe 18000\n• 18000 kofe\n\nSaqlangan xarajatlarni ko'rish uchun: /list",
    );
  });

  bot.command('list', handleListCommand);
  bot.on('message:text', handleExpenseMessage);

  bot.catch(async (err) => {
    console.error('Bot xatosi:', err.error);
    try {
      await err.ctx.reply("Xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.");
    } catch {
      // Ignore reply failure during error handling
    }
  });

  return bot;
}
