import { timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

export type CronAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 500; error: string };

export function extractCronToken(headers: Headers): string | null {
  const authHeader = headers.get('authorization')?.trim();
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  const secretHeader = headers.get('x-cron-secret')?.trim();
  if (secretHeader) {
    return secretHeader;
  }

  return null;
}

export function safeCompareSecrets(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export function verifyCronRequest(
  request: Pick<Request, 'headers'>,
  expectedSecret: string | null = config.cronSecret,
): CronAuthResult {
  if (!expectedSecret) {
    return {
      ok: false,
      status: 500,
      error: 'CRON_SECRET server muhitida sozlanmagan.',
    };
  }

  const provided = extractCronToken(request.headers);
  if (!provided || !safeCompareSecrets(provided, expectedSecret)) {
    return {
      ok: false,
      status: 401,
      error: 'Ruxsatsiz cron so\'rovi.',
    };
  }

  return { ok: true };
}
