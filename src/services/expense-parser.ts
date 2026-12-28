export interface ParsedExpense {
  title: string;
  amount: number;
}

const AMOUNT_TOKEN = '(?:\\d{1,3}(?:[\\s,_]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?';
const TITLE_THEN_AMOUNT = new RegExp(`^(.+?)\\s+(${AMOUNT_TOKEN})$`);
const AMOUNT_THEN_TITLE = new RegExp(`^(${AMOUNT_TOKEN})\\s+(.+?)$`);

function parsePositiveNumber(raw: string): number | null {
  const cleaned = raw.replace(/[\s_]/g, '');

  let normalized = cleaned;
  if (cleaned.includes(',') && !cleaned.includes('.')) {
    const parts = cleaned.split(',');
    const lastPart = parts[parts.length - 1] ?? '';
    normalized = parts.length === 2 && lastPart.length <= 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/,/g, '');
  }

  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return Math.round(value * 100) / 100;
}

function normalizeTitle(raw: string): string | null {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed || /^[\d\s.,_-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function parseExpenseText(input: string): ParsedExpense | null {
  const text = input.trim();
  if (!text || text.startsWith('/')) {
    return null;
  }

  const amountFirstMatch = text.match(AMOUNT_THEN_TITLE);
  if (amountFirstMatch) {
    const amount = parsePositiveNumber(amountFirstMatch[1] ?? '');
    const title = normalizeTitle(amountFirstMatch[2] ?? '');
    if (amount !== null && title !== null) {
      return { title, amount };
    }
  }

  const titleFirstMatch = text.match(TITLE_THEN_AMOUNT);
  if (titleFirstMatch) {
    const title = normalizeTitle(titleFirstMatch[1] ?? '');
    const amount = parsePositiveNumber(titleFirstMatch[2] ?? '');
    if (amount !== null && title !== null) {
      return { title, amount };
    }
  }

  return null;
}
