import type { DispatchOrder } from '../context/MenuContext';
import type { FloorSection } from '../data/tenantPresets';
import type { TableOccupancyRecord } from '../services/firebaseSyncService';
import { isTableOccupancyBlocked } from '../services/firebaseSyncService';
import { escapeCsvCell } from './orderCsvExport';

export interface Occupancy24hBucket {
  hourIndex: number;
  hour24: number;
  hourLabel: string;
  fullRangeLabel: string;
  timestampIso: string;
  occupiedTables: number;
  totalTables: number;
  occupancyRatePct: number;
  dineInOrders: number;
  isPeakHour: boolean;
  isCurrentHour: boolean;
}

export interface Occupancy24hSummary {
  peakHourLabel: string;
  peakFullRange: string;
  peakRatePct: number;
  peakOccupiedTables: number;
  averageRatePct: number;
  currentRatePct: number;
  currentOccupiedTables: number;
  activeCapacity: number;
  totalTables: number;
  peakWindowLabel: string;
  total24hDineInSessions: number;
  hasPeakData: boolean;
}

export interface Sales7DayBucket {
  dayIndex: number;
  dateKey: string;
  dayLabel: string;
  shortDateLabel: string;
  revenue: number;
  ordersCount: number;
  dineInOrders: number;
  avgOrderValue: number;
  isBestDay: boolean;
  isToday: boolean;
}

export interface Sales7DaySummary {
  total7DayRevenue: number;
  total7DayOrders: number;
  avgDailyRevenue: number;
  bestDayLabel: string;
  bestDayRevenue: number;
  hasSalesData: boolean;
}

function toLocalDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatHourShort(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  if (normalized === 0) return '12 AM';
  if (normalized === 12) return '12 PM';
  return normalized > 12 ? `${normalized - 12} PM` : `${normalized} AM`;
}

function formatHourRange(hour24: number): string {
  return `${formatHourShort(hour24)} – ${formatHourShort(hour24 + 1)}`;
}

function getFloorTableCount(floors?: FloorSection[], records?: TableOccupancyRecord[]): number {
  const seen = new Set<string>();
  if (Array.isArray(floors)) {
    floors.forEach((fl) => {
      (fl.tables || []).forEach((t) => {
        const clean = String(t || '').trim().toLowerCase();
        if (clean) seen.add(clean);
      });
    });
  }
  if (Array.isArray(records)) {
    records.forEach((rec) => {
      const clean = String(rec.tableNumber || '').trim().toLowerCase();
      if (clean) seen.add(clean);
    });
  }
  return Math.max(seen.size, 10);
}

export interface Build24HourOccupancyInput {
  orders?: DispatchOrder[];
  occupancyRecords?: TableOccupancyRecord[];
  floors?: FloorSection[];
  referenceNow?: Date | number | string;
}

