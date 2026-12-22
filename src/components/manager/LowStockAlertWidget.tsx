import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  PackageCheck,
  PackagePlus,
  Download,
  SlidersHorizontal,
  Search,
  Check,
  Minus,
  Plus
} from 'lucide-react';
import { useOptionalMenu } from '../../context/MenuContext';
import type { IngredientStockItem } from '../../data/inventoryAlerts';
import {
  downloadLowStockRestockCsv,
  summarizeIngredientInventory,
  type EvaluatedIngredientStock,
  type IngredientAlertSeverity,
  type TenantIngredientStockItem
} from '../../utils/inventoryStockAnalytics';
import {
  addTrackedIngredientItem,
  deductIngredientItem,
  getOrSeedInventoryIngredients,
  restockIngredientItem,
  saveCachedInventoryIngredients,
  subscribeToInventoryIngredients,
  updateIngredientThresholds
} from '../../services/inventoryStockService';

export interface LowStockAlertWidgetProps {
  tenantId?: string;
  restaurantName?: string;
  items?: TenantIngredientStockItem[];
  onItemsChange?: (items: TenantIngredientStockItem[]) => void;
  compact?: boolean;
  actorName?: string;
  className?: string;
}

type InventoryFilterTab = 'all' | 'alerts' | 'critical' | 'optimal';

const ALERT_BADGE_CONFIG: Record<
  IngredientAlertSeverity,
  { label: string; badgeClass: string; rowClass: string; barClass: string }
> = {
  critical: {
    label: 'Critical Stock',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
    rowClass: 'bg-rose-50/45 border-rose-300',
    barClass: 'bg-rose-600'
  },
  low: {
    label: 'Low Stock',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    rowClass: 'bg-amber-50/40 border-amber-300',
    barClass: 'bg-amber-500'
  },
  optimal: {
    label: 'Optimal Stock',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    rowClass: 'bg-white border-gold/25',
    barClass: 'bg-emerald-600'
  }
};

