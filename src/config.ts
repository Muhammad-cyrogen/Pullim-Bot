import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Muhit o'zgaruvchisi topilmadi: ${name}. .env faylini tekshiring.`);
  }
  return value;
}

export function parseAdminIds(raw: string | undefined): number[] {
  if (!raw) {
    return [];
  }

  const seen = new Set<number>();
  for (const part of raw.split(/[\s,;]+/)) {
    const token = part.trim();
    if (!token || !/^\d+$/.test(token)) {
      continue;
    }
    const id = Number(token);
    if (Number.isSafeInteger(id) && id > 0) {
      seen.add(id);
    }
  }

  return Array.from(seen);
}

export function normalizeSupportUsername(raw: string | undefined): string | null {
  if (!raw) {
    return null;
  }

  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^https?:\/\/t\.me\//i, '');
  cleaned = cleaned.replace(/^@+/, '');
  cleaned = cleaned.split(/[/?#]/)[0]?.trim() ?? '';

  if (!/^[a-zA-Z0-9_]{3,32}$/.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export const config = {
  get botToken(): string {
    return requireEnv('BOT_TOKEN');
  },
  get databaseUrl(): string {
    return requireEnv('DATABASE_URL');
  },
  get adminIds(): number[] {
    return parseAdminIds(process.env.ADMIN_IDS);
  },
  get supportUsername(): string | null {
    return normalizeSupportUsername(process.env.SUPPORT_USERNAME);
  },
  get cronSecret(): string | null {
    const value = process.env.CRON_SECRET?.trim();
    return value ? value : null;
  },
  get webhookSecret(): string | null {
    const value = process.env.WEBHOOK_SECRET?.trim();
    return value ? value : null;
  },
  get appUrl(): string | null {
    const raw =
      process.env.APP_URL?.trim() ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
      process.env.VERCEL_URL?.trim();
    if (!raw) {
      return null;
    }
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return normalized.replace(/\/+$/, '');
  },
};
