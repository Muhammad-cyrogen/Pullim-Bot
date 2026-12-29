import { Bot } from 'grammy';
import { config } from '../config.js';
import { ensureUser } from '../services/users.js';
import { handleExpenseMessage } from './handlers/expense.js';
import { handleExpenseCallbacks } from './handlers/expense-actions.js';
import { handleListCommand } from './handlers/list.js';
import {
  handleAddExpenseMenu,
  handleGoalsMenu,
  handleIncomeMenu,
  handleReportMenu,
  handleSettingsMenu,
} from './handlers/menu.js';
import { handleReportCallback } from './handlers/report.js';
import { MENU_BUTTONS, buildMainMenuKeyboard } from './keyboards.js';
import { clearUserState } from './state.js';

export function createBot(): Bot {
  const bot = new Bot(config.botToken);

  bot.command('start', async (ctx) => {
    if (ctx.from) {
      clearUserState(ctx.from.id);
      await ensureUser({
        telegramUserId: ctx.from.id,
        username: ctx.from.username,
        firstName: ctx.from.first_name,
      });
    }

    await ctx.reply(
      [
        'Assalomu alaykum! Men Pullim botiman.',
        '',
        'Xarajat yozish uchun shunchaki chatga qisqa matn yuboring:',
        '• `kofe 18000`',
        '• `taksi 15k`',
        '• `lavash 25 ming`',
        '',
        'Yoki pastdagi tugmalar menyusidan foydalaning.',
      ].join('\n'),
      {
        parse_mode: 'Markdown',
        reply_markup: buildMainMenuKeyboard(),
      },
    );
  });

  bot.command('list', async (ctx) => {
    if (ctx.from) {
      clearUserState(ctx.from.id);
    }
    await handleListCommand(ctx);
  });

  // Pastki menyu tugmalari
  bot.hears(MENU_BUTTONS.ADD_EXPENSE, handleAddExpenseMenu);
  bot.hears(MENU_BUTTONS.ADD_INCOME, handleIncomeMenu);
  bot.hears(MENU_BUTTONS.REPORT, handleReportMenu);
  bot.hears(MENU_BUTTONS.GOALS, handleGoalsMenu);
  bot.hears(MENU_BUTTONS.SETTINGS, handleSettingsMenu);

  // Inline callback tugmalar
  bot.callbackQuery(/^rep:/, handleReportCallback);
  bot.callbackQuery(/^(tx:|add:cat:|flow:cancel)/, handleExpenseCallbacks);

  // Erkin matn orqali xarajat kiritish va faol kiritish/tahrirlash oqimlari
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
