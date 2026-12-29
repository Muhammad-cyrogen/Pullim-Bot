import { eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { users, type User } from '../db/schema.js';

export interface TelegramProfile {
  telegramUserId: number;
  username?: string | null;
  firstName?: string | null;
}

export async function ensureUser(profile: TelegramProfile): Promise<User> {
  const db = getDb();

  await db
    .insert(users)
    .values({
      telegramUserId: profile.telegramUserId,
      username: profile.username ?? null,
      firstName: profile.firstName ?? null,
    })
    .onConflictDoNothing({ target: users.telegramUserId });

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.telegramUserId, profile.telegramUserId))
    .limit(1);

  if (!existing) {
    throw new Error('Foydalanuvchi profili yaratilmadi.');
  }

  return existing;
}
