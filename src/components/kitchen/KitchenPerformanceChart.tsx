import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine
} from 'recharts';
import { BarChart3, Clock, Flame, ChevronDown, ChevronUp, Target, Gauge } from 'lucide-react';
import { DispatchOrder } from '../../context/MenuContext';
import { Dish, MenuCategoryMeta, MENU_CATEGORIES_META } from '../../data/menuData';
import { parseOrderItemsSummary } from '../../utils/receiptGenerator';

interface KitchenPerformanceChartProps {
  orders: DispatchOrder[];
  dishes: Dish[];
  categories: MenuCategoryMeta[];
}

export interface CategoryPrepMetric {
  categoryId: string;
  category: string;
  shortLabel: string;
  avgPrepMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  ticketCount: number;
  activeCount: number;
  completedCount: number;
}

const SLA_TARGET_MINUTES = 15;

function toShortCategoryLabel(name: string): string {
  const clean = name.replace(/&.*$/, '').trim();
  const words = clean.split(/\s+/);
  if (words.length <= 2) return clean;
  return words.slice(0, 2).join(' ');
}

function resolveCategoryIdsForItem(
  itemName: string,
  dishId: string | undefined,
  dishes: Dish[],
  categoryMap: Map<string, MenuCategoryMeta>
): string[] {
  const cleanName = itemName
    .toLowerCase()
    .replace(/\b\d+\s*(portions?|plates?|bowls?|glasses?|pcs?|x)\b/gi, '')
    .replace(/\bof\b/gi, '')
    .replace(/\(.*?\)/g, '')
    .trim();

  // 1. Direct ID match
  if (dishId) {
    const byId = dishes.find(d => d.id === dishId);
    if (byId && Array.isArray(byId.category) && byId.category.length > 0) {
      return byId.category;
    }
  }

  // 2. Exact or fuzzy name match against active catalog
  const byExact = dishes.find(d => d.name.toLowerCase() === cleanName);
  if (byExact?.category?.length) return byExact.category;

  const byIncludes = dishes.find(
    d =>
      cleanName.length >= 3 &&
      (d.name.toLowerCase().includes(cleanName) || cleanName.includes(d.name.toLowerCase()))
  );
  if (byIncludes?.category?.length) return byIncludes.category;

  // 3. Keyword heuristics for common culinary categories when custom items appear
  if (/(thali|paneer|dal|sabzi|curry|khichdi|biryani|roti|naan|rice|paratha|poori)/i.test(cleanName)) {
    if (categoryMap.has('main-course')) return ['main-course'];
  }
  if (/(dosa|idli|poha|upma|vada|breakfast|tiffin|cheela)/i.test(cleanName)) {
    if (categoryMap.has('breakfast')) return ['breakfast'];
  }
  if (/(samosa|pakora|chaat|tikki|soup|starter|snack|kachori|dhokla)/i.test(cleanName)) {
    if (categoryMap.has('snacks-starters')) return ['snacks-starters'];
  }
  if (/(kheer|halwa|laddu|ladoo|rabdi|jalebi|gulab|rasmalai|sweet|barfi|peda)/i.test(cleanName)) {
    if (categoryMap.has('sweets')) return ['sweets'];
  }
  if (/(chai|coffee|lassi|thandai|sharbat|milk|juice|elixir|tea|chaas)/i.test(cleanName)) {
    if (categoryMap.has('beverages')) return ['beverages'];
  }

  return ['signature-kitchen'];
}