export function build24HourOccupancySeries({
  orders = [],
  occupancyRecords = [],
  floors = [],
  referenceNow
}: Build24HourOccupancyInput): {
  series: Occupancy24hBucket[];
  summary: Occupancy24hSummary;
} {
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  // Align to the start of the current hour so all 24 buckets represent discrete 1-hour windows ending with current hour
  const currentHourStart = new Date(safeNow);
  currentHourStart.setMinutes(0, 0, 0);
  const currentHourStartMs = currentHourStart.getTime();
  const windowStartMs = currentHourStartMs - 23 * 3600 * 1000;
  const windowEndMs = currentHourStartMs + 3600 * 1000;

  const totalConfiguredTables = getFloorTableCount(floors, occupancyRecords);
  const blockedTableKeys = new Set<string>();
  const currentlyOccupiedKeys = new Set<string>();

  (occupancyRecords || []).forEach((rec) => {
    const key = String(rec.tableNumber || '').trim().toLowerCase();
    if (!key) return;
    if (isTableOccupancyBlocked(rec)) {
      blockedTableKeys.add(key);
    } else if (rec.status === 'seated' || rec.status === 'awaiting_bill') {
      currentlyOccupiedKeys.add(key);
    }
  });

  const activeCapacity = Math.max(1, totalConfiguredTables - blockedTableKeys.size);

  const buckets: Occupancy24hBucket[] = Array.from({ length: 24 }, (_, idx) => {
    const bucketStart = new Date(windowStartMs + idx * 3600 * 1000);
    const h24 = bucketStart.getHours();
    return {
      hourIndex: idx,
      hour24: h24,
      hourLabel: formatHourShort(h24),
      fullRangeLabel: formatHourRange(h24),
      timestampIso: bucketStart.toISOString(),
      occupiedTables: 0,
      totalTables: activeCapacity,
      occupancyRatePct: 0,
      dineInOrders: 0,
      isPeakHour: false,
      isCurrentHour: idx === 23
    };
  });

  const tablesPerBucket: Array<Set<string>> = Array.from({ length: 24 }, () => new Set<string>());
  const ordersPerBucket: number[] = Array.from({ length: 24 }, () => 0);

  // 1. Project dine-in orders over the 24h timeline
  let total24hDineInSessions = 0;
  (orders || []).forEach((ord) => {
    if (!ord || ord.status === 'cancelled') return;
    const isDineIn =
      ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber));
    if (!isDineIn) return;

    const rawCreated = ord.createdAt;
    if (!rawCreated) return;
    const createdMs = new Date(rawCreated).getTime();
    if (Number.isNaN(createdMs) || createdMs < windowStartMs - 3600 * 1000 || createdMs >= windowEndMs) {
      return;
    }

    const tableKey = String(ord.tableNumber || ord.id || '').trim().toLowerCase();
    if (!tableKey) return;

    total24hDineInSessions += 1;

    // Approximate dining turn span: from createdAt up to updatedAt (when delivered/completed) or +55 mins average dining stay
    const isFinished = ord.status === 'delivered';
    const rawEndMs = isFinished && ord.updatedAt ? new Date(ord.updatedAt).getTime() : NaN;
    const endMs =
      !Number.isNaN(rawEndMs) && rawEndMs > createdMs
        ? Math.min(rawEndMs, createdMs + 2 * 3600 * 1000)
        : Math.min(windowEndMs - 1, createdMs + 55 * 60 * 1000);

    for (let i = 0; i < 24; i++) {
      const bStart = windowStartMs + i * 3600 * 1000;
      const bEnd = bStart + 3600 * 1000;
      if (createdMs < bEnd && endMs >= bStart) {
        tablesPerBucket[i].add(tableKey);
        if (createdMs >= bStart && createdMs < bEnd) {
          ordersPerBucket[i] += 1;
        }
      }
    }
  });

  // 2. Project live currently seated / awaiting_bill records onto the timeline (especially current hour)
  (occupancyRecords || []).forEach((rec) => {
    if (isTableOccupancyBlocked(rec)) return;
    if (rec.status !== 'seated' && rec.status !== 'awaiting_bill') return;

    const key = String(rec.tableNumber || rec.id || '').trim().toLowerCase();
    if (!key) return;

    const startIso = rec.seatedAt || rec.billRequestedAt || rec.updatedAt;
    const startMs = startIso ? new Date(startIso).getTime() : currentHourStartMs;
    const safeStartMs = Number.isNaN(startMs)
      ? currentHourStartMs
      : Math.max(windowStartMs, Math.min(currentHourStartMs, startMs));

    for (let i = 0; i < 24; i++) {
      const bStart = windowStartMs + i * 3600 * 1000;
      const bEnd = bStart + 3600 * 1000;
      if (safeStartMs < bEnd && i <= 23) {
        tablesPerBucket[i].add(key);
      }
    }
  });

  // Populate percentages
  let maxRate = 0;
  let maxIdx = 23;
  buckets.forEach((b, idx) => {
    const occupied = Math.min(activeCapacity, tablesPerBucket[idx].size);
    const pct = activeCapacity > 0 ? Math.min(100, Math.round((occupied / activeCapacity) * 100)) : 0;
    b.occupiedTables = occupied;
    b.occupancyRatePct = pct;
    b.dineInOrders = ordersPerBucket[idx];
    if (pct > maxRate) {
      maxRate = pct;
      maxIdx = idx;
    }
  });

  if (maxRate > 0) {
    buckets.forEach((b) => {
      if (b.occupancyRatePct === maxRate) {
        b.isPeakHour = true;
      }
    });
  }

  const averageRatePct = Math.round(
    buckets.reduce((sum, b) => sum + b.occupancyRatePct, 0) / buckets.length
  );

  const currentBucket = buckets[buckets.length - 1];
  const liveCurrentOccupied = Math.max(currentBucket.occupiedTables, currentlyOccupiedKeys.size);
  const currentRatePct =
    activeCapacity > 0
      ? Math.min(100, Math.round((liveCurrentOccupied / activeCapacity) * 100))
      : 0;

  // Determine contiguous peak window around maxIdx (>= 75% of maxRate)
  let peakWindowLabel = 'No rush spike recorded yet';
  if (maxRate > 0) {
    const threshold = Math.max(1, Math.round(maxRate * 0.75));
    let startIdx = maxIdx;
    let endIdx = maxIdx;
    while (startIdx > 0 && buckets[startIdx - 1].occupancyRatePct >= threshold) {
      startIdx -= 1;
    }
    while (endIdx < 23 && buckets[endIdx + 1].occupancyRatePct >= threshold) {
      endIdx += 1;
    }
    peakWindowLabel = `${formatHourShort(buckets[startIdx].hour24)} – ${formatHourShort(
      buckets[endIdx].hour24 + 1
    )}`;
  }

  const peakBucket = buckets[maxIdx];

  return {
    series: buckets,
    summary: {
      peakHourLabel: maxRate > 0 ? peakBucket.hourLabel : 'No peak yet',
      peakFullRange: maxRate > 0 ? peakBucket.fullRangeLabel : 'Awaiting dine-in sessions',
      peakRatePct: maxRate,
      peakOccupiedTables: maxRate > 0 ? peakBucket.occupiedTables : 0,
      averageRatePct,
      currentRatePct,
      currentOccupiedTables: liveCurrentOccupied,
      activeCapacity,
      totalTables: totalConfiguredTables,
      peakWindowLabel,
      total24hDineInSessions,
      hasPeakData: maxRate > 0
    }
  };
}

export interface Build7DaySalesRevenueInput {
  orders?: DispatchOrder[];
  referenceNow?: Date | number | string;
}

/**
 * Aggregates all non-cancelled order revenue across a continuous 7-day rolling window ending today.
 */
