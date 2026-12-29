import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSupportUsername, parseAdminIds } from '../config.js';
import { SEED_USER_ID } from '../db/schema.js';
import { formatAdminStatsText } from './admin.js';
import { assertValidTelegramUserId } from './transactions.js';
import {
  calculateBudgetPeriodBounds,
  formatReminderTime,
  isAdminUser,
  parseBudgetStartDay,
  parseReminderHour,
} from './users.js';

test('parseAdminIds parses comma/space-separated positive IDs and deduplicates', () => {
  assert.deepEqual(parseAdminIds(undefined), []);
  assert.deepEqual(parseAdminIds(''), []);
  assert.deepEqual(parseAdminIds('12345, 67890; 12345 abc -5 0'), [12345, 67890]);
});

test('normalizeSupportUsername strips @ and t.me URLs and rejects invalid values', () => {
  assert.equal(normalizeSupportUsername('@pullim_admin'), 'pullim_admin');
  assert.equal(normalizeSupportUsername('https://t.me/pullim_admin?start=1'), 'pullim_admin');
  assert.equal(normalizeSupportUsername('pullim_admin'), 'pullim_admin');
  assert.equal(normalizeSupportUsername('ab'), null);
  assert.equal(normalizeSupportUsername('bad user!'), null);
  assert.equal(normalizeSupportUsername(undefined), null);
});

test('isAdminUser checks against provided admin IDs strictly', () => {
  assert.equal(isAdminUser(111, [111, 222]), true);
  assert.equal(isAdminUser(333, [111, 222]), false);
  assert.equal(isAdminUser(0, [111, 222]), false);
});

test('parseBudgetStartDay accepts integers 1..28 only', () => {
  assert.equal(parseBudgetStartDay('1'), 1);
  assert.equal(parseBudgetStartDay('15'), 15);
  assert.equal(parseBudgetStartDay('28'), 28);
  assert.equal(parseBudgetStartDay('0'), null);
  assert.equal(parseBudgetStartDay('29'), null);
  assert.equal(parseBudgetStartDay('15.5'), null);
  assert.equal(parseBudgetStartDay('abc'), null);
});

test('parseReminderHour accepts 0..23 and HH:00 formats', () => {
  assert.equal(parseReminderHour('0'), 0);
  assert.equal(parseReminderHour('9'), 9);
  assert.equal(parseReminderHour('09:00'), 9);
  assert.equal(parseReminderHour('21'), 21);
  assert.equal(parseReminderHour('21:00'), 21);
  assert.equal(parseReminderHour('23:00'), 23);
  assert.equal(parseReminderHour('24'), null);
  assert.equal(parseReminderHour('21:30'), null);
  assert.equal(parseReminderHour('-1'), null);
});

test('formatReminderTime formats enabled and disabled states', () => {
  assert.equal(formatReminderTime(21, true), '21:00 (Toshkent)');
  assert.equal(formatReminderTime(8, true), '08:00 (Toshkent)');
  assert.equal(formatReminderTime(21, false), "O'chirilgan");
  assert.equal(formatReminderTime(null, true), "O'chirilgan");
});

test('calculateBudgetPeriodBounds handles current/previous month and year rollover', () => {
  // 2026-12-29 12:00 UTC = 2026-12-29 17:00 UTC+5
  const dec29 = new Date('2026-12-29T12:00:00.000Z');
  const bounds15 = calculateBudgetPeriodBounds(15, dec29);
  // Dec 15 00:00+05:00 = Dec 14 19:00Z -> Jan 15 00:00+05:00 = Jan 14 19:00Z
  assert.equal(bounds15.startsAt.toISOString(), '2026-12-14T19:00:00.000Z');
  assert.equal(bounds15.endsAt.toISOString(), '2027-01-14T19:00:00.000Z');

  // 2026-01-05 12:00 UTC = 2026-01-05 17:00 UTC+5, startDay = 15 -> Dec 15 2025 .. Jan 15 2026
  const jan05 = new Date('2026-01-05T12:00:00.000Z');
  const boundsPrevYear = calculateBudgetPeriodBounds(15, jan05);
  assert.equal(boundsPrevYear.startsAt.toISOString(), '2025-12-14T19:00:00.000Z');
  assert.equal(boundsPrevYear.endsAt.toISOString(), '2026-01-14T19:00:00.000Z');
});

test('assertValidTelegramUserId blocks SEED_USER_ID and invalid IDs', () => {
  assert.throws(() => assertValidTelegramUserId(SEED_USER_ID));
  assert.throws(() => assertValidTelegramUserId(-10));
  assert.throws(() => assertValidTelegramUserId(Number.NaN));
  assert.doesNotThrow(() => assertValidTelegramUserId(123456789));
});

test('formatAdminStatsText displays aggregate counts only', () => {
  const text = formatAdminStatsText({
    totalUsers: 12,
    onboardedUsers: 10,
    weeklyActiveUsers: 7,
  });
  assert.match(text, /Jami foydalanuvchilar: 12/);
  assert.match(text, /Sozlashni tugatganlar: 10/);
  assert.match(text, /Haftalik faol \(7 kun\): 7/);
  assert.match(text, /shaxsiy xarajatlari/i);
});
