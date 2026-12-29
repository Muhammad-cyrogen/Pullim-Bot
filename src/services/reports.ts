import { and, eq, gte, lt } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  categories,
  transactions,
  users,
  type CurrencyCode,
} from '../db/schema.js';
import type { ReportPeriodKey } from '../bot/keyboards.js';
import { assertValidTelegramUserId } from './transactions.js';
import { formatCurrency } from '../utils/format.js';

export const TASHKENT_OFFSET_MINUTES = 300; // UTC+5

export const REPORT_PERIOD_LABELS: Record<ReportPeriodKey, string> = {
  today: 'Bugun',
  week: 'Shu hafta',
  month: 'Shu oy',
};

export interface ReportDateRange {
  start: Date;
  end: Date;
}

export interface ReportRowInput {
  categoryId: number | null;
  categorySlug: string | null;
  categoryName: string | null;
  categoryEmoji: string | null;
  categoryColor: string | null;
  amount: number | string;
}

export interface CategoryReportItem {
  categoryId: number | null;
  slug: string;
  name: string;
  emoji: string;
  color: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface ExpenseReportSummary {
  period: ReportPeriodKey;
  periodLabel: string;
  currency: CurrencyCode;
  totalAmount: number;
  transactionCount: number;
  items: CategoryReportItem[];
}

export function getReportDateRange(
  period: ReportPeriodKey,
  now: Date = new Date(),
  offsetMinutes: number = TASHKENT_OFFSET_MINUTES,
): ReportDateRange {
  const offsetMs = offsetMinutes * 60 * 1000;
  const shifted = new Date(now.getTime() + offsetMs);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const date = shifted.getUTCDate();

  let startLocalMs: number;
  let endLocalMs: number;

  if (period === 'today') {
    startLocalMs = Date.UTC(year, month, date, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year, month, date + 1, 0, 0, 0, 0);
  } else if (period === 'week') {
    // Monday-based week (Mon = 0, Sun = 6)
    const mondayOffset = (shifted.getUTCDay() + 6) % 7;
    startLocalMs = Date.UTC(year, month, date - mondayOffset, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year, month, date + 1, 0, 0, 0, 0);
  } else {
    startLocalMs = Date.UTC(year, month, 1, 0, 0, 0, 0);
    endLocalMs = Date.UTC(year, month + 1, 1, 0, 0, 0, 0);
  }

  return {
    start: new Date(startLocalMs - offsetMs),
    end: new Date(endLocalMs - offsetMs),
  };
}

export function buildExpenseReportSummary(
  period: ReportPeriodKey,
  rows: ReportRowInput[],
  currency: CurrencyCode = 'UZS',
): ExpenseReportSummary {
  const grouped = new Map<string, Omit<CategoryReportItem, 'percentage'>>();
  let totalAmount = 0;

  for (const row of rows) {
    const amount = Number(row.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      continue;
    }

    totalAmount += amount;

    const slug = row.categorySlug ?? 'boshqa';
    const existing = grouped.get(slug);

    if (existing) {
      existing.amount += amount;
      existing.count += 1;
    } else {
      grouped.set(slug, {
        categoryId: row.categoryId,
        slug,
        name: row.categoryName ?? 'Boshqa',
        emoji: row.categoryEmoji ?? '📦',
        color: row.categoryColor ?? '#64748B',
        amount,
        count: 1,
      });
    }
  }

  totalAmount = Math.round(totalAmount * 100) / 100;

  const items: CategoryReportItem[] = Array.from(grouped.values())
    .sort((a, b) => b.amount - a.amount)
    .map((entry) => {
      const roundedAmount = Math.round(entry.amount * 100) / 100;
      const rawPct = totalAmount > 0 ? (roundedAmount / totalAmount) * 100 : 0;
      const percentage = Math.round(rawPct * 10) / 10;
      return {
        ...entry,
        amount: roundedAmount,
        percentage,
      };
    });

  return {
    period,
    periodLabel: REPORT_PERIOD_LABELS[period],
    currency,
    totalAmount,
    transactionCount: rows.length,
    items,
  };
}

export function formatPercentage(pct: number): string {
  if (pct > 0 && pct < 1) {
    return `${pct.toFixed(1)}%`;
  }
  return `${Math.round(pct)}%`;
}

export function formatExpenseReportText(report: ExpenseReportSummary): string {
  const header = `📊 Hisobot — ${report.periodLabel}`;

  if (report.transactionCount === 0 || report.items.length === 0) {
    return `${header}\n\nBu davrda hali xarajat yozilmagan.`;
  }

  const lines = report.items.map(
    (item) =>
      `${item.emoji} ${item.name} — ${formatCurrency(item.amount, report.currency)} (${formatPercentage(item.percentage)})`,
  );

  return [
    header,
    '',
    `Jami xarajat: ${formatCurrency(report.totalAmount, report.currency)} (${report.transactionCount} ta yozuv)`,
    '',
    ...lines,
  ].join('\n');
}

export async function getExpenseReport(
  telegramUserId: number,
  period: ReportPeriodKey,
  now: Date = new Date(),
): Promise<ExpenseReportSummary> {
  assertValidTelegramUserId(telegramUserId);
  const db = getDb();
  const range = getReportDateRange(period, now);

  const [userRow] = await db
    .select({ currency: users.currency })
    .from(users)
    .where(eq(users.telegramUserId, telegramUserId))
    .limit(1);

  const currency: CurrencyCode = userRow?.currency ?? 'UZS';

  const rows = await db
    .select({
      categoryId: categories.id,
      categorySlug: categories.slug,
      categoryName: categories.name,
      categoryEmoji: categories.emoji,
      categoryColor: categories.color,
      amount: transactions.amount,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        eq(transactions.telegramUserId, telegramUserId),
        eq(transactions.type, 'expense'),
        gte(transactions.createdAt, range.start),
        lt(transactions.createdAt, range.end),
      ),
    );

  return buildExpenseReportSummary(period, rows, currency);
}
