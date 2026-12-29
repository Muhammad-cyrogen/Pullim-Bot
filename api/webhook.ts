import { webhookCallback, type Bot } from 'grammy';
import { createBot } from '../src/bot/index.js';
import { config } from '../src/config.js';
import { reportUnexpectedError } from '../src/services/monitoring.js';
import { verifyTelegramWebhookRequest } from '../src/services/webhook-auth.js';

let cachedBot: Bot | null = null;
let cachedHandler: ((request: Request) => Promise<Response>) | null = null;

function getWebhookHandler(): (request: Request) => Promise<Response> {
  if (!cachedBot || !cachedHandler) {
    cachedBot = createBot();
    cachedHandler = webhookCallback(cachedBot, 'std/http', {
      secretToken: config.webhookSecret ?? undefined,
      timeoutMilliseconds: 25_000,
    });
  }
  return cachedHandler;
}

export async function POST(request: Request): Promise<Response> {
  const auth = verifyTelegramWebhookRequest(request);
  if (!auth.ok) {
    if (auth.status === 500) {
      await reportUnexpectedError({
        source: 'webhook',
        error: new Error(auth.error),
        meta: { endpoint: '/api/webhook', httpMethod: 'POST' },
      });
    }
    return Response.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  try {
    const handler = getWebhookHandler();
    return await handler(request);
  } catch (error) {
    await reportUnexpectedError({
      source: 'webhook',
      error,
      meta: { endpoint: '/api/webhook', httpMethod: 'POST' },
    });
    return Response.json(
      { ok: false, error: 'Webhook qayta ishlashda kutilmagan xatolik yuz berdi.' },
      { status: 500 },
    );
  }
}

export async function GET(): Promise<Response> {
  return Response.json(
    {
      ok: true,
      service: 'pullim-bot',
      endpoint: '/api/webhook',
      method: 'POST required',
    },
    { status: 200 },
  );
}
