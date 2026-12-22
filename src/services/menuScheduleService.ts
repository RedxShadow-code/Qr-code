import type { Dish, MenuCategoryMeta } from '../data/menuData';
import {
  applyStandardRestaurantDaypartPreset,
  createDefaultMenuSchedule,
  isValidHHMM,
  normalizeAllowedDayparts,
  type MealWindowDefinition,
  type MenuDaypartId,
  type MenuVisibilityScheduleConfig,
  type VisibilityRuleEntry
} from '../utils/menuScheduling';
import {
  subscribeToMenuSchedule,
  upsertMenuScheduleInFirestore
} from './firebaseSyncService';

const MENU_SCHEDULE_CACHE_PREFIX = 'shk_menu_schedule_v1_';
export const MENU_SCHEDULE_UPDATED_EVENT = 'shk-menu-schedule-updated';

function getCacheKey(tenantId: string): string {
  return `${MENU_SCHEDULE_CACHE_PREFIX}${tenantId || 'sri-harivansh'}`;
}

export function getCachedMenuSchedule(
  tenantId: string
): MenuVisibilityScheduleConfig | null {
  try {
    const raw = localStorage.getItem(getCacheKey(tenantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MenuVisibilityScheduleConfig;
    if (parsed && parsed.windows && parsed.windows.breakfast && parsed.windows.lunch && parsed.windows.dinner) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedMenuSchedule(
  tenantId: string,
  config: MenuVisibilityScheduleConfig
): void {
  const safeTenant = tenantId || 'sri-harivansh';
  try {
    localStorage.setItem(getCacheKey(safeTenant), JSON.stringify(config));
  } catch {
    // Ignore storage quota errors cleanly
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(MENU_SCHEDULE_UPDATED_EVENT, {
        detail: { tenantId: safeTenant, config }
      })
    );
  }
}

export function getOrSeedMenuSchedule(
  tenantId: string
): MenuVisibilityScheduleConfig {
  const safeTenant = tenantId || 'sri-harivansh';
  const cached = getCachedMenuSchedule(safeTenant);
  if (cached) return cached;
  const seeded = createDefaultMenuSchedule(safeTenant);
  saveCachedMenuSchedule(safeTenant, seeded);
  return seeded;
}

function persistScheduleNonBlocking(
  tenantId: string,
  config: MenuVisibilityScheduleConfig
): void {
  void upsertMenuScheduleInFirestore(tenantId, config).catch((err) => {
    console.warn('[MenuScheduleService] Firestore sync skipped/deferred:', err);
  });
}

export function saveMenuScheduleConfig(
  tenantId: string,
  nextConfig: MenuVisibilityScheduleConfig
): MenuVisibilityScheduleConfig {
  const safeTenant = tenantId || 'sri-harivansh';
  const stamped: MenuVisibilityScheduleConfig = {
    ...nextConfig,
    tenantId: safeTenant,
    updatedAt: new Date().toISOString()
  };
  saveCachedMenuSchedule(safeTenant, stamped);
  persistScheduleNonBlocking(safeTenant, stamped);
  return stamped;
}

export function toggleGlobalAutoSchedule(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  enabled?: boolean,
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const nextEnabled = enabled !== undefined ? enabled : !currentConfig.autoScheduleEnabled;
  return saveMenuScheduleConfig(tenantId, {
    ...currentConfig,
    autoScheduleEnabled: nextEnabled,
    updatedBy: actorName
  });
}

export function updateMealWindowConfig(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  daypartId: MenuDaypartId,
  patch: Partial<MealWindowDefinition>,
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const existingWin = currentConfig.windows[daypartId];
  const nextStart =
    patch.startTime !== undefined && isValidHHMM(patch.startTime)
      ? patch.startTime
      : existingWin.startTime;
  const nextEnd =
    patch.endTime !== undefined && isValidHHMM(patch.endTime)
      ? patch.endTime
      : existingWin.endTime;

  return saveMenuScheduleConfig(tenantId, {
    ...currentConfig,
    windows: {
      ...currentConfig.windows,
      [daypartId]: {
        ...existingWin,
        ...patch,
        startTime: nextStart,
        endTime: nextEnd
      }
    },
    updatedBy: actorName
  });
}

export function setCategoryScheduleRule(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  categoryId: string,
  rulePatch: Partial<VisibilityRuleEntry>,
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const existing: VisibilityRuleEntry = currentConfig.categoryRules?.[categoryId] || {
    allowedDayparts: ['all'],
    autoHideOutsideWindow: true
  };
  const mergedDayparts = normalizeAllowedDayparts(
    rulePatch.allowedDayparts !== undefined ? rulePatch.allowedDayparts : existing.allowedDayparts
  );

  const nextRule: VisibilityRuleEntry = {
    allowedDayparts: mergedDayparts,
    autoHideOutsideWindow:
      rulePatch.autoHideOutsideWindow !== undefined
        ? rulePatch.autoHideOutsideWindow
        : existing.autoHideOutsideWindow
  };

  const startCand = rulePatch.customStartTime !== undefined ? rulePatch.customStartTime : existing.customStartTime;
  const endCand = rulePatch.customEndTime !== undefined ? rulePatch.customEndTime : existing.customEndTime;
  if (isValidHHMM(startCand) && isValidHHMM(endCand)) {
    nextRule.customStartTime = startCand;
    nextRule.customEndTime = endCand;
  }

  const nextCategoryRules = { ...currentConfig.categoryRules };
  const isDefaultAllDay =
    nextRule.allowedDayparts.includes('all') && !nextRule.customStartTime && !nextRule.customEndTime;

  if (isDefaultAllDay) {
    delete nextCategoryRules[categoryId];
  } else {
    nextCategoryRules[categoryId] = nextRule;
  }

  return saveMenuScheduleConfig(tenantId, {
    ...currentConfig,
    categoryRules: nextCategoryRules,
    updatedBy: actorName
  });
}

export function setDishScheduleRule(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  dishId: string,
  rulePatch: Partial<VisibilityRuleEntry>,
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const existing: VisibilityRuleEntry = currentConfig.dishRules?.[dishId] || {
    allowedDayparts: ['all'],
    autoHideOutsideWindow: true
  };
  const mergedDayparts = normalizeAllowedDayparts(
    rulePatch.allowedDayparts !== undefined ? rulePatch.allowedDayparts : existing.allowedDayparts
  );

  const nextRule: VisibilityRuleEntry = {
    allowedDayparts: mergedDayparts,
    autoHideOutsideWindow:
      rulePatch.autoHideOutsideWindow !== undefined
        ? rulePatch.autoHideOutsideWindow
        : existing.autoHideOutsideWindow
  };

  const startCand = rulePatch.customStartTime !== undefined ? rulePatch.customStartTime : existing.customStartTime;
  const endCand = rulePatch.customEndTime !== undefined ? rulePatch.customEndTime : existing.customEndTime;
  if (isValidHHMM(startCand) && isValidHHMM(endCand)) {
    nextRule.customStartTime = startCand;
    nextRule.customEndTime = endCand;
  }

  const nextDishRules = { ...currentConfig.dishRules };
  const isDefaultAllDay =
    nextRule.allowedDayparts.includes('all') && !nextRule.customStartTime && !nextRule.customEndTime;

  if (isDefaultAllDay) {
    delete nextDishRules[dishId];
  } else {
    nextDishRules[dishId] = nextRule;
  }

  return saveMenuScheduleConfig(tenantId, {
    ...currentConfig,
    dishRules: nextDishRules,
    updatedBy: actorName
  });
}

export function applyDaypartPresetToSchedule(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  categories: MenuCategoryMeta[],
  dishes: Dish[],
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  const updated = applyStandardRestaurantDaypartPreset(currentConfig, categories, dishes, actorName);
  return saveMenuScheduleConfig(tenantId, updated);
}

export function resetAllScheduleRulesToAllDay(
  tenantId: string,
  currentConfig: MenuVisibilityScheduleConfig,
  actorName: string = 'Operations Manager'
): MenuVisibilityScheduleConfig {
  return saveMenuScheduleConfig(tenantId, {
    ...currentConfig,
    categoryRules: {},
    dishRules: {},
    updatedBy: actorName
  });
}

export { subscribeToMenuSchedule };
