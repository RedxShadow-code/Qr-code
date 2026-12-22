export type SupportedCurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'IRR' | 'IRT';

export interface CurrencyMetadata {
  code: SupportedCurrencyCode;
  symbol: string;
  label: string;
  name: string;
  rateFromInr: number;
  decimals: number;
  locale: string;
}

export const SUPPORTED_CURRENCY_CODES: SupportedCurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP', 'IRR', 'IRT'];

export const CURRENCY_METADATA: Record<SupportedCurrencyCode, CurrencyMetadata> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR ₹',
    name: 'Indian Rupee',
    rateFromInr: 1,
    decimals: 0,
    locale: 'en-IN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD $',
    name: 'US Dollar',
    rateFromInr: 0.012,
    decimals: 2,
    locale: 'en-US',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'EUR €',
    name: 'Euro',
    rateFromInr: 0.011,
    decimals: 2,
    locale: 'en-IE',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'GBP £',
    name: 'British Pound',
    rateFromInr: 0.0095,
    decimals: 2,
    locale: 'en-GB',
  },
  IRR: {
    code: 'IRR',
    symbol: '﷼',
    label: 'IRR ﷼',
    name: 'Iranian Rial',
    rateFromInr: 500,
    decimals: 0,
    locale: 'en-US',
  },
  IRT: {
    code: 'IRT',
    symbol: 'Toman',
    label: 'IRT Toman',
    name: 'Iranian Toman',
    rateFromInr: 50,
    decimals: 0,
    locale: 'en-US',
  },
};

export function normalizeCurrencyCode(input?: string | null): SupportedCurrencyCode {
  const raw = String(input || '').trim().toUpperCase();
  if (raw === 'USD' || raw === '$') return 'USD';
  if (raw === 'EUR' || raw === '€') return 'EUR';
  if (raw === 'GBP' || raw === '£') return 'GBP';
  if (raw === 'IRR' || raw === '﷼' || raw === 'RIAL' || raw === 'RIALS' || raw === 'ریال') return 'IRR';
  if (raw === 'IRT' || raw === 'TOMAN' || raw === 'TOMANS' || raw === 'تومان') return 'IRT';
  return 'INR';
}

export function getCurrencyMeta(code?: string | null): CurrencyMetadata {
  return CURRENCY_METADATA[normalizeCurrencyCode(code)];
}

export function getCurrencySymbol(code?: string | null): string {
  return getCurrencyMeta(code).symbol;
}

/**
 * Convert a monetary amount between two supported currencies.
 * If source and target currencies are identical, returns the original amount unchanged.
 */
export function convertCurrencyAmount(
  amount: number,
  fromCode: string = 'INR',
  toCode: string = 'INR'
): number {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 0;

  const source = normalizeCurrencyCode(fromCode);
  const target = normalizeCurrencyCode(toCode);
  if (source === target) return numeric;

  const inrBase = source === 'INR' ? numeric : numeric / CURRENCY_METADATA[source].rateFromInr;
  const converted = target === 'INR' ? inrBase : inrBase * CURRENCY_METADATA[target].rateFromInr;

  const decimals = CURRENCY_METADATA[target].decimals;
  const factor = Math.pow(10, decimals);
  return Math.round(converted * factor) / factor;
}

/**
 * Convert SaaS subscription / add-on INR catalog prices cleanly into target display currency.
 */
export function convertSaasPlanPrice(inrAmount: number, toCode: string = 'INR'): number {
  const numeric = Number(inrAmount);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;

  const target = normalizeCurrencyCode(toCode);
  if (target === 'INR') return Math.round(numeric);

  const rawConverted = numeric * CURRENCY_METADATA[target].rateFromInr;
  if (CURRENCY_METADATA[target].decimals === 0 || rawConverted >= 10) {
    return Math.round(rawConverted);
  }
  return Math.round(rawConverted * 100) / 100;
}

export interface FormatCurrencyOptions {
  fromCode?: string | null;
  compactWholeDecimals?: boolean;
}

function formatZeroDecimalDisplay(rounded: number, meta: CurrencyMetadata): string {
  const formatted = rounded.toLocaleString(meta.locale);
  if (meta.code === 'IRT') {
    return `${formatted} Toman`;
  }
  return `${meta.symbol}${formatted}`;
}

export function formatCurrencyAmount(
  amount: number,
  toCode: string = 'INR',
  options?: FormatCurrencyOptions
): string {
  const target = normalizeCurrencyCode(toCode);
  const source = options?.fromCode ? normalizeCurrencyCode(options.fromCode) : target;
  const meta = CURRENCY_METADATA[target];
  const value = convertCurrencyAmount(amount, source, target);

  if (meta.decimals === 0) {
    return formatZeroDecimalDisplay(Math.round(value), meta);
  }

  const isWhole = Math.abs(value - Math.round(value)) < 0.001;
  if (options?.compactWholeDecimals && isWhole) {
    return `${meta.symbol}${Math.round(value).toLocaleString(meta.locale)}`;
  }

  return `${meta.symbol}${value.toLocaleString(meta.locale, {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  })}`;
}

export function formatSaasMoneyAmount(inrAmount: number, toCode: string = 'INR'): string {
  const target = normalizeCurrencyCode(toCode);
  const meta = CURRENCY_METADATA[target];
  const converted = convertSaasPlanPrice(inrAmount, target);

  if (meta.decimals === 0) {
    return formatZeroDecimalDisplay(Math.round(converted), meta);
  }

  if (Math.abs(converted - Math.round(converted)) < 0.001) {
    return `${meta.symbol}${Math.round(converted).toLocaleString(meta.locale)}`;
  }

  return `${meta.symbol}${converted.toLocaleString(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
