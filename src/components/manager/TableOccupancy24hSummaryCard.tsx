import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { Flame, TrendingUp, BarChart3, Clock, Users, IndianRupee, Download, Check } from 'lucide-react';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import type { FloorSection } from '../../data/tenantPresets';
import type { TableOccupancyRecord } from '../../services/firebaseSyncService';
import {
  buildOccupancySeriesByRange,
  buildSalesTrendByRange,
  downloadOccupancyAndRevenueCsv,
  type AnalyticsTimeRange
} from '../../utils/tableOccupancyAnalytics';

interface TableOccupancy24hSummaryCardProps {
  orders?: DispatchOrder[];
  occupancyRecords?: TableOccupancyRecord[];
  floors?: FloorSection[];
  compact?: boolean;
  defaultTimeRange?: AnalyticsTimeRange;
}

export const TableOccupancy24hSummaryCard: React.FC<TableOccupancy24hSummaryCardProps> = ({
  orders: propOrders,
  occupancyRecords: propOccupancyRecords,
  floors: propFloors,
  compact = false,
  defaultTimeRange = 'week'
}) => {
  const menuCtx = useMenu();
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>(defaultTimeRange);
  const [exportedRecently, setExportedRecently] = useState<boolean>(false);

  const currencySymbol = menuCtx?.currencySymbol || '₹';
  const restaurantName = menuCtx?.restaurantName || menuCtx?.activeTenant?.name || 'Restaurant Operations';

  const resolvedOrders = useMemo(
    () => propOrders ?? (Array.isArray(menuCtx?.dispatchOrders) ? menuCtx.dispatchOrders : []),
    [propOrders, menuCtx?.dispatchOrders]
  );

  const resolvedOccupancy = useMemo(
    () =>
      propOccupancyRecords ??
      (Array.isArray(menuCtx?.tableOccupancy) ? menuCtx.tableOccupancy : []),
    [propOccupancyRecords, menuCtx?.tableOccupancy]
  );

  const resolvedFloors = useMemo(
    () => propFloors ?? (Array.isArray(menuCtx?.floors) ? menuCtx.floors : []),
    [propFloors, menuCtx?.floors]
  );

  const { series, summary } = useMemo(
    () =>
      buildOccupancySeriesByRange({
        orders: resolvedOrders,
        occupancyRecords: resolvedOccupancy,
        floors: resolvedFloors,
        timeRange
      }),
    [resolvedOrders, resolvedOccupancy, resolvedFloors, timeRange]
  );

  const { series: salesTrendSeries, summary: salesTrendSummary } = useMemo(
    () =>
      buildSalesTrendByRange({
        orders: resolvedOrders,
        timeRange
      }),
    [resolvedOrders, timeRange]
  );

  const handleExportCsv = () => {
    downloadOccupancyAndRevenueCsv({
      occupancySeries: series,
      salesSeries: salesTrendSeries,
      currencyCode: currencySymbol === '$' ? 'USD' : currencySymbol === '€' ? 'EUR' : 'INR',
      restaurantName,
      filenamePrefix: `${restaurantName}_occupancy_revenue_${timeRange}`
    });
    setExportedRecently(true);
    window.setTimeout(() => setExportedRecently(false), 2500);
  };

  return (
    <section
      aria-label="24-Hour Table Occupancy & 7-Day Sales Revenue Summary"
      data-testid="table-occupancy-24h-card"
      className="bg-white rounded-2xl border border-gold/30 shadow-xs p-5 sm:p-6 space-y-5"
    >
      {/* Card Header + View Switcher & CSV Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/15 pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-800 border border-amber-300/60 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold font-dm text-charcoal">
                24-Hour Table Occupancy &amp; 7-Day Sales Revenue
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-forest/10 text-forest border border-forest/20 text-[10px] font-mono font-bold uppercase tracking-wider">
                Live Analytics
              </span>
            </div>
            <p className="text-xs font-dm text-muted mt-0.5">
              {timeRange === 'today'
                ? `Tracks today's hourly table utilization across ${summary.activeCapacity} active tables alongside today's hourly revenue curve.`
                : timeRange === 'month'
                ? `Tracks monthly daily utilization across ${summary.activeCapacity} active tables alongside your month-to-date sales revenue trend.`
                : `Tracks hourly table utilization across ${summary.activeCapacity} active tables alongside your trailing 7-day sales revenue curve.`}
            </p>
          </div>
        </div>

        {/* Time Range Filter + Chart Mode Toggle + Export to CSV */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
          <div
            role="group"
            aria-label="Analytics time range filter"
            className="flex items-center gap-1 bg-parchment-light p-1 rounded-xl border border-gold/25"
          >
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`summary-range-${opt.id}`}
                aria-pressed={timeRange === opt.id}
                onClick={() => setTimeRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  timeRange === opt.id
                    ? 'bg-saffron text-white shadow-2xs'
                    : 'text-charcoal/80 hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-parchment-light p-1 rounded-xl border border-gold/25">
            <button
              type="button"
              onClick={() => setChartType('area')}
              aria-pressed={chartType === 'area'}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                chartType === 'area'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/80 hover:bg-white'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Area Curve</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType('bar')}
              aria-pressed={chartType === 'bar'}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                chartType === 'bar'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/80 hover:bg-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Hourly Bars</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="export-summary-csv-btn"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            title="Download occupancy & revenue summary as CSV"
          >
            {exportedRecently ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Download className="w-3.5 h-3.5 text-gold-light" />
            )}
            <span>{exportedRecently ? 'Exported CSV' : 'Export to CSV'}</span>
          </button>
        </div>
      </div>

      {/* 5 Summary Stat Highlights */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-300/70">
          <div className="flex items-center justify-between text-[11px] font-dm font-bold text-amber-900 uppercase tracking-wider">
            <span>Peak Seating Time</span>
            <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          </div>
          <div
            data-testid="occupancy-24h-peak-hour"
            className="mt-1 text-lg sm:text-xl font-bold font-dm text-amber-950 tabular-nums"
          >
            {summary.peakHourLabel}
          </div>
          <div className="text-[11px] font-dm text-amber-800 truncate">
            {summary.hasPeakData
              ? `Rush window: ${summary.peakWindowLabel}`
              : 'Waiting for dine-in traffic'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-parchment-light/80 border border-gold/25">
          <div className="flex items-center justify-between text-[11px] font-dm font-bold text-muted uppercase tracking-wider">
            <span>Peak Occupancy</span>
            <Users className="w-3.5 h-3.5 text-forest shrink-0" />
          </div>
          <div
            data-testid="occupancy-24h-peak-rate"
            className="mt-1 text-lg sm:text-xl font-bold font-dm text-charcoal tabular-nums"
          >
            {summary.peakRatePct}%
          </div>
          <div className="text-[11px] font-dm text-muted tabular-nums">
            {summary.peakOccupiedTables} / {summary.activeCapacity} active tables
          </div>
        </div>

        <div className="p-3 rounded-xl bg-parchment-light/80 border border-gold/25">
          <div className="flex items-center justify-between text-[11px] font-dm font-bold text-muted uppercase tracking-wider">
            <span>
              {timeRange === 'today' ? 'Today Avg Rate' : timeRange === 'month' ? 'Month Avg Rate' : '24h Avg Rate'}
            </span>
            <Clock className="w-3.5 h-3.5 text-charcoal/60 shrink-0" />
          </div>
          <div
            data-testid="occupancy-24h-avg-rate"
            className="mt-1 text-lg sm:text-xl font-bold font-dm text-charcoal tabular-nums"
          >
            {summary.averageRatePct}%
          </div>
          <div className="text-[11px] font-dm text-muted tabular-nums">
            {summary.total24hDineInSessions} dine-in turns logged
          </div>
        </div>

        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
          <div className="flex items-center justify-between text-[11px] font-dm font-bold text-emerald-900 uppercase tracking-wider">
            <span>Live Now</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          </div>
          <div
            data-testid="occupancy-24h-current-rate"
            className="mt-1 text-lg sm:text-xl font-bold font-dm text-emerald-950 tabular-nums"
          >
            {summary.currentRatePct}%
          </div>
          <div className="text-[11px] font-dm text-emerald-800 tabular-nums">
            {summary.currentOccupiedTables} / {summary.activeCapacity} tables active
          </div>
        </div>

        <div className="p-3 rounded-xl bg-orange-50/60 border border-orange-200 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[11px] font-dm font-bold text-saffron-dark uppercase tracking-wider">
            <span>
              {timeRange === 'today' ? "Today's Revenue" : timeRange === 'month' ? 'This Month Revenue' : '7-Day Revenue'}
            </span>
            <IndianRupee className="w-3.5 h-3.5 text-saffron shrink-0" />
          </div>
          <div
            data-testid="sales-7d-total-revenue"
            className="mt-1 text-lg sm:text-xl font-bold font-dm text-charcoal tabular-nums"
          >
            {currencySymbol}{Math.round(salesTrendSummary.total7DayRevenue).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-dm text-charcoal/75 truncate tabular-nums">
            {salesTrendSummary.hasSalesData
              ? `Best: ${salesTrendSummary.bestDayLabel} · Avg ${currencySymbol}${Math.round(salesTrendSummary.avgDailyRevenue).toLocaleString('en-IN')}/${timeRange === 'today' ? 'hr' : 'd'}`
              : `${salesTrendSummary.total7DayOrders} orders (${timeRange === 'today' ? 'Today' : timeRange === 'month' ? 'Month' : '7d'})`}
          </div>
        </div>
      </div>

      {/* Dual Recharts Grid: Occupancy + Sales Revenue Trend LineChart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Table Occupancy Rate Visualization */}
        <div
          data-testid="occupancy-24h-chart-container"
          className="lg:col-span-6 bg-[#FAF7F2]/60 rounded-2xl border border-gold/20 p-3 sm:p-4 space-y-2"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-dm font-bold text-charcoal">
              {timeRange === 'today'
                ? 'Table Occupancy Rate (Today Hourly)'
                : timeRange === 'month'
                ? 'Table Occupancy Rate (This Month Daily)'
                : 'Hourly Table Occupancy Rate (Last 24h)'}
            </span>
            <span className="text-[10px] font-mono text-muted">
              0–100% Capacity
            </span>
          </div>

          <div className={compact ? 'w-full h-52' : 'w-full h-60'}>
            <ResponsiveContainer width="100%" height={compact ? 196 : 228}>
              {chartType === 'area' ? (
                <AreaChart data={series} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
                  <defs>
                    <linearGradient id="occupancyRateGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1E3D2F" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1E3D2F" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                  <XAxis
                    dataKey="hourLabel"
                    interval={3}
                    tick={{ fontSize: 10, fill: '#57534E' }}
                    stroke="#D6D3D1"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#57534E' }}
                    stroke="#D6D3D1"
                    tickFormatter={(v) => `${v}%`}
                  />
                  {summary.hasPeakData && (
                    <ReferenceLine
                      y={summary.peakRatePct}
                      stroke="#C8650A"
                      strokeDasharray="4 4"
                      strokeWidth={1.2}
                    />
                  )}
                  <Tooltip
                    formatter={(value: any, _name: any, props: any) => {
                      const p = props?.payload;
                      const detail = p
                        ? `${p.occupiedTables}/${p.totalTables} tables · ${p.dineInOrders} dine-in orders`
                        : '';
                      return [`${Number(value || 0)}% (${detail})`, 'Occupancy Rate'];
                    }}
                    labelFormatter={(label: any, payload: any) => {
                      const p = payload?.[0]?.payload;
                      return p ? `${p.fullRangeLabel}${p.isPeakHour ? ' • PEAK' : ''}` : String(label);
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E5D5B5',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="occupancyRatePct"
                    name="Occupancy Rate"
                    stroke="#1E3D2F"
                    strokeWidth={2.5}
                    fill="url(#occupancyRateGradient)"
                    dot={(dotProps: any) => {
                      const { cx, cy, payload, index } = dotProps;
                      if (cx == null || cy == null) return <g key={`empty-dot-${index}`} />;
                      if (payload?.isPeakHour) {
                        return (
                          <circle
                            key={`peak-dot-${index}`}
                            cx={cx}
                            cy={cy}
                            r={5}
                            fill="#C8650A"
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                        );
                      }
                      return <g key={`dot-${index}`} />;
                    }}
                    activeDot={{ r: 5, fill: '#C8650A', stroke: '#1E3D2F', strokeWidth: 1.5 }}
                  />
                </AreaChart>
              ) : (
                <BarChart data={series} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" vertical={false} />
                  <XAxis
                    dataKey="hourLabel"
                    interval={3}
                    tick={{ fontSize: 10, fill: '#57534E' }}
                    stroke="#D6D3D1"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#57534E' }}
                    stroke="#D6D3D1"
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(value: any, _name: any, props: any) => {
                      const p = props?.payload;
                      const detail = p
                        ? `${p.occupiedTables}/${p.totalTables} tables · ${p.dineInOrders} dine-in orders`
                        : '';
                      return [`${Number(value || 0)}% (${detail})`, 'Occupancy Rate'];
                    }}
                    labelFormatter={(label: any, payload: any) => {
                      const p = payload?.[0]?.payload;
                      return p ? `${p.fullRangeLabel}${p.isPeakHour ? ' • PEAK' : ''}` : String(label);
                    }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '12px',
                      border: '1px solid #E5D5B5',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="occupancyRatePct" name="Occupancy Rate" radius={[4, 4, 0, 0]}>
                    {series.map((entry, idx) => (
                      <Cell
                        key={`bar-cell-${idx}`}
                        fill={
                          entry.isPeakHour
                            ? '#C8650A'
                            : entry.isCurrentHour
                            ? '#0D9488'
                            : '#1E3D2F'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Total Sales Revenue Trend LineChart */}
        <div
          data-testid="sales-revenue-7d-chart-card"
          className="lg:col-span-6 bg-[#FAF7F2]/60 rounded-2xl border border-gold/20 p-3 sm:p-4 space-y-2"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-dm font-bold text-charcoal">
              {timeRange === 'today'
                ? 'Total Sales Revenue Trend (Today Hourly)'
                : timeRange === 'month'
                ? 'Total Sales Revenue Trend (This Month)'
                : 'Total Sales Revenue Trend (Last 7 Days)'}
            </span>
            <span className="text-[10px] font-mono text-muted tabular-nums">
              {salesTrendSummary.total7DayOrders} Orders
            </span>
          </div>

          <div className={compact ? 'w-full h-52' : 'w-full h-60'}>
            <ResponsiveContainer width="100%" height={compact ? 196 : 228}>
              <LineChart data={salesTrendSeries} margin={{ top: 10, right: 14, left: 0, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                <XAxis
                  dataKey="shortDateLabel"
                  tick={{ fontSize: 10, fill: '#57534E' }}
                  stroke="#D6D3D1"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#57534E' }}
                  stroke="#D6D3D1"
                  tickFormatter={(v) => `${currencySymbol}${v}`}
                />
                <Tooltip
                  formatter={(value: any, _name: any, props: any) => {
                    const p = props?.payload;
                    const ordersMeta = p
                      ? ` · ${p.ordersCount} orders (Avg ${currencySymbol}${p.avgOrderValue})`
                      : '';
                    return [
                      `${currencySymbol}${Number(value || 0).toLocaleString('en-IN')}${ordersMeta}`,
                      'Sales Revenue'
                    ];
                  }}
                  labelFormatter={(label: any, payload: any) => {
                    const p = payload?.[0]?.payload;
                    return p ? `${p.dayLabel}${p.isBestDay ? ' • TOP DAY' : ''}` : String(label);
                  }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E5D5B5',
                    fontSize: '12px'
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Total Sales Revenue"
                  stroke="#C8650A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#1E3D2F', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#C8650A', stroke: '#1E3D2F', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable Peak Seating & Revenue Insight Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-dm bg-parchment-light/80 border border-gold/25 rounded-xl px-4 py-2.5 text-charcoal/90">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-saffron shrink-0" />
          <span>
            {summary.hasPeakData ? (
              <>
                <strong>Peak Seating Insight:</strong> Highest floor load hit{' '}
                <strong>{summary.peakRatePct}%</strong> during{' '}
                <strong>{summary.peakFullRange}</strong> ({summary.peakOccupiedTables}/
                {summary.activeCapacity} tables occupied). Rush window:{' '}
                <strong>{summary.peakWindowLabel}</strong>.
              </>
            ) : (
              <>
                <strong>Live Monitoring Ready:</strong> 24-hour occupancy rates &amp; 7-day sales revenue update automatically as guests dine and place orders.
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-muted shrink-0">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#C8650A]" /> Revenue / Peak
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#1E3D2F]" /> Occupancy
          </span>
        </div>
      </div>
    </section>
  );
};