export const LowStockAlertWidget: React.FC<LowStockAlertWidgetProps> = ({
  tenantId: propTenantId,
  restaurantName: propRestaurantName,
  items: propItems,
  onItemsChange,
  compact = false,
  actorName = 'Operations Manager',
  className = ''
}) => {
  const menuCtx = useOptionalMenu();
  const effectiveTenantId = propTenantId || menuCtx?.activeTenant?.id || 'default';
  const effectiveRestaurantName =
    propRestaurantName || menuCtx?.restaurantName || menuCtx?.activeTenant?.name || 'Restaurant Operations';

  const [internalItems, setInternalItems] = useState<TenantIngredientStockItem[]>(() =>
    propItems ?? getOrSeedInventoryIngredients(effectiveTenantId)
  );
  const [filterTab, setFilterTab] = useState<InventoryFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customRestockInputs, setCustomRestockInputs] = useState<Record<string, string>>({});
  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);
  const [thresholdDraft, setThresholdDraft] = useState<{ min: string; crit: string }>({
    min: '',
    crit: ''
  });
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [exportedRecently, setExportedRecently] = useState<boolean>(false);

  // Add Ingredient Form State
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<IngredientStockItem['category']>('Dairy & Ghee');
  const [newCurrentStock, setNewCurrentStock] = useState('2');
  const [newUnit, setNewUnit] = useState<IngredientStockItem['unit']>('kg');
  const [newMinThreshold, setNewMinThreshold] = useState('8');
  const [newCritThreshold, setNewCritThreshold] = useState('3');
  const [newSupplier, setNewSupplier] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (propItems) {
      setInternalItems(propItems);
    } else {
      setInternalItems(getOrSeedInventoryIngredients(effectiveTenantId));
    }
  }, [propItems, effectiveTenantId]);

  useEffect(() => {
    if (propItems) return;
    let isMounted = true;
    const unsubscribe = subscribeToInventoryIngredients(
      effectiveTenantId,
      (remoteRecords) => {
        if (!isMounted || remoteRecords.length === 0) return;
        setInternalItems((prev) => {
          const map = new Map<string, TenantIngredientStockItem>();
          prev.forEach((i) => map.set(i.id, i));
          remoteRecords.forEach((r) => map.set(r.id, r));
          const merged = Array.from(map.values());
          saveCachedInventoryIngredients(effectiveTenantId, merged);
          return merged;
        });
      },
      () => {
        // Silent offline fallback preserves cached inventory
      }
    );
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [effectiveTenantId, propItems]);

  const activeItems = propItems ?? internalItems;

  const { evaluatedItems, summary } = useMemo(
    () => summarizeIngredientInventory(activeItems),
    [activeItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = evaluatedItems.filter((item) => {
      if (filterTab === 'alerts' && !item.isBelowThreshold) return false;
      if (filterTab === 'critical' && !item.isCritical) return false;
      if (filterTab === 'optimal' && item.isBelowThreshold) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.supplierName || '').toLowerCase().includes(q) ||
        (item.affectedDishes || []).some((d) => d.toLowerCase().includes(q))
      );
    });
    return compact && filterTab === 'all' && !q ? list.slice(0, 6) : list;
  }, [evaluatedItems, filterTab, searchQuery, compact]);

  const commitItems = (next: TenantIngredientStockItem[]) => {
    if (!propItems) {
      setInternalItems(next);
    }
    onItemsChange?.(next);
  };

  const handleQuickRestock = (item: EvaluatedIngredientStock, amount: number) => {
    const next = restockIngredientItem(
      effectiveTenantId,
      activeItems,
      item.id,
      amount,
      actorName
    );
    commitItems(next);
  };

  const handleCustomRestockSubmit = (item: EvaluatedIngredientStock) => {
    const parsed = Number(customRestockInputs[item.id]);
    const amount = Number.isFinite(parsed) && parsed > 0 ? parsed : item.recommendedRestockQty;
    handleQuickRestock(item, amount);
    setCustomRestockInputs((prev) => ({ ...prev, [item.id]: '' }));
  };

  const handleQuickDeduct = (item: EvaluatedIngredientStock, amount: number) => {
    const next = deductIngredientItem(
      effectiveTenantId,
      activeItems,
      item.id,
      amount,
      actorName
    );
    commitItems(next);
  };

  const openThresholdEditor = (item: EvaluatedIngredientStock) => {
    if (editingThresholdId === item.id) {
      setEditingThresholdId(null);
      return;
    }
    setEditingThresholdId(item.id);
    setThresholdDraft({
      min: String(item.minThreshold),
      crit: String(item.criticalThreshold)
    });
  };

  const saveThresholdEditor = (item: EvaluatedIngredientStock) => {
    const nextMin = Math.max(0.5, Number(thresholdDraft.min) || item.minThreshold);
    const nextCrit = Math.max(
      0,
      Math.min(nextMin, Number(thresholdDraft.crit) ?? item.criticalThreshold)
    );
    const next = updateIngredientThresholds(
      effectiveTenantId,
      activeItems,
      item.id,
      nextMin,
      nextCrit,
      actorName
    );
    commitItems(next);
    setEditingThresholdId(null);
  };

  const handleAddIngredientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Ingredient name is required.');
      return;
    }
    setFormError(null);
    const next = addTrackedIngredientItem(
      effectiveTenantId,
      activeItems,
      {
        name: newName,
        category: newCategory,
        currentStock: Number(newCurrentStock) || 0,
        unit: newUnit,
        minThreshold: Number(newMinThreshold) || 5,
        criticalThreshold: Number(newCritThreshold) || 1,
        supplierName: newSupplier
      },
      actorName
    );
    commitItems(next);
    setNewName('');
    setNewSupplier('');
    setShowAddForm(false);
  };

  const handleExportRestockCsv = () => {
    downloadLowStockRestockCsv(evaluatedItems, effectiveRestaurantName);
    setExportedRecently(true);
    window.setTimeout(() => setExportedRecently(false), 2500);
  };

  return (
    <section
      aria-label="Kitchen Low-Stock Alert System"
      data-testid="low-stock-alert-widget"
      className={`bg-white rounded-2xl border border-gold/30 shadow-xs p-5 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/15 pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              summary.criticalCount > 0
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : summary.belowThresholdCount > 0
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {summary.belowThresholdCount > 0 ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <PackageCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-dm text-muted">
              <span className="font-bold text-charcoal text-base sm:text-lg">
                Low-Stock Ingredient Alerts
              </span>
              <span aria-hidden="true">·</span>
              <span
                data-testid="low-stock-header-status"
                className={`font-semibold ${
                  summary.criticalCount > 0
                    ? 'text-rose-700'
                    : summary.belowThresholdCount > 0
                    ? 'text-amber-800'
                    : 'text-emerald-700'
                }`}
              >
                {summary.belowThresholdCount > 0
                  ? `${summary.belowThresholdCount} Ingredients Below Threshold`
                  : 'All Ingredients Above Threshold'}
              </span>
            </div>
            <p className="text-xs font-dm text-muted mt-0.5">
              Highlights raw kitchen ingredients below configured thresholds and enables proactive restocking before menu items go 86.
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="export-restock-csv-btn"
            onClick={handleExportRestockCsv}
            className="px-3.5 py-2 rounded-xl bg-parchment hover:bg-gold/15 border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {exportedRecently ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Download className="w-3.5 h-3.5 text-forest" />
            )}
            <span>{exportedRecently ? 'Restock List Saved' : 'Export Restock CSV'}</span>
          </button>

          <button
            type="button"
            data-testid="add-ingredient-toggle-btn"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <PackagePlus className="w-3.5 h-3.5 text-gold-light" />
            <span>{showAddForm ? 'Close Form' : 'Track Ingredient'}</span>
          </button>
        </div>
      </div>

      {/* Add Ingredient Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddIngredientSubmit}
          data-testid="add-ingredient-form"
          className="rounded-xl bg-parchment/60 border border-gold/30 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-dm font-bold text-charcoal">
              Add Ingredient &amp; Alert Threshold
            </span>
            {formError && (
              <span className="text-xs font-dm font-semibold text-rose-700">{formError}</span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              type="text"
              placeholder="Ingredient Name (e.g. Organic Jaggery)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              data-testid="ingredient-input-name"
              className="lg:col-span-2 px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as IngredientStockItem['category'])
              }
              className="px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            >
              <option value="Dairy & Ghee">Dairy &amp; Ghee</option>
              <option value="Grains & Flours">Grains &amp; Flours</option>
              <option value="Spices & Aromatics">Spices &amp; Aromatics</option>
              <option value="Produce & Fresh">Produce &amp; Fresh</option>
              <option value="Nuts & Dry Fruits">Nuts &amp; Dry Fruits</option>
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="Stock"
                value={newCurrentStock}
                onChange={(e) => setNewCurrentStock(e.target.value)}
                data-testid="ingredient-input-stock"
                className="w-20 px-2.5 py-2 rounded-lg bg-white border border-gold/30 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
              />
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value as IngredientStockItem['unit'])}
                className="flex-1 px-2 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
              >
                <option value="kg">kg</option>
                <option value="liters">liters</option>
                <option value="grams">grams</option>
                <option value="tins">tins</option>
                <option value="packs">packs</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.5"
                min="0.5"
                placeholder="Min"
                title="Low-Stock Threshold"
                value={newMinThreshold}
                onChange={(e) => setNewMinThreshold(e.target.value)}
                data-testid="ingredient-input-min"
                className="w-1/2 px-2.5 py-2 rounded-lg bg-white border border-gold/30 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
              />
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="Crit"
                title="Critical Threshold"
                value={newCritThreshold}
                onChange={(e) => setNewCritThreshold(e.target.value)}
                data-testid="ingredient-input-crit"
                className="w-1/2 px-2.5 py-2 rounded-lg bg-white border border-gold/30 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
              />
            </div>
            <button
              type="submit"
              data-testid="ingredient-submit-btn"
              className="px-4 py-2 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold cursor-pointer"
            >
              Add to Monitor
            </button>
          </div>
          <input
            type="text"
            placeholder="Supplier Name (Optional)"
            value={newSupplier}
            onChange={(e) => setNewSupplier(e.target.value)}
            className="w-full sm:w-80 px-3 py-1.5 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
          />
        </form>
      )}

      {/* 4 KPI Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          data-testid="low-stock-kpi-alerts"
          className="rounded-xl bg-parchment/55 border border-gold/25 p-3.5"
        >
          <span className="text-[11px] font-dm text-muted block">Below Threshold</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-bold font-dm tabular-nums ${
                summary.belowThresholdCount > 0 ? 'text-amber-800' : 'text-charcoal'
              }`}
            >
              {summary.belowThresholdCount}
            </span>
            <span className="text-[11px] font-dm font-semibold text-muted tabular-nums">
              {summary.criticalCount} critical · {summary.lowCount} low
            </span>
          </div>
        </div>

        <div
          data-testid="low-stock-kpi-critical"
          className="rounded-xl bg-parchment/55 border border-gold/25 p-3.5"
        >
          <span className="text-[11px] font-dm text-muted block">Critical Shortages</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-bold font-dm tabular-nums ${
                summary.criticalCount > 0 ? 'text-rose-700' : 'text-charcoal'
              }`}
            >
              {summary.criticalCount}
            </span>
            <span className="text-[11px] font-dm font-semibold text-rose-700">
              Immediate restock
            </span>
          </div>
        </div>

        <div
          data-testid="low-stock-kpi-health"
          className="rounded-xl bg-parchment/55 border border-gold/25 p-3.5"
        >
          <span className="text-[11px] font-dm text-muted block">Optimal Inventory</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-dm text-emerald-700 tabular-nums">
              {summary.optimalCount}/{summary.totalTracked}
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-700 tabular-nums">
              {summary.healthPct}%
            </span>
          </div>
        </div>

        <div
          data-testid="low-stock-kpi-dishes"
          className="rounded-xl bg-parchment/55 border border-gold/25 p-3.5"
        >
          <span className="text-[11px] font-dm text-muted block">Menu Dishes At Risk</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-dm text-charcoal tabular-nums">
              {summary.affectedDishesCount}
            </span>
            <span className="text-[11px] font-dm text-muted font-medium">
              Linked recipes
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Low-Stock Severity Filter"
          className="inline-flex bg-parchment/80 p-1 rounded-xl border border-gold/25 flex-wrap"
        >
          {(
            [
              { id: 'all', label: `All (${summary.totalTracked})` },
              { id: 'alerts', label: `Below Threshold (${summary.belowThresholdCount})` },
              { id: 'critical', label: `Critical (${summary.criticalCount})` },
              { id: 'optimal', label: `Optimal (${summary.optimalCount})` }
            ] as Array<{ id: InventoryFilterTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`low-stock-filter-${tab.id}`}
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-dm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/80 hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ingredient or dish..."
            data-testid="low-stock-search-input"
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-parchment/50 border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest focus:bg-white"
          />
        </div>
      </div>

      {/* Ingredient Priority Rows */}
      <div className="space-y-2.5">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gold/40 bg-parchment/30 p-6 text-center text-xs font-dm text-muted">
            No ingredients match the selected filter or search term.
          </div>
        ) : (
          filteredItems.map((item) => {
            const cfg = ALERT_BADGE_CONFIG[item.alertLevel];
            const isEditing = editingThresholdId === item.id;

            return (
              <div
                key={item.id}
                data-testid={`ingredient-row-${item.id}`}
                className={`rounded-xl border p-4 space-y-3 transition-colors ${cfg.rowClass}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Identity & Metadata */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-dm font-bold text-charcoal">
                        {item.name}
                      </span>
                      <span
                        data-testid={`ingredient-status-${item.id}`}
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-dm font-bold ${cfg.badgeClass}`}
                      >
                        {cfg.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-dm text-muted">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.supplierName || 'Local Wholesale'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Restocked {item.lastRestocked || 'Recently'}</span>
                      {item.affectedDishes && item.affectedDishes.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-charcoal/80">
                            Impacts: {item.affectedDishes.slice(0, 3).join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Proactive Restock & Threshold Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`deduct-btn-${item.id}`}
                      onClick={() => handleQuickDeduct(item, 1)}
                      className="px-2 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-xs font-mono font-bold text-charcoal flex items-center gap-0.5 cursor-pointer"
                      title={`Log 1 ${item.unit} used`}
                    >
                      <Minus className="w-3 h-3" />
                      <span>1</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`quick-restock-btn-${item.id}`}
                      onClick={() => handleQuickRestock(item, item.recommendedRestockQty)}
                      className="px-2.5 py-1.5 rounded-lg bg-forest hover:bg-forest-dark text-white text-[11px] font-dm font-bold flex items-center gap-1 cursor-pointer tabular-nums"
                    >
                      <Plus className="w-3 h-3" />
                      <span>
                        Restock +{item.recommendedRestockQty} {item.unit}
                      </span>
                    </button>

                    <div className="inline-flex items-center rounded-lg border border-gold/30 bg-white overflow-hidden">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        placeholder="Qty"
                        value={customRestockInputs[item.id] ?? ''}
                        onChange={(e) =>
                          setCustomRestockInputs((prev) => ({
                            ...prev,
                            [item.id]: e.target.value
                          }))
                        }
                        data-testid={`restock-input-${item.id}`}
                        className="w-14 px-2 py-1.5 text-xs font-mono text-charcoal focus:outline-none"
                      />
                      <button
                        type="button"
                        data-testid={`restock-btn-${item.id}`}
                        onClick={() => handleCustomRestockSubmit(item)}
                        className="px-2.5 py-1.5 bg-parchment hover:bg-gold/20 border-l border-gold/25 text-[11px] font-dm font-bold text-charcoal cursor-pointer"
                      >
                        Add
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid={`threshold-edit-btn-${item.id}`}
                      onClick={() => openThresholdEditor(item)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-dm font-semibold flex items-center gap-1 cursor-pointer ${
                        isEditing
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white hover:bg-parchment text-charcoal border-gold/30'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Thresholds</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar & Stock Readout */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-dm tabular-nums">
                    <span className="text-charcoal/85">
                      On Hand:{' '}
                      <strong className="text-charcoal">
                        {item.currentStock} {item.unit}
                      </strong>{' '}
                      <span className="text-muted">
                        / Min Threshold {item.minThreshold} {item.unit} (Critical &le;{' '}
                        {item.criticalThreshold} {item.unit})
                      </span>
                    </span>
                    <span
                      data-testid={`ingredient-shortage-${item.id}`}
                      className={`font-bold ${
                        item.isCritical
                          ? 'text-rose-700'
                          : item.isLow
                          ? 'text-amber-800'
                          : 'text-emerald-700'
                      }`}
                    >
                      {item.isBelowThreshold
                        ? `Short by ${item.shortageToThreshold} ${item.unit} · Suggested order ${item.recommendedRestockQty} ${item.unit}`
                        : `${item.percentOfThreshold}% of threshold`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-md bg-white/80 overflow-hidden border border-black/10">
                    <div
                      className={`h-full transition-all duration-300 ${cfg.barClass}`}
                      style={{
                        width: `${Math.max(4, Math.min(100, item.percentOfThreshold))}%`
                      }}
                    />
                  </div>
                </div>

                {/* Inline Threshold Configuration */}
                {isEditing && (
                  <div
                    data-testid={`threshold-editor-${item.id}`}
                    className="rounded-lg bg-white border border-gold/30 p-3 flex flex-wrap items-end gap-3"
                  >
                    <div>
                      <label className="text-[10px] font-dm font-semibold text-muted block mb-1">
                        Low-Stock Min ({item.unit})
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={thresholdDraft.min}
                        onChange={(e) =>
                          setThresholdDraft((prev) => ({ ...prev, min: e.target.value }))
                        }
                        data-testid={`threshold-min-input-${item.id}`}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-gold/30 text-xs font-mono text-charcoal"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-dm font-semibold text-muted block mb-1">
                        Critical Alert ({item.unit})
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={thresholdDraft.crit}
                        onChange={(e) =>
                          setThresholdDraft((prev) => ({ ...prev, crit: e.target.value }))
                        }
                        data-testid={`threshold-crit-input-${item.id}`}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-gold/30 text-xs font-mono text-charcoal"
                      />
                    </div>
                    <button
                      type="button"
                      data-testid={`threshold-save-btn-${item.id}`}
                      onClick={() => saveThresholdEditor(item)}
                      className="px-3.5 py-1.5 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold cursor-pointer"
                    >
                      Save Thresholds
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