export function build7DaySalesRevenueSeries({
  orders = [],
  referenceNow
}: Build7DaySalesRevenueInput): {
  series: Sales7DayBucket[];
  summary: Sales7DaySummary;
} {
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  const anchorMidnight = new Date(safeNow);
  anchorMidnight.setHours(0, 0, 0, 0);

  const dayBuckets: Sales7DayBucket[] = [];
  const bucketMap = new Map<string, Sales7DayBucket>();

  for (let i = 6; i >= 0; i--) {
    const dayDate = new Date(anchorMidnight);
    dayDate.setDate(anchorMidnight.getDate() - i);
    const dateKey = toLocalDateKey(dayDate);
    const shortDateLabel = dayDate.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric'
    });
    const isToday = i === 0;
    const bucket: Sales7DayBucket = {
      dayIndex: 6 - i,
      dateKey,
      dayLabel: isToday ? `${shortDateLabel} (Today)` : shortDateLabel,
      shortDateLabel,
      revenue: 0,
      ordersCount: 0,
      dineInOrders: 0,
      avgOrderValue: 0,
      isBestDay: false,
      isToday
    };
    dayBuckets.push(bucket);
    bucketMap.set(dateKey, bucket);
  }

  (orders || []).forEach((ord) => {
    if (!ord || ord.status === 'cancelled') return;
    if (!ord.createdAt) return;
    const parsed = new Date(ord.createdAt);
    if (Number.isNaN(parsed.getTime())) return;

    const dateKey = toLocalDateKey(parsed);
    const targetBucket = bucketMap.get(dateKey);
    if (!targetBucket) return;

    const amount = Math.max(0, Number(ord.totalAmount) || 0);
    targetBucket.revenue = Math.round((targetBucket.revenue + amount) * 100) / 100;
    targetBucket.ordersCount += 1;
    if (ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber))) {
      targetBucket.dineInOrders += 1;
    }
  });

  let bestRevenue = 0;
  let bestDayLabel = 'No sales yet';
  let total7DayRevenue = 0;
  let total7DayOrders = 0;

  dayBuckets.forEach((b) => {
    b.avgOrderValue = b.ordersCount > 0 ? Math.round(b.revenue / b.ordersCount) : 0;
    total7DayRevenue += b.revenue;
    total7DayOrders += b.ordersCount;
    if (b.revenue > bestRevenue) {
      bestRevenue = b.revenue;
      bestDayLabel = b.shortDateLabel;
    }
  });

  if (bestRevenue > 0) {
    dayBuckets.forEach((b) => {
      if (b.revenue === bestRevenue) {
        b.isBestDay = true;
      }
    });
  }

  total7DayRevenue = Math.round(total7DayRevenue * 100) / 100;
  const avgDailyRevenue = Math.round((total7DayRevenue / 7) * 100) / 100;

  return {
    series: dayBuckets,
    summary: {
      total7DayRevenue,
      total7DayOrders,
      avgDailyRevenue,
      bestDayLabel,
      bestDayRevenue: bestRevenue,
      hasSalesData: total7DayRevenue > 0
    }
  };
}

export const OCCUPANCY_REVENUE_CSV_HEADERS = [
  'Section',
  'Restaurant',
  'Period Label',
  'Timestamp / Date Key',
  'Occupancy Rate (%)',
  'Occupied Tables',
  'Active Table Capacity',
  'Sales Revenue',
  'Currency',
  'Orders Count',
  'Avg Order Value',
  'Peak / Best Flag'
] as const;

export interface BuildOccupancyAndRevenueCsvInput {
  occupancySeries: Occupancy24hBucket[];
  salesSeries: Sales7DayBucket[];
  currencyCode?: string;
  restaurantName?: string;
  filenamePrefix?: string;
}

/**
 * Formats both the 24-hour table occupancy hourly metrics and the 7-day sales revenue trend
 * into a single UTF-8 BOM CSV spreadsheet safe against formula injection.
 */
export function buildOccupancyAndRevenueCsv({
  occupancySeries,
  salesSeries,
  currencyCode = 'INR',
  restaurantName = 'Sri Harivansh Kitchens'
}: BuildOccupancyAndRevenueCsvInput): string {
  const rows: Array<Array<string | number>> = [];

  (occupancySeries || []).forEach((b) => {
    rows.push([
      '24h Table Occupancy',
      restaurantName,
      b.fullRangeLabel,
      b.timestampIso,
      b.occupancyRatePct,
      b.occupiedTables,
      b.totalTables,
      '',
      currencyCode,
      b.dineInOrders,
      '',
      b.isPeakHour ? 'Peak Seating Hour' : b.isCurrentHour ? 'Current Hour' : 'Standard'
    ]);
  });

  (salesSeries || []).forEach((s) => {
    rows.push([
      '7-Day Sales Revenue',
      restaurantName,
      s.dayLabel,
      s.dateKey,
      '',
      '',
      '',
      s.revenue.toFixed(2),
      currencyCode,
      s.ordersCount,
      s.avgOrderValue.toFixed(2),
      s.isBestDay ? 'Top Revenue Day' : s.isToday ? 'Today' : 'Standard'
    ]);
  });

  const csvLines = [
    OCCUPANCY_REVENUE_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.map((cell) => escapeCsvCell(cell)).join(','))
  ];

  return `\uFEFF${csvLines.join('\r\n')}`;
}

export function downloadOccupancyAndRevenueCsv(
  input: BuildOccupancyAndRevenueCsvInput
): { filename: string; rowCount: number; csvContent: string } {
  const csvContent = buildOccupancyAndRevenueCsv(input);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const rawPrefix = input.filenamePrefix || 'table_occupancy_and_revenue';
  const safePrefix = rawPrefix.replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `${safePrefix}_${dateStamp}.csv`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return {
    filename,
    rowCount: (input.occupancySeries?.length || 0) + (input.salesSeries?.length || 0),
    csvContent
  };
}

export type HeatmapIntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface PeakOrderingHeatmapCell {
  dateKey: string;
  dayLabel: string;
  shortDayLabel: string;
  hour24: number;
  hourLabel: string;
  compactHourLabel: string;
  hourRangeLabel: string;
  ordersCount: number;
  revenue: number;
  dineInOrders: number;
  intensityByOrders: HeatmapIntensityLevel;
  intensityByRevenue: HeatmapIntensityLevel;
  isPeakOrdersSlot: boolean;
  isPeakRevenueSlot: boolean;
}

export interface PeakOrderingHeatmapRow {
  dayIndex: number;
  dateKey: string;
  dayName: string;
  shortDateLabel: string;
  dayLabel: string;
  isToday: boolean;
  totalOrders: number;
  totalRevenue: number;
  cells: PeakOrderingHeatmapCell[];
}

export interface PeakOrderingHourlyTotal {
  hour24: number;
  hourLabel: string;
  compactHourLabel: string;
  hourRangeLabel: string;
  ordersCount: number;
  revenue: number;
  isBusiestHourByOrders: boolean;
  isBusiestHourByRevenue: boolean;
}

