import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  Calendar, 
  Clock, 
  Search, 
  Filter, 
  RefreshCw, 
  Download, 
  IndianRupee, 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  Utensils, 
  Phone, 
  MapPin, 
  FileText, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Database,
  ArrowUpDown,
  Printer
} from 'lucide-react';
import { ReceiptGenerator } from '../cashier/ReceiptGenerator';
import { OrderReceiptPrintModal } from './OrderReceiptPrintModal';
import { EmptyOrdersState } from '../EmptyState';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import { 
  fetchCompletedOrdersFromFirestore, 
  subscribeToCompletedOrders 
} from '../../services/firebaseSyncService';
import { useToast } from '../../context/ToastContext';

export const CompletedOrdersTab: React.FC = () => {
  const { activeTenantId, activeTenant, restaurantName, currencySymbol } = useMenu();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();

  const [completedOrders, setCompletedOrders] = useState<DispatchOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  
  // Filters and sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7days' | '30days'>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'dine-in' | 'delivery' | 'pickup' | 'office-box'>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc'); // desc = newest first
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<DispatchOrder | null>(null);

  const tenantId = activeTenantId || getTenantSlug(activeTenant);

  // Fetch completed orders directly from Firestore
  const loadOrdersFromFirestore = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const orders = await fetchCompletedOrdersFromFirestore(tenantId);
      setCompletedOrders(orders);
      setLastFetchedAt(new Date());
      if (isManualRefresh) {
        toastSuccess(`Pulled ${orders.length} completed orders from Firestore.`);
      }
    } catch (err) {
      console.error('Error fetching completed orders:', err);
      toastError('Failed to pull completed orders from Firestore');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [tenantId, toastSuccess, toastError]);

  // Initial load and real-time subscription for completed orders
  useEffect(() => {
    loadOrdersFromFirestore(false);

    // Live subscription: updates whenever an order is marked delivered/completed
    const unsub = subscribeToCompletedOrders(
      tenantId,
      (liveCompleted) => {
        setCompletedOrders(liveCompleted);
        setLastFetchedAt(new Date());
      },
      (err) => {
        console.warn('Real-time completed orders subscription notice:', err);
      }
    );

    return () => unsub();
  }, [tenantId, loadOrdersFromFirestore]);

  // Filtering & Sorting
  const filteredOrders = useMemo(() => {
    let result = [...completedOrders];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(o => 
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.itemsSummary.toLowerCase().includes(q) ||
        (o.address && o.address.toLowerCase().includes(q))
      );
    }

    // Date range filter
    if (dateRange !== 'all') {
      const now = new Date();
      result = result.filter(o => {
        if (!o.createdAt) return false;
        const orderDate = new Date(o.createdAt);
        const diffMs = now.getTime() - orderDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (dateRange === 'today') return diffDays <= 1;
        if (dateRange === '7days') return diffDays <= 7;
        if (dateRange === '30days') return diffDays <= 30;
        return true;
      });
    }

    // Order type filter
    if (orderTypeFilter !== 'all') {
      result = result.filter(o => o.orderType === orderTypeFilter);
    }

    // Chronological sorting
    result.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [completedOrders, searchQuery, dateRange, orderTypeFilter, sortOrder]);

  // Performance Tracking Metrics
  const metrics = useMemo(() => {
    const totalCount = filteredOrders.length;
    const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const avgOrderValue = totalCount > 0 ? Math.round(totalRevenue / totalCount) : 0;
    
    // Channels breakdown
    const dineInCount = filteredOrders.filter(o => o.orderType === 'dine-in').length;
    const deliveryCount = filteredOrders.filter(o => o.orderType === 'delivery').length;
    const pickupCount = filteredOrders.filter(o => o.orderType === 'pickup').length;
    const officeBoxCount = filteredOrders.filter(o => o.orderType === 'office-box').length;

    return {
      totalCount,
      totalRevenue,
      avgOrderValue,
      dineInCount,
      deliveryCount,
      pickupCount,
      officeBoxCount
    };
  }, [filteredOrders]);

  // Export CSV
  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      toastInfo('No completed orders to export.');
      return;
    }

    const headers = ['Order ID', 'Completed Timestamp', 'Customer Name', 'Phone', 'Channel', 'Items', 'Total Amount', 'Table/Address'];
    const rows = filteredOrders.map(o => [
      o.id,
      new Date(o.createdAt).toLocaleString('en-IN'),
      `"${o.customerName}"`,
      `"${o.phone}"`,
      o.orderType,
      `"${(o.itemsSummary || '').replace(/"/g, '""')}"`,
      o.totalAmount,
      `"${(o.address || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Completed_Orders_${tenantId}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toastSuccess('Exported completed orders ledger to CSV');
  };

  const formatChannel = (type: string) => {
    switch (type) {
      case 'dine-in': return 'Dine-In Table';
      case 'delivery': return 'Home Delivery';
      case 'pickup': return 'Store Pickup';
      case 'office-box': return 'Office Subscription';
      default: return type;
    }
  };

  return (
    <div className="space-y-8 select-none">
      
      {/* 1. Header Banner & Database Sync Status */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 text-emerald-700 rounded-2xl border border-emerald-500/30">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-yatra text-forest-dark">Completed Orders & Fulfilment History</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold tracking-wide uppercase flex items-center gap-1">
                  <Database className="w-3 h-3 text-emerald-600" />
                  Firestore Live
                </span>
              </div>
              <p className="text-xs font-dm text-muted mt-0.5">
                Chronological ledger pulled directly from <strong>Firestore ({tenantId})</strong> for kitchen performance auditing.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => loadOrdersFromFirestore(true)}
              disabled={isRefreshing}
              className="px-3.5 py-2 rounded-xl bg-parchment-light hover:bg-white border border-gold/40 text-charcoal text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-saffron ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Pull Latest from Firestore'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 2. Performance Tracking KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30">
            <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Total Completed Orders</p>
            <p className="text-2xl font-yatra text-forest-dark mt-1">{metrics.totalCount} Orders</p>
            <p className="text-[10px] font-dm text-charcoal/70 mt-1 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              100% Fulfilled & Dispatched
            </p>
          </div>

          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30">
            <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Fulfilled Gross Revenue</p>
            <p className="text-2xl font-yatra text-saffron mt-1">
              {currencySymbol || '₹'}{metrics.totalRevenue.toLocaleString()}
            </p>
            <p className="text-[10px] font-dm text-charcoal/70 mt-1">
              Direct table & online sales
            </p>
          </div>

          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30">
            <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Average Order Value (AOV)</p>
            <p className="text-2xl font-yatra text-forest mt-1">
              {currencySymbol || '₹'}{metrics.avgOrderValue}
            </p>
            <p className="text-[10px] font-dm text-charcoal/70 mt-1">
              Per fulfilled dining session
            </p>
          </div>

          <div className="bg-parchment-light/70 p-4 rounded-2xl border border-gold/30">
            <p className="text-[11px] font-dm uppercase tracking-wider text-muted font-bold">Channel Breakdown</p>
            <div className="flex items-center gap-2 mt-2 text-xs font-mono">
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold" title="Dine-in">
                🍽️ {metrics.dineInCount}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold" title="Delivery">
                🛵 {metrics.deliveryCount}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold" title="Pickup">
                🛍️ {metrics.pickupCount}
              </span>
            </div>
            <p className="text-[10px] font-dm text-charcoal/60 mt-1.5">
              Dine-in vs Delivery vs Pickup
            </p>
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Chronological Controls */}
      <div className="bg-white border border-gold/40 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, guest, table..."
            className="w-full pl-9 pr-4 py-2 bg-parchment-light/40 border border-gold/40 rounded-xl text-xs font-dm text-charcoal focus:border-saffron focus:ring-1 focus:ring-saffron"
          />
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-2 flex-wrap w-full md:w-auto justify-end">
          <div className="flex items-center gap-1 bg-parchment-light p-1 rounded-xl border border-gold/30">
            <button
              type="button"
              onClick={() => setDateRange('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all ${
                dateRange === 'all' ? 'bg-saffron text-white shadow-2xs' : 'text-charcoal/70 hover:text-charcoal'
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => setDateRange('today')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all ${
                dateRange === 'today' ? 'bg-saffron text-white shadow-2xs' : 'text-charcoal/70 hover:text-charcoal'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateRange('7days')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all ${
                dateRange === '7days' ? 'bg-saffron text-white shadow-2xs' : 'text-charcoal/70 hover:text-charcoal'
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => setDateRange('30days')}
              className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all ${
                dateRange === '30days' ? 'bg-saffron text-white shadow-2xs' : 'text-charcoal/70 hover:text-charcoal'
              }`}
            >
              30 Days
            </button>
          </div>

          {/* Channel Selector */}
          <select
            value={orderTypeFilter}
            onChange={(e) => setOrderTypeFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:border-saffron"
          >
            <option value="all">All Channels</option>
            <option value="dine-in">Dine-In Table</option>
            <option value="delivery">Home Delivery</option>
            <option value="pickup">Store Pickup</option>
            <option value="office-box">Office Box</option>
          </select>

          {/* Sort Order Toggle */}
          <button
            type="button"
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="px-3 py-1.5 bg-parchment-light hover:bg-white border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Toggle Chronological Order"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-saffron" />
            <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* 4. Chronological Orders Table / List */}
      <div className="bg-white border border-gold/40 rounded-3xl shadow-md overflow-hidden">
        <div className="px-6 py-4 bg-parchment-light/60 border-b border-gold/20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-dm font-bold text-forest-dark">
            <span>Chronological Order Stream</span>
            <span className="px-2 py-0.5 rounded-md bg-forest/10 text-forest text-[11px] font-mono">
              {filteredOrders.length} Completed
            </span>
          </div>

          {lastFetchedAt && (
            <span className="text-[11px] font-mono text-muted">
              Last synced: {lastFetchedAt.toLocaleTimeString()}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-saffron animate-spin mx-auto" />
            <p className="font-dm text-sm text-charcoal/70">Pulling completed orders directly from Firestore...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <EmptyOrdersState
            title="No Completed Orders"
            description="Orders marked as 'Delivered' or 'Completed' in the Live Dispatch Queue will automatically archive here chronologically for audit tracking."
            categoryName="Archived Orders"
            onRefresh={() => loadOrdersFromFirestore(true)}
            onResetFilters={() => {
              setSearchQuery('');
              setOrderTypeFilter('all');
              setDateRange('all');
            }}
          />
        ) : (
          <div className="divide-y divide-gold/15">
            {filteredOrders.map((order, idx) => {
              const isExpanded = expandedOrderId === order.id;
              const dateObj = order.createdAt ? new Date(order.createdAt) : new Date();

              return (
                <div key={order.id} className="p-4 sm:p-5 hover:bg-parchment-light/20 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left Info: Index, Order ID, Date */}
                    <div className="flex items-start sm:items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-parchment-light border border-gold/40 text-[11px] font-mono font-bold text-muted flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-saffron bg-saffron/10 px-2 py-0.5 rounded-md border border-saffron/20">
                            #{order.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Completed
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-dm font-bold">
                            {formatChannel(order.orderType)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs font-dm text-muted mt-1.5 flex-wrap">
                          <span className="flex items-center gap-1 text-charcoal/80">
                            <Calendar className="w-3.5 h-3.5 text-gold" />
                            {dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <span className="flex items-center gap-1 text-charcoal/80">
                            <Clock className="w-3.5 h-3.5 text-gold" />
                            {dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {order.address && (
                            <span className="flex items-center gap-1 text-charcoal/80">
                              <MapPin className="w-3.5 h-3.5 text-forest" />
                              {order.address}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Middle Info: Customer & Dishes Summary */}
                    <div className="flex-1 lg:max-w-md">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-forest shrink-0" />
                        <span className="font-dm font-bold text-xs text-forest-dark">{order.customerName}</span>
                        {order.phone && (
                          <span className="text-[11px] font-mono text-muted">({order.phone})</span>
                        )}
                      </div>
                      <p className="text-xs font-dm text-charcoal/70 line-clamp-1 mt-0.5">
                        {order.itemsSummary}
                      </p>
                    </div>

                    {/* Right Info: Amount & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-gold/15">
                      <div className="text-right">
                        <span className="text-sm font-yatra text-forest-dark block font-bold">
                          {currencySymbol || '₹'}{order.totalAmount}
                        </span>
                        <span className="text-[10px] font-dm text-emerald-700 block font-medium">
                          Paid & Settled
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptOrder(order)}
                          className="p-2 rounded-xl bg-parchment-light hover:bg-white border border-gold/40 text-charcoal transition-colors cursor-pointer"
                          title="View Printable Receipt"
                        >
                          <FileText className="w-4 h-4 text-forest" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          className="p-2 rounded-xl bg-parchment-light hover:bg-white border border-gold/40 text-charcoal transition-colors cursor-pointer"
                          title={isExpanded ? 'Collapse' : 'Expand Details'}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 pt-4 border-t border-gold/20 bg-parchment-light/40 p-4 rounded-xl space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs font-dm">
                          <div>
                            <span className="text-[10px] font-bold text-muted uppercase block">Full Items Ordered</span>
                            <p className="text-charcoal font-medium mt-0.5 whitespace-pre-line">{order.itemsSummary}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-muted uppercase block">Guest & Seating</span>
                            <p className="text-charcoal mt-0.5">Guest: {order.customerName}</p>
                            <p className="text-charcoal">Location/Table: {order.address || 'Table Service'}</p>
                            <p className="text-charcoal">Phone: {order.phone}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-muted uppercase block">Audit Metadata</span>
                            <p className="text-charcoal mt-0.5">Database ID: {order.id}</p>
                            <p className="text-charcoal">Tenant: {tenantId}</p>
                            <p className="text-emerald-700 font-bold">Status: Fulfilled & Verified</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Printable Receipt Generator Modal */}
      {selectedReceiptOrder && (
        <OrderReceiptPrintModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
          defaultMode="receipt"
        />
      )}
    </div>
  );
};