function computeOrderPrepMinutes(order: DispatchOrder, nowMs: number): number | null {
  if (order.status === 'cancelled') return null;

  const createdMs = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
  const prepStartedMs = order.prepStartedAt ? new Date(order.prepStartedAt).getTime() : NaN;
  const readyMs = order.readyAt
    ? new Date(order.readyAt).getTime()
    : order.completedAt
      ? new Date(order.completedAt).getTime()
      : order.updatedAt
        ? new Date(order.updatedAt).getTime()
        : NaN;

  const startMs = Number.isFinite(prepStartedMs)
    ? prepStartedMs
    : Number.isFinite(createdMs)
      ? createdMs
      : nowMs;

  let diffMinutes: number;
  if (order.status === 'dispatched' || order.status === 'delivered') {
    const endMs = Number.isFinite(readyMs) && readyMs >= startMs ? readyMs : nowMs;
    diffMinutes = (endMs - startMs) / 60000;
  } else {
    // 'received' or 'preparing': live ticking elapsed prep/wait duration
    diffMinutes = (nowMs - startMs) / 60000;
  }

  if (!Number.isFinite(diffMinutes)) return null;
  // Clamp to sensible kitchen prep bounds (0.5m minimum floor for sub-minute tickets up to 90m cap)
  return Number(Math.max(0.5, Math.min(90, diffMinutes)).toFixed(1));
}