export interface PeakOrderingHeatmapSummary {
  total7DayOrders: number;
  total7DayRevenue: number;
  maxCellOrders: number;
  maxCellRevenue: number;
  peakSlotDateKey: string;
  peakSlotDayLabel: string;
  peakSlotHour24: number;
  peakSlotHourRange: string;
  peakSlotOrders: number;
  peakSlotRevenue: number;
  busiestHour24: number;
  busiestHourLabel: string;
  busiestHourRangeLabel: string;
  busiestHourOrders: number;
  busiestHourRevenue: number;
  busiestDayLabel: string;
  busiestDayOrders: number;
  busiestDayRevenue: number;
  hasOrderData: boolean;
}

export interface PeakOrderingHeatmapResult {
  rows: PeakOrderingHeatmapRow[];
  hourlyTotals: PeakOrderingHourlyTotal[];
  summary: PeakOrderingHeatmapSummary;
}

function formatCompactHour24(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  if (normalized === 0) return '12a';
  if (normalized === 12) return '12p';
  return normalized > 12 ? `${normalized - 12}p` : `${normalized}a`;
}

function computeHeatmapIntensity(value: number, maxValue: number): HeatmapIntensityLevel {
  if (value <= 0 || maxValue <= 0) return 0;
  const ratio = value / maxValue;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

export type AnalyticsTimeRange = 'today' | 'week' | 'month';

export interface Build7DayOrderingHeatmapInput {
  orders?: DispatchOrder[];
  referenceNow?: Date | number | string;
  timeRange?: AnalyticsTimeRange;
}

/**
 * Checks whether an ISO/date timestamp falls inside Today, This Week (rolling 7 days),
 * or This Month (current calendar month month-to-date through end of today).
 */
export function isOrderInTimeRange(
  createdAt: string | undefined | null,
  timeRange: AnalyticsTimeRange,
  referenceNow?: Date | number | string
): boolean {
  if (!createdAt) return false;
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return false;

  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  const endOfToday = new Date(safeNow);
  endOfToday.setHours(23, 59, 59, 999);
  if (parsed.getTime() > endOfToday.getTime()) return false;

  if (timeRange === 'today') {
    return toLocalDateKey(parsed) === toLocalDateKey(safeNow);
  }

  if (timeRange === 'week') {
    const startOfWeek = new Date(safeNow);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    return parsed.getTime() >= startOfWeek.getTime();
  }

  // 'month': current calendar month month-to-date
  const startOfMonth = new Date(safeNow.getFullYear(), safeNow.getMonth(), 1, 0, 0, 0, 0);
  return parsed.getTime() >= startOfMonth.getTime();
}

export function getTimeRangeDaysCount(
  timeRange: AnalyticsTimeRange,
  referenceNow?: Date | number | string
): number {
  if (timeRange === 'today') return 1;
  if (timeRange === 'week') return 7;
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;
  return Math.max(1, safeNow.getDate());
}

/**
 * Aggregates all non-cancelled order timestamps over Today (1 day), This Week (7 days),
 * or This Month (month-to-date) into a day x 24-hour heat map matrix.
 */
export function build7DayOrderingHeatmap({
  orders = [],
  referenceNow,
  timeRange = 'week'
}: Build7DayOrderingHeatmapInput): PeakOrderingHeatmapResult {
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  const anchorMidnight = new Date(safeNow);
  anchorMidnight.setHours(0, 0, 0, 0);

  const daysCount = getTimeRangeDaysCount(timeRange, safeNow);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const rows: PeakOrderingHeatmapRow[] = [];
  const rowMap = new Map<string, PeakOrderingHeatmapRow>();

  for (let i = daysCount - 1; i >= 0; i--) {
    const dayDate = new Date(anchorMidnight);
    dayDate.setDate(anchorMidnight.getDate() - i);
    const dateKey = toLocalDateKey(dayDate);
    const dayName = dayNames[dayDate.getDay()];
    const shortDateLabel = dayDate.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric'
    });
    const isToday = i === 0;
    const dayLabel = isToday ? `${dayName}, ${shortDateLabel} (Today)` : `${dayName}, ${shortDateLabel}`;
    const shortDayLabel = isToday ? 'Today' : `${dayName} ${dayDate.getDate()}`;

    const cells: PeakOrderingHeatmapCell[] = Array.from({ length: 24 }, (_, hour24) => ({
      dateKey,
      dayLabel,
      shortDayLabel,
      hour24,
      hourLabel: formatHourShort(hour24),
      compactHourLabel: formatCompactHour24(hour24),
      hourRangeLabel: formatHourRange(hour24),
      ordersCount: 0,
      revenue: 0,
      dineInOrders: 0,
      intensityByOrders: 0,
      intensityByRevenue: 0,
      isPeakOrdersSlot: false,
      isPeakRevenueSlot: false
    }));

    const row: PeakOrderingHeatmapRow = {
      dayIndex: daysCount - 1 - i,
      dateKey,
      dayName,
      shortDateLabel,
      dayLabel,
      isToday,
      totalOrders: 0,
      totalRevenue: 0,
      cells
    };

    rows.push(row);
    rowMap.set(dateKey, row);
  }

  const hourlyTotals: PeakOrderingHourlyTotal[] = Array.from({ length: 24 }, (_, hour24) => ({
    hour24,
    hourLabel: formatHourShort(hour24),
    compactHourLabel: formatCompactHour24(hour24),
    hourRangeLabel: formatHourRange(hour24),
    ordersCount: 0,
    revenue: 0,
    isBusiestHourByOrders: false,
    isBusiestHourByRevenue: false
  }));

  (orders || []).forEach((ord) => {
    if (!ord || ord.status === 'cancelled' || !ord.createdAt) return;
    const parsed = new Date(ord.createdAt);
    if (Number.isNaN(parsed.getTime())) return;

    const dateKey = toLocalDateKey(parsed);
    const targetRow = rowMap.get(dateKey);
    if (!targetRow) return;

    const hour24 = parsed.getHours();
    const targetCell = targetRow.cells[hour24];
    if (!targetCell) return;

    const amount = Math.max(0, Number(ord.totalAmount) || 0);
    targetCell.ordersCount += 1;
    targetCell.revenue = Math.round((targetCell.revenue + amount) * 100) / 100;
    if (ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber))) {
      targetCell.dineInOrders += 1;
    }

    targetRow.totalOrders += 1;
    targetRow.totalRevenue = Math.round((targetRow.totalRevenue + amount) * 100) / 100;

    hourlyTotals[hour24].ordersCount += 1;
    hourlyTotals[hour24].revenue = Math.round((hourlyTotals[hour24].revenue + amount) * 100) / 100;
  });

  let maxCellOrders = 0;
  let maxCellRevenue = 0;
  let total7DayOrders = 0;
  let total7DayRevenue = 0;

  let peakOrderSlot: PeakOrderingHeatmapCell | null = null;
  let peakRevenueSlot: PeakOrderingHeatmapCell | null = null;
  let busiestRow: PeakOrderingHeatmapRow | null = null;

  rows.forEach((row) => {
    total7DayOrders += row.totalOrders;
    total7DayRevenue = Math.round((total7DayRevenue + row.totalRevenue) * 100) / 100;

    if (
      row.totalOrders > 0 &&
      (!busiestRow ||
        row.totalOrders > busiestRow.totalOrders ||
        (row.totalOrders === busiestRow.totalOrders && row.totalRevenue > busiestRow.totalRevenue))
    ) {
      busiestRow = row;
    }

    row.cells.forEach((cell) => {
      if (
        cell.ordersCount > maxCellOrders ||
        (cell.ordersCount > 0 &&
          cell.ordersCount === maxCellOrders &&
          peakOrderSlot &&
          cell.revenue > peakOrderSlot.revenue)
      ) {
        maxCellOrders = cell.ordersCount;
        peakOrderSlot = cell;
      }

      if (
        cell.revenue > maxCellRevenue ||
        (cell.revenue > 0 &&
          cell.revenue === maxCellRevenue &&
          peakRevenueSlot &&
          cell.ordersCount > peakRevenueSlot.ordersCount)
      ) {
        maxCellRevenue = cell.revenue;
        peakRevenueSlot = cell;
      }
    });
  });

  rows.forEach((row) => {
    row.cells.forEach((cell) => {
      cell.intensityByOrders = computeHeatmapIntensity(cell.ordersCount, maxCellOrders);
      cell.intensityByRevenue = computeHeatmapIntensity(cell.revenue, maxCellRevenue);
      if (maxCellOrders > 0 && cell.ordersCount === maxCellOrders) {
        cell.isPeakOrdersSlot = true;
      }
      if (maxCellRevenue > 0 && cell.revenue === maxCellRevenue) {
        cell.isPeakRevenueSlot = true;
      }
    });
  });

  let maxHourOrders = 0;
  let maxHourRevenue = 0;
  let busiestHourByOrders: PeakOrderingHourlyTotal | null = null;

  hourlyTotals.forEach((h) => {
    if (
      h.ordersCount > maxHourOrders ||
      (h.ordersCount > 0 &&
        h.ordersCount === maxHourOrders &&
        busiestHourByOrders &&
        h.revenue > busiestHourByOrders.revenue)
    ) {
      maxHourOrders = h.ordersCount;
      busiestHourByOrders = h;
    }
    if (h.revenue > maxHourRevenue) {
      maxHourRevenue = h.revenue;
    }
  });

  if (maxHourOrders > 0) {
    hourlyTotals.forEach((h) => {
      if (h.ordersCount === maxHourOrders) h.isBusiestHourByOrders = true;
    });
  }
  if (maxHourRevenue > 0) {
    hourlyTotals.forEach((h) => {
      if (h.revenue === maxHourRevenue) h.isBusiestHourByRevenue = true;
    });
  }

  const hasOrderData = total7DayOrders > 0;
  const resolvedPeakOrderCell = peakOrderSlot as PeakOrderingHeatmapCell | null;
  const resolvedBusiestHour = busiestHourByOrders as PeakOrderingHourlyTotal | null;
  const resolvedBusiestRow = busiestRow as PeakOrderingHeatmapRow | null;

  return {
    rows,
    hourlyTotals,
    summary: {
      total7DayOrders,
      total7DayRevenue,
      maxCellOrders,
      maxCellRevenue,
      peakSlotDateKey: resolvedPeakOrderCell?.dateKey ?? rows[rows.length - 1]?.dateKey ?? '',
      peakSlotDayLabel: resolvedPeakOrderCell?.dayLabel ?? 'No peak recorded yet',
      peakSlotHour24: resolvedPeakOrderCell?.hour24 ?? 19,
      peakSlotHourRange: resolvedPeakOrderCell?.hourRangeLabel ?? 'Awaiting orders',
      peakSlotOrders: resolvedPeakOrderCell?.ordersCount ?? 0,
      peakSlotRevenue: resolvedPeakOrderCell?.revenue ?? 0,
      busiestHour24: resolvedBusiestHour?.hour24 ?? 19,
      busiestHourLabel: resolvedBusiestHour ? resolvedBusiestHour.hourLabel : 'No rush yet',
      busiestHourRangeLabel: resolvedBusiestHour
        ? resolvedBusiestHour.hourRangeLabel
        : 'Awaiting orders',
      busiestHourOrders: resolvedBusiestHour?.ordersCount ?? 0,
      busiestHourRevenue: resolvedBusiestHour?.revenue ?? 0,
      busiestDayLabel: resolvedBusiestRow ? resolvedBusiestRow.dayLabel : 'No sales day yet',
      busiestDayOrders: resolvedBusiestRow?.totalOrders ?? 0,
      busiestDayRevenue: resolvedBusiestRow?.totalRevenue ?? 0,
      hasOrderData
    }
  };
}

