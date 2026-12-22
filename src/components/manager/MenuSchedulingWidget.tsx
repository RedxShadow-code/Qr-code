import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  RotateCcw,
  SlidersHorizontal,
  Sunrise,
  Sun,
  Moon
} from 'lucide-react';
import { useOptionalMenu } from '../../context/MenuContext';
import {
  MENU_CATEGORIES_META,
  menuData,
  type Dish,
  type MenuCategoryMeta
} from '../../data/menuData';
import {
  DAYPART_META,
  MENU_DAYPART_IDS,
  evaluateCategoryVisibility,
  evaluateDishVisibility,
  getActiveScheduleDayparts,
  isValidHHMM,
  normalizeAllowedDayparts,
  summarizeMenuScheduleImpact,
  type MenuDaypartId,
  type MenuVisibilityScheduleConfig,
  type VisibilityRuleEntry
} from '../../utils/menuScheduling';
import {
  applyDaypartPresetToSchedule,
  getOrSeedMenuSchedule,
  resetAllScheduleRulesToAllDay,
  saveCachedMenuSchedule,
  setCategoryScheduleRule,
  setDishScheduleRule,
  subscribeToMenuSchedule,
  toggleGlobalAutoSchedule,
  updateMealWindowConfig
} from '../../services/menuScheduleService';

export interface MenuSchedulingWidgetProps {
  tenantId?: string;
  categories?: MenuCategoryMeta[];
  dishes?: Dish[];
  initialConfig?: MenuVisibilityScheduleConfig;
  onConfigChange?: (config: MenuVisibilityScheduleConfig) => void;
  compact?: boolean;
  actorName?: string;
  className?: string;
}

type PreviewSlot = 'live' | 'breakfast' | 'lunch' | 'dinner';
type TargetTab = 'categories' | 'dishes';

function buildPreviewDate(slot: PreviewSlot, config: MenuVisibilityScheduleConfig): Date {
  const d = new Date();
  if (slot === 'live') return d;
  const win = config.windows[slot];
  const fallback =
    slot === 'breakfast' ? [8, 30] : slot === 'lunch' ? [13, 0] : [20, 30];
  if (win && isValidHHMM(win.startTime) && isValidHHMM(win.endTime)) {
    const [sh, sm] = win.startTime.split(':').map(Number);
    const [eh, em] = win.endTime.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const midMin =
      startMin < endMin
        ? Math.floor((startMin + endMin) / 2)
        : (startMin + 60) % 1440;
    d.setHours(Math.floor(midMin / 60), midMin % 60, 0, 0);
    return d;
  }
  d.setHours(fallback[0], fallback[1], 0, 0);
  return d;
}

const DAYPART_ICON: Record<MenuDaypartId, React.ReactNode> = {
  breakfast: <Sunrise className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
  lunch: <Sun className="w-3.5 h-3.5 text-orange-600 shrink-0" />,
  dinner: <Moon className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
};

