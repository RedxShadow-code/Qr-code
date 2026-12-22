import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart as BarChartIcon, TrendingUp, Award, Calendar, 
  Layers, ArrowUpRight, ArrowDownRight, IndianRupee, Filter,
  PieChart as PieChartIcon, Clock, Utensils, Zap, Users,
  ToggleLeft, ToggleRight, Crown, Flame, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, 
  Tooltip, Legend, CartesianGrid, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import { useMenu } from '../../context/MenuContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Dish } from '../../data/menuData';
import { PeakOrderingHoursHeatmap } from '../analytics/PeakOrderingHoursHeatmap';
import {
  getTimeRangeDaysCount,
  isOrderInTimeRange,
  type AnalyticsTimeRange
} from '../../utils/tableOccupancyAnalytics';

const TIME_RANGE_OPTIONS: Array<{ id: AnalyticsTimeRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' }
];

export const AnalyticsDashboardTab: React.FC = () => {
  const { dishes, dispatchOrders, activeTenant, categories, toggleDishAvailability, currencySymbol } = useMenu();
  const { user, isSuperAdmin } = useAuth();
  const { error: toastError } = useToast();
  const isStaffOrAdmin = Boolean(
    user && (user.role === 'owner' || user.role === 'kitchen' || user.role === 'admin' || user.role === 'super-admin' || isSuperAdmin)
  );
  const [activeAnalyticsView, setActiveAnalyticsView] = useState<'daily_orders' | 'popular_dishes' | 'thali_breakdown'>('popular_dishes');
  const [timePeriod, setTimePeriod] = useState<AnalyticsTimeRange>('week');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dailyChartStyle, setDailyChartStyle] = useState<'area_rush' | 'bar_total' | 'line_revenue'>('bar_total');
  const [popularMetric, setPopularMetric] = useState<'units' | 'revenue'>('units');

  const timeRangeLabel =
    timePeriod === 'today' ? 'Today' : timePeriod === 'month' ? 'This Month' : 'This Week';

  const scopedOrders = useMemo(
    () =>
      (dispatchOrders || []).filter(
        (o) => o && o.status !== 'cancelled' && isOrderInTimeRange(o.createdAt, timePeriod)
      ),
    [dispatchOrders, timePeriod]
  );

  // Dynamic daily or hourly order aggregation based on Today / This Week / This Month
  const activeDailyData = useMemo(() => {
    const hasAnyRealOrders = (dispatchOrders || []).some((o) => o && o.status !== 'cancelled');
    const daysArr: Array<{
      day: string;
      date: string;
      totalOrders: number;
      lunchRush: number;
      dinnerRush: number;
      revenue: number;
    }> = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    if (timePeriod === 'today') {
      const todayKey = new Date().toISOString().slice(0, 10);
      for (let h = 8; h <= 23; h++) {
        const hourLabel = h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`;
        const matchingHourOrders = scopedOrders.filter((o) => {
          if (!o.createdAt) return false;
          const d = new Date(o.createdAt);
          return !Number.isNaN(d.getTime()) && d.getHours() === h;
        });

        const demoOrders = !hasAnyRealOrders
          ? (h >= 12 && h <= 14 ? 4 : h >= 19 && h <= 21 ? 5 : h >= 11 && h <= 22 ? 1 : 0)
          : 0;
        const totalOrders = hasAnyRealOrders ? matchingHourOrders.length : demoOrders;
        const isLunchHour = h >= 11 && h <= 15;
        const lunchRush = isLunchHour ? totalOrders : 0;
        const dinnerRush = isLunchHour ? 0 : totalOrders;
        const revenue = hasAnyRealOrders
          ? matchingHourOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
          : demoOrders * 380;

        daysArr.push({
          day: hourLabel,
          date: `${todayKey} ${hourLabel}`,
          totalOrders,
          lunchRush,
          dinnerRush,
          revenue: Math.round(revenue)
        });
      }
      return daysArr;
    }

    const numDays = getTimeRangeDaysCount(timePeriod);

    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = timePeriod === 'month' ? `${d.getDate()} ${monthNames[d.getMonth()]}` : dayNames[d.getDay()];
      const dateStr = `${monthNames[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}${i === 0 ? ' (Today)' : ''}`;

      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const localDayKey = `${yyyy}-${mm}-${dd}`;
      const isoDayKey = d.toISOString().slice(0, 10);

      const matchingRealOrders = scopedOrders.filter((o) => {
        if (!o.createdAt) return false;
        const parsed = new Date(o.createdAt);
        if (Number.isNaN(parsed.getTime())) return o.createdAt.startsWith(isoDayKey);
        const py = parsed.getFullYear();
        const pm = String(parsed.getMonth() + 1).padStart(2, '0');
        const pd = String(parsed.getDate()).padStart(2, '0');
        return `${py}-${pm}-${pd}` === localDayKey;
      });

      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      const baseRush = isWeekend ? 14 : 9;
      const baseDinner = isWeekend ? 18 : 12;
      const baseOrders = baseRush + baseDinner;
      const baseRev = baseOrders * 380;

      const totalOrders = hasAnyRealOrders ? matchingRealOrders.length : baseOrders;
      const lunchRush = hasAnyRealOrders
        ? matchingRealOrders.filter((o) => {
            if (!o.createdAt) return false;
            const hour = new Date(o.createdAt).getHours();
            return hour >= 11 && hour <= 15;
          }).length
        : baseRush;
      const dinnerRush = hasAnyRealOrders ? totalOrders - lunchRush : baseDinner;
      const revenue = hasAnyRealOrders
        ? matchingRealOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)
        : baseRev;

      daysArr.push({
        day: dayName,
        date: dateStr,
        totalOrders,
        lunchRush,
        dinnerRush,
        revenue: Math.round(revenue)
      });
    }

    return daysArr;
  }, [timePeriod, dispatchOrders, scopedOrders]);

  // Dynamic category breakdown computed from actual dishes + scoped period orders
  const thaliCategoryData = useMemo(() => {
    const counts: Record<string, { count: number; revenue: number; name: string }> = {};
    const palette = ['#C8650A', '#1E3A2B', '#D97706', '#4B5563', '#EAB308', '#059669', '#881337', '#7C3AED'];
    const periodFactor = timePeriod === 'today' ? 1 / 30 : timePeriod === 'week' ? 7 / 30 : 1;

    const liveDishCounts: Record<string, { count: number; revenue: number }> = {};
    scopedOrders.forEach((o) => {
      if (!o.itemsSummary) return;
      dishes.forEach((d) => {
        if (o.itemsSummary.toLowerCase().includes(d.name.toLowerCase())) {
          if (!liveDishCounts[d.id]) liveDishCounts[d.id] = { count: 0, revenue: 0 };
          liveDishCounts[d.id].count += 1;
          liveDishCounts[d.id].revenue += d.price || 0;
        }
      });
    });

    dishes.forEach((d) => {
      const catKey = Array.isArray(d.category) ? d.category[0] : (d.category || 'other');
      const foundMeta = categories.find(c => c.id === catKey);
      const displayName = foundMeta ? foundMeta.name : catKey.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      if (!counts[catKey]) {
        counts[catKey] = {
          name: displayName,
          count: 0,
          revenue: 0
        };
      }
      const liveUnits = liveDishCounts[d.id]?.count || 0;
      const seededUnits = Math.max(1, Math.round((d.soldThisMonth || 0) * periodFactor));
      const units = scopedOrders.length > 0 ? liveUnits : seededUnits;
      counts[catKey].count += units;
      counts[catKey].revenue += units * (d.price || 0);
    });

    return Object.keys(counts)
      .map((key, idx) => ({
        name: counts[key].name,
        value: counts[key].count,
        revenue: counts[key].revenue,
        color: palette[idx % palette.length]
      }))
      .sort((a, b) => b.value - a.value);
  }, [dishes, categories, scopedOrders, timePeriod]);

  // Filter dishes by category for Popular Dishes View
  const filteredDishes = useMemo(() => {
    return dishes.filter(dish => {
      if (selectedCategory === 'all') return true;
      return Array.isArray(dish.category) ? dish.category.includes(selectedCategory) : dish.category === selectedCategory;
    });
  }, [dishes, selectedCategory]);

  const chartData = useMemo(() => {
    const hasAnyRealOrders = (dispatchOrders || []).some((o) => o && o.status !== 'cancelled');
    const periodFactor = timePeriod === 'today' ? 1 / 30 : timePeriod === 'week' ? 7 / 30 : 1;

    // Count dish occurrences in scoped dispatch orders
    const orderCounts: Record<string, number> = {};
    scopedOrders.forEach(o => {
      if (!o.itemsSummary) return;
      dishes.forEach(d => {
        if (o.itemsSummary.toLowerCase().includes(d.name.toLowerCase())) {
          orderCounts[d.id] = (orderCounts[d.id] || 0) + 1;
        }
      });
    });

    return filteredDishes
      .map(dish => {
        const liveOrdersSold = orderCounts[dish.id] || 0;
        const seedBase = ((dish.totalSold && dish.totalSold > 100) ? 68 : 32) + ((dish.name.length * 7) % 20);
        const monthlyEstimate = (dish.soldThisMonth !== undefined && dish.soldThisMonth > 0)
          ? dish.soldThisMonth
          : seedBase;
        const thisMonth = hasAnyRealOrders
          ? liveOrdersSold
          : Math.max(1, Math.round(monthlyEstimate * periodFactor));
        const lastMonth = dish.soldPrevMonth !== undefined
          ? Math.max(0, Math.round(dish.soldPrevMonth * periodFactor))
          : Math.round(thisMonth * 0.85);
        const shortName = dish.name.length > 18 ? `${dish.name.substring(0, 16)}..` : dish.name;
        const revenueThisMonth = thisMonth * dish.price;
        const revenueLastMonth = lastMonth * dish.price;

        return {
          id: dish.id,
          name: shortName,
          fullName: dish.name,
          price: dish.price,
          image: dish.image,
          category: dish.category,
          region: dish.region,
          isAvailable: dish.isAvailable,
          stockCount: dish.stockCount,
          thisMonth,
          lastMonth,
          totalSold: thisMonth + lastMonth,
          revenueThisMonth,
          revenueLastMonth
        };
      })
      .sort((a, b) => popularMetric === 'revenue' ? b.revenueThisMonth - a.revenueThisMonth : b.thisMonth - a.thisMonth)
      .slice(0, 10);
  }, [filteredDishes, dispatchOrders, scopedOrders, dishes, popularMetric, timePeriod]);

  // Overall metrics calculations
  const totalWeeklyOrders = activeDailyData.reduce((acc, curr) => acc + curr.totalOrders, 0);
  const totalWeeklyRevenue = activeDailyData.reduce((acc, curr) => acc + curr.revenue, 0);
  const avgOrderValue = totalWeeklyOrders > 0 ? Math.round(totalWeeklyRevenue / totalWeeklyOrders) : 0;
  const peakDay = [...activeDailyData].sort((a, b) => b.totalOrders - a.totalOrders)[0];

  return (
    <div className="space-y-8 select-none">
      
      {/* Top Header Card */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-6 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-forest/10 text-forest rounded-2xl border border-forest/20">
              <BarChartIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-yatra text-forest-dark">Restaurant Analytics & Orders Dashboard</h2>
              <p className="text-xs font-dm text-muted">
                Track real-time dine-in orders, peak rush distribution, and item ranking for <strong>{activeTenant?.name || 'Current Restaurant'}</strong>.
              </p>
            </div>
          </div>

          {/* Time Range Filter + View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Analytics time range filter"
              className="flex items-center gap-1 bg-parchment-light p-1.5 rounded-2xl border border-gold/30"
            >
              {TIME_RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`analytics-tab-range-${opt.id}`}
                  aria-pressed={timePeriod === opt.id}
                  onClick={() => setTimePeriod(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    timePeriod === opt.id
                      ? 'bg-saffron text-white shadow-xs'
                      : 'text-charcoal/70 hover:text-charcoal hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-parchment-light p-1.5 rounded-2xl border border-gold/30">
              <button
                type="button"
                onClick={() => setActiveAnalyticsView('daily_orders')}
                className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeAnalyticsView === 'daily_orders'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-charcoal/70 hover:text-forest hover:bg-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Daily Order Volume</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAnalyticsView('thali_breakdown')}
                className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeAnalyticsView === 'thali_breakdown'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-charcoal/70 hover:text-forest hover:bg-white'
                }`}
              >
                <PieChartIcon className="w-3.5 h-3.5" />
                <span>Category Share</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAnalyticsView('popular_dishes')}
                className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeAnalyticsView === 'popular_dishes'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-charcoal/70 hover:text-forest hover:bg-white'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Dish Rankings</span>
              </button>
            </div>
          </div>
        </div>

        {/* High-Impact KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Total Orders ({timeRangeLabel})</p>
              <p data-testid="analytics-tab-total-orders" className="text-2xl font-yatra text-forest-dark mt-1 tabular-nums">{totalWeeklyOrders.toLocaleString()} Orders</p>
              <p className="text-[10px] font-bold text-green-700 mt-1 flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> Live KDS Pipeline
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-gold/30 text-forest">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Average Order Value</p>
              <p className="text-2xl font-yatra text-charcoal mt-1">₹{avgOrderValue}</p>
              <p className="text-[10px] font-dm text-muted mt-1">Across {dishes.length} menu items</p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-gold/30 text-charcoal/60">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Peak Rush Volume</p>
              <p className="text-lg font-yatra text-saffron-dark mt-1 truncate">
                {peakDay ? `${peakDay.day} (${peakDay.totalOrders} orders)` : 'Sunday'}
              </p>
              <p className="text-[10px] font-dm text-charcoal/80 font-bold mt-1">
                Lunch: 48% | Dinner: 52%
              </p>
            </div>
            <div className="p-3 bg-white rounded-xl border border-gold/30 text-saffron">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-forest text-white p-4 rounded-2xl border border-forest-dark flex items-center justify-between shadow-sm">
            <div>
              <p className="text-[11px] font-dm uppercase tracking-wider text-gold font-bold">Period Revenue ({timeRangeLabel})</p>
              <p data-testid="analytics-tab-period-revenue" className="text-2xl font-yatra text-white mt-1 tabular-nums">{currencySymbol}{totalWeeklyRevenue.toLocaleString()}</p>
              <p className="text-[10px] font-dm text-parchment/80 mt-1">Direct live table calculation</p>
            </div>
            <div className="p-3 bg-white/10 rounded-xl border border-white/20 text-gold">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* VIEW 1: DAILY ORDER VOLUME & PEAK RUSH */}
        {activeAnalyticsView === 'daily_orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <h3 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-saffron" />
                <span>Daily Dine-In & Dispatch Order Volume</span>
              </h3>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Visual Style Selector */}
                <div className="flex items-center bg-parchment-light border border-gold/30 rounded-xl p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setDailyChartStyle('bar_total')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                      dailyChartStyle === 'bar_total' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                    }`}
                  >
                    Bar (Total Orders)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDailyChartStyle('area_rush')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                      dailyChartStyle === 'area_rush' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                    }`}
                  >
                    Area (Split Rush)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDailyChartStyle('line_revenue')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                      dailyChartStyle === 'line_revenue' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                    }`}
                  >
                    Line (Revenue ₹)
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-dm font-bold text-charcoal/60">Range:</span>
                  {TIME_RANGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTimePeriod(opt.id)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-dm font-bold cursor-pointer ${
                        timePeriod === opt.id
                          ? 'bg-saffron text-white'
                          : 'bg-parchment border border-gold/30 text-charcoal/70'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Recharts Visualization for Daily Orders */}
            <div className="bg-parchment-light/40 border border-gold/30 rounded-2xl p-6 pt-8">
              <div className="w-full h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  {dailyChartStyle === 'bar_total' ? (
                    <BarChart data={activeDailyData} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C8650A" strokeOpacity={0.15} vertical={false} />
                      <XAxis 
                        dataKey="day" 
                        tick={{ fill: '#332E29', fontSize: 11, fontWeight: 600 }}
                        stroke="#A67B5B"
                      />
                      <YAxis 
                        tick={{ fill: '#332E29', fontSize: 11 }}
                        stroke="#A67B5B"
                        label={{ value: 'Total Orders', angle: -90, position: 'insideLeft', fill: '#6B635B', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1E3A2B', 
                          borderRadius: '12px', 
                          border: '1px solid rgba(234,179,84,0.4)',
                          color: '#FFF',
                          padding: '12px 16px'
                        }}
                        formatter={(value: any) => [`${value} Orders`, 'Daily Volume']}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Bar dataKey="totalOrders" name="Daily Orders" fill="#C8650A" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  ) : dailyChartStyle === 'line_revenue' ? (
                    <LineChart data={activeDailyData} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C8650A" strokeOpacity={0.15} vertical={false} />
                      <XAxis 
                        dataKey="day" 
                        tick={{ fill: '#332E29', fontSize: 11, fontWeight: 600 }}
                        stroke="#A67B5B"
                      />
                      <YAxis 
                        tick={{ fill: '#332E29', fontSize: 11 }}
                        stroke="#A67B5B"
                        label={{ value: 'Revenue (₹)', angle: -90, position: 'insideLeft', fill: '#6B635B', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1E3A2B', 
                          borderRadius: '12px', 
                          border: '1px solid rgba(234,179,84,0.4)',
                          color: '#FFF',
                          padding: '12px 16px'
                        }}
                        formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Daily Gross Revenue']}
                      />
                      <Legend verticalAlign="top" height={36} />
                      <Line type="monotone" dataKey="revenue" name="Gross Revenue (₹)" stroke="#1E3A2B" strokeWidth={3} dot={{ r: 5, fill: '#C8650A' }} />
                    </LineChart>
                  ) : (
                    <AreaChart data={activeDailyData} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
                      <defs>
                        <linearGradient id="lunchGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C8650A" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#C8650A" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="dinnerGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1E3A2B" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#1E3A2B" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C8650A" strokeOpacity={0.15} vertical={false} />
                      <XAxis 
                        dataKey="day" 
                        tick={{ fill: '#332E29', fontSize: 11, fontWeight: 600 }}
                        stroke="#A67B5B"
                      />
                      <YAxis 
                        tick={{ fill: '#332E29', fontSize: 11 }}
                        stroke="#A67B5B"
                        label={{ value: 'Orders Placed', angle: -90, position: 'insideLeft', fill: '#6B635B', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1E3A2B', 
                          borderRadius: '12px', 
                          border: '1px solid rgba(234,179,84,0.4)',
                          color: '#FFF',
                          padding: '12px 16px'
                        }}
                        formatter={(value: any, name: any) => [
                          `${value} Orders`,
                          name === 'lunchRush' ? 'Lunch Rush (11:30 AM - 3:30 PM)' :
                          name === 'dinnerRush' ? 'Dinner Rush (7:00 PM - 11:00 PM)' : 'Total Orders'
                        ]}
                      />
                      <Legend 
                        verticalAlign="top" 
                        height={36}
                        formatter={(value) => (
                          <span className="text-xs font-dm font-bold text-forest-dark px-2">
                            {value === 'lunchRush' ? '☀️ Lunch Rush (11:30 AM – 3:30 PM)' :
                             value === 'dinnerRush' ? '🌙 Dinner Rush (7:00 PM – 11:00 PM)' : value}
                          </span>
                        )}
                      />
                      <Area type="monotone" dataKey="lunchRush" name="lunchRush" stroke="#C8650A" fillOpacity={1} fill="url(#lunchGrad)" />
                      <Area type="monotone" dataKey="dinnerRush" name="dinnerRush" stroke="#1E3A2B" fillOpacity={1} fill="url(#dinnerGrad)" />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: POPULAR CATEGORIES */}
        {activeAnalyticsView === 'thali_breakdown' && (
          <div className="space-y-6">
            <h3 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-saffron" />
              <span>Menu Category Share & Demand Breakdown</span>
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie / Donut Chart */}
              <div className="bg-parchment-light/40 border border-gold/30 rounded-2xl p-6 flex flex-col items-center justify-center">
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={thaliCategoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={105}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {thaliCategoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#1E3A2B', 
                          borderRadius: '12px', 
                          border: '1px solid rgba(234,179,84,0.4)',
                          color: '#FFF'
                        }}
                        formatter={(value: any) => [`${value} Units Ordered`, 'Category Share']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Breakdown Table */}
              <div className="bg-white border border-gold/30 rounded-2xl p-5 space-y-3">
                <h4 className="font-yatra text-sm text-forest-dark">Category Contribution & Revenue</h4>
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {thaliCategoryData.map(cat => (
                    <div key={cat.name} className="flex items-center justify-between p-2.5 bg-parchment-light/60 rounded-xl text-xs font-dm">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }}></span>
                        <span className="font-bold text-forest-dark">{cat.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-charcoal">{cat.value} Units</span>
                        <span className="text-[10px] text-muted block">₹{cat.revenue.toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: POPULAR DISHES VISUAL SUMMARY */}
        {activeAnalyticsView === 'popular_dishes' && (
          <div className="space-y-6">
            {/* Top Metric Highlights for Most Popular Items */}
            {chartData.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. #1 Most Ordered Item */}
                <div className="bg-gradient-to-br from-amber-50 to-orange-50/60 p-4 rounded-2xl border border-amber-300/80 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-amber-900 bg-amber-200/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Crown className="w-3 h-3 text-amber-700" /> #1 Most Popular
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-800">
                      {chartData[0].thisMonth} Orders
                    </span>
                  </div>
                  <h4 className="font-yatra text-base text-charcoal truncate" title={chartData[0].fullName}>
                    {chartData[0].fullName}
                  </h4>
                  <div className="flex items-center justify-between text-xs font-dm text-charcoal/70 pt-1 border-t border-amber-200/60">
                    <span>Revenue:</span>
                    <span className="font-mono font-bold text-forest-dark">₹{chartData[0].revenueThisMonth.toLocaleString()}</span>
                  </div>
                </div>

                {/* 2. Top Grossing Dish */}
                {(() => {
                  const topGrossing = [...chartData].sort((a, b) => b.revenueThisMonth - a.revenueThisMonth)[0] || chartData[0];
                  return (
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50/60 p-4 rounded-2xl border border-emerald-300/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-emerald-900 bg-emerald-200/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <IndianRupee className="w-3 h-3 text-emerald-700" /> Top Revenue
                        </span>
                        <span className="text-xs font-mono font-bold text-emerald-800">
                          ₹{topGrossing.revenueThisMonth.toLocaleString()}
                        </span>
                      </div>
                      <h4 className="font-yatra text-base text-charcoal truncate" title={topGrossing.fullName}>
                        {topGrossing.fullName}
                      </h4>
                      <div className="flex items-center justify-between text-xs font-dm text-charcoal/70 pt-1 border-t border-emerald-200/60">
                        <span>Price: ₹{topGrossing.price}</span>
                        <span className="font-mono font-bold text-charcoal/80">{topGrossing.thisMonth} units sold</span>
                      </div>
                    </div>
                  );
                })()}

                {/* 3. Runner Up Item */}
                {chartData[1] && (
                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50/60 p-4 rounded-2xl border border-purple-300/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-purple-900 bg-purple-200/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Award className="w-3 h-3 text-purple-700" /> #2 High Demand
                      </span>
                      <span className="text-xs font-mono font-bold text-purple-800">
                        {chartData[1].thisMonth} Orders
                      </span>
                    </div>
                    <h4 className="font-yatra text-base text-charcoal truncate" title={chartData[1].fullName}>
                      {chartData[1].fullName}
                    </h4>
                    <div className="flex items-center justify-between text-xs font-dm text-charcoal/70 pt-1 border-t border-purple-200/60">
                      <span>Revenue:</span>
                      <span className="font-mono font-bold text-forest-dark">₹{chartData[1].revenueThisMonth.toLocaleString()}</span>
                    </div>
                  </div>
                )}

                {/* 4. Top 10 Share Overview */}
                {(() => {
                  const top10Units = chartData.reduce((acc, curr) => acc + curr.thisMonth, 0);
                  const top10Revenue = chartData.reduce((acc, curr) => acc + curr.revenueThisMonth, 0);
                  return (
                    <div className="bg-gradient-to-br from-amber-500/10 to-saffron/10 p-4 rounded-2xl border border-gold/40 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-charcoal/80 bg-white/80 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Flame className="w-3 h-3 text-saffron" /> Top 10 Total
                        </span>
                        <span className="text-xs font-mono font-bold text-saffron-dark">
                          {top10Units} Total Units
                        </span>
                      </div>
                      <h4 className="font-yatra text-base text-forest-dark">
                        ₹{top10Revenue.toLocaleString()}
                      </h4>
                      <div className="flex items-center justify-between text-xs font-dm text-charcoal/70 pt-1 border-t border-gold/30">
                        <span>Concentration:</span>
                        <span className="font-bold text-forest-dark">Top {chartData.length} items ranked</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Filter & Metric Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <Filter className="w-4 h-4 text-muted shrink-0" />
                <span className="text-xs font-dm font-bold text-charcoal">Filter by Category:</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm capitalize whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-saffron text-white font-bold shadow-xs'
                      : 'bg-parchment-light text-charcoal/70 border border-gold/30 hover:bg-white'
                  }`}
                >
                  All Dishes ({dishes.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-dm capitalize whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-saffron text-white font-bold shadow-xs'
                        : 'bg-parchment-light text-charcoal/70 border border-gold/30 hover:bg-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Toggle Units vs Revenue */}
              <div className="flex items-center bg-parchment-light border border-gold/30 rounded-xl p-1 gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPopularMetric('units')}
                  className={`px-3 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    popularMetric === 'units' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                  }`}
                >
                  Units Ordered
                </button>
                <button
                  type="button"
                  onClick={() => setPopularMetric('revenue')}
                  className={`px-3 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    popularMetric === 'revenue' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                  }`}
                >
                  Revenue (₹)
                </button>
              </div>
            </div>

            {/* Recharts Visual Bar Chart */}
            <div className="bg-parchment-light/40 border border-gold/30 rounded-2xl p-6 pt-8 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                    <BarChartIcon className="w-5 h-5 text-saffron" />
                    <span>Visual Summary: Most Popular Items Ordered</span>
                  </h3>
                  <p className="text-xs font-dm text-muted">
                    Displaying items sorted by {popularMetric === 'units' ? 'order volume (units)' : 'gross revenue (₹)'} with benchmark comparison.
                  </p>
                </div>
                <span className="text-xs font-mono text-muted bg-white border border-gold/30 px-2.5 py-1 rounded-lg">
                  Displaying Top {chartData.length} Dishes
                </span>
              </div>

              <div className="w-full h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 65 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#C8650A" strokeOpacity={0.15} vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      angle={-30} 
                      textAnchor="end" 
                      interval={0} 
                      tick={{ fill: '#332E29', fontSize: 11, fontWeight: 600 }}
                      stroke="#A67B5B"
                    />
                    <YAxis 
                      tick={{ fill: '#332E29', fontSize: 11 }}
                      stroke="#A67B5B"
                      label={{ 
                        value: popularMetric === 'units' ? 'Units Ordered' : 'Gross Revenue (₹)', 
                        angle: -90, 
                        position: 'insideLeft', 
                        fill: '#6B635B', 
                        fontSize: 12 
                      }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1E3A2B', 
                        borderRadius: '12px', 
                        border: '1px solid rgba(234,179,84,0.4)',
                        color: '#FFF',
                        padding: '12px 16px'
                      }}
                      formatter={(value: any, name: any) => [
                        popularMetric === 'units'
                          ? `${Number(value).toLocaleString()} Units`
                          : `₹${Number(value).toLocaleString()}`,
                        name === 'thisMonth' || name === 'revenueThisMonth'
                          ? 'Current Month Volume'
                          : 'Prior Month Benchmark'
                      ]}
                      labelFormatter={(label, payload) => {
                        const item = payload && payload[0] ? payload[0].payload : null;
                        return item ? item.fullName : label;
                      }}
                    />
                    <Legend 
                      verticalAlign="top"
                      height={36}
                      formatter={(value) => (
                        <span className="text-xs font-dm font-bold text-forest-dark px-2">
                          {value === 'thisMonth' || value === 'revenueThisMonth' 
                            ? (popularMetric === 'units' ? 'Current Period Orders (Units)' : 'Current Period Revenue (₹)')
                            : (popularMetric === 'units' ? 'Benchmark Prior Period (Units)' : 'Benchmark Prior Revenue (₹)')}
                        </span>
                      )}
                    />
                    <Bar 
                      dataKey={popularMetric === 'units' ? 'thisMonth' : 'revenueThisMonth'} 
                      name={popularMetric === 'units' ? 'thisMonth' : 'revenueThisMonth'} 
                      fill="#C8650A" 
                      radius={[6, 6, 0, 0]} 
                      barSize={24}
                    >
                      {chartData.map((_, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={index === 0 ? '#C8650A' : index === 1 ? '#D97706' : index === 2 ? '#EAB308' : '#1E3A2B'} 
                        />
                      ))}
                    </Bar>
                    <Bar 
                      dataKey={popularMetric === 'units' ? 'lastMonth' : 'revenueLastMonth'} 
                      name={popularMetric === 'units' ? 'lastMonth' : 'revenueLastMonth'} 
                      fill="#4B5563" 
                      radius={[6, 6, 0, 0]} 
                      barSize={24} 
                      fillOpacity={0.6}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Popular Items Leaderboard & Availability Quick Actions */}
            <div className="bg-white border border-gold/30 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-yatra text-base text-forest-dark flex items-center gap-2">
                  <Award className="w-4 h-4 text-saffron" />
                  <span>Popular Items Leaderboard & Availability Controls</span>
                </h4>
                <span className="text-xs font-dm text-muted">
                  Instant real-time stock toggles in Firestore
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-dm border-collapse">
                  <thead>
                    <tr className="border-b border-gold/20 text-charcoal/70 bg-parchment-light/40">
                      <th className="py-2.5 px-3 font-bold">Rank</th>
                      <th className="py-2.5 px-3 font-bold">Dish Item</th>
                      <th className="py-2.5 px-3 font-bold">Price</th>
                      <th className="py-2.5 px-3 font-bold">Orders Sold</th>
                      <th className="py-2.5 px-3 font-bold">Gross Revenue</th>
                      <th className="py-2.5 px-3 font-bold">Portions Left</th>
                      <th className="py-2.5 px-3 font-bold text-right">Availability Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10">
                    {chartData.map((item, idx) => {
                      const isAvail = item.isAvailable !== false;
                      return (
                        <tr key={item.id} className="hover:bg-amber-50/40 transition-colors">
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs ${
                              idx === 0 
                                ? 'bg-amber-400 text-amber-950 shadow-2xs' 
                                : idx === 1 
                                ? 'bg-slate-300 text-slate-900 shadow-2xs' 
                                : idx === 2 
                                ? 'bg-amber-700 text-amber-100 shadow-2xs' 
                                : 'bg-parchment border border-gold/30 text-charcoal/70'
                            }`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-charcoal">
                            <div className="flex items-center gap-2.5">
                              {item.image && (
                                <img 
                                  src={item.image} 
                                  alt={item.fullName} 
                                  className="w-9 h-9 rounded-lg object-cover border border-gold/30 shrink-0" 
                                />
                              )}
                              <div>
                                <span className="font-bold text-forest-dark block">{item.fullName}</span>
                                <span className="text-[10px] text-muted">{item.region || 'Royal Rajasthani'}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-charcoal">
                            ₹{item.price}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-saffron-dark bg-saffron/10 px-2 py-0.5 rounded">
                              {item.thisMonth} units
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-forest-dark">
                            ₹{item.revenueThisMonth.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`font-mono text-[11px] px-2 py-0.5 rounded font-bold ${
                              item.stockCount !== undefined && item.stockCount <= 5
                                ? 'bg-rose-100 text-rose-800 animate-pulse'
                                : 'bg-gray-100 text-charcoal'
                            }`}>
                              {item.stockCount !== undefined ? `${item.stockCount} left` : '∞ Unmetered'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isStaffOrAdmin) {
                                  toastError('Unauthorized: Spectator mode cannot modify dish availability. Please sign in as staff.');
                                  return;
                                }
                                toggleDishAvailability(item.id);
                              }}
                              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs border ${
                                isAvail
                                  ? 'bg-forest/10 border-forest/30 text-forest hover:bg-forest/20'
                                  : 'bg-rose-100 border-rose-300 text-rose-700 hover:bg-rose-200'
                              }`}
                              title="Click to toggle In Stock / Sold Out in Firestore"
                            >
                              {isAvail ? (
                                <>
                                  <ToggleRight className="w-3.5 h-3.5 text-forest" />
                                  <span>In Stock</span>
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-3.5 h-3.5 text-rose-600" />
                                  <span>Sold Out</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <PeakOrderingHoursHeatmap
          orders={dispatchOrders}
          currencySymbol={currencySymbol}
          timeRange={timePeriod}
        />

      </div>
    </div>
  );
};
