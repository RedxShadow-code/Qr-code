import React from 'react';
import { Flower2, Leaf, WheatOff, X } from 'lucide-react';
import { VISUAL_DIETARY_FILTERS } from '../../types/dietary';

export type CoreDietaryTagId = 'jain' | 'vegan' | 'gluten-free';

export const CORE_DIETARY_TAG_IDS: readonly CoreDietaryTagId[] = [
  'jain',
  'vegan',
  'gluten-free',
];

export const CORE_DIETARY_ICONS: Record<
  CoreDietaryTagId,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>
> = {
  jain: Flower2,
  vegan: Leaf,
  'gluten-free': WheatOff,
};

interface DietaryBadgeTagProps {
  id: CoreDietaryTagId;
  active?: boolean;
  onClick?: (id: CoreDietaryTagId, event: React.MouseEvent<HTMLButtonElement>) => void;
  size?: 'xs' | 'sm';
  testId?: string;
}

/**
 * Distinct high-contrast dietary preference indicator tag for Jain, Vegan, and Gluten-Free items.
 * Renders as a static label or an interactive filter toggle button when onClick is supplied.
 */
export const DietaryBadgeTag: React.FC<DietaryBadgeTagProps> = ({
  id,
  active = false,
  onClick,
  size = 'xs',
  testId,
}) => {
  const cfg = VISUAL_DIETARY_FILTERS[id];
  const Icon = CORE_DIETARY_ICONS[id];
  const sizeClass =
    size === 'sm' ? 'px-2.5 py-1 text-[11px] gap-1.5' : 'px-2 py-0.5 text-[10px] gap-1';
  const colorClass = active ? cfg.activeBadgeHighlightClass : cfg.badgeClass;

  const content = (
    <>
      <Icon
        className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        data-testid={testId}
        data-dietary-tag={id}
        data-active-highlight={active ? 'true' : 'false'}
        aria-pressed={active}
        title={`${active ? 'Remove' : 'Filter by'} ${cfg.label} (${cfg.shortDesc})`}
        onClick={(e) => {
          e.stopPropagation();
          onClick(id, e);
        }}
        className={`inline-flex items-center rounded-md border font-dm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron ${sizeClass} ${colorClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      data-testid={testId}
      data-dietary-tag={id}
      title={cfg.shortDesc}
      className={`inline-flex items-center rounded-md border font-dm font-semibold whitespace-nowrap shrink-0 ${sizeClass} ${colorClass}`}
    >
      {content}
    </span>
  );
};

interface DietaryQuickToggleBarProps {
  activeFilters: readonly CoreDietaryTagId[];
  onToggle: (id: CoreDietaryTagId) => void;
  onClear?: () => void;
  counts?: Partial<Record<CoreDietaryTagId, number>>;
  label?: string;
  testIdPrefix?: string;
  className?: string;
}

/**
 * Compact instant-filtering toggle bar for Jain, Vegan, and Gluten-Free preferences.
 */
export const DietaryQuickToggleBar: React.FC<DietaryQuickToggleBarProps> = ({
  activeFilters,
  onToggle,
  onClear,
  counts,
  label = 'Dietary:',
  testIdPrefix = 'dietary-toggle',
  className = '',
}) => {
  return (
    <div
      role="group"
      aria-label="Filter by Jain, Vegan, or Gluten-Free"
      data-testid={`${testIdPrefix}-bar`}
      className={`flex items-center gap-2 overflow-x-auto no-scrollbar py-1 ${className}`}
    >
      {label && (
        <span className="text-xs font-dm font-semibold text-muted whitespace-nowrap shrink-0">
          {label}
        </span>
      )}

      {CORE_DIETARY_TAG_IDS.map((id) => {
        const cfg = VISUAL_DIETARY_FILTERS[id];
        const Icon = CORE_DIETARY_ICONS[id];
        const isActive = activeFilters.includes(id);
        const count = counts?.[id];

        return (
          <button
            key={id}
            type="button"
            data-testid={`${testIdPrefix}-${id}`}
            aria-pressed={isActive}
            onClick={() => onToggle(id)}
            title={cfg.shortDesc}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-dm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron ${
              isActive
                ? cfg.activeButtonClass
                : `bg-white text-charcoal border-gold/30 hover:border-saffron/60 hover:bg-parchment-light`
            }`}
          >
            <Icon
              className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : ''}`}
              aria-hidden="true"
            />
            <span>{cfg.label}</span>
            {typeof count === 'number' && (
              <span
                className={`text-[11px] font-bold tabular-nums px-1.5 py-0.25 rounded-md ${
                  isActive ? 'bg-white/25 text-white' : 'bg-parchment text-muted'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}

      {activeFilters.length > 0 && onClear && (
        <button
          type="button"
          data-testid={`${testIdPrefix}-clear`}
          onClick={onClear}
          className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-dm font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      )}
    </div>
  );
};
