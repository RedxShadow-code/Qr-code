import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Clock, CalendarDays, IndianRupee, TrendingUp, Info } from 'lucide-react';
import type { DispatchOrder } from '../../context/MenuContext';
import {
  build7DayOrderingHeatmap,
  type AnalyticsTimeRange,
  type HeatmapIntensityLevel,
  type PeakOrderingHeatmapCell
} from '../../utils/tableOccupancyAnalytics';

export interface PeakOrderingHoursHeatmapProps {
  orders?: DispatchOrder[];
  currencySymbol?: string;
  referenceNow?: Date | number | string;
  timeRange?: AnalyticsTimeRange;
  className?: string;
}

type HeatmapMetricMode = 'orders' | 'revenue';

const INTENSITY_CELL_CLASSES: Record<HeatmapIntensityLevel, string> = {
  0: 'bg-[#F8F5EE] border-[#E7DEC8] text-muted/60 hover:border-charcoal/40',
  1: 'bg-[#DCFCE7] border-[#BBF7D0] text-emerald-900 hover:border-emerald-600',
  2: 'bg-[#86EFAC] border-[#4ADE80] text-emerald-950 hover:border-emerald-700',
  3: 'bg-[#F59E0B] border-[#D97706] text-white hover:border-amber-900',
  4: 'bg-[#C2410C] border-[#9A3412] text-white hover:border-[#7C2D12]'
};

const INTENSITY_SWATCH_CLASSES: Record<HeatmapIntensityLevel, string> = {
  0: 'bg-[#F8F5EE] border-[#E7DEC8]',
  1: 'bg-[#DCFCE7] border-[#BBF7D0]',
  2: 'bg-[#86EFAC] border-[#4ADE80]',
  3: 'bg-[#F59E0B] border-[#D97706]',
  4: 'bg-[#C2410C] border-[#9A3412]'
};

const INTENSITY_LABELS: Record<HeatmapIntensityLevel, string> = {
  0: 'Quiet (0)',
  1: 'Light',
  2: 'Moderate',
  3: 'Busy',
  4: 'Peak Rush'
};

