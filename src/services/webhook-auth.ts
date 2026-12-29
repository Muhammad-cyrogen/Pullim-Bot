import { config } from '../config.js';
import { safeCompareSecrets } from './cron-auth.js';

export const TELEGRAM_SECRET_HEADER = 'x-telegram-bot-api-secret-token';
const TELEGRAM_SECRET_REGEX = /^[A-Za-z0-9_-]{1,256}$/;

export type WebhookAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 500; error: string };

export function isValidTelegramSecretToken(secret: string): boolean {
  return TELEGRAM_SECRET_REGEX.test(secret);
}

export function verifyTelegramWebhookRequest(
  request: Pick<Request, 'headers'>,
  expectedSecret: string | null = config.webhookSecret,
): WebhookAuthResult {
  if (!expectedSecret) {
    return {
      ok: false,
      status: 500,
      error: 'WEBHOOK_SECRET server muhitida sozlanmagan.',
    };
  }

  if (!isValidTelegramSecretToken(expectedSecret)) {
    return {
      ok: false,
      status: 500,
      error: "WEBHOOK_SECRET formati noto'g'ri (faqat A-Z, a-z, 0-9, _, - va 1–256 belgi).",
    };
  }

  const provided = request.headers.get(TELEGRAM_SECRET_HEADER)?.trim();
  if (!provided || !safeCompareSecrets(provided, expectedSecret)) {
    return {
      ok: false,
      status: 401,
      error: "Ruxsatsiz Telegram webhook so'rovi.",
    };
  }

  return { ok: true };
}

export function buildWebhookEndpointUrl(appUrl: string): string {
  const trimmed = appUrl.trim();
  if (!trimmed) {
    throw new Error("APP_URL bo'sh bo'lishi mumkin emas.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const cleanBase = withProtocol.replace(/\/+$/, '');
  if (cleanBase.endsWith('/api/webhook')) {
    return cleanBase;
  }
  return `${cleanBase}/api/webhook`;
}
