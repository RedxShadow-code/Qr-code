import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { TrendingUp, PieChart as PieChartIcon, IndianRupee, Utensils } from 'lucide-react';
import type { DispatchOrder } from '../../context/MenuContext';
import {
  buildDailyRevenueSeries,
  buildTopDishesSeries
} from '../../utils/orderAnalyticsCharts';

interface OrderHistoryAnalyticsChartsProps {
  orders: DispatchOrder[];
  currencySymbol?: string;
  restaurantName?: string;
}

const PIE_COLORS = ['#1E3D2F', '#C8650A', '#B8860B', '#2563EB', '#0D9488', '#64748B'];

export const OrderHistoryAnalyticsCharts: React.FC<OrderHistoryAnalyticsChartsProps> = ({
  orders,
  currencySymbol = '₹',
  restaurantName = 'Restaurant'
}) => {
  const dailyRevenue = useMemo(() => buildDailyRevenueSeries(orders), [orders]);
  const topDishes = useMemo(() => buildTopDishesSeries(orders, 5), [orders]);

  const summary = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const avgTicket = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    return {
      orderCount: validOrders.length,
      totalRevenue: Math.round(totalRevenue),
      avgTicket
    };
  }, [orders]);

  return (
    <section
      aria-label="Manager Revenue and Dish Mix Insights"
      data-testid="order-history-analytics-charts"
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
    >
      <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-stone-200/80 space-y-6">
        {/* Section Header + Compact Metrics */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-dm font-bold text-emerald-800 uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
              <span>Manager Analytics · {restaurantName}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-yatra font-bold text-stone-900 mt-0.5">
              Daily Revenue Trend &amp; Top-Selling Dishes
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-dm">
            <div className="px-3.5 py-2 rounded-xl bg-parchment-light border border-stone-200/80">
              <span className="text-[10px] uppercase tracking-wider text-stone-500 block font-bold">
                Gross Revenue
              </span>
              <span className="text-sm font-bold text-stone-900 font-mono tabular-nums">
                {currencySymbol}{summary.totalRevenue.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-parchment-light border border-stone-200/80">
              <span className="text-[10px] uppercase tracking-wider text-stone-500 block font-bold">
                Completed / Live
              </span>
              <span className="text-sm font-bold text-stone-900 font-mono tabular-nums">
                {summary.orderCount} Orders
              </span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-parchment-light border border-stone-200/80">
              <span className="text-[10px] uppercase tracking-wider text-stone-500 block font-bold">
                Avg Ticket
              </span>
              <span className="text-sm font-bold text-amber-800 font-mono tabular-nums">
                {currencySymbol}{summary.avgTicket.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Empty state vs Recharts Grid */}
        {summary.orderCount === 0 ? (
          <div className="py-10 text-center space-y-2 bg-stone-50/70 rounded-2xl border border-stone-200/60">
            <Utensils className="w-6 h-6 text-amber-700 mx-auto" />
            <p className="text-sm font-dm font-bold text-stone-800">
              No completed or live order data to chart yet
            </p>
            <p className="text-xs font-dm text-stone-500">
              Once orders are placed for this restaurant, daily revenue trends and dish breakdowns appear automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Daily Revenue Trend LineChart */}
            <div
              data-testid="daily-revenue-line-chart-card"
              className="lg:col-span-7 bg-[#FAF7F2]/70 rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-dm font-bold text-stone-900">
                    Daily Revenue Trend
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-stone-500 tabular-nums">
                  {dailyRevenue.length} {dailyRevenue.length === 1 ? 'Day' : 'Days'}
                </span>
              </div>

              <div className="w-full h-64 min-h-[240px]">
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart
                    data={dailyRevenue}
                    margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                    <XAxis
                      dataKey="dateLabel"
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      stroke="#D6D3D1"
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      stroke="#D6D3D1"
                      tickFormatter={(v) => `${currencySymbol}${v}`}
                    />
                    <Tooltip
                      formatter={(value: any) => [
                        `${currencySymbol}${Number(value || 0).toLocaleString('en-IN')}`,
                        'Daily Revenue'
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '12px',
                        border: '1px solid #E7E5E4',
                        fontSize: '12px'
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Daily Revenue"
                      stroke="#1E3D2F"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#C8650A', stroke: '#1E3D2F', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#C8650A' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Top-Selling Dishes PieChart */}
            <div
              data-testid="top-dishes-pie-chart-card"
              className="lg:col-span-5 bg-[#FAF7F2]/70 rounded-2xl border border-stone-200/80 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-amber-700" />
                  <h3 className="text-sm font-dm font-bold text-stone-900">
                    Top-Selling Dishes
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-stone-500 tabular-nums">
                  By Units Sold
                </span>
              </div>

              {topDishes.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-xs font-dm text-stone-500">
                  No itemized dish quantities available.
                </div>
              ) : (
                <div className="w-full h-64 min-h-[240px]">
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={topDishes}
                        dataKey="quantity"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={42}
                        outerRadius={72}
                        paddingAngle={3}
                      >
                        {topDishes.map((entry, idx) => (
                          <Cell
                            key={`${entry.name}-${idx}`}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any, name: any, props: any) => [
                          `${value} sold (${props?.payload?.sharePct || 0}% · ${currencySymbol}${(props?.payload?.revenue || 0).toLocaleString('en-IN')})`,
                          String(name || '')
                        ]}
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '12px',
                          border: '1px solid #E7E5E4',
                          fontSize: '12px'
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        wrapperStyle={{ fontSize: '11px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
