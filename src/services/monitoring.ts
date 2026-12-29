import { Api } from 'grammy';
import { config } from '../config.js';
import { TASHKENT_OFFSET_MINUTES } from './reports.js';
import { sendTelegramWithRetry } from './telegram-errors.js';

export type ErrorSource =
  | 'bot'
  | 'webhook'
  | 'health'
  | 'cron:reminders'
  | 'cron:rollover'
  | 'runtime';

export interface ErrorAlertMeta {
  updateId?: number;
  updateType?: string;
  endpoint?: string;
  httpMethod?: string;
  latencyMs?: number;
  extra?: string;
}

export interface ReportErrorOptions {
  source: ErrorSource;
  error: unknown;
  meta?: ErrorAlertMeta;
  now?: Date;
  adminIds?: readonly number[];
  cooldownMs?: number;
  cooldownStore?: Map<string, number>;
  sendMessage?: (chatId: number, text: string) => Promise<unknown>;
  logger?: (line: string) => void;
}

export interface ErrorAlertReport {
  logged: boolean;
  throttled: boolean;
  notifiedCount: number;
  failedCount: number;
}

export const DEFAULT_ALERT_COOLDOWN_MS = 5 * 60 * 1000;
const globalCooldownStore = new Map<string, number>();

export function extractErrorDetails(error: unknown): {
  name: string;
  message: string;
  stack?: string;
} {
  if (error instanceof Error) {
    return {
      name: error.name || 'Error',
      message: (error.message || 'Noma\'lum xatolik').trim(),
      stack: error.stack ? error.stack.split('\n').slice(0, 6).join('\n') : undefined,
    };
  }

  if (typeof error === 'object' && error !== null) {
    const obj = error as Record<string, unknown>;
    const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Error';
    const message =
      typeof obj.description === 'string' && obj.description.trim()
        ? obj.description.trim()
        : typeof obj.message === 'string' && obj.message.trim()
          ? obj.message.trim()
          : JSON.stringify(obj).slice(0, 300);
    return { name, message };
  }

  return {
    name: 'Error',
    message: String(error ?? 'Noma\'lum xatolik'),
  };
}

export function formatTashkentTimestamp(date: Date): string {
  const shifted = new Date(date.getTime() + TASHKENT_OFFSET_MINUTES * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  const hour = String(shifted.getUTCHours()).padStart(2, '0');
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0');
  const second = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}:${second} (UTC+5)`;
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, Math.max(0, maxLength - 3))}...`;
}

export function buildErrorSignature(source: ErrorSource, name: string, message: string): string {
  return `${source}:${name}:${message.slice(0, 120)}`;
}

export function formatAdminErrorAlert(
  source: ErrorSource,
  details: { name: string; message: string },
  meta: ErrorAlertMeta | undefined,
  now: Date,
): string {
  const lines = [
    '🚨 Pullim — kutilmagan xatolik',
    '',
    `📍 Manba: ${source}`,
    `🕒 Vaqt: ${formatTashkentTimestamp(now)}`,
    `⚠️ Xato: ${truncateText(`${details.name}: ${details.message}`, 400)}`,
  ];

  if (meta?.endpoint) {
    lines.push(`🔗 Endpoint: ${meta.httpMethod ? `${meta.httpMethod} ` : ''}${meta.endpoint}`);
  }
  if (meta?.updateId !== undefined) {
    lines.push(`🆔 Update ID: ${meta.updateId}`);
  }
  if (meta?.updateType) {
    lines.push(`📩 Update turi: ${meta.updateType}`);
  }
  if (meta?.extra) {
    lines.push(`ℹ️ Izoh: ${truncateText(meta.extra, 200)}`);
  }

  return lines.join('\n');
}

export async function reportUnexpectedError(
  options: ReportErrorOptions,
): Promise<ErrorAlertReport> {
  const now = options.now ?? new Date();
  const details = extractErrorDetails(options.error);
  const logger = options.logger ?? ((line: string) => console.error(line));

  // Strukturaviy JSON log (Vercel Logs uchun; shaxsiy moliya matnlari yozilmaydi)
  logger(
    JSON.stringify({
      level: 'error',
      service: 'pullim-bot',
      source: options.source,
      timestamp: now.toISOString(),
      errorName: details.name,
      errorMessage: truncateText(details.message, 500),
      stack: details.stack,
      meta: options.meta,
    }),
  );

  const adminIds = options.adminIds ?? config.adminIds;
  if (adminIds.length === 0) {
    return {
      logged: true,
      throttled: false,
      notifiedCount: 0,
      failedCount: 0,
    };
  }

  const cooldownMs = Math.max(0, options.cooldownMs ?? DEFAULT_ALERT_COOLDOWN_MS);
  const store = options.cooldownStore ?? globalCooldownStore;
  const signature = buildErrorSignature(options.source, details.name, details.message);
  const lastSentAt = store.get(signature);

  if (cooldownMs > 0 && lastSentAt !== undefined && now.getTime() - lastSentAt < cooldownMs) {
    return {
      logged: true,
      throttled: true,
      notifiedCount: 0,
      failedCount: 0,
    };
  }

  let sendFn = options.sendMessage;
  if (!sendFn) {
    const token = process.env.BOT_TOKEN?.trim();
    if (!token) {
      return {
        logged: true,
        throttled: false,
        notifiedCount: 0,
        failedCount: adminIds.length,
      };
    }
    const api = new Api(token);
    sendFn = (chatId, text) => api.sendMessage(chatId, text);
  }

  store.set(signature, now.getTime());
  const alertText = formatAdminErrorAlert(options.source, details, options.meta, now);

  let notifiedCount = 0;
  let failedCount = 0;

  for (const adminId of adminIds) {
    try {
      const result = await sendTelegramWithRetry(() => sendFn(adminId, alertText), {
        maxRateLimitRetries: 1,
      });
      if (result.status === 'sent') {
        notifiedCount += 1;
      } else {
        failedCount += 1;
      }
    } catch {
      failedCount += 1;
    }
  }

  return {
    logged: true,
    throttled: false,
    notifiedCount,
    failedCount,
  };
}
