import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildExpenseReportSummary,
  formatExpenseReportText,
  getReportDateRange,
} from './reports.js';

describe('getReportDateRange', () => {
  it('calculates Tashkent UTC+5 boundaries for today, week (Monday start), and month', () => {
    // 2026-12-29 is Tuesday; 15:50 UTC+5 = 10:50 UTC
    const now = new Date('2026-12-29T10:50:00.000Z');

    const today = getReportDateRange('today', now);
    assert.equal(today.start.toISOString(), '2026-12-28T19:00:00.000Z');
    assert.equal(today.end.toISOString(), '2026-12-29T19:00:00.000Z');

    const week = getReportDateRange('week', now);
    // Monday 2026-12-28 00:00 UTC+5 = 2026-12-27T19:00:00.000Z
    assert.equal(week.start.toISOString(), '2026-12-27T19:00:00.000Z');
    assert.equal(week.end.toISOString(), '2026-12-29T19:00:00.000Z');

    const month = getReportDateRange('month', now);
    assert.equal(month.start.toISOString(), '2026-11-30T19:00:00.000Z');
    assert.equal(month.end.toISOString(), '2026-12-31T19:00:00.000Z');
  });
});

describe('buildExpenseReportSummary & formatExpenseReportText', () => {
  it('aggregates categories sorted descending by amount with percentages', () => {
    const summary = buildExpenseReportSummary('month', [
      {
        categoryId: 1,
        categorySlug: 'ovqat',
        categoryName: 'Ovqat',
        categoryEmoji: '🍽',
        categoryColor: '#F97316',
        amount: '35000.00',
      },
      {
        categoryId: 1,
        categorySlug: 'ovqat',
        categoryName: 'Ovqat',
        categoryEmoji: '🍽',
        categoryColor: '#F97316',
        amount: '15000.00',
      },
      {
        categoryId: 2,
        categorySlug: 'yolkira',
        categoryName: "Yo'lkira",
        categoryEmoji: '🚕',
        categoryColor: '#3B82F6',
        amount: '50000.00',
      },
    ]);

    assert.equal(summary.totalAmount, 100000);
    assert.equal(summary.transactionCount, 3);
    assert.equal(summary.items.length, 2);
    assert.equal(summary.items[0]?.percentage, 50);
    assert.equal(summary.items[1]?.percentage, 50);

    const text = formatExpenseReportText(summary);
    assert.match(text, /📊 Hisobot — Shu oy/);
    assert.match(text, /100 000 so'm \(3 ta yozuv\)/);
    assert.match(text, /Ovqat — 50 000 so'm \(50%\)/);
  });

  it('returns empty message when no expenses exist for any period', () => {
    for (const period of ['today', 'week', 'month'] as const) {
      const summary = buildExpenseReportSummary(period, [], 'USD');
      assert.equal(summary.totalAmount, 0);
      assert.equal(summary.transactionCount, 0);
      assert.deepEqual(summary.items, []);
      const text = formatExpenseReportText(summary);
      assert.match(text, /Bu davrda hali xarajat yozilmagan/);
    }
  });
});
