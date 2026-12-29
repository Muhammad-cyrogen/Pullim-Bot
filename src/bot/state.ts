import type { CurrencyCode } from '../db/schema.js';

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
const stateMap = new Map<number, UserPendingState>();

export function setUserState(telegramUserId: number, state: UserPendingStateInput): void {
  stateMap.set(telegramUserId, {
    ...state,
    expiresAt: Date.now() + STATE_TTL_MS,
  } as UserPendingState);
}

export function getUserState(telegramUserId: number): UserPendingState | undefined {
  const current = stateMap.get(telegramUserId);
  if (!current) {
    return undefined;
  }

  if (Date.now() > current.expiresAt) {
    stateMap.delete(telegramUserId);
    return undefined;
  }

  return current;
}

export function clearUserState(telegramUserId: number): void {
  stateMap.delete(telegramUserId);
}
