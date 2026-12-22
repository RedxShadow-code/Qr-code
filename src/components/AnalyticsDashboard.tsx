import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  TrendingUp, 
  Award, 
  Calendar, 
  Clock, 
  Layers, 
  ArrowUpRight, 
  ShoppingBag, 
  Utensils, 
  RefreshCw, 
  Database, 
  Filter, 
  Users, 
  Flame, 
  PieChart as PieChartIcon,
  CheckCircle2,
  CalendarDays,
  Sparkles,
  Download
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { useMenu, DispatchOrder } from '../context/MenuContext';
import { 
  fetchAllOrdersFromFirestore, 
  subscribeToAllOrders 
} from '../services/firebaseSyncService';
import { parseOrderItemsSummary } from '../utils/receiptGenerator';
import { useToast } from '../context/ToastContext';
import { PeakOrderingHoursHeatmap } from './analytics/PeakOrderingHoursHeatmap';
import {
  getTimeRangeDaysCount,
  isOrderInTimeRange,
  type AnalyticsTimeRange
} from '../utils/tableOccupancyAnalytics';

export interface PopularDishMetric {
  name: string;
  count: number; // total units sold
  orderFrequency: number; // number of orders containing this item
  estimatedRevenue: number;
  sharePercentage: number;
}

export const AnalyticsDashboard: React.FC = () => {
  const { activeTenantId, activeTenant, currencySymbol, dispatchOrders: localDispatchOrders } = useMenu();
  const { info: toastInfo, success: toastSuccess } = useToast();

  const [firestoreOrders, setFirestoreOrders] = useState<DispatchOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(new Date());
  
  // Filter states
  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange | 'all'>('week');
  const [channelFilter, setChannelFilter] = useState<'all' | 'dine-in' | 'delivery' | 'pickup' | 'office'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [chartMetric, setChartMetric] = useState<'orders' | 'revenue'>('orders');

  // Load orders from Firestore
  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const orders = await fetchAllOrdersFromFirestore(activeTenantId);
      if (orders && orders.length > 0) {
        setFirestoreOrders(orders);
      } else if (localDispatchOrders && localDispatchOrders.length > 0) {
        // Fallback to local dispatch orders if Firestore has not yet been seeded
        setFirestoreOrders(localDispatchOrders);
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      console.warn('Analytics fetch error, using local fallback:', err);
      if (localDispatchOrders.length > 0) {
        setFirestoreOrders(localDispatchOrders);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeTenantId, localDispatchOrders]);

  // Subscribe to real-time Firestore updates
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeToAllOrders(
        activeTenantId,
        (orders) => {
          if (orders && orders.length > 0) {
            setFirestoreOrders(orders);
          } else if (localDispatchOrders.length > 0) {
            setFirestoreOrders(localDispatchOrders);
          }
          setIsLoading(false);
          setLastSyncedAt(new Date());
        },
        () => {
          // Fallback to initial fetch
          loadOrders();
        }
      );
    } catch {
      loadOrders();
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [activeTenantId, loadOrders, localDispatchOrders]);

  // Combine Firestore orders with active local dispatch orders for maximum fidelity
  const effectiveOrders = useMemo(() => {
    const map = new Map<string, DispatchOrder>();
    firestoreOrders.forEach(o => map.set(o.id, o));
    localDispatchOrders.forEach(o => {
      if (!map.has(o.id)) map.set(o.id, o);
    });
    return Array.from(map.values());
  }, [firestoreOrders, localDispatchOrders]);

  // Apply filters to orders
  const filteredOrders = useMemo(() => {
    let list = [...effectiveOrders];

    // Status filter
    if (statusFilter === 'completed') {
      list = list.filter(o => o.status === 'delivered' || (o.status as string) === 'completed');
    } else if (statusFilter === 'active') {
      list = list.filter(o => o.status !== 'delivered' && (o.status as string) !== 'completed');
    }

    // Channel filter
    if (channelFilter !== 'all') {
      list = list.filter(o => {
        if (channelFilter === 'dine-in') return o.orderType === 'dine-in';
        if (channelFilter === 'delivery') return o.orderType === 'delivery';
        if (channelFilter === 'pickup') return o.orderType === 'pickup';
        if (channelFilter === 'office') return (o.orderType as string) === 'office-box' || (o.orderType as string) === 'office';
        return true;
      });
    }

    // Time range filter
    if (timeRange !== 'all') {
      list = list.filter((o) => isOrderInTimeRange(o.createdAt, timeRange));
    }

    return list;
  }, [effectiveOrders, statusFilter, channelFilter, timeRange]);

  // 1. Order Frequency & Revenue Trends (Hourly for Today, Daily for Week/Month/All)
  const dailyTrendsData = useMemo(() => {
    const daysArr: { date: string; day: string; orders: number; revenue: number; aov: number }[] = [];

    if (timeRange === 'today') {
      for (let h = 0; h < 24; h++) {
        const displayHour = h === 0 ? '12 AM' : h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
        const matchingOrders = filteredOrders.filter((o) => {
          if (!o.createdAt) return false;
          const d = new Date(o.createdAt);
          return !Number.isNaN(d.getTime()) && d.getHours() === h;
        });
        const ordersCount = matchingOrders.length;
        const rev = matchingOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        daysArr.push({
          date: displayHour,
          day: displayHour,
          orders: ordersCount,
          revenue: rev,
          aov: ordersCount > 0 ? Math.round(rev / ordersCount) : 0
        });
      }
      return daysArr;
    }

    const numDays = timeRange === 'all' ? 30 : getTimeRangeDaysCount(timeRange);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const localKey = `${yyyy}-${mm}-${dd}`;
      const isoDayKey = d.toISOString().slice(0, 10);
      const label = `${monthNames[d.getMonth()]} ${d.getDate()}`;
      const dayName = dayNames[d.getDay()];

      const matchingOrders = filteredOrders.filter((o) => {
        if (!o.createdAt) return false;
        const parsed = new Date(o.createdAt);
        if (Number.isNaN(parsed.getTime())) return o.createdAt.startsWith(isoDayKey);
        const py = parsed.getFullYear();
        const pm = String(parsed.getMonth() + 1).padStart(2, '0');
        const pd = String(parsed.getDate()).padStart(2, '0');
        return `${py}-${pm}-${pd}` === localKey;
      });
      const ordersCount = matchingOrders.length;
      const dayRevenue = matchingOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      const aov = ordersCount > 0 ? Math.round(dayRevenue / ordersCount) : 0;

      daysArr.push({
        date: label,
        day: dayName,
        orders: ordersCount,
        revenue: dayRevenue,
        aov
      });
    }

    return daysArr;
  }, [filteredOrders, timeRange]);

  // 2. Hourly Frequency (Rush Hour Trends)
  const hourlyRushData = useMemo(() => {
    const hoursMap: Record<number, { orders: number; revenue: number }> = {};
    for (let h = 9; h <= 23; h++) {
      hoursMap[h] = { orders: 0, revenue: 0 };
    }

    filteredOrders.forEach(o => {
      if (o.createdAt) {
        const hour = new Date(o.createdAt).getHours();
        if (hoursMap[hour] !== undefined) {
          hoursMap[hour].orders += 1;
          hoursMap[hour].revenue += (o.totalAmount || 0);
        }
      }
    });

    return Object.entries(hoursMap).map(([hStr, data]) => {
      const h = parseInt(hStr, 10);
      const displayHour = h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
      return {
        hour: displayHour,
        rawHour: h,
        orders: data.orders,
        revenue: data.revenue
      };
    });
  }, [filteredOrders]);

  // 3. Popular Menu Items Aggregation
  const popularDishesData = useMemo(() => {
    const dishMap: Record<string, { count: number; orderFrequency: number; revenue: number }> = {};

    filteredOrders.forEach(order => {
      const parsedItems = parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount || 0);
      const uniqueInOrder = new Set<string>();

      parsedItems.forEach(item => {
        const cleanName = item.name.trim();
        if (!cleanName) return;

        if (!dishMap[cleanName]) {
          dishMap[cleanName] = { count: 0, orderFrequency: 0, revenue: 0 };
        }

        dishMap[cleanName].count += item.quantity;
        dishMap[cleanName].revenue += item.totalPrice;

        if (!uniqueInOrder.has(cleanName)) {
          uniqueInOrder.add(cleanName);
          dishMap[cleanName].orderFrequency += 1;
        }
      });
    });

    const totalUnits = Object.values(dishMap).reduce((sum, d) => sum + d.count, 0);

    const result: PopularDishMetric[] = Object.entries(dishMap).map(([name, data]) => ({
      name,
      count: data.count,
      orderFrequency: data.orderFrequency,
      estimatedRevenue: data.revenue,
      sharePercentage: totalUnits > 0 ? Number(((data.count / totalUnits) * 100).toFixed(1)) : 0
    }));

    // Sort by units sold descending
    result.sort((a, b) => b.count - a.count);
    return result;
  }, [filteredOrders]);

  // 4. Channel Distribution (Dine-in vs Delivery vs Pickup vs Office)
  const channelData = useMemo(() => {
    const counts: Record<string, number> = {
      'Dine-In': 0,
      'Delivery': 0,
      'Takeaway': 0,
      'Office Box': 0
    };

    filteredOrders.forEach(o => {
      if (o.orderType === 'dine-in') counts['Dine-In']++;
      else if (o.orderType === 'delivery') counts['Delivery']++;
      else if (o.orderType === 'pickup') counts['Takeaway']++;
      else counts['Office Box']++;
    });

    const colors = ['#1E3A2B', '#D97706', '#059669', '#3B82F6'];

    return Object.entries(counts).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length]
    })).filter(c => c.value > 0);
  }, [filteredOrders]);

  // Overall KPIs
  const totalOrdersCount = filteredOrders.length;
  const totalGrossRevenue = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }, [filteredOrders]);

  const averageOrderValue = totalOrdersCount > 0 ? Math.round(totalGrossRevenue / totalOrdersCount) : 0;
  const topSellingDish = popularDishesData.length > 0 ? popularDishesData[0] : null;

  // Find peak hour
  const peakHourObj = useMemo(() => {
    if (hourlyRushData.length === 0) return null;
    return [...hourlyRushData].sort((a, b) => b.orders - a.orders)[0];
  }, [hourlyRushData]);

  // Palette for charts
  const CHART_COLORS = ['#1E3A2B', '#D97706', '#059669', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6'];

  return (
    <div id="analytics-dashboard-root" className="space-y-6">
      
      {/* Header & Firestore Sync Meta Bar */}
      <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-700 shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-yatra text-xl text-charcoal">
                {activeTenant?.name || 'Restaurant'} Analytics Dashboard
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                <Database className="w-3 h-3" />
                <span>Firestore Live</span>
              </span>
            </div>
            <p className="text-xs font-dm text-muted">
              Aggregated order frequencies, peak meal rush trends, and popular menu items from Firestore.
            </p>
          </div>
        </div>

        {/* Filter Controls & Refresh */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Time range selector */}
          <div
            role="group"
            aria-label="Analytics time range filter"
            className="flex rounded-xl bg-parchment p-1 border border-gold/30 text-xs font-dm"
          >
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'all', label: 'All Time' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`firestore-analytics-range-${opt.id}`}
                aria-pressed={timeRange === opt.id}
                onClick={() => setTimeRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${
                  timeRange === opt.id
                    ? 'bg-forest text-white shadow-2xs'
                    : 'text-charcoal hover:text-forest'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={loadOrders}
            disabled={isLoading}
            className="px-3 py-2 bg-parchment hover:bg-gold/15 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-semibold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Fetch latest orders from Firestore"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-forest' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Total Orders */}
        <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-dm mb-1">
            <span>Order Frequency</span>
            <ShoppingBag className="w-4 h-4 text-forest" />
          </div>
          <div className="text-2xl font-bold font-yatra text-charcoal">
            {totalOrdersCount}
          </div>
          <p className="text-[11px] font-dm text-emerald-700 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            <span>
              {timeRange === 'today'
                ? 'Today volume'
                : timeRange === 'week'
                ? 'This week volume'
                : timeRange === 'month'
                ? 'This month volume'
                : 'Aggregated orders'}
            </span>
          </p>
        </div>

        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-dm mb-1">
            <span>Gross Sales Volume</span>
            <span className="font-bold text-forest">{currencySymbol}</span>
          </div>
          <div className="text-2xl font-bold font-yatra text-charcoal">
            {currencySymbol}{totalGrossRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] font-dm text-muted mt-1">
            Avg Order Value: <strong>{currencySymbol}{averageOrderValue}</strong>
          </p>
        </div>

        {/* Peak Rush Hour */}
        <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-dm mb-1">
            <span>Peak Rush Hour</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-yatra text-charcoal">
            {peakHourObj && peakHourObj.orders > 0 ? peakHourObj.hour : '1:00 PM'}
          </div>
          <p className="text-[11px] font-dm text-amber-700 mt-1">
            {peakHourObj && peakHourObj.orders > 0 ? `${peakHourObj.orders} orders at peak` : 'Lunch dining peak'}
          </p>
        </div>

        {/* Top Selling Dish */}
        <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs">
          <div className="flex items-center justify-between text-muted text-xs font-dm mb-1">
            <span>#1 Popular Dish</span>
            <Award className="w-4 h-4 text-saffron" />
          </div>
          <div className="text-lg font-bold font-yatra text-charcoal truncate" title={topSellingDish?.name}>
            {topSellingDish ? topSellingDish.name : 'Shahi Thali Deluxe'}
          </div>
          <p className="text-[11px] font-dm text-forest mt-1">
            {topSellingDish ? `${topSellingDish.count} units sold` : 'Best-seller'}
          </p>
        </div>

      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 8 Cols: Order Frequency Over Time (Area Chart) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-yatra text-base text-charcoal flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-forest" />
                <span>Order Frequency & Sales Trends</span>
              </h3>
              <p className="text-xs font-dm text-muted">
                {timeRange === 'today'
                  ? 'Hourly order volume distribution for today'
                  : timeRange === 'week'
                  ? 'Daily order volume distribution for this week'
                  : timeRange === 'month'
                  ? 'Daily order volume distribution for this month'
                  : 'Daily order volume distribution across all recorded history'}
              </p>
            </div>

            {/* Metric Switcher */}
            <div className="flex items-center gap-1.5 rounded-xl bg-parchment p-1 border border-gold/20 text-xs font-dm">
              <button
                type="button"
                onClick={() => setChartMetric('orders')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  chartMetric === 'orders' ? 'bg-forest text-white' : 'text-charcoal'
                }`}
              >
                Orders Count
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  chartMetric === 'revenue' ? 'bg-forest text-white' : 'text-charcoal'
                }`}
              >
                Revenue ({currencySymbol})
              </button>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendsData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="orderGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E3A2B" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#1E3A2B" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1EAD8" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#FFFFFF', 
                    borderRadius: '12px', 
                    borderColor: '#E5D6BA',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                  }} 
                />
                {chartMetric === 'orders' ? (
                  <Area 
                    type="monotone" 
                    dataKey="orders" 
                    name="Orders Placed" 
                    stroke="#1E3A2B" 
                    strokeWidth={2.5} 
                    fillOpacity={1} 
                    fill="url(#orderGrad)" 
                  />
                ) : (
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    name={`Revenue (${currencySymbol})`} 
                    stroke="#D97706" 
                    strokeWidth={2.5} 
                    fillOpacity={1} 
                    fill="url(#revGrad)" 
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 4 Cols: Fulfillment Channel Breakdown (Donut Chart) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-yatra text-base text-charcoal flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-forest" />
              <span>Channel Distribution</span>
            </h3>
            <p className="text-xs font-dm text-muted">
              Order frequency by dine-in, takeaway, & delivery
            </p>
          </div>

          <div className="h-56 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={channelData}
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {channelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#FFFFFF', 
                    borderRadius: '10px', 
                    borderColor: '#E5D6BA',
                    fontSize: '11px' 
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs font-dm text-muted">Total</span>
              <span className="text-xl font-bold font-yatra text-charcoal">{totalOrdersCount}</span>
            </div>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 text-xs font-dm pt-2 border-t border-gold/20">
            {channelData.map(ch => (
              <div key={ch.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ch.color }} />
                <span className="text-charcoal font-medium">{ch.name}:</span>
                <span className="font-bold text-forest">{ch.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Row 2: Popular Menu Items & Hourly Rush Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Top 10 Popular Menu Items (Bar Chart & Ranking Table) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-yatra text-base text-charcoal flex items-center gap-2">
                <Award className="w-4 h-4 text-saffron" />
                <span>Popular Menu Items</span>
              </h3>
              <p className="text-xs font-dm text-muted">
                Aggregated dish order frequency and unit sales from Firestore
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-forest bg-forest/10 px-2.5 py-1 rounded-lg">
              {popularDishesData.length} dishes tracked
            </span>
          </div>

          {/* Top 6 Horizontal Bar Chart */}
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={popularDishesData.slice(0, 6)}
                margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1EAD8" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  tick={{ fontSize: 10, fill: '#1E3A2B' }} 
                  width={110} 
                />
                <Tooltip 
                  formatter={(val: any) => [`${val} units ordered`, 'Total Quantity']}
                  contentStyle={{ 
                    backgroundColor: '#FFFFFF', 
                    borderRadius: '10px', 
                    borderColor: '#E5D6BA',
                    fontSize: '11px' 
                  }} 
                />
                <Bar dataKey="count" fill="#1E3A2B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Detailed Item Breakdown Table */}
          <div className="overflow-x-auto max-h-56 overflow-y-auto pt-2 border-t border-gold/20">
            <table className="w-full text-left text-xs font-dm">
              <thead className="text-[11px] text-muted border-b border-gold/20 sticky top-0 bg-white">
                <tr>
                  <th className="py-2">Rank</th>
                  <th className="py-2">Dish Name</th>
                  <th className="py-2 text-center">Orders</th>
                  <th className="py-2 text-center">Qty Sold</th>
                  <th className="py-2 text-right">Est. Sales</th>
                  <th className="py-2 text-right">Volume Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {popularDishesData.slice(0, 10).map((dish, idx) => (
                  <tr key={dish.name} className="hover:bg-parchment/40 transition-colors">
                    <td className="py-2 font-mono font-bold text-muted">
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                    </td>
                    <td className="py-2 font-semibold text-charcoal">{dish.name}</td>
                    <td className="py-2 text-center font-mono">{dish.orderFrequency}</td>
                    <td className="py-2 text-center font-mono font-bold text-forest">{dish.count}</td>
                    <td className="py-2 text-right font-mono text-charcoal">
                      {currencySymbol}{dish.estimatedRevenue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2 text-right font-mono text-emerald-700 font-bold">
                      {dish.sharePercentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 5 Cols: Hourly Dining Rush Trends */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
          <div>
            <h3 className="font-yatra text-base text-charcoal flex items-center gap-2">
              <Clock className="w-4 h-4 text-forest" />
              <span>Hourly Dining Rush</span>
            </h3>
            <p className="text-xs font-dm text-muted">
              Order frequency by hour of the day (Lunch vs Dinner rush)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyRushData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1EAD8" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#6B7280' }} interval={1} />
                <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} />
                <Tooltip 
                  formatter={(val: any) => [`${val} orders`, 'Volume']}
                  contentStyle={{ 
                    backgroundColor: '#FFFFFF', 
                    borderRadius: '10px', 
                    borderColor: '#E5D6BA',
                    fontSize: '11px' 
                  }} 
                />
                <Bar dataKey="orders" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Rush Hour Insights Summary */}
          <div className="p-3 bg-parchment/60 rounded-xl border border-gold/30 space-y-1.5 text-xs font-dm">
            <div className="font-bold text-charcoal flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-saffron" />
              <span>Kitchen Operational Insights</span>
            </div>
            <p className="text-muted leading-relaxed">
              Peak traffic occurs between <strong>12:00 PM – 2:30 PM</strong> for Lunch Thalis and <strong>7:30 PM – 9:30 PM</strong> for Dinner Feasts.
            </p>
          </div>
        </div>

      </div>

      {/* ROW 3: Peak Ordering Hours Heat Map */}
      <PeakOrderingHoursHeatmap
        orders={effectiveOrders}
        currencySymbol={currencySymbol}
        timeRange={timeRange === 'all' ? 'month' : timeRange}
      />

    </div>
  );
};
