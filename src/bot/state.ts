import { eq } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import { userStates, type CurrencyCode } from '../db/schema.js';

export type UserPendingState =
  | {
      mode: 'add_expense_input';
      categoryId: number;
      categoryName: string;
      categoryEmoji: string;
      expiresAt: number;
    }
  | {
      mode: 'add_income_input';
      expiresAt: number;
    }
  | {
      mode: 'goal_create_input';
      expiresAt: number;
    }
  | {
      mode: 'goal_deposit_amount';
      goalId: number;
      goalTitle: string;
      expiresAt: number;
    }
  | {
      mode: 'goal_withdraw_amount';
      goalId: number;
      goalTitle: string;
      expiresAt: number;
    }
  | {
      mode: 'edit_expense';
      transactionId: number;
      chatId: number;
      messageId: number;
      expiresAt: number;
    }
  | {
      mode: 'onboarding_budget';
      currency: CurrencyCode;
      expiresAt: number;
    }
  | {
      mode: 'onboarding_start_day';
      currency: CurrencyCode;
      monthlyBudget: number;
      expiresAt: number;
    }
  | {
      mode: 'onboarding_reminder';
      currency: CurrencyCode;
      monthlyBudget: number;
      budgetStartDay: number;
      expiresAt: number;
    }
  | {
      mode: 'settings_edit_budget';
      expiresAt: number;
    }
  | {
      mode: 'settings_edit_start_day';
      expiresAt: number;
    }
  | {
      mode: 'settings_edit_reminder';
      expiresAt: number;
    }
  | {
      mode: 'admin_broadcast_text';
      expiresAt: number;
    }
  | {
      mode: 'admin_broadcast_confirm';
      text: string;
      expiresAt: number;
    };

export type UserPendingStateInput = UserPendingState extends infer T
  ? T extends { expiresAt: number }
    ? Omit<T, 'expiresAt'>
    : never
  : never;

const STATE_TTL_MS = 15 * 60 * 1000;

export async function setUserState(
  telegramUserId: number,
  state: UserPendingStateInput,
): Promise<void> {
  const db = getDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + STATE_TTL_MS);

  await db
    .insert(userStates)
    .values({
      telegramUserId,
      state: state as Record<string, unknown>,
      expiresAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userStates.telegramUserId,
      set: {
        state: state as Record<string, unknown>,
        expiresAt,
        updatedAt: now,
      },
    });
}

export async function getUserState(
  telegramUserId: number,
): Promise<UserPendingState | undefined> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(userStates)
    .where(eq(userStates.telegramUserId, telegramUserId))
    .limit(1);

  if (!row) {
    return undefined;
  }

  const expiresAtMs = row.expiresAt.getTime();
  if (Date.now() > expiresAtMs) {
    await db.delete(userStates).where(eq(userStates.telegramUserId, telegramUserId));
    return undefined;
  }

  return {
    ...(row.state as UserPendingStateInput),
    expiresAt: expiresAtMs,
  } as UserPendingState;
}

export async function clearUserState(telegramUserId: number): Promise<void> {
  const db = getDb();
  await db.delete(userStates).where(eq(userStates.telegramUserId, telegramUserId));
}