export const PeakOrderingHoursHeatmap: React.FC<PeakOrderingHoursHeatmapProps> = ({
  orders = [],
  currencySymbol = '₹',
  referenceNow,
  timeRange = 'week',
  className = ''
}) => {
  const [metricMode, setMetricMode] = useState<HeatmapMetricMode>('orders');

  const heatmap = useMemo(
    () => build7DayOrderingHeatmap({ orders, referenceNow, timeRange }),
    [orders, referenceNow, timeRange]
  );

  const rangeBadgeLabel =
    timeRange === 'today'
      ? "Today's Sales"
      : timeRange === 'month'
      ? 'This Month Sales'
      : 'Last 7 Days Sales';

  const { rows, hourlyTotals, summary } = heatmap;

  const defaultSlot = useMemo(() => {
    const targetRow =
      rows.find((r) => r.dateKey === summary.peakSlotDateKey) || rows[rows.length - 1];
    return targetRow?.cells[summary.peakSlotHour24] || targetRow?.cells[19] || null;
  }, [rows, summary.peakSlotDateKey, summary.peakSlotHour24]);

  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);

  useEffect(() => {
    if (defaultSlot) {
      setSelectedSlotKey(`${defaultSlot.dateKey}-${defaultSlot.hour24}`);
    }
  }, [defaultSlot?.dateKey, defaultSlot?.hour24]);

  const inspectedCell: PeakOrderingHeatmapCell | null = useMemo(() => {
    if (selectedSlotKey) {
      for (const row of rows) {
        for (const cell of row.cells) {
          if (`${cell.dateKey}-${cell.hour24}` === selectedSlotKey) {
            return cell;
          }
        }
      }
    }
    return defaultSlot;
  }, [rows, selectedSlotKey, defaultSlot]);

  const busiestHourAcrossWeek = useMemo(() => {
    if (metricMode === 'revenue') {
      const top = [...hourlyTotals].sort((a, b) => b.revenue - a.revenue || b.ordersCount - a.ordersCount)[0];
      return top && top.revenue > 0 ? top : null;
    }
    const top = [...hourlyTotals].sort((a, b) => b.ordersCount - a.ordersCount || b.revenue - a.revenue)[0];
    return top && top.ordersCount > 0 ? top : null;
  }, [hourlyTotals, metricMode]);

  const inspectedShareOfPeakPct = useMemo(() => {
    if (!inspectedCell) return 0;
    if (metricMode === 'revenue') {
      if (summary.maxCellRevenue <= 0) return 0;
      return Math.min(100, Math.round((inspectedCell.revenue / summary.maxCellRevenue) * 100));
    }
    if (summary.maxCellOrders <= 0) return 0;
    return Math.min(100, Math.round((inspectedCell.ordersCount / summary.maxCellOrders) * 100));
  }, [inspectedCell, metricMode, summary.maxCellOrders, summary.maxCellRevenue]);

  const formatCompactCurrency = (val: number): string => {
    if (val >= 1000) {
      const k = val / 1000;
      return `${currencySymbol}${k >= 10 ? Math.round(k) : k.toFixed(1)}k`;
    }
    return `${currencySymbol}${Math.round(val)}`;
  };

  return (
    <section
      data-testid="peak-ordering-heatmap-card"
      className={`bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5 ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/20 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#C2410C]" />
              <span>Peak Ordering Hours Heat Map</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-dm font-bold uppercase tracking-wide">
              {rangeBadgeLabel}
            </span>
          </div>
          <p className="text-xs font-dm text-muted">
            {timeRange === 'today'
              ? 'Hour-by-hour order density for today so floor & kitchen leads can staff live rush windows.'
              : timeRange === 'month'
              ? 'Day-by-hour order density across this calendar month so managers spot recurring monthly peaks.'
              : 'Day-by-hour order density across all 7 rolling days so floor & kitchen leads can staff peak rush windows accurately.'}
          </p>
        </div>

        {/* Metric Switcher */}
        <div
          role="group"
          aria-label="Heat map intensity metric"
          className="inline-flex bg-parchment/70 p-1 rounded-xl border border-gold/30 self-start lg:self-auto"
        >
          <button
            type="button"
            onClick={() => setMetricMode('orders')}
            data-testid="heatmap-metric-orders"
            className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              metricMode === 'orders'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-white/70'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Order Volume</span>
          </button>
          <button
            type="button"
            onClick={() => setMetricMode('revenue')}
            data-testid="heatmap-metric-revenue"
            className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              metricMode === 'revenue'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-white/70'
            }`}
          >
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Sales Revenue</span>
          </button>
        </div>
      </div>

      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-parchment/50 border border-gold/25 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm font-semibold text-muted uppercase tracking-wider">
            <span>Peak Ordering Window</span>
            <Clock className="w-3.5 h-3.5 text-[#C2410C]" />
          </div>
          <div
            data-testid="heatmap-summary-busiest-window"
            className="text-lg font-yatra text-charcoal tabular-nums"
          >
            {busiestHourAcrossWeek ? busiestHourAcrossWeek.hourRangeLabel : summary.busiestHourRangeLabel}
          </div>
          <p className="text-xs font-dm text-muted tabular-nums">
            {busiestHourAcrossWeek
              ? `${busiestHourAcrossWeek.ordersCount} orders · ${currencySymbol}${busiestHourAcrossWeek.revenue.toLocaleString('en-IN')} (${
                  timeRange === 'today' ? 'today' : timeRange === 'month' ? 'this month' : 'across 7 days'
                })`
              : `Waiting for orders (${timeRange === 'today' ? 'today' : timeRange === 'month' ? 'this month' : '7-day window'})`}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm font-semibold text-amber-900 uppercase tracking-wider">
            <span>Single Busiest Slot</span>
            <Flame className="w-3.5 h-3.5 text-[#C2410C]" />
          </div>
          <div
            data-testid="heatmap-summary-peak-slot"
            className="text-lg font-yatra text-charcoal tabular-nums"
          >
            {summary.hasOrderData
              ? `${summary.peakSlotDayLabel} · ${summary.peakSlotHourRange}`
              : 'No rush spike yet'}
          </div>
          <p className="text-xs font-dm text-amber-950/80 tabular-nums">
            {summary.hasOrderData
              ? `${summary.peakSlotOrders} ${summary.peakSlotOrders === 1 ? 'order' : 'orders'} · ${currencySymbol}${summary.peakSlotRevenue.toLocaleString('en-IN')}`
              : 'Place or sync orders to illuminate peak cells'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
          <div className="flex items-center justify-between text-xs font-dm font-semibold text-emerald-900 uppercase tracking-wider">
            <span>
              {timeRange === 'today'
                ? "Today's Sales Captured"
                : timeRange === 'month'
                ? 'This Month Sales Captured'
                : '7-Day Sales Captured'}
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-forest" />
          </div>
          <div
            data-testid="heatmap-summary-7day-totals"
            className="text-lg font-yatra text-charcoal tabular-nums"
          >
            {summary.total7DayOrders} orders · {currencySymbol}{summary.total7DayRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-xs font-dm text-emerald-900/80 tabular-nums">
            {summary.hasOrderData
              ? `Busiest day: ${summary.busiestDayLabel} (${summary.busiestDayOrders} orders)`
              : 'Excluded cancelled orders automatically'}
          </p>
        </div>
      </div>

      {/* 7-Day x 24-Hour Thermal Matrix */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[760px] space-y-2">
          {/* Hour Column Headers */}
          <div className="grid grid-cols-[150px_repeat(24,minmax(0,1fr))_84px] gap-1 items-center text-[10px] font-dm font-bold text-muted">
            <div className="flex items-center gap-1.5 pl-1 text-charcoal uppercase tracking-wider">
              <CalendarDays className="w-3.5 h-3.5 text-forest" />
              <span>Day / Hour</span>
            </div>
            {hourlyTotals.map((hr) => {
              const isHotCol =
                metricMode === 'revenue' ? hr.isBusiestHourByRevenue : hr.isBusiestHourByOrders;
              return (
                <div
                  key={hr.hour24}
                  title={`${hr.hourRangeLabel}: ${hr.ordersCount} orders (${currencySymbol}${hr.revenue.toLocaleString('en-IN')})`}
                  className={`text-center py-1 rounded-md tabular-nums ${
                    isHotCol
                      ? 'bg-[#C2410C]/10 text-[#9A3412] border border-[#C2410C]/30 font-extrabold'
                      : 'text-muted'
                  }`}
                >
                  {hr.compactHourLabel}
                </div>
              );
            })}
            <div className="text-right pr-1 uppercase tracking-wider text-charcoal">
              Day Total
            </div>
          </div>

          {/* 7 Daily Rows */}
          <div
            role="grid"
            aria-label="Peak ordering hours heat map over the last 7 days"
            data-testid="peak-ordering-heatmap-grid"
            className="space-y-1.5"
          >
            {rows.map((row) => (
              <div
                key={row.dateKey}
                role="row"
                data-testid={`heatmap-row-${row.dateKey}`}
                className="grid grid-cols-[150px_repeat(24,minmax(0,1fr))_84px] gap-1 items-center"
              >
                {/* Row Day Label */}
                <div className="pr-2 pl-1 flex items-center justify-between gap-1 text-xs font-dm">
                  <span
                    className={`truncate ${
                      row.isToday ? 'font-bold text-forest' : 'font-semibold text-charcoal'
                    }`}
                  >
                    {row.dayLabel}
                  </span>
                </div>

                {/* 24 Hour Cells */}
                {row.cells.map((cell) => {
                  const intensity =
                    metricMode === 'revenue' ? cell.intensityByRevenue : cell.intensityByOrders;
                  const isSelected =
                    inspectedCell?.dateKey === cell.dateKey &&
                    inspectedCell?.hour24 === cell.hour24;
                  const cellDisplayValue =
                    metricMode === 'revenue'
                      ? cell.revenue > 0
                        ? formatCompactCurrency(cell.revenue)
                        : ''
                      : cell.ordersCount > 0
                      ? String(cell.ordersCount)
                      : '';

                  return (
                    <button
                      key={`${row.dateKey}-${cell.hour24}`}
                      type="button"
                      role="gridcell"
                      data-testid={`heatmap-cell-${row.dateKey}-${cell.hour24}`}
                      data-intensity={intensity}
                      onClick={() => setSelectedSlotKey(`${cell.dateKey}-${cell.hour24}`)}
                      onMouseEnter={() => setSelectedSlotKey(`${cell.dateKey}-${cell.hour24}`)}
                      onFocus={() => setSelectedSlotKey(`${cell.dateKey}-${cell.hour24}`)}
                      aria-label={`${row.dayLabel}, ${cell.hourRangeLabel}: ${cell.ordersCount} orders, ${currencySymbol}${cell.revenue.toLocaleString('en-IN')}`}
                      title={`${row.dayLabel} · ${cell.hourRangeLabel}\n${cell.ordersCount} orders · ${currencySymbol}${cell.revenue.toLocaleString('en-IN')}`}
                      className={`h-8 w-full rounded-md border text-[10px] font-mono font-bold tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                        INTENSITY_CELL_CLASSES[intensity]
                      } ${isSelected ? 'ring-2 ring-charcoal ring-offset-1 z-10' : ''}`}
                    >
                      {cellDisplayValue}
                    </button>
                  );
                })}

                {/* Day Summary */}
                <div className="text-right pr-1 text-xs font-mono tabular-nums">
                  {metricMode === 'revenue' ? (
                    <span className={row.totalRevenue > 0 ? 'font-bold text-charcoal' : 'text-muted'}>
                      {currencySymbol}{row.totalRevenue.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className={row.totalOrders > 0 ? 'font-bold text-charcoal' : 'text-muted'}>
                      {row.totalOrders} {row.totalOrders === 1 ? 'ord' : 'ords'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Hourly Aggregate Footer */}
          <div className="grid grid-cols-[150px_repeat(24,minmax(0,1fr))_84px] gap-1 items-center pt-1.5 border-t border-gold/20 text-[10px] font-mono tabular-nums">
            <div className="pl-1 font-dm font-bold text-muted uppercase tracking-wider">
              {timeRange === 'today' ? 'Today Sum' : timeRange === 'month' ? 'Month Sum' : '7d Hour Sum'}
            </div>
            {hourlyTotals.map((hr) => {
              const isHot =
                metricMode === 'revenue' ? hr.isBusiestHourByRevenue : hr.isBusiestHourByOrders;
              return (
                <div
                  key={`sum-${hr.hour24}`}
                  className={`text-center py-0.5 rounded-sm ${
                    isHot ? 'font-extrabold text-[#C2410C]' : 'text-muted'
                  }`}
                >
                  {metricMode === 'revenue'
                    ? hr.revenue > 0
                      ? formatCompactCurrency(hr.revenue)
                      : '–'
                    : hr.ordersCount > 0
                    ? hr.ordersCount
                    : '–'}
                </div>
              );
            })}
            <div className="text-right pr-1 font-bold text-forest">
              {metricMode === 'revenue'
                ? `${currencySymbol}${summary.total7DayRevenue.toLocaleString('en-IN')}`
                : `${summary.total7DayOrders} tot`}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Legend + Interactive Slot Inspector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-gold/20">
        {/* Selected Slot Inspector */}
        <div
          data-testid="heatmap-slot-inspector"
          className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 rounded-xl bg-parchment/60 border border-gold/30 text-xs font-dm"
        >
          <Info className="w-4 h-4 text-forest shrink-0" />
          {inspectedCell ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-charcoal">{inspectedCell.dayLabel}</span>
              <span className="text-muted">·</span>
              <span className="font-semibold text-charcoal tabular-nums">
                {inspectedCell.hourRangeLabel}
              </span>
              <span className="text-muted">·</span>
              <span className="font-mono font-bold text-forest tabular-nums">
                {inspectedCell.ordersCount} {inspectedCell.ordersCount === 1 ? 'order' : 'orders'}
              </span>
              <span className="text-muted">·</span>
              <span className="font-mono font-bold text-charcoal tabular-nums">
                {currencySymbol}{inspectedCell.revenue.toLocaleString('en-IN')}
              </span>
              {summary.hasOrderData && (
                <span className="px-2 py-0.5 rounded-md bg-white border border-gold/40 text-[11px] font-semibold text-charcoal tabular-nums">
                  {inspectedShareOfPeakPct}% of peak rush
                </span>
              )}
            </div>
          ) : (
            <span className="text-muted">
              Click or hover any hourly cell to inspect order volume and sales revenue.
            </span>
          )}
        </div>

        {/* Heat Intensity Scale */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-dm text-muted shrink-0">
          <span className="font-semibold text-charcoal mr-1">Rush Intensity:</span>
          {([0, 1, 2, 3, 4] as HeatmapIntensityLevel[]).map((lvl) => (
            <span key={lvl} className="inline-flex items-center gap-1">
              <span
                className={`w-3.5 h-3.5 rounded-sm border inline-block ${INTENSITY_SWATCH_CLASSES[lvl]}`}
              />
              <span>{INTENSITY_LABELS[lvl]}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