/**
 * Builds sales revenue trend buckets dynamically for 'today' (24 hourly slots),
 * 'week' (trailing 7 calendar days), or 'month' (month-to-date daily buckets).
 */
export function buildSalesTrendByRange({
  orders = [],
  timeRange = 'week',
  referenceNow
}: {
  orders?: DispatchOrder[];
  timeRange?: AnalyticsTimeRange;
  referenceNow?: Date | number | string;
}): {
  series: Sales7DayBucket[];
  summary: Sales7DaySummary;
} {
  if (timeRange === 'week') {
    return build7DaySalesRevenueSeries({ orders, referenceNow });
  }

  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  if (timeRange === 'today') {
    const todayKey = toLocalDateKey(safeNow);
    const currentHour = safeNow.getHours();
    const hourBuckets: Sales7DayBucket[] = Array.from({ length: 24 }, (_, h24) => {
      const label = formatHourShort(h24);
      const isNowHour = h24 === currentHour;
      return {
        dayIndex: h24,
        dateKey: `${todayKey}-${String(h24).padStart(2, '0')}`,
        dayLabel: formatHourRange(h24),
        shortDateLabel: label,
        revenue: 0,
        ordersCount: 0,
        dineInOrders: 0,
        avgOrderValue: 0,
        isBestDay: false,
        isToday: isNowHour
      };
    });

    (orders || []).forEach((ord) => {
      if (!ord || ord.status === 'cancelled' || !ord.createdAt) return;
      const parsed = new Date(ord.createdAt);
      if (Number.isNaN(parsed.getTime())) return;
      if (toLocalDateKey(parsed) !== todayKey) return;

      const target = hourBuckets[parsed.getHours()];
      if (!target) return;
      const amount = Math.max(0, Number(ord.totalAmount) || 0);
      target.revenue = Math.round((target.revenue + amount) * 100) / 100;
      target.ordersCount += 1;
      if (ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber))) {
        target.dineInOrders += 1;
      }
    });

    let bestRevenue = 0;
    let bestDayLabel = 'No sales yet';
    let totalRevenue = 0;
    let totalOrders = 0;

    hourBuckets.forEach((b) => {
      b.avgOrderValue = b.ordersCount > 0 ? Math.round(b.revenue / b.ordersCount) : 0;
      totalRevenue += b.revenue;
      totalOrders += b.ordersCount;
      if (b.revenue > bestRevenue) {
        bestRevenue = b.revenue;
        bestDayLabel = b.shortDateLabel;
      }
    });

    if (bestRevenue > 0) {
      hourBuckets.forEach((b) => {
        if (b.revenue === bestRevenue) b.isBestDay = true;
      });
    }

    totalRevenue = Math.round(totalRevenue * 100) / 100;
    const elapsedHours = Math.max(1, currentHour + 1);

    return {
      series: hourBuckets,
      summary: {
        total7DayRevenue: totalRevenue,
        total7DayOrders: totalOrders,
        avgDailyRevenue: Math.round((totalRevenue / elapsedHours) * 100) / 100,
        bestDayLabel,
        bestDayRevenue: bestRevenue,
        hasSalesData: totalRevenue > 0
      }
    };
  }

  // 'month': month-to-date daily buckets from day 1 through today
  const anchorMidnight = new Date(safeNow);
  anchorMidnight.setHours(0, 0, 0, 0);
  const daysInMonthSoFar = Math.max(1, anchorMidnight.getDate());

  const dayBuckets: Sales7DayBucket[] = [];
  const bucketMap = new Map<string, Sales7DayBucket>();

  for (let i = daysInMonthSoFar - 1; i >= 0; i--) {
    const dayDate = new Date(anchorMidnight);
    dayDate.setDate(anchorMidnight.getDate() - i);
    const dateKey = toLocalDateKey(dayDate);
    const shortDateLabel = dayDate.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric'
    });
    const isToday = i === 0;
    const bucket: Sales7DayBucket = {
      dayIndex: daysInMonthSoFar - 1 - i,
      dateKey,
      dayLabel: isToday ? `${shortDateLabel} (Today)` : shortDateLabel,
      shortDateLabel,
      revenue: 0,
      ordersCount: 0,
      dineInOrders: 0,
      avgOrderValue: 0,
      isBestDay: false,
      isToday
    };
    dayBuckets.push(bucket);
    bucketMap.set(dateKey, bucket);
  }

  (orders || []).forEach((ord) => {
    if (!ord || ord.status === 'cancelled' || !ord.createdAt) return;
    const parsed = new Date(ord.createdAt);
    if (Number.isNaN(parsed.getTime())) return;

    const target = bucketMap.get(toLocalDateKey(parsed));
    if (!target) return;

    const amount = Math.max(0, Number(ord.totalAmount) || 0);
    target.revenue = Math.round((target.revenue + amount) * 100) / 100;
    target.ordersCount += 1;
    if (ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber))) {
      target.dineInOrders += 1;
    }
  });

  let bestRevenue = 0;
  let bestDayLabel = 'No sales yet';
  let totalRevenue = 0;
  let totalOrders = 0;

  dayBuckets.forEach((b) => {
    b.avgOrderValue = b.ordersCount > 0 ? Math.round(b.revenue / b.ordersCount) : 0;
    totalRevenue += b.revenue;
    totalOrders += b.ordersCount;
    if (b.revenue > bestRevenue) {
      bestRevenue = b.revenue;
      bestDayLabel = b.shortDateLabel;
    }
  });

  if (bestRevenue > 0) {
    dayBuckets.forEach((b) => {
      if (b.revenue === bestRevenue) b.isBestDay = true;
    });
  }

  totalRevenue = Math.round(totalRevenue * 100) / 100;

  return {
    series: dayBuckets,
    summary: {
      total7DayRevenue: totalRevenue,
      total7DayOrders: totalOrders,
      avgDailyRevenue: Math.round((totalRevenue / daysInMonthSoFar) * 100) / 100,
      bestDayLabel,
      bestDayRevenue: bestRevenue,
      hasSalesData: totalRevenue > 0
    }
  };
}

