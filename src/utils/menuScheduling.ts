import type { Dish, MealShiftType, MenuCategoryMeta } from '../data/menuData';

export type MenuDaypartId = 'breakfast' | 'lunch' | 'dinner';
export type MenuScheduleFilterMode = 'auto' | MealShiftType;

export interface MealWindowDefinition {
  id: MenuDaypartId;
  label: string;
  startTime: string; // 'HH:MM' 24h
  endTime: string; // 'HH:MM' 24h
  enabled: boolean;
}

export interface VisibilityRuleEntry {
  allowedDayparts: Array<'all' | MenuDaypartId>;
  customStartTime?: string;
  customEndTime?: string;
  autoHideOutsideWindow: boolean;
}

export interface MenuVisibilityScheduleConfig {
  id: string;
  tenantId: string;
  autoScheduleEnabled: boolean;
  timezoneLabel?: string;
  windows: Record<MenuDaypartId, MealWindowDefinition>;
  categoryRules: Record<string, VisibilityRuleEntry>;
  dishRules: Record<string, VisibilityRuleEntry>;
  updatedAt: string;
  updatedBy?: string;
}

export interface VisibilityEvaluationResult {
  visible: boolean;
  scheduledDayparts: Array<'all' | MenuDaypartId>;
  hasExplicitRule: boolean;
  reason: string;
  statusLabel: string;
}

export interface MenuScheduleSummaryStats {
  activeDayparts: MenuDaypartId[];
  scheduledCategoryCount: number;
  scheduledDishCount: number;
  visibleCategoryCount: number;
  hiddenCategoryCount: number;
  visibleDishCount: number;
  hiddenDishCount: number;
}

export const DAYPART_META: Record<
  MenuDaypartId,
  { id: MenuDaypartId; label: string; shortLabel: string; defaultStart: string; defaultEnd: string }
> = {
  breakfast: {
    id: 'breakfast',
    label: 'Breakfast',
    shortLabel: 'Breakfast',
    defaultStart: '06:30',
    defaultEnd: '11:30'
  },
  lunch: {
    id: 'lunch',
    label: 'Lunch',
    shortLabel: 'Lunch',
    defaultStart: '11:30',
    defaultEnd: '16:00'
  },
  dinner: {
    id: 'dinner',
    label: 'Dinner',
    shortLabel: 'Dinner',
    defaultStart: '18:30',
    defaultEnd: '23:30'
  }
};

export const MENU_DAYPART_IDS: MenuDaypartId[] = ['breakfast', 'lunch', 'dinner'];

export function createDefaultMealWindows(): Record<MenuDaypartId, MealWindowDefinition> {
  return {
    breakfast: {
      id: 'breakfast',
      label: 'Breakfast Menu',
      startTime: DAYPART_META.breakfast.defaultStart,
      endTime: DAYPART_META.breakfast.defaultEnd,
      enabled: true
    },
    lunch: {
      id: 'lunch',
      label: 'Lunch Menu',
      startTime: DAYPART_META.lunch.defaultStart,
      endTime: DAYPART_META.lunch.defaultEnd,
      enabled: true
    },
    dinner: {
      id: 'dinner',
      label: 'Dinner Menu',
      startTime: DAYPART_META.dinner.defaultStart,
      endTime: DAYPART_META.dinner.defaultEnd,
      enabled: true
    }
  };
}

export function createDefaultMenuSchedule(
  tenantId: string = 'sri-harivansh',
  now: Date = new Date()
): MenuVisibilityScheduleConfig {
  return {
    id: 'default',
    tenantId: tenantId || 'sri-harivansh',
    autoScheduleEnabled: true,
    timezoneLabel: 'Local Restaurant Time',
    windows: createDefaultMealWindows(),
    categoryRules: {},
    dishRules: {},
    updatedAt: now.toISOString(),
    updatedBy: 'Operations Manager'
  };
}

export function isValidHHMM(value?: string): boolean {
  if (!value || typeof value !== 'string') return false;
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value.trim());
}

