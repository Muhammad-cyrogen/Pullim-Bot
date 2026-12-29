import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateDailyBudgetMetrics,
  countRemainingDays,
  formatBudgetSummaryLines,
  formatLimitWarning,
  summarizePeriodTransactions,
} from './budget.js';
import { calculateBudgetPeriodBounds, getDaysInMonth } from './users.js';

describe('calculateDailyBudgetMetrics', () => {
  it('calculates dynamic daily limit for 900 000 budget over 30 days and adjusts next day', () => {
    // 1-kun: 900 000 / 30 = 30 000; bugun 15 000 sarflandi (50%)
    const day1 = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 0,
      totalExpense: 15_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 15_000,
      remainingDays: 30,
    });

    assert.equal(day1.hasBudget, true);
    assert.equal(day1.dailyLimit, 30_000);
    assert.equal(day1.dailyRemaining, 15_000);
    assert.equal(day1.remainingPeriodBudget, 885_000);
    assert.equal(day1.dailyUsagePercent, 50);
    assert.equal(day1.warningLevel, 'none');

    // 2-kun (29 kun qoldi): kecha kam sarflangani uchun kunlik limit oshadi (885 000 / 29 = 30 517.24)
    const day2LowSpend = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 0,
      totalExpense: 15_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 0,
      remainingDays: 29,
    });
    assert.equal(day2LowSpend.dailyLimit, 30_517.24);

    // Agar kecha 60 000 sarflangan bo'lsa, 2-kun limiti kamayadi (840 000 / 29 = 28 965.52)
    const day2HighSpend = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 0,
      totalExpense: 60_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 0,
      remainingDays: 29,
    });
    assert.equal(day2HighSpend.dailyLimit, 28_965.52);
  });

  it('triggers 80% warning and 100% exceeded alert with accurate negative balance', () => {
    // 24 000 / 30 000 = 80%
    const at80 = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 0,
      totalExpense: 24_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 24_000,
      remainingDays: 30,
    });
    assert.equal(at80.warningLevel, 'warning_80');
    assert.equal(at80.dailyRemaining, 6_000);
    const warn80 = formatLimitWarning(at80, 'UZS');
    assert.ok(warn80 && warn80.includes('80%'));

    // 35 000 / 30 000 = 116.7% -> minus balans (-5 000)
    const over100 = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 0,
      totalExpense: 35_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 35_000,
      remainingDays: 30,
    });
    assert.equal(over100.warningLevel, 'exceeded_100');
    assert.equal(over100.dailyRemaining, -5_000);
    const warn100 = formatLimitWarning(over100, 'UZS');
    assert.ok(warn100 && warn100.includes("-5 000 so'm"));
  });

  it('immediately recalculates budget and daily limit on extra income and savings transfers', () => {
    // +150 000 daromad -> 1 050 000 / 30 = 35 000
    const withIncome = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 150_000,
      totalExpense: 15_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 15_000,
      remainingDays: 30,
    });
    assert.equal(withIncome.effectiveBudget, 1_050_000);
    assert.equal(withIncome.dailyLimit, 35_000);
    assert.equal(withIncome.dailyRemaining, 20_000);
    assert.equal(withIncome.remainingPeriodBudget, 1_035_000);

    // Maqsadga 300 000 ajratildi va 60 000 qaytarildi -> 1 050 000 - 240 000 = 810 000 / 30 = 27 000
    const withSavings = calculateDailyBudgetMetrics({
      initialBudget: 900_000,
      totalIncome: 150_000,
      totalExpense: 15_000,
      totalSavingsDeposit: 300_000,
      totalSavingsWithdraw: 60_000,
      todaySpent: 15_000,
      remainingDays: 30,
    });
    assert.equal(withSavings.effectiveBudget, 810_000);
    assert.equal(withSavings.dailyLimit, 27_000);
    assert.equal(withSavings.dailyRemaining, 12_000);
  });

  it('handles unset zero budget gracefully without false warnings', () => {
    const noBudget = calculateDailyBudgetMetrics({
      initialBudget: 0,
      totalIncome: 0,
      totalExpense: 18_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 18_000,
      remainingDays: 15,
    });

    assert.equal(noBudget.hasBudget, false);
    assert.equal(noBudget.warningLevel, 'none');
    assert.equal(formatLimitWarning(noBudget, 'UZS'), null);
    const lines = formatBudgetSummaryLines(noBudget, 'UZS');
    assert.match(lines[0] ?? '', /oylik byudjet belgilang/i);
  });

  it('handles already exhausted monthly budget with negative daily balance', () => {
    const exhausted = calculateDailyBudgetMetrics({
      initialBudget: 300_000,
      totalIncome: 0,
      totalExpense: 340_000,
      totalSavingsDeposit: 0,
      totalSavingsWithdraw: 0,
      todaySpent: 20_000,
      remainingDays: 10,
    });
    assert.equal(exhausted.dailyLimit, 0);
    assert.equal(exhausted.dailyRemaining, -40_000);
    assert.equal(exhausted.remainingPeriodBudget, -40_000);
    assert.equal(exhausted.warningLevel, 'exceeded_100');
  });
});

