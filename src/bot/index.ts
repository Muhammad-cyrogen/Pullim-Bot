import { Bot } from 'grammy';
import { config } from '../config.js';
import { reportUnexpectedError } from '../services/monitoring.js';
import { handleAdminCallback, handleAdminCommand } from './handlers/admin.js';
import { handleDeleteCallback, handleDeleteCommand } from './handlers/delete.js';
import { handleExpenseMessage } from './handlers/expense.js';
import { handleExpenseCallbacks } from './handlers/expense-actions.js';
import {
  handleGoalCallback,
  handlePeriodRolloverCallback,
} from './handlers/goals.js';
import { handleListCommand } from './handlers/list.js';
import {
  handleAddExpenseMenu,
  handleGoalsMenu,
  handleIncomeMenu,
  handleReportMenu,
  handleSettingsMenu,
  handleSupportMenu,
} from './handlers/menu.js';
import {
  handleOnboardingCallback,
  handleStartCommand,
} from './handlers/onboarding.js';
import { handleReportCallback } from './handlers/report.js';
import { handleHelpCommand, handleSettingsCallback } from './handlers/settings.js';
import { MENU_BUTTONS } from './keyboards.js';
import { clearUserState } from './state.js';

export function createBot(): Bot {
  const bot = new Bot(config.botToken);

  // Asosiy buyruqlar
  bot.command('start', handleStartCommand);
  bot.command('report', handleReportMenu);
  bot.command('goals', handleGoalsMenu);
  bot.command('settings', handleSettingsMenu);
  bot.command('help', handleHelpCommand);
  bot.command('list', async (ctx) => {
    if (ctx.from) {
      await clearUserState(ctx.from.id);
    }
    await handleListCommand(ctx);
  });
  bot.command('admin', handleAdminCommand);
  bot.command('delete', handleDeleteCommand);

  // Pastki menyu tugmalari
  bot.hears(MENU_BUTTONS.ADD_EXPENSE, handleAddExpenseMenu);
  bot.hears(MENU_BUTTONS.ADD_INCOME, handleIncomeMenu);
  bot.hears(MENU_BUTTONS.REPORT, handleReportMenu);
  bot.hears(MENU_BUTTONS.GOALS, handleGoalsMenu);
  bot.hears(MENU_BUTTONS.SETTINGS, handleSettingsMenu);
  bot.hears(MENU_BUTTONS.SUPPORT, handleSupportMenu);

  // Inline callback tugmalar
  bot.callbackQuery(/^ob:/, handleOnboardingCallback);
  bot.callbackQuery(/^set:/, handleSettingsCallback);
  bot.callbackQuery(/^adm:/, handleAdminCallback);
  bot.callbackQuery(/^del:/, handleDeleteCallback);
  bot.callbackQuery(/^rep:/, handleReportCallback);
  bot.callbackQuery(/^goal:/, handleGoalCallback);
  bot.callbackQuery(/^per:/, handlePeriodRolloverCallback);
  bot.callbackQuery(/^(tx:|add:cat:|flow:cancel)/, handleExpenseCallbacks);

  // Erkin matn orqali xarajat kiritish va faol kiritish/sozlash/broadcast oqimlari
  bot.on('message:text', handleExpenseMessage);

  bot.catch(async (err) => {
    const updateType = Object.keys(err.ctx.update).find((key) => key !== 'update_id');
    await reportUnexpectedError({
      source: 'bot',
      error: err.error,
      meta: {
        updateId: err.ctx.update.update_id,
        updateType,
      },
    });
    try {
      await err.ctx.reply("Xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.");
    } catch {
      // Ignore reply failure during error handling
    }
  });

  return bot;
}
