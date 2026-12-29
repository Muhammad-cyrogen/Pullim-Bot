export type UserPendingState =
  | {
      mode: 'add_expense_input';
      categoryId: number;
      categoryName: string;
      categoryEmoji: string;
      expiresAt: number;
    }
  | {
      mode: 'edit_expense';
      transactionId: number;
      chatId: number;
      messageId: number;
      expiresAt: number;
    };

const STATE_TTL_MS = 15 * 60 * 1000;
const stateMap = new Map<number, UserPendingState>();

export function setUserState(
  telegramUserId: number,
  state:
    | Omit<Extract<UserPendingState, { mode: 'add_expense_input' }>, 'expiresAt'>
    | Omit<Extract<UserPendingState, { mode: 'edit_expense' }>, 'expiresAt'>,
): void {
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
