import type { CurrencyCode } from '../db/schema.js';

export function formatAmount(value: number | string): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return String(value);
  }

  const rounded = Math.round(numeric * 100) / 100;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  const isNegative = normalized < 0;
  const absValue = Math.abs(normalized);
  const isInteger = Number.isInteger(absValue);
  const fixed = isInteger ? String(Math.trunc(absValue)) : absValue.toFixed(2);
  const [integerPart, decimalPart] = fixed.split('.');
  const formattedInt = (integerPart ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const combined = decimalPart ? `${formattedInt}.${decimalPart}` : formattedInt;

  return isNegative ? `-${combined}` : combined;
}

export function formatCurrency(
  value: number | string,
  currency: CurrencyCode = 'UZS',
): string {
  const numeric = typeof value === 'string' ? Number(value) : value;
  if (currency === 'USD' && Number.isFinite(numeric)) {
    const rounded = Math.round(numeric * 100) / 100;
    const normalized = Object.is(rounded, -0) ? 0 : rounded;
    if (normalized < 0) {
      return `-$${formatAmount(Math.abs(normalized))}`;
    }
    return `$${formatAmount(normalized)}`;
  }

  const formatted = formatAmount(value);
  if (currency === 'USD') {
    return `$${formatted}`;
  }
  return `${formatted} so'm`;
}
