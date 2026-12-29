import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBroadcastMessage,
  formatBroadcastReportText,
  sendBroadcast,
} from './broadcast.js';
import { classifyTelegramError } from './telegram-errors.js';

test('classifyTelegramError identifies blocked, rate_limited, and other errors', () => {
  assert.equal(
    classifyTelegramError({
      error_code: 403,
      description: 'Forbidden: bot was blocked by the user',
    }).kind,
    'blocked',
  );

  assert.equal(
    classifyTelegramError({
      error_code: 400,
      description: 'Bad Request: chat not found',
    }).kind,
    'blocked',
  );

  const rateLimited = classifyTelegramError({
    error_code: 429,
    description: 'Too Many Requests: retry after 3',
    parameters: { retry_after: 3 },
  });
  assert.equal(rateLimited.kind, 'rate_limited');
  assert.equal(rateLimited.retryAfterSeconds, 3);

  assert.equal(
    classifyTelegramError(new Error('Network timeout')).kind,
    'other',
  );
});

test('sendBroadcast delivers to active users, skips blocked accounts without stopping, and retries 429', async () => {
  const delivered: Array<{ chatId: number; text: string }> = [];
  const sleepDurations: number[] = [];
  let rateLimitedOnce = false;

  const report = await sendBroadcast({
    recipients: [10, 20, 30, 40],
    messageText: '  Yangi funksiya ishga tushdi!  ',
    delayMs: 40,
    sleepFn: async (ms) => {
      sleepDurations.push(ms);
    },
    sendMessage: async (chatId, text) => {
      if (chatId === 20) {
        throw { error_code: 403, description: 'Forbidden: bot was blocked by the user' };
      }
      if (chatId === 30 && !rateLimitedOnce) {
        rateLimitedOnce = true;
        throw {
          error_code: 429,
          description: 'Too Many Requests: retry after 2',
          parameters: { retry_after: 2 },
        };
      }
      if (chatId === 40) {
        throw new Error('Temporary socket hang up');
      }
      delivered.push({ chatId, text });
    },
  });

  assert.deepEqual(report, {
    total: 4,
    sent: 2,
    blocked: 1,
    failed: 1,
  });

  assert.deepEqual(
    delivered.map((d) => d.chatId),
    [10, 30],
  );
  assert.equal(delivered[0]?.text, formatBroadcastMessage('Yangi funksiya ishga tushdi!'));
  // Includes 2000ms retry_after wait plus 40ms inter-message delays
  assert.ok(sleepDurations.includes(2000));
  assert.equal(sleepDurations.filter((ms) => ms === 40).length, 3);

  const reportText = formatBroadcastReportText(report);
  assert.match(reportText, /Yetkazildi: 2 ta/);
  assert.match(reportText, /Botni bloklagan \/ o'chirilgan: 1 ta/);
  assert.match(reportText, /Boshqa xatolar: 1 ta/);
});

test('formatBroadcastReportText omits other-errors line when failed is 0', () => {
  const text = formatBroadcastReportText({
    total: 5,
    sent: 4,
    blocked: 1,
    failed: 0,
  });
  assert.match(text, /Yetkazildi: 4 ta/);
  assert.match(text, /Botni bloklagan \/ o'chirilgan: 1 ta/);
  assert.doesNotMatch(text, /Boshqa xatolar/);
});
