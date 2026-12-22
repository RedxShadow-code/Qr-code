import React from 'react';
import { Globe } from 'lucide-react';
import {
  CURRENCY_METADATA,
  SUPPORTED_CURRENCY_CODES,
  SupportedCurrencyCode,
} from '../../utils/currency';

export interface CurrencySwitcherProps {
  value: SupportedCurrencyCode;
  onChange: (currency: SupportedCurrencyCode) => void;
  variant?: 'diner' | 'admin' | 'minimal' | 'editorial';
  size?: 'sm' | 'md';
  label?: string;
  testIdPrefix?: string;
  className?: string;
}

export const CurrencySwitcher: React.FC<CurrencySwitcherProps> = ({
  value,
  onChange,
  variant = 'diner',
  size = 'sm',
  label,
  testIdPrefix = 'currency-option',
  className = '',
}) => {
  const containerStyles =
    variant === 'admin'
      ? 'bg-[#FBFBF9] border border-[#DCE9F6]'
      : variant === 'minimal'
        ? 'bg-white/90 border border-stone-200'
        : 'bg-parchment-light border border-gold/30';

  const activeStyles =
    variant === 'admin'
      ? 'bg-[#2563EB] text-white shadow-2xs'
      : variant === 'editorial'
        ? 'bg-saffron text-white shadow-2xs'
        : 'bg-forest text-white shadow-2xs';

  const inactiveStyles =
    variant === 'admin'
      ? 'text-[#64748B] hover:text-[#12161C] hover:bg-[#EBF3FA]/60'
      : variant === 'editorial'
        ? 'text-charcoal/75 hover:text-saffron-dark hover:bg-white/80'
        : 'text-charcoal/75 hover:text-forest-dark hover:bg-white/80';

  const buttonPadding = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]';

  return (
    <div
      role="group"
      aria-label={label || 'Select display currency'}
      className={`inline-flex items-center gap-1.5 flex-wrap ${className}`}
    >
      {label && (
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold mr-0.5 ${
            variant === 'admin' ? 'text-[#64748B]' : 'text-charcoal/70 font-dm'
          }`}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      )}

      <div className={`inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg ${containerStyles}`}>
        {SUPPORTED_CURRENCY_CODES.map((code) => {
          const meta = CURRENCY_METADATA[code];
          const isActive = value === code;

          return (
            <button
              key={code}
              type="button"
              aria-pressed={isActive}
              data-testid={`${testIdPrefix}-${code}`}
              title={`${meta.name} (${meta.symbol})`}
              onClick={() => onChange(code)}
              className={`${buttonPadding} rounded-md font-dm font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive ? activeStyles : inactiveStyles
              }`}
            >
              {meta.code} {meta.symbol}
            </button>
          );
        })}
      </div>
    </div>
  );
};
