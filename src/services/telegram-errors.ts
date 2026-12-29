export type TelegramDeliveryStatus = 'sent' | 'blocked' | 'failed';

export interface TelegramSendResult {
  status: TelegramDeliveryStatus;
  attempts: number;
  errorMessage?: string;
}

export type TelegramErrorKind = 'blocked' | 'rate_limited' | 'other';

export interface ClassifiedTelegramError {
  kind: TelegramErrorKind;
  retryAfterSeconds?: number;
  message: string;
}

interface TelegramLikeError {
  error_code?: number;
  description?: string;
  message?: string;
  parameters?: {
    retry_after?: number;
  };
}

const BLOCKED_DESCRIPTIONS = [
  'bot was blocked by the user',
  'user is deactivated',
  "bot can't initiate conversation",
  'chat not found',
  'forbidden',
];

export function classifyTelegramError(error: unknown): ClassifiedTelegramError {
  const err = (error ?? {}) as TelegramLikeError;
  const code = typeof err.error_code === 'number' ? err.error_code : undefined;
  const rawMessage =
    typeof err.description === 'string' && err.description.trim()
      ? err.description.trim()
      : typeof err.message === 'string' && err.message.trim()
        ? err.message.trim()
        : String(error ?? 'Unknown Telegram error');
  const lower = rawMessage.toLowerCase();

  if (code === 429 || lower.includes('too many requests')) {
    const rawRetry = err.parameters?.retry_after;
    const retryAfterSeconds =
      typeof rawRetry === 'number' && Number.isFinite(rawRetry) && rawRetry > 0
        ? Math.min(Math.ceil(rawRetry), 30)
        : 1;
    return {
      kind: 'rate_limited',
      retryAfterSeconds,
      message: rawMessage,
    };
  }

  if (
    code === 403 ||
    (code === 400 && lower.includes('chat not found')) ||
    BLOCKED_DESCRIPTIONS.some((phrase) => lower.includes(phrase))
  ) {
    return {
      kind: 'blocked',
      message: rawMessage,
    };
  }

  return {
    kind: 'other',
    message: rawMessage,
  };
}

export function defaultSleep(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendTelegramWithRetry(
  sendFn: () => Promise<unknown>,
  options?: {
    maxRateLimitRetries?: number;
    sleepFn?: (ms: number) => Promise<void>;
  },
): Promise<TelegramSendResult> {
  const maxRetries = Math.max(0, options?.maxRateLimitRetries ?? 2);
  const sleepFn = options?.sleepFn ?? defaultSleep;

  let attempts = 0;

  while (attempts <= maxRetries) {
    attempts += 1;
    try {
      await sendFn();
      return { status: 'sent', attempts };
    } catch (error) {
      const classified = classifyTelegramError(error);

      if (classified.kind === 'blocked') {
        return {
          status: 'blocked',
          attempts,
          errorMessage: classified.message,
        };
      }

      if (classified.kind === 'rate_limited' && attempts <= maxRetries) {
        const waitMs = (classified.retryAfterSeconds ?? 1) * 1000;
        await sleepFn(waitMs);
        continue;
      }

      return {
        status: 'failed',
        attempts,
        errorMessage: classified.message,
      };
    }
  }

  return {
    status: 'failed',
    attempts,
    errorMessage: 'Rate limit retries exhausted',
  };
}
