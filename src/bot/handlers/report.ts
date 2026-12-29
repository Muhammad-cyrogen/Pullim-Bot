import { InputFile, type Context } from 'grammy';
import { renderReportChartPng } from '../../services/chart.js';
import {
  formatExpenseReportText,
  getExpenseReport,
} from '../../services/reports.js';
import {
  buildReportPeriodKeyboard,
  type ReportPeriodKey,
} from '../keyboards.js';
import { clearUserState } from '../state.js';

function isReportPeriod(value: string | undefined): value is ReportPeriodKey {
  return value === 'today' || value === 'week' || value === 'month';
}

export async function handleReportMenu(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    return;
  }

  await clearUserState(userId);
  await ctx.reply('📊 Hisobot davrini tanlang:', {
    reply_markup: buildReportPeriodKeyboard(),
  });
}

export async function handleReportCallback(ctx: Context): Promise<void> {
  const data = ctx.callbackQuery?.data;
  const userId = ctx.from?.id;

  if (!data || !userId || !data.startsWith('rep:')) {
    return;
  }

  const period = data.split(':')[1];
  if (!isReportPeriod(period)) {
    await ctx.answerCallbackQuery("Noto'g'ri davr");
    return;
  }

  await ctx.answerCallbackQuery('Hisobot tayyorlanmoqda...');

  const report = await getExpenseReport(userId, period);
  const text = formatExpenseReportText(report);
  const keyboard = buildReportPeriodKeyboard(period);

  if (report.transactionCount === 0 || report.items.length === 0) {
    await ctx.reply(text, { reply_markup: keyboard });
    return;
  }

  const pngBuffer = renderReportChartPng(report);
  await ctx.replyWithPhoto(new InputFile(pngBuffer, `pullim-hisobot-${period}.png`), {
    caption: text,
    reply_markup: keyboard,
  });
}
