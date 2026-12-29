import { and, eq } from 'drizzle-orm';
import { config } from '../config.js';
import { getDb } from '../db/index.js';
import {
  SEED_USER_ID,
  budgetPeriods,
  users,
  type CurrencyCode,
  type User,
  type UserRole,
} from '../db/schema.js';
import { TASHKENT_OFFSET_MINUTES } from './reports.js';

export interface TelegramProfile {
  telegramUserId: number;
  username?: string | null;
  firstName?: string | null;
}

export interface OnboardingSettingsInput {
  currency: CurrencyCode;
  monthlyBudget: number;
  budgetStartDay: number;
  reminderHour: number | null;
  reminderEnabled: boolean;
}

export interface UpdateUserSettingsPatch {
  currency?: CurrencyCode;
  monthlyBudget?: number;
  budgetStartDay?: number;
  reminderHour?: number | null;
  reminderEnabled?: boolean;
}

export interface BudgetPeriodBounds {
  startsAt: Date;
  endsAt: Date;
}

export function isAdminUser(
  telegramUserId: number,
  adminIds: readonly number[] = config.adminIds,
): boolean {
  return adminIds.includes(telegramUserId);
}

export function parseBudgetStartDay(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d{1,2}$/.test(trimmed)) {
    return null;
  }
  const day = Number(trimmed);
  if (!Number.isInteger(day) || day < 1 || day > 28) {
    return null;
  }
  return day;
}

export function parseReminderHour(raw: string): number | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2})(?::00)?$/);
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return null;
  }
  return hour;
}

export function formatReminderTime(hour: number | null, enabled: boolean): string {
  if (!enabled || hour === null) {
    return "O'chirilgan";
  }
  return `${String(hour).padStart(2, '0')}:00 (Toshkent)`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function calculateBudgetPeriodBounds(
  startDay: number,
  now: Date = new Date(),
  offsetMinutes: number = TASHKENT_OFFSET_MINUTES,
): BudgetPeriodBounds {
  const safeStartDay = Math.min(31, Math.max(1, Math.trunc(startDay)));
  const offsetMs = offsetMinutes * 60 * 1000;
  const shifted = new Date(now.getTime() + offsetMs);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const currentDay = shifted.getUTCDate();
  const effectiveCurrentMonthStartDay = Math.min(safeStartDay, getDaysInMonth(year, month));

  let startYear = year;
  let startMonth = month;

  if (currentDay < effectiveCurrentMonthStartDay) {
    startMonth -= 1;
    if (startMonth < 0) {
      startMonth = 11;
      startYear -= 1;
    }
  }

  let endYear = startYear;
  let endMonth = startMonth + 1;
  if (endMonth > 11) {
    endMonth = 0;
    endYear += 1;
  }

  const clampedStartDay = Math.min(safeStartDay, getDaysInMonth(startYear, startMonth));
  const clampedEndDay = Math.min(safeStartDay, getDaysInMonth(endYear, endMonth));

  const startLocalMs = Date.UTC(startYear, startMonth, clampedStartDay, 0, 0, 0, 0);
  const endLocalMs = Date.UTC(endYear, endMonth, clampedEndDay, 0, 0, 0, 0);

  return {
    startsAt: new Date(startLocalMs - offsetMs),
    endsAt: new Date(endLocalMs - offsetMs),
  };
}

export async function getUserByTelegramId(telegramUserId: number): Promise<User | null> {
  const db = getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.telegramUserId, telegramUserId))
    .limit(1);

  return user ?? null;
}

export async function ensureUser(profile: TelegramProfile): Promise<User> {
  const db = getDb();
  const desiredRole: UserRole = isAdminUser(profile.telegramUserId) ? 'admin' : 'user';

  await db
    .insert(users)
    .values({
      telegramUserId: profile.telegramUserId,
      username: profile.username ?? null,
      firstName: profile.firstName ?? null,
      role: desiredRole,
    })
    .onConflictDoNothing({ target: users.telegramUserId });

  const existing = await getUserByTelegramId(profile.telegramUserId);
  if (!existing) {
    throw new Error('Foydalanuvchi profili yaratilmadi.');
  }

  const nextUsername = profile.username !== undefined ? profile.username : existing.username;
  const nextFirstName = profile.firstName !== undefined ? profile.firstName : existing.firstName;

  if (
    existing.role !== desiredRole ||
    existing.username !== nextUsername ||
    existing.firstName !== nextFirstName
  ) {
    const [updated] = await db
      .update(users)
      .set({
        role: desiredRole,
        username: nextUsername,
        firstName: nextFirstName,
        updatedAt: new Date(),
      })
      .where(eq(users.telegramUserId, profile.telegramUserId))
      .returning();

    if (updated) {
      return updated;
    }
  }

  return existing;
}