export const MenuSchedulingWidget: React.FC<MenuSchedulingWidgetProps> = ({
  tenantId: propTenantId,
  categories: propCategories,
  dishes: propDishes,
  initialConfig,
  onConfigChange,
  compact = false,
  actorName = 'Operations Manager',
  className = ''
}) => {
  const menuCtx = useOptionalMenu();
  const effectiveTenantId = propTenantId || menuCtx?.activeTenant?.id || 'default';
  const effectiveCategories = useMemo<MenuCategoryMeta[]>(() => {
    if (propCategories && propCategories.length > 0) return propCategories;
    if (menuCtx?.categories && menuCtx.categories.length > 0) return menuCtx.categories;
    return MENU_CATEGORIES_META;
  }, [propCategories, menuCtx?.categories]);

  const effectiveDishes = useMemo<Dish[]>(() => {
    if (propDishes) return propDishes;
    if (menuCtx?.dishes && menuCtx.dishes.length > 0) return menuCtx.dishes;
    return menuData;
  }, [propDishes, menuCtx?.dishes]);

  const [config, setConfig] = useState<MenuVisibilityScheduleConfig>(
    () => initialConfig ?? getOrSeedMenuSchedule(effectiveTenantId)
  );
  const [targetTab, setTargetTab] = useState<TargetTab>('categories');
  const [previewSlot, setPreviewSlot] = useState<PreviewSlot>('live');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [scheduledOnlyFilter, setScheduledOnlyFilter] = useState<boolean>(false);
  const [expandedCustomRowId, setExpandedCustomRowId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig);
      return;
    }
    setConfig(getOrSeedMenuSchedule(effectiveTenantId));
  }, [initialConfig, effectiveTenantId]);

  useEffect(() => {
    if (initialConfig) return;
    let isMounted = true;
    const unsubscribe = subscribeToMenuSchedule(
      effectiveTenantId,
      (remoteConfig) => {
        if (!isMounted || !remoteConfig) return;
        saveCachedMenuSchedule(effectiveTenantId, remoteConfig);
        setConfig(remoteConfig);
      },
      () => {
        // Keep local cache silently if Firestore listener is offline
      }
    );
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [initialConfig, effectiveTenantId]);

  const commitConfig = (next: MenuVisibilityScheduleConfig, message?: string) => {
    setConfig(next);
    if (onConfigChange) onConfigChange(next);
    if (message) {
      setStatusFeedback(message);
      setTimeout(() => setStatusFeedback(null), 2600);
    }
  };

  const previewDate = useMemo(
    () => buildPreviewDate(previewSlot, config),
    [previewSlot, config]
  );

  const activeDayparts = useMemo(
    () => getActiveScheduleDayparts(config, previewDate),
    [config, previewDate]
  );

  const summary = useMemo(
    () => summarizeMenuScheduleImpact(config, effectiveCategories, effectiveDishes, previewDate),
    [config, effectiveCategories, effectiveDishes, previewDate]
  );

  const handleToggleAutoSchedule = () => {
    const next = toggleGlobalAutoSchedule(effectiveTenantId, config, undefined, actorName);
    commitConfig(
      next,
      next.autoScheduleEnabled
        ? 'Automatic time-of-day menu visibility enabled.'
        : 'Auto-scheduling paused — all categories and dishes visible.'
    );
  };

  const handleWindowFieldChange = (
    daypartId: MenuDaypartId,
    field: 'startTime' | 'endTime' | 'enabled',
    value: string | boolean
  ) => {
    const next = updateMealWindowConfig(
      effectiveTenantId,
      config,
      daypartId,
      { [field]: value },
      actorName
    );
    commitConfig(next);
  };

  const handleToggleRuleDaypart = (
    kind: 'category' | 'dish',
    targetId: string,
    daypart: 'all' | MenuDaypartId,
    currentRule?: VisibilityRuleEntry
  ) => {
    const currentDayparts = normalizeAllowedDayparts(currentRule?.allowedDayparts);
    let nextDayparts: Array<'all' | MenuDaypartId>;

    if (daypart === 'all') {
      nextDayparts = ['all'];
    } else if (currentDayparts.includes('all')) {
      nextDayparts = [daypart];
    } else if (currentDayparts.includes(daypart)) {
      const remaining = currentDayparts.filter((d) => d !== daypart);
      nextDayparts = remaining.length > 0 ? remaining : ['all'];
    } else {
      nextDayparts = [...currentDayparts, daypart];
    }

    const updater = kind === 'category' ? setCategoryScheduleRule : setDishScheduleRule;
    const next = updater(
      effectiveTenantId,
      config,
      targetId,
      {
        allowedDayparts: nextDayparts,
        autoHideOutsideWindow: true
      },
      actorName
    );
    commitConfig(next);
  };

  const handleUpdateCustomWindow = (
    kind: 'category' | 'dish',
    targetId: string,
    customStartTime: string,
    customEndTime: string
  ) => {
    const updater = kind === 'category' ? setCategoryScheduleRule : setDishScheduleRule;
    const next = updater(
      effectiveTenantId,
      config,
      targetId,
      {
        customStartTime,
        customEndTime,
        autoHideOutsideWindow: true
      },
      actorName
    );
    commitConfig(next, 'Saved custom time window.');
  };

  const handleClearCustomWindow = (kind: 'category' | 'dish', targetId: string) => {
    const currentRule =
      kind === 'category' ? config.categoryRules?.[targetId] : config.dishRules?.[targetId];
    const updater = kind === 'category' ? setCategoryScheduleRule : setDishScheduleRule;
    const next = updater(
      effectiveTenantId,
      config,
      targetId,
      {
        allowedDayparts: currentRule?.allowedDayparts || ['all'],
        customStartTime: '',
        customEndTime: ''
      },
      actorName
    );
    commitConfig(next, 'Cleared custom hours.');
  };

  const handleApplyPreset = () => {
    const next = applyDaypartPresetToSchedule(
      effectiveTenantId,
      config,
      effectiveCategories,
      effectiveDishes,
      actorName
    );
    commitConfig(next, 'Applied Breakfast, Lunch & Dinner schedule preset.');
  };

  const handleResetAllToAllDay = () => {
    const next = resetAllScheduleRulesToAllDay(effectiveTenantId, config, actorName);
    commitConfig(next, 'Reset all categories and dishes to All Day visibility.');
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveCategories.filter((cat) => {
      if (q && !cat.name.toLowerCase().includes(q) && !cat.id.toLowerCase().includes(q)) {
        return false;
      }
      if (scheduledOnlyFilter) {
        const ev = evaluateCategoryVisibility(cat.id, config, previewDate, 'auto');
        if (!ev.hasExplicitRule) return false;
      }
      return true;
    });
  }, [effectiveCategories, searchQuery, scheduledOnlyFilter, config, previewDate]);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveDishes
      .filter((d) => d.isActive !== false)
      .filter((dish) => {
        const catText = Array.isArray(dish.category) ? dish.category.join(' ').toLowerCase() : '';
        if (
          q &&
          !(dish.name || '').toLowerCase().includes(q) &&
          !catText.includes(q)
        ) {
          return false;
        }
        if (scheduledOnlyFilter) {
          const ev = evaluateDishVisibility(dish, config, previewDate, 'auto');
          if (!ev.hasExplicitRule) return false;
        }
        return true;
      });
  }, [effectiveDishes, searchQuery, scheduledOnlyFilter, config, previewDate]);

  const activeWindowSummaryText =
    activeDayparts.length > 0
      ? activeDayparts.map((id) => DAYPART_META[id].label).join(' & ')
      : 'Off-Peak / Between Service Windows';

  const displayedCategories = compact ? filteredCategories.slice(0, 4) : filteredCategories;
  const displayedDishes = compact ? filteredDishes.slice(0, 6) : filteredDishes;

  return (
    <section
      aria-label="Menu Scheduling Manager"
      data-testid="menu-scheduling-widget"
      className={`bg-white rounded-3xl border border-gold/30 shadow-xs p-5 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/20 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-yatra text-xl text-charcoal leading-tight">
                Menu Scheduling & Daypart Visibility
              </h2>
              <span
                data-testid="auto-schedule-status-badge"
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-dm font-bold border whitespace-nowrap ${
                  config.autoScheduleEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {config.autoScheduleEnabled ? 'Auto-Schedule Active' : 'Schedule Paused'}
              </span>
            </div>
            <p className="text-xs font-dm text-muted tabular-nums">
              {previewSlot === 'live' ? 'Current service:' : `Simulating ${DAYPART_META[previewSlot].label}:`}{' '}
              <strong className="text-charcoal">{activeWindowSummaryText}</strong>
              {' · '}
              {summary.scheduledCategoryCount} scheduled categories
              {' · '}
              {summary.scheduledDishCount} scheduled dishes
              {' · '}
              {summary.hiddenDishCount} hidden right now
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="toggle-auto-schedule-btn"
            aria-pressed={config.autoScheduleEnabled}
            onClick={handleToggleAutoSchedule}
            className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              config.autoScheduleEnabled
                ? 'bg-forest text-white border-forest shadow-xs'
                : 'bg-white text-charcoal border-gold/40 hover:bg-parchment'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{config.autoScheduleEnabled ? 'Auto-Schedule ON' : 'Auto-Schedule OFF'}</span>
          </button>

          {!compact && (
            <>
              <button
                type="button"
                data-testid="apply-daypart-preset-btn"
                onClick={handleApplyPreset}
                className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                <span>Apply Meal Preset</span>
              </button>

              <button
                type="button"
                data-testid="reset-schedule-all-day-btn"
                onClick={handleResetAllToAllDay}
                className="px-3 py-2 rounded-xl bg-white hover:bg-parchment text-charcoal border border-gold/30 text-xs font-dm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-muted" />
                <span>Reset All Day</span>
              </button>
            </>
          )}
        </div>
      </div>

      {statusFeedback && (
        <div
          role="status"
          className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-dm font-semibold"
        >
          {statusFeedback}
        </div>
      )}

      {/* Meal Service Windows Configuration (Breakfast, Lunch, Dinner) */}
      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {MENU_DAYPART_IDS.map((daypartId) => {
            const win = config.windows[daypartId];
            const isActiveRightNow = activeDayparts.includes(daypartId);
            return (
              <div
                key={daypartId}
                data-testid={`meal-window-card-${daypartId}`}
                className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                  isActiveRightNow
                    ? 'bg-amber-50/60 border-amber-300'
                    : 'bg-parchment/40 border-gold/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {DAYPART_ICON[daypartId]}
                    <span className="font-dm font-bold text-sm text-charcoal truncate">
                      {DAYPART_META[daypartId].label} Menu
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isActiveRightNow && (
                      <span className="text-[10px] font-dm font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Active
                      </span>
                    )}
                    <label className="inline-flex items-center gap-1 text-[11px] font-dm font-semibold text-charcoal cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`Enable ${DAYPART_META[daypartId].label} window`}
                        checked={win.enabled}
                        onChange={(e) =>
                          handleWindowFieldChange(daypartId, 'enabled', e.target.checked)
                        }
                        className="rounded border-gold/50 text-forest focus:ring-forest cursor-pointer"
                      />
                      <span>On</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] font-dm text-muted">
                    <span className="block mb-0.5 font-semibold text-charcoal/80">Start</span>
                    <input
                      type="time"
                      aria-label={`${DAYPART_META[daypartId].label} start time`}
                      value={win.startTime}
                      onChange={(e) =>
                        handleWindowFieldChange(daypartId, 'startTime', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-gold/35 text-xs font-mono text-charcoal tabular-nums focus:outline-none focus:border-forest"
                    />
                  </label>
                  <label className="block text-[11px] font-dm text-muted">
                    <span className="block mb-0.5 font-semibold text-charcoal/80">End</span>
                    <input
                      type="time"
                      aria-label={`${DAYPART_META[daypartId].label} end time`}
                      value={win.endTime}
                      onChange={(e) =>
                        handleWindowFieldChange(daypartId, 'endTime', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-gold/35 text-xs font-mono text-charcoal tabular-nums focus:outline-none focus:border-forest"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Time-of-Day Simulator & Target Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-parchment/50 p-3 rounded-2xl border border-gold/25">
        {/* Target Tabs: Categories vs Dishes */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="schedule-tab-categories"
            onClick={() => setTargetTab('categories')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              targetTab === 'categories'
                ? 'bg-charcoal text-white shadow-xs'
                : 'bg-white text-charcoal border border-gold/30 hover:bg-parchment'
            }`}
          >
            Categories ({effectiveCategories.length})
          </button>
          <button
            type="button"
            data-testid="schedule-tab-dishes"
            onClick={() => setTargetTab('dishes')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              targetTab === 'dishes'
                ? 'bg-charcoal text-white shadow-xs'
                : 'bg-white text-charcoal border border-gold/30 hover:bg-parchment'
            }`}
          >
            Individual Dishes ({effectiveDishes.filter((d) => d.isActive !== false).length})
          </button>
        </div>

        {/* Time-of-Day Preview Simulator */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-dm font-semibold text-muted mr-1">
            Preview at:
          </span>
          {(
            [
              { id: 'live', label: 'Live Clock' },
              { id: 'breakfast', label: 'Breakfast' },
              { id: 'lunch', label: 'Lunch' },
              { id: 'dinner', label: 'Dinner' }
            ] as const
          ).map((slot) => (
            <button
              key={slot.id}
              type="button"
              data-testid={`preview-slot-${slot.id}`}
              onClick={() => setPreviewSlot(slot.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                previewSlot === slot.id
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-white text-charcoal border-gold/30 hover:bg-indigo-50'
              }`}
            >
              {slot.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Filter Row */}
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                targetTab === 'categories'
                  ? 'Search menu categories...'
                  : 'Search dishes or category...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-parchment/40 border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
          </div>

          <button
            type="button"
            aria-pressed={scheduledOnlyFilter}
            onClick={() => setScheduledOnlyFilter((prev) => !prev)}
            className={`px-3 py-2 rounded-xl text-xs font-dm font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              scheduledOnlyFilter
                ? 'bg-amber-100 text-amber-950 border-amber-300'
                : 'bg-white text-charcoal border-gold/30 hover:bg-parchment'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{scheduledOnlyFilter ? 'Showing Scheduled Only' : 'Filter: Scheduled Only'}</span>
          </button>
        </div>
      )}

      {/* Rule List: Categories */}
      {targetTab === 'categories' && (
        <div className="space-y-2.5" data-testid="category-schedule-list">
          {displayedCategories.length === 0 ? (
            <div className="p-6 text-center rounded-2xl border border-dashed border-gold/40 text-xs font-dm text-muted">
              No menu categories match your current filter.
            </div>
          ) : (
            displayedCategories.map((cat) => {
              const rule = config.categoryRules?.[cat.id];
              const allowed = normalizeAllowedDayparts(rule?.allowedDayparts);
              const evalResult = evaluateCategoryVisibility(cat.id, config, previewDate, 'auto');
              const categoryDishCount = effectiveDishes.filter(
                (d) => d.isActive !== false && (Array.isArray(d.category) ? d.category : []).some((c) => c.toLowerCase() === cat.id.toLowerCase())
              ).length;
              const isCustomExpanded = expandedCustomRowId === `cat:${cat.id}`;

              return (
                <div
                  key={cat.id}
                  data-testid={`category-schedule-row-${cat.id}`}
                  className="p-3.5 rounded-2xl border border-gold/25 bg-white hover:border-gold/50 transition-all space-y-2.5"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-dm font-bold text-sm text-charcoal">
                          {cat.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-dm font-bold border whitespace-nowrap ${
                            evalResult.visible
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {evalResult.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          <span>{evalResult.visible ? 'Visible' : 'Hidden'}</span>
                        </span>
                      </div>
                      <p className="text-[11px] font-dm text-muted tabular-nums">
                        {categoryDishCount} {categoryDishCount === 1 ? 'dish' : 'dishes'} · {evalResult.reason}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        aria-pressed={allowed.includes('all')}
                        onClick={() => handleToggleRuleDaypart('category', cat.id, 'all', rule)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          allowed.includes('all')
                            ? 'bg-forest text-white border-forest'
                            : 'bg-white text-charcoal border-gold/30 hover:bg-parchment'
                        }`}
                      >
                        All Day
                      </button>

                      {MENU_DAYPART_IDS.map((dp) => {
                        const isSelected = !allowed.includes('all') && allowed.includes(dp);
                        return (
                          <button
                            key={dp}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`cat-${cat.id}-daypart-${dp}`}
                            onClick={() => handleToggleRuleDaypart('category', cat.id, dp, rule)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                              isSelected
                                ? 'bg-amber-600 text-white border-amber-700'
                                : 'bg-white text-charcoal border-gold/30 hover:bg-amber-50'
                            }`}
                          >
                            {DAYPART_META[dp].shortLabel}
                          </button>
                        );
                      })}

                      {!compact && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCustomRowId(isCustomExpanded ? null : `cat:${cat.id}`)
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-semibold border border-gold/30 bg-parchment/50 hover:bg-parchment text-charcoal cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Custom Hours
                        </button>
                      )}
                    </div>
                  </div>

                  {isCustomExpanded && (
                    <CustomWindowEditor
                      startTime={rule?.customStartTime || ''}
                      endTime={rule?.customEndTime || ''}
                      onSave={(s, e) => handleUpdateCustomWindow('category', cat.id, s, e)}
                      onClear={() => handleClearCustomWindow('category', cat.id)}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Rule List: Dishes */}
      {targetTab === 'dishes' && (
        <div className="space-y-2.5" data-testid="dish-schedule-list">
          {displayedDishes.length === 0 ? (
            <div className="p-6 text-center rounded-2xl border border-dashed border-gold/40 text-xs font-dm text-muted">
              No dishes match your current filter.
            </div>
          ) : (
            displayedDishes.map((dish) => {
              const rule = config.dishRules?.[dish.id];
              const effectiveAllowed = rule
                ? normalizeAllowedDayparts(rule.allowedDayparts)
                : dish.mealShift && dish.mealShift !== 'all' && dish.mealShift !== 'snacks'
                ? ([dish.mealShift] as Array<'all' | MenuDaypartId>)
                : (['all'] as Array<'all' | MenuDaypartId>);
              const evalResult = evaluateDishVisibility(dish, config, previewDate, 'auto');
              const isCustomExpanded = expandedCustomRowId === `dish:${dish.id}`;

              return (
                <div
                  key={dish.id}
                  data-testid={`dish-schedule-row-${dish.id}`}
                  className="p-3.5 rounded-2xl border border-gold/25 bg-white hover:border-gold/50 transition-all space-y-2.5"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-dm font-bold text-sm text-charcoal">
                          {dish.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-dm font-bold border whitespace-nowrap ${
                            evalResult.visible
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {evalResult.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          <span>{evalResult.visible ? 'Visible' : 'Hidden'}</span>
                        </span>
                      </div>
                      <p className="text-[11px] font-dm text-muted tabular-nums">
                        {(Array.isArray(dish.category) ? dish.category : []).join(', ')} · ₹{dish.price} · {evalResult.reason}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        aria-pressed={effectiveAllowed.includes('all')}
                        onClick={() =>
                          handleToggleRuleDaypart('dish', dish.id, 'all', {
                            allowedDayparts: effectiveAllowed,
                            customStartTime: rule?.customStartTime,
                            customEndTime: rule?.customEndTime,
                            autoHideOutsideWindow: rule?.autoHideOutsideWindow ?? true
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          effectiveAllowed.includes('all')
                            ? 'bg-forest text-white border-forest'
                            : 'bg-white text-charcoal border-gold/30 hover:bg-parchment'
                        }`}
                      >
                        All Day
                      </button>

                      {MENU_DAYPART_IDS.map((dp) => {
                        const isSelected =
                          !effectiveAllowed.includes('all') && effectiveAllowed.includes(dp);
                        return (
                          <button
                            key={dp}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`dish-${dish.id}-daypart-${dp}`}
                            onClick={() =>
                              handleToggleRuleDaypart('dish', dish.id, dp, {
                                allowedDayparts: effectiveAllowed,
                                customStartTime: rule?.customStartTime,
                                customEndTime: rule?.customEndTime,
                                autoHideOutsideWindow: rule?.autoHideOutsideWindow ?? true
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-bold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                              isSelected
                                ? 'bg-amber-600 text-white border-amber-700'
                                : 'bg-white text-charcoal border-gold/30 hover:bg-amber-50'
                            }`}
                          >
                            {DAYPART_META[dp].shortLabel}
                          </button>
                        );
                      })}

                      {!compact && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCustomRowId(isCustomExpanded ? null : `dish:${dish.id}`)
                          }
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-dm font-semibold border border-gold/30 bg-parchment/50 hover:bg-parchment text-charcoal cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Custom Hours
                        </button>
                      )}
                    </div>
                  </div>

                  {isCustomExpanded && (
                    <CustomWindowEditor
                      startTime={rule?.customStartTime || ''}
                      endTime={rule?.customEndTime || ''}
                      onSave={(s, e) => handleUpdateCustomWindow('dish', dish.id, s, e)}
                      onClear={() => handleClearCustomWindow('dish', dish.id)}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};

interface CustomWindowEditorProps {
  startTime: string;
  endTime: string;
  onSave: (start: string, end: string) => void;
  onClear: () => void;
}

const CustomWindowEditor: React.FC<CustomWindowEditorProps> = ({
  startTime,
  endTime,
  onSave,
  onClear
}) => {
  const [start, setStart] = useState(startTime || '08:00');
  const [end, setEnd] = useState(endTime || '11:30');

  return (
    <div className="pt-2.5 border-t border-gold/20 flex flex-wrap items-end gap-2.5 bg-parchment/30 p-2.5 rounded-xl">
      <label className="text-[11px] font-dm text-charcoal">
        <span className="block font-semibold mb-0.5">Custom Start</span>
        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="px-2 py-1 rounded-lg bg-white border border-gold/35 text-xs font-mono tabular-nums"
        />
      </label>
      <label className="text-[11px] font-dm text-charcoal">
        <span className="block font-semibold mb-0.5">Custom End</span>
        <input
          type="time"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          className="px-2 py-1 rounded-lg bg-white border border-gold/35 text-xs font-mono tabular-nums"
        />
      </label>
      <button
        type="button"
        onClick={() => onSave(start, end)}
        className="px-3 py-1.5 rounded-lg bg-forest text-white text-[11px] font-dm font-bold cursor-pointer whitespace-nowrap"
      >
        Save Window
      </button>
      {(startTime || endTime) && (
        <button
          type="button"
          onClick={onClear}
          className="px-3 py-1.5 rounded-lg bg-white border border-gold/35 text-charcoal text-[11px] font-dm font-semibold cursor-pointer whitespace-nowrap"
        >
          Clear Custom
        </button>
      )}
    </div>
  );
};