export function parseTimeToMinutes(hhmm?: string): number | null {
  if (!hhmm || typeof hhmm !== 'string') return null;
  const trimmed = hhmm.trim();
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

export function getMinutesOfDay(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function isMinutesWithinTimeWindow(
  currentMinutes: number,
  startTime: string,
  endTime: string
): boolean {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (startMin === null || endMin === null) return true;
  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return currentMinutes >= startMin && currentMinutes < endMin;
  }
  // Overnight window (e.g. 22:00 to 02:00)
  return currentMinutes >= startMin || currentMinutes < endMin;
}

export function getActiveScheduleDayparts(
  config: MenuVisibilityScheduleConfig,
  referenceDate: Date = new Date()
): MenuDaypartId[] {
  const currentMinutes = getMinutesOfDay(referenceDate);
  const active: MenuDaypartId[] = [];
  for (const id of MENU_DAYPART_IDS) {
    const win = config.windows?.[id];
    if (!win || win.enabled === false) continue;
    if (isMinutesWithinTimeWindow(currentMinutes, win.startTime, win.endTime)) {
      active.push(id);
    }
  }
  return active;
}

export function normalizeAllowedDayparts(
  dayparts?: Array<'all' | MenuDaypartId>
): Array<'all' | MenuDaypartId> {
  if (!Array.isArray(dayparts) || dayparts.length === 0) {
    return ['all'];
  }
  if (dayparts.includes('all')) {
    return ['all'];
  }
  const unique = MENU_DAYPART_IDS.filter((id) => dayparts.includes(id));
  return unique.length > 0 ? unique : ['all'];
}

export function formatDaypartsSummary(
  allowedDayparts: Array<'all' | MenuDaypartId>,
  customStartTime?: string,
  customEndTime?: string
): string {
  const parts: string[] = [];
  const normalized = normalizeAllowedDayparts(allowedDayparts);
  if (normalized.includes('all')) {
    parts.push('All Day');
  } else {
    parts.push(normalized.map((id) => DAYPART_META[id as MenuDaypartId].shortLabel).join(' & '));
  }
  if (isValidHHMM(customStartTime) && isValidHHMM(customEndTime)) {
    parts.push(`${customStartTime}–${customEndTime}`);
  }
  return parts.join(' · ');
}

function getRuleWindowDescription(
  rule: VisibilityRuleEntry,
  config: MenuVisibilityScheduleConfig
): string {
  if (isValidHHMM(rule.customStartTime) && isValidHHMM(rule.customEndTime)) {
    return `${rule.customStartTime}–${rule.customEndTime}`;
  }
  const normalized = normalizeAllowedDayparts(rule.allowedDayparts);
  if (normalized.includes('all')) return 'All Day';
  return normalized
    .map((id) => {
      const w = config.windows?.[id as MenuDaypartId];
      return w ? `${DAYPART_META[id as MenuDaypartId].shortLabel} (${w.startTime}–${w.endTime})` : DAYPART_META[id as MenuDaypartId].shortLabel;
    })
    .join(', ');
}

function evaluateRuleAgainstTime(
  rule: VisibilityRuleEntry | undefined,
  config: MenuVisibilityScheduleConfig,
  referenceDate: Date,
  filterMode: MenuScheduleFilterMode
): VisibilityEvaluationResult {
  if (!rule) {
    return {
      visible: true,
      scheduledDayparts: ['all'],
      hasExplicitRule: false,
      reason: 'All Day visibility (no time restriction)',
      statusLabel: 'All Day'
    };
  }

  const normalized = normalizeAllowedDayparts(rule.allowedDayparts);
  const hasCustomWindow = isValidHHMM(rule.customStartTime) && isValidHHMM(rule.customEndTime);
  const hasDaypartRestriction = !normalized.includes('all');
  const hasExplicitRule = hasDaypartRestriction || hasCustomWindow;

  if (filterMode === 'all') {
    return {
      visible: true,
      scheduledDayparts: normalized,
      hasExplicitRule,
      reason: 'Showing all items (manual All Day view)',
      statusLabel: formatDaypartsSummary(normalized, rule.customStartTime, rule.customEndTime)
    };
  }

  // Specific meal shift preview/filter selected by customer (breakfast / lunch / dinner / snacks)
  if (filterMode !== 'auto') {
    if (filterMode === 'snacks') {
      const visible = !hasDaypartRestriction;
      return {
        visible,
        scheduledDayparts: normalized,
        hasExplicitRule,
        reason: visible ? 'Included in Snacks view' : `Scheduled for ${getRuleWindowDescription(rule, config)}`,
        statusLabel: formatDaypartsSummary(normalized, rule.customStartTime, rule.customEndTime)
      };
    }

    const matchesSelectedDaypart =
      normalized.includes('all') || normalized.includes(filterMode as MenuDaypartId);
    return {
      visible: matchesSelectedDaypart,
      scheduledDayparts: normalized,
      hasExplicitRule,
      reason: matchesSelectedDaypart
        ? `Available during ${DAYPART_META[filterMode as MenuDaypartId].label}`
        : `Scheduled for ${getRuleWindowDescription(rule, config)}`,
      statusLabel: matchesSelectedDaypart
        ? `Active (${DAYPART_META[filterMode as MenuDaypartId].label})`
        : `Hidden (${formatDaypartsSummary(normalized, rule.customStartTime, rule.customEndTime)})`
    };
  }

  // filterMode === 'auto'
  if (!config.autoScheduleEnabled || rule.autoHideOutsideWindow === false || !hasExplicitRule) {
    return {
      visible: true,
      scheduledDayparts: normalized,
      hasExplicitRule,
      reason: !config.autoScheduleEnabled
        ? 'Auto-schedule paused (always visible)'
        : 'Always visible',
      statusLabel: hasExplicitRule
        ? formatDaypartsSummary(normalized, rule.customStartTime, rule.customEndTime)
        : 'All Day'
    };
  }

  const currentMinutes = getMinutesOfDay(referenceDate);

  // Check optional custom HH:MM override window first
  if (hasCustomWindow) {
    const insideCustom = isMinutesWithinTimeWindow(
      currentMinutes,
      rule.customStartTime!,
      rule.customEndTime!
    );
    if (!insideCustom) {
      return {
        visible: false,
        scheduledDayparts: normalized,
        hasExplicitRule: true,
        reason: `Hidden outside custom hours (${rule.customStartTime}–${rule.customEndTime})`,
        statusLabel: `Hidden (${rule.customStartTime}–${rule.customEndTime})`
      };
    }
    if (!hasDaypartRestriction) {
      return {
        visible: true,
        scheduledDayparts: normalized,
        hasExplicitRule: true,
        reason: `Visible within custom hours (${rule.customStartTime}–${rule.customEndTime})`,
        statusLabel: `Visible Now`
      };
    }
  }

  // Check active daypart windows
  const activeDayparts = getActiveScheduleDayparts(config, referenceDate);
  const matchingDaypart = normalized.find(
    (dp) => dp !== 'all' && activeDayparts.includes(dp as MenuDaypartId)
  );

  if (matchingDaypart) {
    return {
      visible: true,
      scheduledDayparts: normalized,
      hasExplicitRule: true,
      reason: `Visible for ${DAYPART_META[matchingDaypart as MenuDaypartId].label} service`,
      statusLabel: `Visible (${DAYPART_META[matchingDaypart as MenuDaypartId].shortLabel})`
    };
  }

  return {
    visible: false,
    scheduledDayparts: normalized,
    hasExplicitRule: true,
    reason: `Scheduled only for ${getRuleWindowDescription(rule, config)}`,
    statusLabel: `Hidden (${formatDaypartsSummary(normalized, rule.customStartTime, rule.customEndTime)})`
  };
}

export function evaluateCategoryVisibility(
  categoryId: string,
  config: MenuVisibilityScheduleConfig,
  referenceDate: Date = new Date(),
  filterMode: MenuScheduleFilterMode = 'auto'
): VisibilityEvaluationResult {
  const key = categoryId.toLowerCase();
  const rule = config.categoryRules?.[categoryId] || config.categoryRules?.[key];
  return evaluateRuleAgainstTime(rule, config, referenceDate, filterMode);
}

export function getEffectiveDishRule(
  dish: Dish,
  config: MenuVisibilityScheduleConfig
): VisibilityRuleEntry | undefined {
  const explicit = config.dishRules?.[dish.id];
  if (explicit) return explicit;

  if (dish.mealShift && dish.mealShift !== 'all' && dish.mealShift !== 'snacks') {
    return {
      allowedDayparts: [dish.mealShift as MenuDaypartId],
      autoHideOutsideWindow: true
    };
  }
  return undefined;
}

export function evaluateDishVisibility(
  dish: Dish,
  config: MenuVisibilityScheduleConfig,
  referenceDate: Date = new Date(),
  filterMode: MenuScheduleFilterMode = 'auto'
): VisibilityEvaluationResult {
  // Handle legacy 'snacks' dish.mealShift explicitly when filtering for snacks or dayparts
  if (dish.mealShift === 'snacks' && !config.dishRules?.[dish.id]) {
    if (filterMode === 'breakfast' || filterMode === 'lunch' || filterMode === 'dinner') {
      return {
        visible: false,
        scheduledDayparts: ['all'],
        hasExplicitRule: true,
        reason: 'Tagged for Evening Snacks service',
        statusLabel: 'Snacks Only'
      };
    }
    if (filterMode === 'auto' && config.autoScheduleEnabled) {
      const curMin = getMinutesOfDay(referenceDate);
      const inSnacks = isMinutesWithinTimeWindow(curMin, '16:00', '19:00');
      if (!inSnacks) {
        return {
          visible: false,
          scheduledDayparts: ['all'],
          hasExplicitRule: true,
          reason: 'Scheduled for Evening Snacks (16:00–19:00)',
          statusLabel: 'Hidden (Snacks 16:00–19:00)'
        };
      }
    }
  }

  // 1. Evaluate dish-level rule first
  const dishRule = getEffectiveDishRule(dish, config);
  const dishEval = evaluateRuleAgainstTime(dishRule, config, referenceDate, filterMode);
  if (!dishEval.visible) {
    return dishEval;
  }

  // 2. Evaluate parent categories (dish stays visible if at least one assigned category is visible)
  const dishCategories = Array.isArray(dish.category) ? dish.category : [];
  if (dishCategories.length > 0 && filterMode !== 'all') {
    const categoryResults = dishCategories.map((catId) =>
      evaluateCategoryVisibility(catId, config, referenceDate, filterMode)
    );
    const anyCategoryVisible = categoryResults.some((res) => res.visible);
    if (!anyCategoryVisible) {
      const firstHidden = categoryResults[0];
      return {
        visible: false,
        scheduledDayparts: firstHidden.scheduledDayparts,
        hasExplicitRule: true,
        reason: `Category scheduled outside current window (${firstHidden.reason})`,
        statusLabel: firstHidden.statusLabel
      };
    }
  }

  return dishEval;
}

export function applyStandardRestaurantDaypartPreset(
  config: MenuVisibilityScheduleConfig,
  categories: MenuCategoryMeta[],
  dishes: Dish[],
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const nextCategoryRules: Record<string, VisibilityRuleEntry> = { ...config.categoryRules };

  categories.forEach((cat) => {
    const idLower = cat.id.toLowerCase();
    const nameLower = cat.name.toLowerCase();
    if (idLower === 'breakfast' || nameLower.includes('breakfast') || nameLower.includes('tiffin')) {
      nextCategoryRules[cat.id] = {
        allowedDayparts: ['breakfast'],
        autoHideOutsideWindow: true
      };
    } else if (idLower === 'main-course' || nameLower.includes('main') || nameLower.includes('thali')) {
      nextCategoryRules[cat.id] = {
        allowedDayparts: ['lunch', 'dinner'],
        autoHideOutsideWindow: true
      };
    } else {
      nextCategoryRules[cat.id] = {
        allowedDayparts: ['all'],
        autoHideOutsideWindow: true
      };
    }
  });

  // Preserve explicit dish rules already saved, and reflect dish.mealShift where set
  const nextDishRules: Record<string, VisibilityRuleEntry> = { ...config.dishRules };
  dishes.forEach((dish) => {
    if (!nextDishRules[dish.id] && dish.mealShift && dish.mealShift !== 'all' && dish.mealShift !== 'snacks') {
      nextDishRules[dish.id] = {
        allowedDayparts: [dish.mealShift as MenuDaypartId],
        autoHideOutsideWindow: true
      };
    }
  });

  return {
    ...config,
    autoScheduleEnabled: true,
    categoryRules: nextCategoryRules,
    dishRules: nextDishRules,
    updatedAt: new Date().toISOString(),
    updatedBy: actorName
  };
}

export function summarizeMenuScheduleImpact(
  config: MenuVisibilityScheduleConfig,
  categories: MenuCategoryMeta[],
  dishes: Dish[],
  referenceDate: Date = new Date()
): MenuScheduleSummaryStats {
  const activeDayparts = getActiveScheduleDayparts(config, referenceDate);

  let scheduledCategoryCount = 0;
  let visibleCategoryCount = 0;
  let hiddenCategoryCount = 0;

  categories.forEach((cat) => {
    const ev = evaluateCategoryVisibility(cat.id, config, referenceDate, 'auto');
    if (ev.hasExplicitRule) scheduledCategoryCount += 1;
    if (ev.visible) visibleCategoryCount += 1;
    else hiddenCategoryCount += 1;
  });

  let scheduledDishCount = 0;
  let visibleDishCount = 0;
  let hiddenDishCount = 0;

  dishes
    .filter((d) => d.isActive !== false)
    .forEach((dish) => {
      const ev = evaluateDishVisibility(dish, config, referenceDate, 'auto');
      if (ev.hasExplicitRule) scheduledDishCount += 1;
      if (ev.visible) visibleDishCount += 1;
      else hiddenDishCount += 1;
    });

  return {
    activeDayparts,
    scheduledCategoryCount,
    scheduledDishCount,
    visibleCategoryCount,
    hiddenCategoryCount,
    visibleDishCount,
    hiddenDishCount
  };
}
