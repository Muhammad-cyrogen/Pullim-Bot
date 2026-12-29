export interface ParsedExpense {
  title: string;
  amount: number;
}

const NUMBER_CORE = '(?:\\d{1,3}(?:[\\s,_]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?';
const SUFFIX = '(?:\\s*(?:ming|mln)|[km])?';
const AMOUNT_TOKEN = `${NUMBER_CORE}${SUFFIX}`;

const TITLE_THEN_AMOUNT = new RegExp(`^(.+?)\\s+(${AMOUNT_TOKEN})$`, 'i');
const AMOUNT_THEN_TITLE = new RegExp(`^(${AMOUNT_TOKEN})\\s+(.+?)$`, 'i');
const AMOUNT_ONLY = new RegExp(`^(${AMOUNT_TOKEN})$`, 'i');

export function parsePositiveAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const match = trimmed.match(/^([\d\s,_.,]+?)(?:\s*(ming|mln)|([km]))?$/i);
  if (!match) {
    return null;
  }

  const numericPart = (match[1] ?? '').trim();
  const unit = (match[2] ?? match[3] ?? '').toLowerCase();

  let multiplier = 1;
  if (unit === 'k' || unit === 'ming') {
    multiplier = 1_000;
  } else if (unit === 'm' || unit === 'mln') {
    multiplier = 1_000_000;
  }

  const cleaned = numericPart.replace(/[\s_]/g, '');
  if (!cleaned || !/^\d+(?:[.,]\d+)*$/.test(cleaned)) {
    return null;
  }

  let normalized = cleaned;
  if (cleaned.includes(',') && !cleaned.includes('.')) {
    const parts = cleaned.split(',');
    const lastPart = parts[parts.length - 1] ?? '';
    normalized =
      parts.length === 2 && lastPart.length <= 2
        ? cleaned.replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/,/g, '');
  }

  const baseValue = Number(normalized);
  if (!Number.isFinite(baseValue) || baseValue <= 0) {
    return null;
  }

  const total = baseValue * multiplier;
  if (!Number.isFinite(total) || total <= 0) {
    return null;
  }

  return Math.round(total * 100) / 100;
}

function normalizeTitle(raw: string): string | null {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed || /^[\d\s.,_-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function parseAmountOnly(input: string): number | null {
  const text = input.trim();
  if (!text || text.startsWith('/')) {
    return null;
  }

  const match = text.match(AMOUNT_ONLY);
  if (!match) {
    return null;
  }

  return parsePositiveAmount(match[1] ?? '');
}

export function parseExpenseText(input: string): ParsedExpense | null {
  const text = input.trim();
  if (!text || text.startsWith('/')) {
    return null;
  }

  const amountFirstMatch = text.match(AMOUNT_THEN_TITLE);
  if (amountFirstMatch) {
    const amount = parsePositiveAmount(amountFirstMatch[1] ?? '');
    const title = normalizeTitle(amountFirstMatch[2] ?? '');
    if (amount !== null && title !== null) {
      return { title, amount };
    }
  }

  const titleFirstMatch = text.match(TITLE_THEN_AMOUNT);
  if (titleFirstMatch) {
    const title = normalizeTitle(titleFirstMatch[1] ?? '');
    const amount = parsePositiveAmount(titleFirstMatch[2] ?? '');
    if (amount !== null && title !== null) {
      return { title, amount };
    }
  }

  return null;
}

export const DEFAULT_INCOME_TITLE = "Qo'shimcha daromad";

export function parseIncomeText(input: string): ParsedExpense | null {
  const text = input.trim();
  if (!text.startsWith('+')) {
    return null;
  }

  const body = text.slice(1).trim();
  if (!body || body.startsWith('+') || body.startsWith('-')) {
    return null;
  }

  const full = parseExpenseText(body);
  if (full) {
    return full;
  }

  const amountOnly = parseAmountOnly(body);
  if (amountOnly !== null) {
    return {
      title: DEFAULT_INCOME_TITLE,
      amount: amountOnly,
    };
  }

  return null;
}

export function parseIncomeInput(input: string): ParsedExpense | null {
  const text = input.trim();
  if (!text || text.startsWith('/')) {
    return null;
  }

  if (text.startsWith('+')) {
    return parseIncomeText(text);
  }

  const full = parseExpenseText(text);
  if (full) {
    return full;
  }

  const amountOnly = parseAmountOnly(text);
  if (amountOnly !== null) {
    return {
      title: DEFAULT_INCOME_TITLE,
      amount: amountOnly,
    };
  }

  return null;
}

export function hasNonPositiveAmountHint(input: string): boolean {
  const text = input.trim();
  if (!text || text.startsWith('/')) {
    return false;
  }
  return /(?:^|\s)-\s*\d/.test(text) || /(?:^|\s)0(?:[.,]0+)?(?:\s*(?:ming|mln)|[km])?(?:$|\s)/i.test(text);
}
