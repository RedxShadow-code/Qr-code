import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle, 
  AlertCircle, 
  CheckCircle2, 
  Package, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  Flame, 
  Utensils, 
  Plus, 
  Minus,
  Check,
  ShieldAlert,
  Sliders
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { DEFAULT_KEY_INGREDIENTS, IngredientStockItem } from '../../data/inventoryAlerts';

export const KitchenInventoryThresholds: React.FC = () => {
  const { 
    dishes, 
    categories, 
    toggleDishAvailability, 
    toggleCategoryAvailability,
    updateDishStock,
    activeTenant 
  } = useMenu();
  const { success: toastSuccess, info: toastInfo, warning: toastWarning, error: toastError } = useToast();
  const { user, isSuperAdmin } = useAuth();

  const isStaffOrAdmin = Boolean(
    user && (user.role === 'owner' || user.role === 'kitchen' || user.role === 'admin' || user.role === 'super-admin' || isSuperAdmin)
  ) || Boolean(localStorage.getItem('shk_active_staff_session'));

  const [isExpanded, setIsExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'critical' | 'ingredients' | 'categories'>('all');
  const [ingredients, setIngredients] = useState<IngredientStockItem[]>(DEFAULT_KEY_INGREDIENTS);
  const [restockAmount, setRestockAmount] = useState<{ [id: string]: number }>({});

  // 1. Identify low-stock and sold-out dishes
  const lowStockDishes = dishes.filter(d => {
    if (d.isActive === false) return false;
    const threshold = d.lowStockThreshold || 5;
    return d.stockCount !== undefined && d.stockCount <= threshold;
  });

  const soldOutDishes = dishes.filter(d => d.isActive !== false && d.isAvailable === false);

  // 2. Identify low-stock and sold-out categories
  const categoryAlerts = categories.map(cat => {
    const catDishes = dishes.filter(d => 
      d.isActive !== false && (Array.isArray(d.category) ? d.category : []).some(c => c.toLowerCase() === cat.id.toLowerCase())
    );
    const totalCount = catDishes.length;
    const soldOutCount = catDishes.filter(d => d.isAvailable === false || d.stockCount === 0).length;
    const lowStockCount = catDishes.filter(d => {
      const threshold = d.lowStockThreshold || 5;
      return d.stockCount !== undefined && d.stockCount > 0 && d.stockCount <= threshold;
    }).length;

    const depletionPercent = totalCount > 0 ? Math.round((soldOutCount / totalCount) * 100) : 0;
    const isCategory86 = cat.isAvailable === false;
    const isCritical = isCategory86 || depletionPercent >= 60;
    const isWarning = !isCritical && (depletionPercent >= 30 || lowStockCount > 0);

    return {
      category: cat,
      totalCount,
      soldOutCount,
      lowStockCount,
      depletionPercent,
      isCategory86,
      isCritical,
      isWarning
    };
  });

  // 3. Compute ingredient alerts
  const ingredientAlerts = ingredients.map(item => {
    const isCritical = item.currentStock <= item.criticalThreshold;
    const isLow = !isCritical && item.currentStock <= item.minThreshold;
    return {
      ...item,
      isCritical,
      isLow,
      status: isCritical ? 'critical' : isLow ? 'warning' : 'ok'
    };
  });

  const criticalIngredients = ingredientAlerts.filter(i => i.isCritical);
  const warningIngredients = ingredientAlerts.filter(i => i.isLow);
  const criticalCategories = categoryAlerts.filter(c => c.isCritical);

  const totalAlertCount = criticalIngredients.length + warningIngredients.length + lowStockDishes.length + criticalCategories.length;

  const handleAdjustIngredientStock = (id: string, delta: number) => {
    if (!isStaffOrAdmin) {
      toastError('Unauthorized: Spectator mode cannot alter kitchen inventory.');
      return;
    }
    setIngredients(prev => prev.map(item => {
      if (item.id === id) {
        const nextStock = Math.max(0, parseFloat((item.currentStock + delta).toFixed(1)));
        return { ...item, currentStock: nextStock, lastRestocked: 'Just now' };
      }
      return item;
    }));
  };

  const handleApplyRestock = (id: string) => {
    if (!isStaffOrAdmin) {
      toastError('Unauthorized: Spectator mode cannot restock inventory.');
      return;
    }
    const amount = restockAmount[id] || 5;
    handleAdjustIngredientStock(id, amount);
    setRestockAmount(prev => ({ ...prev, [id]: 0 }));
    toastSuccess(`Restocked ingredient inventory (+${amount})!`);
  };

  const handle86AffectedDishes = async (affectedDishNames: string[]) => {
    if (!isStaffOrAdmin) {
      toastError('Unauthorized: Spectator mode cannot trigger 86 actions.');
      return;
    }
    let count = 0;
    for (const d of dishes) {
      if (affectedDishNames.some(name => d.name.toLowerCase().includes(name.toLowerCase()))) {
        if (d.isAvailable !== false) {
          await toggleDishAvailability(d.id);
          count++;
        }
      }
    }
    toastWarning(`Marked ${count} affected dishes as Sold Out (86) due to ingredient depletion.`);
  };

  return (
    <div id="kitchen-inventory-alerts-panel" className="bg-white border-2 border-amber-300/80 rounded-3xl p-5 shadow-sm space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100 pb-3.5">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-2xl flex items-center justify-center shrink-0 ${
            criticalIngredients.length > 0 || criticalCategories.length > 0 
              ? 'bg-rose-100 text-rose-700 animate-pulse' 
              : totalAlertCount > 0 
              ? 'bg-amber-100 text-amber-800' 
              : 'bg-emerald-100 text-emerald-800'
          }`}>
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-yatra text-base text-charcoal flex items-center gap-1.5">
                <span>Kitchen Threshold & Inventory Depletion Alerts</span>
              </h3>
              {totalAlertCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-dm font-bold uppercase tracking-wider bg-rose-600 text-white shadow-2xs animate-pulse">
                  {totalAlertCount} Active Warning{totalAlertCount > 1 ? 's' : ''}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-dm font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                  Optimal Stock ✓
                </span>
              )}
            </div>
            <p className="font-dm text-xs text-muted">
              Live monitoring for ingredient thresholds, category sold-out states, and dish-level portion ceilings.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Quick Filter Tabs */}
          <div className="flex items-center bg-amber-50/80 border border-amber-200/60 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                activeTab === 'all' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-900 hover:bg-amber-100'
              }`}
            >
              All ({totalAlertCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('critical')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                activeTab === 'critical' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-900 hover:bg-rose-100'
              }`}
            >
              Critical ({criticalIngredients.length + criticalCategories.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ingredients')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                activeTab === 'ingredients' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-900 hover:bg-amber-100'
              }`}
            >
              Ingredients
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                activeTab === 'categories' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-900 hover:bg-amber-100'
              }`}
            >
              Categories
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-xl border border-amber-200 text-amber-900 hover:bg-amber-50 cursor-pointer"
            title={isExpanded ? 'Collapse warning panel' : 'Expand warning panel'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4 pt-1"
          >
            {/* SECTION 1: CRITICAL INGREDIENT ALERTS */}
            {(activeTab === 'all' || activeTab === 'critical' || activeTab === 'ingredients') && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-yatra text-xs uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-600" />
                    <span>Vital Culinary Ingredients & Depletion Thresholds</span>
                  </h4>
                  <span className="text-[11px] font-dm text-muted">
                    Auto-calibrated for high-volume Vedic rush
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ingredientAlerts
                    .filter(i => activeTab === 'critical' ? i.isCritical : true)
                    .map(item => {
                      const percent = Math.min(100, Math.round((item.currentStock / item.minThreshold) * 100));

                      return (
                        <div 
                          key={item.id}
                          className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                            item.isCritical
                              ? 'bg-rose-50/80 border-rose-300 ring-1 ring-rose-400/30'
                              : item.isLow
                              ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-300/30'
                              : 'bg-emerald-50/40 border-emerald-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-dm font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 border border-black/5 text-charcoal/70">
                                {item.category}
                              </span>
                              <h5 className="font-yatra text-sm text-charcoal mt-1 leading-snug">
                                {item.name}
                              </h5>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-dm font-bold uppercase tracking-wider shrink-0 ${
                              item.isCritical
                                ? 'bg-rose-600 text-white animate-pulse'
                                : item.isLow
                                ? 'bg-amber-600 text-white'
                                : 'bg-emerald-600 text-white'
                            }`}>
                              {item.isCritical ? 'Critical' : item.isLow ? 'Low Stock' : 'Optimal'}
                            </span>
                          </div>

                          {/* Progress Meter */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-dm">
                              <span className="text-muted">Stock Level:</span>
                              <span className="font-mono font-bold text-charcoal">
                                {item.currentStock} / {item.minThreshold} {item.unit}
                              </span>
                            </div>
                            <div className="w-full bg-white/80 rounded-full h-2 overflow-hidden border border-black/5">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  item.isCritical 
                                    ? 'bg-rose-500' 
                                    : item.isLow 
                                    ? 'bg-amber-500' 
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.max(5, Math.min(100, percent))}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-muted">
                              <span>Critical: &lt;{item.criticalThreshold} {item.unit}</span>
                              <span>Target: {item.minThreshold} {item.unit}</span>
                            </div>
                          </div>

                          {/* Affected Dishes and 1-Click Action */}
                          {item.affectedDishes && item.affectedDishes.length > 0 && (
                            <div className="pt-1 border-t border-black/5">
                              <span className="text-[10px] font-dm text-muted block mb-1">
                                Impacts: <strong>{item.affectedDishes.slice(0, 3).join(', ')}</strong>
                                {item.affectedDishes.length > 3 ? ` +${item.affectedDishes.length - 3} more` : ''}
                              </span>
                              {item.isCritical && (
                                <button
                                  type="button"
                                  onClick={() => handle86AffectedDishes(item.affectedDishes)}
                                  className="w-full mt-1 px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 text-[11px] font-dm font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <span>Auto 86 Affected Dishes</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Quick Increment & Restock Controls */}
                          <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleAdjustIngredientStock(item.id, -1)}
                                className="w-6 h-6 rounded-md bg-white border border-gray-300 flex items-center justify-center text-charcoal hover:bg-gray-100 font-bold text-xs cursor-pointer active:scale-95"
                                title="Subtract 1 unit"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAdjustIngredientStock(item.id, 1)}
                                className="w-6 h-6 rounded-md bg-white border border-gray-300 flex items-center justify-center text-charcoal hover:bg-gray-100 font-bold text-xs cursor-pointer active:scale-95"
                                title="Add 1 unit"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAdjustIngredientStock(item.id, 5)}
                              className="px-2 py-1 rounded-md bg-white hover:bg-amber-100 border border-amber-300 text-[10px] font-dm font-bold text-amber-900 cursor-pointer active:scale-95"
                            >
                              +5 {item.unit}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* SECTION 2: CATEGORY LEVEL DEPLETION WARNINGS */}
            {(activeTab === 'all' || activeTab === 'critical' || activeTab === 'categories') && (
              <div className="space-y-2.5 pt-2 border-t border-amber-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-yatra text-xs uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-forest" />
                    <span>Dish Category Depletion & Availability Status</span>
                  </h4>
                  <span className="text-[11px] font-dm text-muted">
                    Toggle category availability to mark entire food group Sold Out in real time
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryAlerts
                    .filter(c => activeTab === 'critical' ? c.isCritical : true)
                    .map(({ category, totalCount, soldOutCount, lowStockCount, depletionPercent, isCategory86, isCritical }) => (
                      <div 
                        key={category.id}
                        className={`p-3.5 rounded-2xl border transition-all space-y-2 flex flex-col justify-between ${
                          isCategory86
                            ? 'bg-rose-50 border-rose-300 ring-1 ring-rose-400/30'
                            : isCritical
                            ? 'bg-amber-50 border-amber-300'
                            : 'bg-white border-gold/30'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h5 className="font-yatra text-sm text-charcoal">{category.name}</h5>
                              <span className="text-[10px] text-muted font-mono">{category.id}</span>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isStaffOrAdmin) {
                                  toastError('Unauthorized: Spectator mode cannot toggle category availability.');
                                  return;
                                }
                                await toggleCategoryAvailability(category.id);
                                if (category.isAvailable !== false) {
                                  toastWarning(`Marked category "${category.name}" as Sold Out (86)!`);
                                } else {
                                  toastSuccess(`Restocked category "${category.name}" (Available)!`);
                                }
                              }}
                              className={`px-2.5 py-1 rounded-full text-xs font-dm font-bold transition-all cursor-pointer shadow-2xs ${
                                category.isAvailable !== false
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                                  : 'bg-rose-600 text-white hover:bg-rose-700 animate-pulse'
                              }`}
                              title="Click to toggle Available vs Sold Out for this entire category"
                            >
                              {category.isAvailable !== false ? 'Available ✓' : 'Sold Out ✕'}
                            </button>
                          </div>

                          <div className="mt-2 space-y-1">
                            <div className="flex items-center justify-between text-xs font-dm">
                              <span className="text-muted">Depletion Status:</span>
                              <span className="font-bold text-charcoal">
                                {soldOutCount}/{totalCount} Dishes 86'd ({depletionPercent}%)
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all ${
                                  depletionPercent >= 60 ? 'bg-rose-600' : depletionPercent >= 30 ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${depletionPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {lowStockCount > 0 && (
                          <div className="pt-2 border-t border-black/5 text-[11px] font-dm text-amber-800 font-medium flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>{lowStockCount} dishes running on low portions</span>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* SECTION 3: DISH PORTION THRESHOLDS */}
            {lowStockDishes.length > 0 && (
              <div className="p-3 bg-amber-50/70 border border-amber-300 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-dm font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    <span>Dishes Running Below Critical Portion Threshold ({lowStockDishes.length}):</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {lowStockDishes.map(d => (
                    <div 
                      key={d.id} 
                      className="inline-flex items-center gap-2 bg-white border border-amber-300 px-3 py-1.5 rounded-xl text-xs font-dm shadow-2xs"
                    >
                      <span className="font-bold text-charcoal">{d.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold font-mono text-[10px]">
                        {d.stockCount || 0} portions left
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const current = d.stockCount || 0;
                          await updateDishStock(d.id, current + 10, d.lowStockThreshold || 5);
                          toastSuccess(`Restocked +10 portions for "${d.name}"`);
                        }}
                        className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded text-[10px] cursor-pointer"
                        title="Quick Restock +10"
                      >
                        +10
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