export async function syncActiveBudgetPeriod(
  telegramUserId: number,
  monthlyBudget: number,
  budgetStartDay: number,
  now: Date = new Date(),
): Promise<void> {
  const db = getDb();
  const bounds = calculateBudgetPeriodBounds(budgetStartDay, now);

  const [activePeriod] = await db
    .select()
    .from(budgetPeriods)
    .where(
      and(
        eq(budgetPeriods.telegramUserId, telegramUserId),
        eq(budgetPeriods.status, 'active'),
      ),
    )
    .limit(1);

  if (activePeriod) {
    await db
      .update(budgetPeriods)
      .set({
        initialBudget: monthlyBudget.toFixed(2),
        startsAt: bounds.startsAt,
        endsAt: bounds.endsAt,
      })
      .where(
        and(
          eq(budgetPeriods.id, activePeriod.id),
          eq(budgetPeriods.telegramUserId, telegramUserId),
        ),
      );
    return;
  }

  await db.insert(budgetPeriods).values({
    telegramUserId,
    startsAt: bounds.startsAt,
    endsAt: bounds.endsAt,
    initialBudget: monthlyBudget.toFixed(2),
    status: 'active',
  });
}

export async function completeOnboarding(
  telegramUserId: number,
  input: OnboardingSettingsInput,
): Promise<User> {
  if (!Number.isFinite(input.monthlyBudget) || input.monthlyBudget <= 0) {
    throw new Error("Oylik byudjet 0 dan katta bo'lishi kerak.");
  }
  if (!Number.isInteger(input.budgetStartDay) || input.budgetStartDay < 1 || input.budgetStartDay > 28) {
    throw new Error("Byudjet boshlanish kuni 1 dan 28 gacha bo'lishi kerak.");
  }
  if (
    input.reminderHour !== null &&
    (!Number.isInteger(input.reminderHour) || input.reminderHour < 0 || input.reminderHour > 23)
  ) {
    throw new Error("Eslatma soati 0 dan 23 gacha bo'lishi kerak.");
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({
      currency: input.currency,
      monthlyBudget: input.monthlyBudget.toFixed(2),
      budgetStartDay: input.budgetStartDay,
      reminderHour: input.reminderEnabled ? input.reminderHour : null,
      reminderEnabled: input.reminderEnabled,
      onboardingCompleted: true,
      updatedAt: new Date(),
    })
    .where(eq(users.telegramUserId, telegramUserId))
    .returning();

  if (!updated) {
    throw new Error('Foydalanuvchi topilmadi.');
  }

  await syncActiveBudgetPeriod(telegramUserId, input.monthlyBudget, input.budgetStartDay);
  return updated;
}

export async function updateUserSettings(
  telegramUserId: number,
  patch: UpdateUserSettingsPatch,
): Promise<User | null> {
  const existing = await getUserByTelegramId(telegramUserId);
  if (!existing) {
    return null;
  }

  const nextCurrency = patch.currency ?? existing.currency;
  const nextMonthlyBudget =
    patch.monthlyBudget !== undefined ? patch.monthlyBudget : Number(existing.monthlyBudget);
  const nextStartDay = patch.budgetStartDay ?? existing.budgetStartDay;
  const nextReminderEnabled =
    patch.reminderEnabled !== undefined ? patch.reminderEnabled : existing.reminderEnabled;
  const nextReminderHour =
    patch.reminderHour !== undefined ? patch.reminderHour : existing.reminderHour;

  if (!Number.isFinite(nextMonthlyBudget) || nextMonthlyBudget < 0) {
    throw new Error("Oylik byudjet manfiy bo'lishi mumkin emas.");
  }
  if (!Number.isInteger(nextStartDay) || nextStartDay < 1 || nextStartDay > 28) {
    throw new Error("Byudjet boshlanish kuni 1 dan 28 gacha bo'lishi kerak.");
  }
  if (
    nextReminderHour !== null &&
    (!Number.isInteger(nextReminderHour) || nextReminderHour < 0 || nextReminderHour > 23)
  ) {
    throw new Error("Eslatma soati 0 dan 23 gacha bo'lishi kerak.");
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({
      currency: nextCurrency,
      monthlyBudget: nextMonthlyBudget.toFixed(2),
      budgetStartDay: nextStartDay,
      reminderHour: nextReminderEnabled ? nextReminderHour : null,
      reminderEnabled: nextReminderEnabled,
      updatedAt: new Date(),
    })
    .where(eq(users.telegramUserId, telegramUserId))
    .returning();

  if (!updated) {
    return null;
  }

  if (patch.monthlyBudget !== undefined || patch.budgetStartDay !== undefined) {
    await syncActiveBudgetPeriod(telegramUserId, nextMonthlyBudget, nextStartDay);
  }

  return updated;
}

export async function deleteUserAccount(telegramUserId: number): Promise<boolean> {
  if (telegramUserId === SEED_USER_ID) {
    return false;
  }

  const db = getDb();
  const [deleted] = await db
    .delete(users)
    .where(eq(users.telegramUserId, telegramUserId))
    .returning({ telegramUserId: users.telegramUserId });

  return Boolean(deleted);
}
