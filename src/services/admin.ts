import { and, count, countDistinct, eq, gte, ne } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { SEED_USER_ID, transactions, users } from '../db/schema.js';

export interface AdminStats {
  totalUsers: number;
  onboardedUsers: number;
  weeklyActiveUsers: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getWeeklyActiveSince(now: Date = new Date()): Date {
  return new Date(now.getTime() - SEVEN_DAYS_MS);
}

/**
 * Faqat umumiy agregat statistika (shaxsiy xarajat, daromad, byudjet yoki maqsadlar
 * hech qachon o'qilmaydi va qaytarilmaydi).
 */
export async function getAdminStats(now: Date = new Date()): Promise<AdminStats> {
  const db = getDb();
  const since = getWeeklyActiveSince(now);

  const [totalRow] = await db
    .select({ total: count() })
    .from(users)
    .where(ne(users.telegramUserId, SEED_USER_ID));

  const [onboardedRow] = await db
    .select({ total: count() })
    .from(users)
    .where(
      and(
        ne(users.telegramUserId, SEED_USER_ID),
        eq(users.onboardingCompleted, true),
      ),
    );

  const [activeRow] = await db
    .select({ active: countDistinct(transactions.telegramUserId) })
    .from(transactions)
    .where(
      and(
        ne(transactions.telegramUserId, SEED_USER_ID),
        gte(transactions.createdAt, since),
      ),
    );

  return {
    totalUsers: Number(totalRow?.total ?? 0),
    onboardedUsers: Number(onboardedRow?.total ?? 0),
    weeklyActiveUsers: Number(activeRow?.active ?? 0),
  };
}

export async function listBroadcastRecipientIds(): Promise<number[]> {
  const db = getDb();
  const rows = await db
    .select({ telegramUserId: users.telegramUserId })
    .from(users)
    .where(ne(users.telegramUserId, SEED_USER_ID));

  return rows.map((row) => row.telegramUserId);
}

export function formatAdminStatsText(stats: AdminStats): string {
  return [
    '🛡 Admin paneli — Pullim',
    '',
    `👥 Jami foydalanuvchilar: ${stats.totalUsers}`,
    `✅ Sozlashni tugatganlar: ${stats.onboardedUsers}`,
    `🔥 Haftalik faol (7 kun): ${stats.weeklyActiveUsers}`,
    '',
    "🔒 Maxfiylik: foydalanuvchilarning shaxsiy xarajatlari, byudjeti va maqsadlari ko'rinmaydi.",
  ].join('\n');
}
