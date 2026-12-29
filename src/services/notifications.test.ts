import assert from 'node:assert/strict';
import test from 'node:test';
import type { InlineKeyboard } from 'grammy';
import type { SavingsGoal } from '../db/schema.js';
import { calculateDailyBudgetMetrics } from './budget.js';
import { verifyCronRequest } from './cron-auth.js';
import {
  buildDailyReminderText,
  buildRolloverNotificationPayload,
  getTashkentDateParts,
  processReminderBatch,
  processRolloverBatch,
  type ReminderCandidate,
} from './notifications.js';
import { POST as remindersPost } from '../../api/cron/reminders.js';
import { POST as rolloverPost } from '../../api/cron/rollover.js';

function makeGoal(id: number, title: string): SavingsGoal {
  const now = new Date('2026-12-01T00:00:00.000Z');
  return {
    id,
    telegramUserId: 1001,
    title,
    targetAmount: '5000000.00',
    savedAmount: '1000000.00',
    status: 'active',
    completedAt: null,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

test('verifyCronRequest enforces CRON_SECRET via Bearer or x-cron-secret headers', () => {
  const noSecretReq = new Request('https://example.com/api/cron/reminders');
  assert.deepEqual(verifyCronRequest(noSecretReq, null), {
    ok: false,
    status: 500,
    error: 'CRON_SECRET server muhitida sozlanmagan.',
  });

  assert.equal(verifyCronRequest(noSecretReq, 'super-secret').ok, false);
  const wrongReq = new Request('https://example.com/api/cron/reminders', {
    headers: { Authorization: 'Bearer wrong-secret' },
  });
  const wrongResult = verifyCronRequest(wrongReq, 'super-secret');
  assert.equal(wrongResult.ok, false);
  if (!wrongResult.ok) {
    assert.equal(wrongResult.status, 401);
  }

  const bearerReq = new Request('https://example.com/api/cron/reminders', {
    headers: { Authorization: 'Bearer super-secret' },
  });
  assert.deepEqual(verifyCronRequest(bearerReq, 'super-secret'), { ok: true });

  const headerReq = new Request('https://example.com/api/cron/reminders', {
    headers: { 'x-cron-secret': 'super-secret' },
  });
  assert.deepEqual(verifyCronRequest(headerReq, 'super-secret'), { ok: true });
});

test('getTashkentDateParts converts UTC instants to UTC+5 dateKey and hour accurately', () => {
  // 2026-12-29 16:00 UTC -> 2026-12-29 21:00 UTC+5
  const evening = getTashkentDateParts(new Date('2026-12-29T16:00:00.000Z'));
  assert.equal(evening.dateKey, '2026-12-29');
  assert.equal(evening.hour, 21);
  assert.equal(evening.day, 29);

  // 2026-12-31 19:00 UTC -> 2027-01-01 00:00 UTC+5 (year rollover!)
  const newYear = getTashkentDateParts(new Date('2026-12-31T19:00:00.000Z'));
  assert.equal(newYear.dateKey, '2027-01-01');
  assert.equal(newYear.hour, 0);
  assert.equal(newYear.day, 1);
});

test('buildDailyReminderText differentiates between logged today and not logged today', () => {
  const metrics = calculateDailyBudgetMetrics({
    initialBudget: 900_000,
    totalIncome: 0,
    totalExpense: 30_000,
    totalSavingsDeposit: 0,
    totalSavingsWithdraw: 0,
    todaySpent: 30_000,
    remainingDays: 10,
  });

  const promptText = buildDailyReminderText({
    todayExpenseCount: 0,
    todaySpent: 0,
    budgetMetrics: metrics,
    currency: 'UZS',
  });
  assert.match(promptText, /Kunlik eslatma/);
  assert.match(promptText, /hali xarajat kiritmadingiz/);
  assert.match(promptText, /Bugungi limit/);

  const recapText = buildDailyReminderText({
    todayExpenseCount: 2,
    todaySpent: 30_000,
    budgetMetrics: metrics,
    currency: 'UZS',
  });
  assert.match(recapText, /Kunlik yakun/);
  assert.match(recapText, /2 ta xarajat/);
});

test('processReminderBatch deduplicates same-day retries, handles blocked users, and releases claim on transient error', async () => {
  const claimedSet = new Set<string>();
  const releasedUsers: number[] = [];
  const sentTo: number[] = [];
  const sleepCalls: number[] = [];

  const candidates: ReminderCandidate[] = [
    { telegramUserId: 101, currency: 'UZS', lastReminderSentDate: null },
    { telegramUserId: 102, currency: 'UZS', lastReminderSentDate: '2026-12-29' }, // already sent today
    { telegramUserId: 103, currency: 'UZS', lastReminderSentDate: '2026-12-28' }, // blocked user
    { telegramUserId: 104, currency: 'USD', lastReminderSentDate: null }, // transient 500 error
    { telegramUserId: 105, currency: 'UZS', lastReminderSentDate: null }, // logged today -> recap
  ];

  const firstRun = await processReminderBatch(candidates, {
    dateKey: '2026-12-29',
    hour: 21,
    claimForToday: async (uid, key) => {
      const token = `${uid}:${key}`;
      if (claimedSet.has(token)) {
        return false;
      }
      claimedSet.add(token);
      return true;
    },
    releaseClaim: async (uid, key) => {
      claimedSet.delete(`${uid}:${key}`);
      releasedUsers.push(uid);
    },
    loadUserSummary: async (candidate) => ({
      todayExpenseCount: candidate.telegramUserId === 105 ? 3 : 0,
      todaySpent: candidate.telegramUserId === 105 ? 45_000 : 0,
      budgetMetrics: null,
      currency: candidate.currency,
    }),
    sender: {
      sendMessage: async (chatId) => {
        if (chatId === 103) {
          throw { error_code: 403, description: 'Forbidden: bot was blocked by the user' };
        }
        if (chatId === 104) {
          throw { error_code: 500, description: 'Internal server error' };
        }
        sentTo.push(chatId);
      },
    },
    delayMs: 25,
    sleepFn: async (ms) => {
      sleepCalls.push(ms);
    },
  });

  assert.equal(firstRun.eligible, 5);
  assert.equal(firstRun.sent, 2);
  assert.equal(firstRun.sentPrompt, 1);
  assert.equal(firstRun.sentRecap, 1);
  assert.equal(firstRun.skipped, 1);
  assert.equal(firstRun.blocked, 1);
  assert.equal(firstRun.failed, 1);
  assert.deepEqual(sentTo, [101, 105]);
  assert.deepEqual(releasedUsers, [104]);
  assert.ok(sleepCalls.length > 0);

  // Running a second time on the same day must NOT resend to 101, 103, or 105 (only 104 was released)
  const secondRun = await processReminderBatch(candidates, {
    dateKey: '2026-12-29',
    hour: 21,
    claimForToday: async (uid, key) => {
      const token = `${uid}:${key}`;
      if (claimedSet.has(token)) {
        return false;
      }
      claimedSet.add(token);
      return true;
    },
    releaseClaim: async () => {},
    loadUserSummary: async (candidate) => ({
      todayExpenseCount: 0,
      todaySpent: 0,
      budgetMetrics: null,
      currency: candidate.currency,
    }),
    sender: {
      sendMessage: async (chatId) => {
        sentTo.push(chatId);
      },
    },
    delayMs: 0,
  });

  assert.equal(secondRun.sent, 1);
  assert.equal(secondRun.skipped, 4);
  assert.deepEqual(sentTo, [101, 105, 104]);
});

test('processRolloverBatch sends inline transfer keyboard for surplus and skips duplicates/blocked cleanly', async () => {
  const claimedPeriods = new Set<number>();
  const delivered: Array<{ chatId: number; text: string; hasKeyboard: boolean }> = [];

  const outcomes = [
    {
      telegramUserId: 1001,
      currency: 'UZS' as const,
      rollover: {
        closedPeriodId: 50,
        surplus: 250_000,
        startsAt: new Date('2026-11-30T19:00:00.000Z'),
        endsAt: new Date('2026-12-31T19:00:00.000Z'),
      },
    },
    {
      telegramUserId: 1002,
      currency: 'UZS' as const,
      rollover: {
        closedPeriodId: 51,
        surplus: 0,
        startsAt: new Date('2026-11-30T19:00:00.000Z'),
        endsAt: new Date('2026-12-31T19:00:00.000Z'),
      },
    },
    {
      telegramUserId: 1003,
      currency: 'USD' as const,
      rollover: {
        closedPeriodId: 52,
        surplus: 45,
        startsAt: new Date('2026-11-30T19:00:00.000Z'),
        endsAt: new Date('2026-12-31T19:00:00.000Z'),
      },
    },
  ];

  // Verify payload helper directly
  const samplePayload = buildRolloverNotificationPayload(outcomes[0]!, [makeGoal(7, 'Noutbuk')]);
  assert.match(samplePayload.text, /250 000/);
  assert.ok(samplePayload.replyMarkup);
  const inlineRows = (samplePayload.replyMarkup as InlineKeyboard).inline_keyboard;
  const firstBtn = inlineRows[0]?.[0];
  const secondBtn = inlineRows[1]?.[0];
  assert.equal(
    firstBtn && 'callback_data' in firstBtn ? firstBtn.callback_data : undefined,
    'per:to_goal:50:7',
  );
  assert.equal(
    secondBtn && 'callback_data' in secondBtn ? secondBtn.callback_data : undefined,
    'per:skip:50',
  );

  const report = await processRolloverBatch(outcomes, {
    dateKey: '2027-01-01',
    newlyClosed: 3,
    claimNotification: async (periodId) => {
      if (claimedPeriods.has(periodId)) {
        return false;
      }
      claimedPeriods.add(periodId);
      return true;
    },
    releaseNotification: async (periodId) => {
      claimedPeriods.delete(periodId);
    },
    loadActiveGoals: async (uid) => (uid === 1001 ? [makeGoal(7, 'Noutbuk')] : []),
    sender: {
      sendMessage: async (chatId, text, options) => {
        if (chatId === 1003) {
          throw { error_code: 403, description: 'Forbidden: user is deactivated' };
        }
        delivered.push({
          chatId,
          text,
          hasKeyboard: Boolean(options?.reply_markup),
        });
      },
    },
    delayMs: 0,
  });

  assert.equal(report.newlyClosed, 3);
  assert.equal(report.notifiedWithSurplus, 1);
  assert.equal(report.notifiedWithoutSurplus, 1);
  assert.equal(report.blocked, 1);
  assert.equal(report.failed, 0);
  assert.equal(delivered.length, 2);
  assert.equal(delivered[0]?.hasKeyboard, true);
  assert.equal(delivered[1]?.hasKeyboard, false);
});

test('cron route handlers reject unauthorized requests with 401 and unconfigured secret with 500', async () => {
  const prevSecret = process.env.CRON_SECRET;
  try {
    delete process.env.CRON_SECRET;
    const unconfiguredRes = await remindersPost(
      new Request('https://example.com/api/cron/reminders', { method: 'POST' }),
    );
    assert.equal(unconfiguredRes.status, 500);

    process.env.CRON_SECRET = 'test-cron-secret-123';
    const unauthorizedReminders = await remindersPost(
      new Request('https://example.com/api/cron/reminders', {
        method: 'POST',
        headers: { Authorization: 'Bearer wrong' },
      }),
    );
    assert.equal(unauthorizedReminders.status, 401);

    const unauthorizedRollover = await rolloverPost(
      new Request('https://example.com/api/cron/rollover', { method: 'POST' }),
    );
    assert.equal(unauthorizedRollover.status, 401);
  } finally {
    if (prevSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = prevSecret;
    }
  }
});
