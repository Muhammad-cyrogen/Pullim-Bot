import type { CurrencyCode } from '../db/schema.js';

export function formatAmount(value: number | string): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return String(value);
  }

  const rounded = Math.round(numeric * 100) / 100;
  const isInteger = Number.isInteger(rounded);
  const fixed = isInteger ? String(Math.trunc(rounded)) : rounded.toFixed(2);
  const [integerPart, decimalPart] = fixed.split('.');
  const formattedInt = (integerPart ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return decimalPart ? `${formattedInt}.${decimalPart}` : formattedInt;
}

export function formatCurrency(
  value: number | string,
  currency: CurrencyCode = 'UZS',
): string {
  const formatted = formatAmount(value);
  if (currency === 'USD') {
    return `$${formatted}`;
  }
  return `${formatted} so'm`;
}
