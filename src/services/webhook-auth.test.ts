import assert from 'node:assert/strict';
import test from 'node:test';
import { GET as webhookGet, POST as webhookPost } from '../../api/webhook.js';
import {
  buildWebhookEndpointUrl,
  isValidTelegramSecretToken,
  TELEGRAM_SECRET_HEADER,
  verifyTelegramWebhookRequest,
} from './webhook-auth.js';

test('isValidTelegramSecretToken ruxsat etilgan formatni tekshiradi', () => {
  assert.equal(isValidTelegramSecretToken('Pullim_Secret-2026_abc123'), true);
  assert.equal(isValidTelegramSecretToken(''), false);
  assert.equal(isValidTelegramSecretToken('invalid space'), false);
  assert.equal(isValidTelegramSecretToken('invalid/slash'), false);
});

test('verifyTelegramWebhookRequest secret tokenni tekshiradi', () => {
  const validSecret = 'pullim_webhook_secret_token_2026';

  const missingServerSecret = verifyTelegramWebhookRequest(
    { headers: new Headers() },
    null,
  );
  assert.equal(missingServerSecret.ok, false);
  if (!missingServerSecret.ok) {
    assert.equal(missingServerSecret.status, 500);
  }

  const wrongHeader = verifyTelegramWebhookRequest(
    { headers: new Headers({ [TELEGRAM_SECRET_HEADER]: 'wrong_secret' }) },
    validSecret,
  );
  assert.equal(wrongHeader.ok, false);
  if (!wrongHeader.ok) {
    assert.equal(wrongHeader.status, 401);
  }

  const okResult = verifyTelegramWebhookRequest(
    { headers: new Headers({ [TELEGRAM_SECRET_HEADER]: validSecret }) },
    validSecret,
  );
  assert.equal(okResult.ok, true);
});

test('buildWebhookEndpointUrl bazaviy domenni /api/webhook bilan normallashtiradi', () => {
  assert.equal(
    buildWebhookEndpointUrl('https://pullim-bot.vercel.app/'),
    'https://pullim-bot.vercel.app/api/webhook',
  );
  assert.equal(
    buildWebhookEndpointUrl('pullim-bot.vercel.app'),
    'https://pullim-bot.vercel.app/api/webhook',
  );
  assert.equal(
    buildWebhookEndpointUrl('https://pullim-bot.vercel.app/api/webhook'),
    'https://pullim-bot.vercel.app/api/webhook',
  );
});

test('api/webhook route handleri GET da 200 va noto\'g\'ri secret bilan POST da 401 qaytaradi', async () => {
  const prevSecret = process.env.WEBHOOK_SECRET;
  const prevAdminIds = process.env.ADMIN_IDS;
  process.env.WEBHOOK_SECRET = 'test_webhook_secret_token';
  process.env.ADMIN_IDS = '';

  try {
    const getRes = await webhookGet();
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as { ok: boolean; endpoint: string };
    assert.equal(getBody.ok, true);
    assert.equal(getBody.endpoint, '/api/webhook');

    const badReq = new Request('https://pullim-bot.vercel.app/api/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [TELEGRAM_SECRET_HEADER]: 'invalid_token',
      },
      body: JSON.stringify({ update_id: 1 }),
    });
    const badRes = await webhookPost(badReq);
    assert.equal(badRes.status, 401);
  } finally {
    if (prevSecret === undefined) {
      delete process.env.WEBHOOK_SECRET;
    } else {
      process.env.WEBHOOK_SECRET = prevSecret;
    }
    if (prevAdminIds === undefined) {
      delete process.env.ADMIN_IDS;
    } else {
      process.env.ADMIN_IDS = prevAdminIds;
    }
  }
});