describe('summarizePeriodTransactions', () => {
  it('separates expense, income, savings_deposit, savings_withdraw, and today expenses', () => {
    const todayStart = new Date('2026-12-28T19:00:00.000Z');
    const todayEnd = new Date('2026-12-29T19:00:00.000Z');

    const summary = summarizePeriodTransactions(
      [
        { type: 'expense', amount: '20000.00', createdAt: new Date('2026-12-27T10:00:00.000Z') },
        { type: 'expense', amount: '18000.00', createdAt: new Date('2026-12-29T08:00:00.000Z') },
        { type: 'income', amount: '150000.00', createdAt: new Date('2026-12-29T09:00:00.000Z') },
        { type: 'savings_deposit', amount: '50000.00', createdAt: new Date('2026-12-29T10:00:00.000Z') },
        { type: 'savings_withdraw', amount: '10000.00', createdAt: new Date('2026-12-29T11:00:00.000Z') },
      ],
      { start: todayStart, end: todayEnd },
    );

    assert.equal(summary.totalExpense, 38_000);
    assert.equal(summary.todayExpense, 18_000);
    assert.equal(summary.totalIncome, 150_000);
    assert.equal(summary.totalSavingsDeposit, 50_000);
    assert.equal(summary.totalSavingsWithdraw, 10_000);
  });
});

describe('29-31 date month rollover edge cases', () => {
  it('computes month lengths accurately for regular and leap years', () => {
    assert.equal(getDaysInMonth(2026, 1), 28); // Feb 2026
    assert.equal(getDaysInMonth(2028, 1), 29); // Feb 2028 (leap year)
    assert.equal(getDaysInMonth(2026, 3), 30); // Apr 2026
    assert.equal(getDaysInMonth(2026, 0), 31); // Jan 2026
  });

  it('handles startDay 31 across Jan -> Feb -> Mar -> Apr without Date overflow', () => {
    // 2026-01-31 12:00 UTC+5 = 2026-01-31T07:00:00Z
    const jan31 = new Date('2026-01-31T07:00:00.000Z');
    const b1 = calculateBudgetPeriodBounds(31, jan31);
    assert.equal(b1.startsAt.toISOString(), '2026-01-30T19:00:00.000Z'); // Jan 31 00:00+05
    assert.equal(b1.endsAt.toISOString(), '2026-02-27T19:00:00.000Z'); // Feb 28 00:00+05
    assert.equal(countRemainingDays(b1.endsAt, jan31), 28);

    // 2026-02-28 12:00 UTC+5 -> new period Feb 28 .. Mar 31 (31 days)
    const feb28 = new Date('2026-02-28T07:00:00.000Z');
    const b2 = calculateBudgetPeriodBounds(31, feb28);
    assert.equal(b2.startsAt.toISOString(), '2026-02-27T19:00:00.000Z');
    assert.equal(b2.endsAt.toISOString(), '2026-03-30T19:00:00.000Z');
    assert.equal(countRemainingDays(b2.endsAt, feb28), 31);

    // 2026-03-31 12:00 UTC+5 -> new period Mar 31 .. Apr 30 (30 days)
    const mar31 = new Date('2026-03-31T07:00:00.000Z');
    const b3 = calculateBudgetPeriodBounds(31, mar31);
    assert.equal(b3.startsAt.toISOString(), '2026-03-30T19:00:00.000Z');
    assert.equal(b3.endsAt.toISOString(), '2026-04-29T19:00:00.000Z');
    assert.equal(countRemainingDays(b3.endsAt, mar31), 30);
  });

  it('handles leap year Feb 29 transitions accurately', () => {
    // 2028 is a leap year; startDay = 30 on Feb 28 -> Jan 30 .. Feb 29 (1 day left)
    const feb28Leap = new Date('2028-02-28T07:00:00.000Z');
    const bBefore = calculateBudgetPeriodBounds(30, feb28Leap);
    assert.equal(bBefore.startsAt.toISOString(), '2028-01-29T19:00:00.000Z');
    assert.equal(bBefore.endsAt.toISOString(), '2028-02-28T19:00:00.000Z'); // Feb 29 00:00+05
    assert.equal(countRemainingDays(bBefore.endsAt, feb28Leap), 1);

    // 2028-02-29 12:00 UTC+5 -> Feb 29 .. Mar 30 (30 days)
    const feb29Leap = new Date('2028-02-29T07:00:00.000Z');
    const bOn29 = calculateBudgetPeriodBounds(30, feb29Leap);
    assert.equal(bOn29.startsAt.toISOString(), '2028-02-28T19:00:00.000Z');
    assert.equal(bOn29.endsAt.toISOString(), '2028-03-29T19:00:00.000Z');
    assert.equal(countRemainingDays(bOn29.endsAt, feb29Leap), 30);

    // startDay = 1 on Jan 31 -> 1 day left; on Feb 1 -> 28 days (2026) vs 29 days (2028)
    const jan31 = new Date('2026-01-31T07:00:00.000Z');
    const janBounds = calculateBudgetPeriodBounds(1, jan31);
    assert.equal(countRemainingDays(janBounds.endsAt, jan31), 1);

    const feb01Leap = new Date('2028-02-01T07:00:00.000Z');
    const febLeapBounds = calculateBudgetPeriodBounds(1, feb01Leap);
    assert.equal(countRemainingDays(febLeapBounds.endsAt, feb01Leap), 29);
  });
});
