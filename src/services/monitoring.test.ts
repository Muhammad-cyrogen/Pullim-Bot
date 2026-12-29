import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractErrorDetails,
  formatAdminErrorAlert,
  reportUnexpectedError,
} from './monitoring.js';

test('extractErrorDetails Error va oddiy obyektlarni to\'g\'ri ajratadi', () => {
  const err = new TypeError('Baza ulanishi uzildi');
  const extracted = extractErrorDetails(err);
  assert.equal(extracted.name, 'TypeError');
  assert.equal(extracted.message, 'Baza ulanishi uzildi');

  const tgObj = extractErrorDetails({ description: 'Bad Request: message is too long' });
  assert.equal(tgObj.message, 'Bad Request: message is too long');
});

test('formatAdminErrorAlert Toshkent vaqti va manba bilan xabar tuzadi', () => {
  const text = formatAdminErrorAlert(
    'webhook',
    { name: 'Error', message: 'Timeout' },
    { endpoint: '/api/webhook', httpMethod: 'POST', updateId: 42 },
    new Date('2026-12-29T10:15:00.000Z'),
  );

  assert.match(text, /Manba: webhook/);
  assert.match(text, /2026-12-29 15:15:00 \(UTC\+5\)/);
  assert.match(text, /POST \/api\/webhook/);
  assert.match(text, /Update ID: 42/);
});

test('reportUnexpectedError log yozadi va barcha adminlarga xabar yuboradi', async () => {
  const logs: string[] = [];
  const sent: Array<{ chatId: number; text: string }> = [];
  const cooldownStore = new Map<string, number>();

  const result = await reportUnexpectedError({
    source: 'cron:reminders',
    error: new Error('DB connection lost'),
    meta: { endpoint: '/api/cron/reminders', httpMethod: 'POST' },
    now: new Date('2026-12-29T12:00:00.000Z'),
    adminIds: [111, 222],
    cooldownMs: 60_000,
    cooldownStore,
    logger: (line) => logs.push(line),
    sendMessage: async (chatId, text) => {
      sent.push({ chatId, text });
    },
  });

  assert.equal(result.logged, true);
  assert.equal(result.throttled, false);
  assert.equal(result.notifiedCount, 2);
  assert.equal(result.failedCount, 0);
  assert.equal(logs.length, 1);
  assert.equal(JSON.parse(logs[0]!).source, 'cron:reminders');
  assert.deepEqual(
    sent.map((item) => item.chatId),
    [111, 222],
  );
});

test('reportUnexpectedError bir xil xato uchun cooldown ichida qayta spam qilmaydi', async () => {
  const sent: number[] = [];
  const cooldownStore = new Map<string, number>();

  const first = await reportUnexpectedError({
    source: 'bot',
    error: new Error('Duplicate failure'),
    now: new Date('2026-12-29T12:00:00.000Z'),
    adminIds: [111],
    cooldownMs: 300_000,
    cooldownStore,
    logger: () => {},
    sendMessage: async (chatId) => {
      sent.push(chatId);
    },
  });

  const second = await reportUnexpectedError({
    source: 'bot',
    error: new Error('Duplicate failure'),
    now: new Date('2026-12-29T12:01:00.000Z'),
    adminIds: [111],
    cooldownMs: 300_000,
    cooldownStore,
    logger: () => {},
    sendMessage: async (chatId) => {
      sent.push(chatId);
    },
  });

  const third = await reportUnexpectedError({
    source: 'bot',
    error: new Error('Duplicate failure'),
    now: new Date('2026-12-29T12:06:00.000Z'),
    adminIds: [111],
    cooldownMs: 300_000,
    cooldownStore,
    logger: () => {},
    sendMessage: async (chatId) => {
      sent.push(chatId);
    },
  });

  assert.equal(first.throttled, false);
  assert.equal(second.throttled, true);
  assert.equal(third.throttled, false);
  assert.equal(sent.length, 2);
});