/**
 * Builds table occupancy visualization buckets dynamically for 'today', 'week' (default 24h view),
 * or 'month' (daily utilization peak over current calendar month).
 */
export function buildOccupancySeriesByRange({
  orders = [],
  occupancyRecords = [],
  floors = [],
  timeRange = 'week',
  referenceNow
}: Build24HourOccupancyInput & { timeRange?: AnalyticsTimeRange }): {
  series: Occupancy24hBucket[];
  summary: Occupancy24hSummary;
} {
  if (timeRange === 'week') {
    return build24HourOccupancySeries({ orders, occupancyRecords, floors, referenceNow });
  }

  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;

  const totalConfiguredTables = getFloorTableCount(floors, occupancyRecords);
  const blockedTableKeys = new Set<string>();
  const currentlyOccupiedKeys = new Set<string>();

  (occupancyRecords || []).forEach((rec) => {
    const key = String(rec.tableNumber || '').trim().toLowerCase();
    if (!key) return;
    if (isTableOccupancyBlocked(rec)) {
      blockedTableKeys.add(key);
    } else if (rec.status === 'seated' || rec.status === 'awaiting_bill') {
      currentlyOccupiedKeys.add(key);
    }
  });

  const activeCapacity = Math.max(1, totalConfiguredTables - blockedTableKeys.size);

  if (timeRange === 'today') {
    const todayKey = toLocalDateKey(safeNow);
    const todayMidnight = new Date(safeNow);
    todayMidnight.setHours(0, 0, 0, 0);
    const todayStartMs = todayMidnight.getTime();
    const todayEndMs = todayStartMs + 24 * 3600 * 1000;
    const currentHour = safeNow.getHours();

    const buckets: Occupancy24hBucket[] = Array.from({ length: 24 }, (_, h24) => {
      const bStart = new Date(todayStartMs + h24 * 3600 * 1000);
      return {
        hourIndex: h24,
        hour24: h24,
        hourLabel: formatHourShort(h24),
        fullRangeLabel: formatHourRange(h24),
        timestampIso: bStart.toISOString(),
        occupiedTables: 0,
        totalTables: activeCapacity,
        occupancyRatePct: 0,
        dineInOrders: 0,
        isPeakHour: false,
        isCurrentHour: h24 === currentHour
      };
    });

    const tablesPerBucket: Array<Set<string>> = Array.from({ length: 24 }, () => new Set<string>());
    const ordersPerBucket: number[] = Array.from({ length: 24 }, () => 0);
    let totalSessions = 0;

    (orders || []).forEach((ord) => {
      if (!ord || ord.status === 'cancelled' || !ord.createdAt) return;
      const isDineIn =
        ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber));
      if (!isDineIn) return;

      const parsed = new Date(ord.createdAt);
      if (Number.isNaN(parsed.getTime()) || toLocalDateKey(parsed) !== todayKey) return;

      const createdMs = parsed.getTime();
      const tableKey = String(ord.tableNumber || ord.id || '').trim().toLowerCase();
      if (!tableKey) return;

      totalSessions += 1;
      const isFinished = ord.status === 'delivered';
      const rawEndMs = isFinished && ord.updatedAt ? new Date(ord.updatedAt).getTime() : NaN;
      const endMs =
        !Number.isNaN(rawEndMs) && rawEndMs > createdMs
          ? Math.min(rawEndMs, createdMs + 2 * 3600 * 1000)
          : Math.min(todayEndMs - 1, createdMs + 55 * 60 * 1000);

      for (let i = 0; i < 24; i++) {
        const bStart = todayStartMs + i * 3600 * 1000;
        const bEnd = bStart + 3600 * 1000;
        if (createdMs < bEnd && endMs >= bStart) {
          tablesPerBucket[i].add(tableKey);
          if (createdMs >= bStart && createdMs < bEnd) {
            ordersPerBucket[i] += 1;
          }
        }
      }
    });

    (occupancyRecords || []).forEach((rec) => {
      if (isTableOccupancyBlocked(rec)) return;
      if (rec.status !== 'seated' && rec.status !== 'awaiting_bill') return;
      const key = String(rec.tableNumber || rec.id || '').trim().toLowerCase();
      if (!key) return;
      const startIso = rec.seatedAt || rec.billRequestedAt || rec.updatedAt;
      const parsedStart = startIso ? new Date(startIso) : safeNow;
      const startHour =
        !Number.isNaN(parsedStart.getTime()) && toLocalDateKey(parsedStart) === todayKey
          ? Math.min(currentHour, parsedStart.getHours())
          : currentHour;
      for (let h = startHour; h <= currentHour; h++) {
        tablesPerBucket[h].add(key);
      }
    });

    let maxRate = 0;
    let maxIdx = currentHour;
    buckets.forEach((b, idx) => {
      const occupied = Math.min(activeCapacity, tablesPerBucket[idx].size);
      const pct = activeCapacity > 0 ? Math.min(100, Math.round((occupied / activeCapacity) * 100)) : 0;
      b.occupiedTables = occupied;
      b.occupancyRatePct = pct;
      b.dineInOrders = ordersPerBucket[idx];
      if (pct > maxRate) {
        maxRate = pct;
        maxIdx = idx;
      }
    });

    if (maxRate > 0) {
      buckets.forEach((b) => {
        if (b.occupancyRatePct === maxRate) b.isPeakHour = true;
      });
    }

    const averageRatePct = Math.round(
      buckets.reduce((sum, b) => sum + b.occupancyRatePct, 0) / buckets.length
    );
    const currentBucket = buckets[currentHour];
    const liveCurrentOccupied = Math.max(
      currentBucket?.occupiedTables || 0,
      currentlyOccupiedKeys.size
    );
    const currentRatePct =
      activeCapacity > 0
        ? Math.min(100, Math.round((liveCurrentOccupied / activeCapacity) * 100))
        : 0;

    let peakWindowLabel = 'No rush spike recorded today';
    if (maxRate > 0) {
      const threshold = Math.max(1, Math.round(maxRate * 0.75));
      let s = maxIdx;
      let e = maxIdx;
      while (s > 0 && buckets[s - 1].occupancyRatePct >= threshold) s--;
      while (e < 23 && buckets[e + 1].occupancyRatePct >= threshold) e++;
      peakWindowLabel = `${formatHourShort(buckets[s].hour24)} – ${formatHourShort(buckets[e].hour24 + 1)}`;
    }

    const peakBucket = buckets[maxIdx];

    return {
      series: buckets,
      summary: {
        peakHourLabel: maxRate > 0 ? peakBucket.hourLabel : 'No peak yet',
        peakFullRange: maxRate > 0 ? peakBucket.fullRangeLabel : 'Awaiting today dine-in turns',
        peakRatePct: maxRate,
        peakOccupiedTables: maxRate > 0 ? peakBucket.occupiedTables : 0,
        averageRatePct,
        currentRatePct,
        currentOccupiedTables: liveCurrentOccupied,
        activeCapacity,
        totalTables: totalConfiguredTables,
        peakWindowLabel,
        total24hDineInSessions: totalSessions,
        hasPeakData: maxRate > 0
      }
    };
  }

  // 'month': daily occupancy metrics from 1st of month through today
  const anchorMidnight = new Date(safeNow);
  anchorMidnight.setHours(0, 0, 0, 0);
  const daysInMonthSoFar = Math.max(1, anchorMidnight.getDate());

  const buckets: Occupancy24hBucket[] = [];
  const dayMap = new Map<string, { idx: number; tables: Set<string>; orders: number }>();

  for (let i = daysInMonthSoFar - 1; i >= 0; i--) {
    const dayDate = new Date(anchorMidnight);
    dayDate.setDate(anchorMidnight.getDate() - i);
    const dateKey = toLocalDateKey(dayDate);
    const shortDateLabel = dayDate.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric'
    });
    const idx = daysInMonthSoFar - 1 - i;
    buckets.push({
      hourIndex: idx,
      hour24: dayDate.getDate(),
      hourLabel: shortDateLabel,
      fullRangeLabel: i === 0 ? `${shortDateLabel} (Today)` : shortDateLabel,
      timestampIso: dayDate.toISOString(),
      occupiedTables: 0,
      totalTables: activeCapacity,
      occupancyRatePct: 0,
      dineInOrders: 0,
      isPeakHour: false,
      isCurrentHour: i === 0
    });
    dayMap.set(dateKey, { idx, tables: new Set<string>(), orders: 0 });
  }

  let totalSessions = 0;
  (orders || []).forEach((ord) => {
    if (!ord || ord.status === 'cancelled' || !ord.createdAt) return;
    const isDineIn =
      ord.orderType === 'dine-in' || (!ord.orderType && Boolean(ord.tableNumber));
    if (!isDineIn) return;
    const parsed = new Date(ord.createdAt);
    if (Number.isNaN(parsed.getTime())) return;
    const entry = dayMap.get(toLocalDateKey(parsed));
    if (!entry) return;
    const tableKey = String(ord.tableNumber || ord.id || '').trim().toLowerCase();
    if (!tableKey) return;
    entry.tables.add(tableKey);
    entry.orders += 1;
    totalSessions += 1;
  });

  // Include live seated records in today's bucket
  const todayEntry = dayMap.get(toLocalDateKey(safeNow));
  if (todayEntry) {
    currentlyOccupiedKeys.forEach((k) => todayEntry.tables.add(k));
  }

  let maxRate = 0;
  let maxIdx = buckets.length - 1;
  buckets.forEach((b, idx) => {
    const entry = Array.from(dayMap.values())[idx];
    const occupied = Math.min(activeCapacity, entry ? entry.tables.size : 0);
    const pct = activeCapacity > 0 ? Math.min(100, Math.round((occupied / activeCapacity) * 100)) : 0;
    b.occupiedTables = occupied;
    b.occupancyRatePct = pct;
    b.dineInOrders = entry ? entry.orders : 0;
    if (pct > maxRate) {
      maxRate = pct;
      maxIdx = idx;
    }
  });

  if (maxRate > 0) {
    buckets.forEach((b) => {
      if (b.occupancyRatePct === maxRate) b.isPeakHour = true;
    });
  }

  const averageRatePct = Math.round(
    buckets.reduce((sum, b) => sum + b.occupancyRatePct, 0) / buckets.length
  );
  const currentBucket = buckets[buckets.length - 1];
  const liveCurrentOccupied = Math.max(
    currentBucket?.occupiedTables || 0,
    currentlyOccupiedKeys.size
  );
  const currentRatePct =
    activeCapacity > 0
      ? Math.min(100, Math.round((liveCurrentOccupied / activeCapacity) * 100))
      : 0;
  const peakBucket = buckets[maxIdx];

  return {
    series: buckets,
    summary: {
      peakHourLabel: maxRate > 0 ? peakBucket.hourLabel : 'No peak yet',
      peakFullRange: maxRate > 0 ? peakBucket.fullRangeLabel : 'Awaiting monthly dine-in turns',
      peakRatePct: maxRate,
      peakOccupiedTables: maxRate > 0 ? peakBucket.occupiedTables : 0,
      averageRatePct,
      currentRatePct,
      currentOccupiedTables: liveCurrentOccupied,
      activeCapacity,
      totalTables: totalConfiguredTables,
      peakWindowLabel: maxRate > 0 ? peakBucket.fullRangeLabel : 'No rush spike recorded yet',
      total24hDineInSessions: totalSessions,
      hasPeakData: maxRate > 0
    }
  };
}


