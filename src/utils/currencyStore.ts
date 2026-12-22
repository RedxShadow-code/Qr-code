import { useSyncExternalStore } from 'react';
import {
  convertCurrencyAmount,
  convertSaasPlanPrice,
  formatCurrencyAmount,
  formatSaasMoneyAmount,
  getCurrencySymbol,
  normalizeCurrencyCode,
  SupportedCurrencyCode,
} from './currency';

const SAAS_CURRENCY_STORAGE_KEY = 'foodbite_saas_currency';

interface CurrencyStoreSnapshot {
  baseMenuCurrency: SupportedCurrencyCode;
  displayMenuCurrency: SupportedCurrencyCode;
  saasCurrency: SupportedCurrencyCode;
}

function readInitialSaasCurrency(): SupportedCurrencyCode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(SAAS_CURRENCY_STORAGE_KEY);
      if (saved) return normalizeCurrencyCode(saved);
    }
  } catch {
    // ignore storage errors
  }
  return 'INR';
}

let state: CurrencyStoreSnapshot = {
  baseMenuCurrency: 'INR',
  displayMenuCurrency: 'INR',
  saasCurrency: readInitialSaasCurrency(),
};

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

export function getCurrencyStoreSnapshot(): CurrencyStoreSnapshot {
  return state;
}

export function subscribeCurrencyStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Sync the restaurant tenant's configured base currency and default diner view to it.
 */
export function setBaseMenuCurrency(codeOrSymbol?: string | null): void {
  const normalized = normalizeCurrencyCode(codeOrSymbol);
  if (state.baseMenuCurrency === normalized && state.displayMenuCurrency === normalized) {
    return;
  }
  state = {
    ...state,
    baseMenuCurrency: normalized,
    displayMenuCurrency: normalized,
  };
  emitChange();
}

/**
 * Switch the guest-facing menu & cart checkout display currency dynamically.
 */
export function setDisplayMenuCurrency(codeOrSymbol: string): void {
  const normalized = normalizeCurrencyCode(codeOrSymbol);
  if (state.displayMenuCurrency === normalized) return;
  state = {
    ...state,
    displayMenuCurrency: normalized,
  };
  emitChange();
}

/**
 * Switch the SaaS pricing / onboarding billing currency dynamically.
 */
export function setSaasCurrency(codeOrSymbol: string): void {
  const normalized = normalizeCurrencyCode(codeOrSymbol);
  if (state.saasCurrency === normalized) return;
  state = {
    ...state,
    saasCurrency: normalized,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAAS_CURRENCY_STORAGE_KEY, normalized);
    }
  } catch {
    // ignore storage errors
  }
  emitChange();
}

/**
 * Reset store state cleanly inside automated tests.
 */
export function resetCurrencyStore(): void {
  state = {
    baseMenuCurrency: 'INR',
    displayMenuCurrency: 'INR',
    saasCurrency: 'INR',
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SAAS_CURRENCY_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  emitChange();
}

export function formatMenuMoney(
  rawAmount: number,
  options?: { compactWholeDecimals?: boolean }
): string {
  return formatCurrencyAmount(rawAmount, state.displayMenuCurrency, {
    fromCode: state.baseMenuCurrency,
    compactWholeDecimals: options?.compactWholeDecimals,
  });
}

export function convertMenuMoney(rawAmount: number): number {
  return convertCurrencyAmount(rawAmount, state.baseMenuCurrency, state.displayMenuCurrency);
}

export function useCurrencyStore() {
  const snapshot = useSyncExternalStore(
    subscribeCurrencyStore,
    getCurrencyStoreSnapshot,
    getCurrencyStoreSnapshot
  );

  const formatMenuPrice = (
    rawAmount: number,
    options?: { compactWholeDecimals?: boolean }
  ): string => {
    return formatCurrencyAmount(rawAmount, snapshot.displayMenuCurrency, {
      fromCode: snapshot.baseMenuCurrency,
      compactWholeDecimals: options?.compactWholeDecimals,
    });
  };

  const convertMenuPrice = (rawAmount: number): number => {
    return convertCurrencyAmount(
      rawAmount,
      snapshot.baseMenuCurrency,
      snapshot.displayMenuCurrency
    );
  };

  const formatSaasPrice = (inrAmount: number): string => {
    return formatSaasMoneyAmount(inrAmount, snapshot.saasCurrency);
  };

  const convertSaasPrice = (inrAmount: number): number => {
    return convertSaasPlanPrice(inrAmount, snapshot.saasCurrency);
  };

  return {
    baseMenuCurrency: snapshot.baseMenuCurrency,
    displayMenuCurrency: snapshot.displayMenuCurrency,
    displayMenuSymbol: getCurrencySymbol(snapshot.displayMenuCurrency),
    saasCurrency: snapshot.saasCurrency,
    saasSymbol: getCurrencySymbol(snapshot.saasCurrency),
    isMenuCurrencyConverted: snapshot.baseMenuCurrency !== snapshot.displayMenuCurrency,
    setBaseMenuCurrency,
    setDisplayMenuCurrency,
    setSaasCurrency,
    formatMenuPrice,
    convertMenuPrice,
    formatSaasPrice,
    convertSaasPrice,
  };
}