export const KitchenPerformanceChart: React.FC<KitchenPerformanceChartProps> = ({
  orders,
  dishes,
  categories
}) => {
  const [scope, setScope] = useState<'all' | 'completed' | 'active'>('all');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live 15s tick keeps active cooking station durations real-time
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const effectiveCategories = useMemo(
    () => (categories && categories.length > 0 ? categories : MENU_CATEGORIES_META),
    [categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, MenuCategoryMeta>();
    effectiveCategories.forEach(c => map.set(c.id, c));
    return map;
  }, [effectiveCategories]);

  const { chartData, overallAvg, fastestCategory, bottleneckCategory, sampledOrderCount } = useMemo(() => {
    const scopedOrders = orders.filter(order => {
      if (order.status === 'cancelled') return false;
      if (scope === 'completed') return order.status === 'dispatched' || order.status === 'delivered';
      if (scope === 'active') return order.status === 'preparing' || order.status === 'received';
      return true;
    });

    const buckets = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        totalMinutes: number;
        minMinutes: number;
        maxMinutes: number;
        count: number;
        activeCount: number;
        completedCount: number;
      }
    >();

    let validOrderCount = 0;

    for (const order of scopedOrders) {
      const prepMinutes = computeOrderPrepMinutes(order, nowMs);
      if (prepMinutes === null) continue;

      validOrderCount++;
      const isDone = order.status === 'dispatched' || order.status === 'delivered';

      const lineItems: Array<{ name: string; dishId?: string }> =
        Array.isArray(order.items) && order.items.length > 0
          ? order.items.map(it => ({ name: it.name, dishId: it.dishId || it.id }))
          : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount || 0).map(it => ({
              name: it.name,
              dishId: undefined
            }));

      const orderCategories = new Set<string>();
      for (const item of lineItems) {
        const matchedCats = resolveCategoryIdsForItem(item.name, item.dishId, dishes, categoryMap);
        matchedCats.forEach(cid => orderCategories.add(cid));
      }

      if (orderCategories.size === 0) {
        orderCategories.add('signature-kitchen');
      }

      for (const catId of orderCategories) {
        const meta = categoryMap.get(catId);
        const catName =
          meta?.name ||
          (catId === 'signature-kitchen'
            ? 'Signature Kitchen'
            : catId.replace(/-/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()));

        const prev = buckets.get(catId) || {
          categoryId: catId,
          categoryName: catName,
          totalMinutes: 0,
          minMinutes: prepMinutes,
          maxMinutes: prepMinutes,
          count: 0,
          activeCount: 0,
          completedCount: 0
        };

        prev.totalMinutes += prepMinutes;
        prev.minMinutes = Math.min(prev.minMinutes, prepMinutes);
        prev.maxMinutes = Math.max(prev.maxMinutes, prepMinutes);
        prev.count += 1;
        if (isDone) prev.completedCount += 1;
        else prev.activeCount += 1;

        buckets.set(catId, prev);
      }
    }

    const metrics: CategoryPrepMetric[] = Array.from(buckets.values())
      .map(b => ({
        categoryId: b.categoryId,
        category: b.categoryName,
        shortLabel: toShortCategoryLabel(b.categoryName),
        avgPrepMinutes: Number((b.totalMinutes / b.count).toFixed(1)),
        minMinutes: b.minMinutes,
        maxMinutes: b.maxMinutes,
        ticketCount: b.count,
        activeCount: b.activeCount,
        completedCount: b.completedCount
      }))
      .sort((a, b) => b.avgPrepMinutes - a.avgPrepMinutes);

    const totalWeighted = metrics.reduce((acc, m) => acc + m.avgPrepMinutes * m.ticketCount, 0);
    const totalSamples = metrics.reduce((acc, m) => acc + m.ticketCount, 0);
    const overall = totalSamples > 0 ? Number((totalWeighted / totalSamples).toFixed(1)) : 0;

    const sortedAsc = [...metrics].sort((a, b) => a.avgPrepMinutes - b.avgPrepMinutes);

    return {
      chartData: metrics,
      overallAvg: overall,
      fastestCategory: sortedAsc[0] || null,
      bottleneckCategory: metrics[0] || null,
      sampledOrderCount: validOrderCount
    };
  }, [orders, scope, nowMs, dishes, categoryMap]);

  const getBarFill = (avgMinutes: number) => {
    if (avgMinutes > 18) return '#F43F5E'; // Over SLA bottleneck
    if (avgMinutes > 12) return '#F59E0B'; // Warm saffron approaching SLA
    return '#10B981'; // Crisp optimal speed
  };

  return (
    <section
      aria-label="Kitchen Performance Analytics"
      className="bg-stone-900/95 border border-stone-800 rounded-2xl p-4 sm:p-6 shadow-md"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-800">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-yatra text-lg text-white tracking-wide">
                Kitchen Performance
              </h2>
              <span className="text-xs font-mono text-emerald-400">
                Live onSnapshot Telemetry
              </span>
            </div>
            <p className="text-xs font-dm text-stone-400 mt-0.5">
              Real-time average preparation duration (minutes) across dish categories against the {SLA_TARGET_MINUTES}m kitchen SLA target
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Interactive Scope Segmented Control */}
          <div className="flex items-center bg-stone-950 p-1 rounded-xl border border-stone-800 text-xs font-dm">
            {(
              [
                { id: 'all', label: 'All Tickets' },
                { id: 'active', label: 'Live Stoves' },
                { id: 'completed', label: 'Ready / Done' }
              ] as const
            ).map(option => (
              <button
                key={option.id}
                type="button"
                onClick={() => setScope(option.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  scope === option.id
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(prev => !prev)}
            className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-dm font-semibold text-stone-200 flex items-center gap-1.5 cursor-pointer transition-colors"
            aria-expanded={!isCollapsed}
          >
            <span>{isCollapsed ? 'Show Chart' : 'Minimize'}</span>
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="pt-5 space-y-5">
          {/* Unboxed Typographic KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-4 border-b border-stone-800/80">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-dm text-stone-400 uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Avg Prep Time</span>
              </div>
              <div className="text-2xl font-mono font-bold text-white tabular-nums mt-1">
                {sampledOrderCount > 0 ? `${overallAvg}m` : '--'}
              </div>
              <p className="text-[11px] font-dm text-stone-400 mt-0.5">
                Target SLA &le; {SLA_TARGET_MINUTES}m
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-dm text-stone-400 uppercase tracking-wider">
                <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                <span>Fastest Category</span>
              </div>
              <div
                className="text-base font-dm font-bold text-emerald-300 truncate mt-1.5"
                title={fastestCategory?.category}
              >
                {fastestCategory ? fastestCategory.shortLabel : 'Awaiting Tickets'}
              </div>
              <p className="text-[11px] font-mono text-stone-400 tabular-nums mt-0.5">
                {fastestCategory ? `${fastestCategory.avgPrepMinutes}m avg` : 'No active samples'}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-dm text-stone-400 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 text-rose-400" />
                <span>Longest Prep Station</span>
              </div>
              <div
                className="text-base font-dm font-bold text-amber-300 truncate mt-1.5"
                title={bottleneckCategory?.category}
              >
                {bottleneckCategory ? bottleneckCategory.shortLabel : 'Awaiting Tickets'}
              </div>
              <p className="text-[11px] font-mono text-stone-400 tabular-nums mt-0.5">
                {bottleneckCategory
                  ? `${bottleneckCategory.avgPrepMinutes}m avg (${bottleneckCategory.ticketCount} tickets)`
                  : 'No bottleneck detected'}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-dm text-stone-400 uppercase tracking-wider">
                <Target className="w-3.5 h-3.5 text-sky-400" />
                <span>Sampled Orders</span>
              </div>
              <div className="text-2xl font-mono font-bold text-white tabular-nums mt-1">
                {sampledOrderCount}
              </div>
              <p className="text-[11px] font-dm text-stone-400 mt-0.5">
                Across {chartData.length} dish {chartData.length === 1 ? 'category' : 'categories'}
              </p>
            </div>
          </div>

          {/* Real-Time Recharts BarChart */}
          {chartData.length === 0 ? (
            <div className="h-56 rounded-xl bg-stone-950/70 border border-stone-800/80 flex flex-col items-center justify-center text-center px-6">
              <Clock className="w-7 h-7 text-stone-600 mb-2" />
              <p className="text-sm font-dm font-semibold text-stone-300">
                No {scope === 'completed' ? 'completed ' : scope === 'active' ? 'active ' : ''}kitchen tickets recorded yet
              </p>
              <p className="text-xs font-dm text-stone-500 mt-1 max-w-md">
                Use &ldquo;Simulate Rush Order&rdquo; or process incoming customer tickets through cooking &amp; dispatch to stream real-time category prep averages.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 14, right: 20, left: 0, bottom: 8 }}
                  barCategoryGap="24%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: '#D6D3D1', fontSize: 12, fontFamily: 'DM Sans, sans-serif' }}
                    axisLine={{ stroke: '#44403C' }}
                    tickLine={false}
                  />
                  <YAxis
                    unit="m"
                    allowDecimals={true}
                    tick={{ fill: '#A8A29E', fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <ReferenceLine
                    y={SLA_TARGET_MINUTES}
                    stroke="#F59E0B"
                    strokeDasharray="5 5"
                    label={{
                      value: `${SLA_TARGET_MINUTES}m SLA`,
                      position: 'insideTopRight',
                      fill: '#FBBF24',
                      fontSize: 11,
                      fontWeight: 600
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(245, 158, 11, 0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as CategoryPrepMetric;
                      return (
                        <div className="bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 shadow-xl text-xs font-dm text-stone-200 space-y-1">
                          <p className="font-bold text-amber-300">{item.category}</p>
                          <div className="flex items-center justify-between gap-4 font-mono tabular-nums">
                            <span className="text-stone-400">Avg Prep Time:</span>
                            <span className="font-bold text-white">{item.avgPrepMinutes} min</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 font-mono tabular-nums">
                            <span className="text-stone-400">Min / Max:</span>
                            <span className="text-stone-200">
                              {item.minMinutes}m – {item.maxMinutes}m
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 font-mono tabular-nums text-[11px] pt-1 border-t border-stone-800">
                            <span className="text-amber-400">Active: {item.activeCount}</span>
                            <span className="text-emerald-400">Done: {item.completedCount}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="avgPrepMinutes"
                    name="Avg Prep Time (min)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={64}
                  >
                    {chartData.map(entry => (
                      <Cell key={entry.categoryId} fill={getBarFill(entry.avgPrepMinutes)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
