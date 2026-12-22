import React, { useState, useMemo } from 'react';
import { getTenantDisplayName } from '../../utils/tenantDisplay';
import { openExternalSafely } from '../../utils/safeExternalLink';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, 
  MessageSquare, 
  Phone, 
  MapPin, 
  Calendar, 
  Clock, 
  Filter, 
  Search, 
  CheckCircle2, 
  ChefHat, 
  Bike, 
  Printer, 
  Trash2, 
  RefreshCw, 
  ExternalLink, 
  Plus, 
  FileText, 
  Download, 
  TrendingUp, 
  AlertCircle,
  X,
  Send,
  Sparkles,
  UtensilsCrossed
} from 'lucide-react';
import { EmptyOrdersState } from '../EmptyState';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { BulkOrderSelectionBar } from './BulkOrderSelectionBar';
import { BulkActions } from './BulkActions';
import { downloadOrdersAccountingCsv } from '../../utils/orderCsvExport';

export const OrderHistoryTab: React.FC = () => {
  const { 
    dispatchOrders, 
    updateOrderStatusById, 
    deleteDispatchOrder, 
    addDispatchOrder,
    activeTenant,
    restaurantName,
    currencySymbol,
    whatsappNumber
  } = useMenu();
  const { success: toastSuccess, error: toastError } = useToast();
  const { confirm } = useConfirmDialog();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'received' | 'preparing' | 'dispatched' | 'delivered' | 'cancelled'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'dine-in' | 'delivery' | 'pickup' | 'office-box'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  
  // Bulk selection state
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Modal states
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<DispatchOrder | null>(null);
  const [showAddOrderModal, setShowAddOrderModal] = useState(false);

  // New Order Form state
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newOrderType, setNewOrderType] = useState<'dine-in' | 'delivery' | 'pickup' | 'office-box'>('dine-in');
  const [newItemsSummary, setNewItemsSummary] = useState('');
  const [newTotalAmount, setNewTotalAmount] = useState<number>(350);
  const [newAddress, setNewAddress] = useState('Table 01');

  // Filtered orders calculation
  const filteredOrders = useMemo(() => {
    return dispatchOrders.filter(order => {
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = order.id.toLowerCase().includes(q);
        const matchesName = order.customerName.toLowerCase().includes(q);
        const matchesPhone = order.phone.toLowerCase().includes(q);
        const matchesItems = order.itemsSummary.toLowerCase().includes(q);
        const matchesAddress = order.address ? order.address.toLowerCase().includes(q) : false;
        if (!matchesId && !matchesName && !matchesPhone && !matchesItems && !matchesAddress) {
          return false;
        }
      }

      // Status filter
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      // Order Type filter
      if (typeFilter !== 'all' && order.orderType !== typeFilter) {
        return false;
      }

      // Date filter
      if (dateFilter !== 'all') {
        const orderDate = new Date(order.createdAt);
        const now = new Date();
        const diffMs = now.getTime() - orderDate.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (dateFilter === 'today' && diffDays > 1) return false;
        if (dateFilter === 'week' && diffDays > 7) return false;
        if (dateFilter === 'month' && diffDays > 30) return false;
      }

      return true;
    });
  }, [dispatchOrders, searchQuery, statusFilter, typeFilter, dateFilter]);

  // Aggregate Metrics
  const totalRevenue = useMemo(() => {
    return dispatchOrders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }, [dispatchOrders]);

  const activeOrdersCount = useMemo(() => {
    return dispatchOrders.filter(o => o.status === 'received' || o.status === 'preparing' || o.status === 'dispatched').length;
  }, [dispatchOrders]);

  const completedOrdersCount = useMemo(() => {
    return dispatchOrders.filter(o => o.status === 'delivered').length;
  }, [dispatchOrders]);

  // Bulk Selection Calculations & Batch Handlers
  const isAllSelected = filteredOrders.length > 0 && selectedOrderIds.length === filteredOrders.length;
  const selectedOrders = useMemo(() => {
    return filteredOrders.filter(o => selectedOrderIds.includes(o.id));
  }, [filteredOrders, selectedOrderIds]);

  const selectedTotalAmount = useMemo(() => {
    return selectedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  }, [selectedOrders]);

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredOrders.map(o => o.id));
    }
  };

  const clearSelection = () => {
    setSelectedOrderIds([]);
  };

  const handleBatchUpdateStatus = (status: DispatchOrder['status']) => {
    if (selectedOrderIds.length === 0) return;
    setIsUpdating(true);
    try {
      selectedOrderIds.forEach(id => {
        updateOrderStatusById(id, status);
      });
      toastSuccess(`Updated ${selectedOrderIds.length} orders to ${status.toUpperCase()}`);
      setSelectedOrderIds([]);
    } catch {
      toastError('Failed to batch update selected orders');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleBatchDelete = async () => {
    if (selectedOrderIds.length === 0) return;
    const confirmed = await confirm({
      title: `Delete ${selectedOrderIds.length} Orders?`,
      message: `Permanently delete ${selectedOrderIds.length} selected orders? This action cannot be undone.`,
      confirmLabel: 'Delete Orders',
      tone: 'danger'
    });
    if (!confirmed) return;
    setIsUpdating(true);
    try {
      selectedOrderIds.forEach(id => {
        deleteDispatchOrder(id);
      });
      toastSuccess(`Deleted ${selectedOrderIds.length} orders`);
      setSelectedOrderIds([]);
    } catch {
      toastError('Failed to delete selected orders');
    } finally {
      setIsUpdating(false);
    }
  };

  // Quick WhatsApp Status Message Generator
  const handleSendWhatsAppUpdate = (order: DispatchOrder) => {
    const cleanPhone = order.phone.replace(/[^0-9]/g, '');
    let statusText = '';
    switch (order.status) {
      case 'received':
        statusText = 'is confirmed and currently queued in our live kitchen.';
        break;
      case 'preparing':
        statusText = 'is being freshly prepared with pure cow ghee by our chefs.';
        break;
      case 'dispatched':
        statusText = order.orderType === 'dine-in' 
          ? 'is being served to your table now! Enjoy your meal.' 
          : 'has been dispatched and is on its way to you!';
        break;
      case 'delivered':
        statusText = 'has been completed. Thank you for dining with us! We hope to serve you again soon.';
        break;
      case 'cancelled':
        statusText = 'has been cancelled. Please contact our support if you have any questions.';
        break;
    }

    const message = `Namaste ${order.customerName}! 🙏\n\nUpdate from *${getTenantDisplayName(activeTenant, restaurantName)}*:\nYour Order *#${order.id}* ${statusText}\n\n*Items:* ${order.itemsSummary}\n*Total:* ${currencySymbol || '₹'}${order.totalAmount}\n\nThank you!`;
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    void openExternalSafely(waUrl);
  };

  // Add Manual Order Handler
  const handleCreateManualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newItemsSummary) return;

    addDispatchOrder({
      customerName: newCustName,
      phone: newCustPhone || '+91 99887 76655',
      orderType: newOrderType,
      itemsSummary: newItemsSummary,
      totalAmount: Number(newTotalAmount) || 250,
      address: newAddress,
      status: 'received'
    });

    setNewCustName('');
    setNewCustPhone('');
    setNewItemsSummary('');
    setNewTotalAmount(350);
    setNewAddress('Table 01');
    setShowAddOrderModal(false);
  };

  // Export CSV Handler (Exports exact displayed/filtered orders as structured accounting CSV)
  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      toastError('No displayed orders available to export.');
      return;
    }
    const currencyCode = currencySymbol === '$' ? 'USD' : currencySymbol === '€' ? 'EUR' : 'INR';
    const result = downloadOrdersAccountingCsv(filteredOrders, {
      restaurantName: getTenantDisplayName(activeTenant, restaurantName),
      currencyCode,
      filenamePrefix: 'restaurant_order_accounting',
    });
    toastSuccess(`Downloaded ${result.rowCount} order${result.rowCount === 1 ? '' : 's'} to ${result.filename}`);
  };

  const getStatusBadge = (status: DispatchOrder['status']) => {
    switch (status) {
      case 'received':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-dm font-bold border border-amber-300">🟡 Received</span>;
      case 'preparing':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-dm font-bold border border-blue-300">👨‍🍳 Kitchen Preparing</span>;
      case 'dispatched':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-dm font-bold border border-purple-300">🛵 Out / Served</span>;
      case 'delivered':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-dm font-bold border border-emerald-300">✅ Completed</span>;
      case 'cancelled':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-dm font-bold border border-rose-300">🔴 Cancelled</span>;
    }
  };

  return (
    <div className="space-y-8 select-none">
      
      {/* Top Banner & Metric Summary */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/40 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gold/20 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-dm font-bold border border-emerald-200 shadow-xs">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              <span>Live WhatsApp Integration Tracker (P0/P1)</span>
            </div>
            <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
              WhatsApp Order History & KOT Dispatch
            </h2>
            <p className="font-dm text-xs sm:text-sm text-charcoal/80">
              Track incoming guest orders placed via QR codes and WhatsApp checkout, update real-time fulfillment status, and generate KOT kitchen receipts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddOrderModal(true)}
              className="px-4 py-2.5 rounded-2xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Log Manual Order</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredOrders.length === 0}
              className="px-4 py-2.5 rounded-2xl bg-parchment text-charcoal text-xs font-dm font-bold hover:bg-gold/20 transition-all border border-gold/40 flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-parchment-light/80 border border-gold/30 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm text-muted uppercase font-bold tracking-wider">Total Orders Logged</p>
              <h3 className="font-yatra text-2xl text-charcoal mt-0.5">{dispatchOrders.length}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-gold/15 text-gold-dark">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm text-emerald-800 uppercase font-bold tracking-wider">Active In Kitchen</p>
              <h3 className="font-yatra text-2xl text-emerald-900 mt-0.5">{activeOrdersCount}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-200/50 text-emerald-800">
              <ChefHat className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm text-blue-800 uppercase font-bold tracking-wider">Completed / Delivered</p>
              <h3 className="font-yatra text-2xl text-blue-900 mt-0.5">{completedOrdersCount}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-200/50 text-blue-800">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-saffron-light/60 border border-saffron/30 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-dm text-saffron-dark uppercase font-bold tracking-wider">Total Sales Volume</p>
              <h3 className="font-yatra text-2xl text-saffron-dark mt-0.5">
                {currencySymbol || '₹'}{totalRevenue.toLocaleString()}
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-saffron/15 text-saffron-dark">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search Box */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Track ID, customer, phone, items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-parchment-light/60 border border-gold/40 rounded-xl text-xs font-dm focus:outline-none focus:border-saffron"
            />
            {searchQuery && (
              <button 
                type="button" 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-parchment-light/60 border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-saffron cursor-pointer"
            >
              <option value="all">Status: All Orders</option>
              <option value="received">🟡 Received (Pending)</option>
              <option value="preparing">👨‍🍳 Kitchen Preparing</option>
              <option value="dispatched">🛵 Out for Delivery / Served</option>
              <option value="delivered">✅ Delivered / Completed</option>
              <option value="cancelled">🔴 Cancelled</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="md:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-parchment-light/60 border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-saffron cursor-pointer"
            >
              <option value="all">Type: All Channels</option>
              <option value="dine-in">🍽️ Dine-In (Table QR)</option>
              <option value="delivery">🛵 Home Delivery</option>
              <option value="pickup">🛍️ Takeaway / Pickup</option>
              <option value="office-box">🍱 Office Box Meal</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="md:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="w-full px-3 py-2 bg-parchment-light/60 border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-saffron cursor-pointer"
            >
              <option value="all">Date: All Time</option>
              <option value="today">Today</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-dm text-muted pt-1">
          <span>Showing <strong>{filteredOrders.length}</strong> of {dispatchOrders.length} recorded orders</span>
          {(searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || dateFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTypeFilter('all');
                setDateFilter('all');
              }}
              className="text-saffron font-bold hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Orders List / Cards */}
      {filteredOrders.length === 0 ? (
        <EmptyOrdersState
          title="No WhatsApp Orders Found"
          description="There are no orders matching your selected status, delivery type, or date criteria. Live orders placed from the menu or scanned tables appear here in real time."
          categoryName="Order Dispatch History"
          onResetFilters={() => {
            setSearchQuery('');
            setStatusFilter('all');
            setTypeFilter('all');
            setDateFilter('all');
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Bulk Selection and Batch Action Bar */}
          <BulkOrderSelectionBar
            selectedCount={selectedOrderIds.length}
            totalSelectableCount={filteredOrders.length}
            selectedTotalAmount={selectedTotalAmount}
            currencySymbol={currencySymbol || '₹'}
            isAllSelected={isAllSelected}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={clearSelection}
            onBatchUpdateStatus={handleBatchUpdateStatus}
            onBatchDelete={handleBatchDelete}
            isUpdating={isUpdating}
          />

          <AnimatePresence>
            {filteredOrders.map((order) => {
              const isSelected = selectedOrderIds.includes(order.id);
              const formattedDate = new Date(order.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className={`bg-white rounded-2xl border p-5 shadow-sm transition-all space-y-4 ${
                    isSelected
                      ? 'border-amber-500 ring-2 ring-amber-400/40 bg-amber-50/40'
                      : 'border-gold/40 hover:border-gold'
                  }`}
                >
                  {/* Top Line: Checkbox, ID, Date, Status, Type */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gold/20 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOrder(order.id)}
                        aria-label={`Select order ${order.id}`}
                        className="w-4 h-4 rounded text-forest border-gold/50 focus:ring-forest cursor-pointer mr-1"
                      />
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-parchment-dark/50 text-charcoal border border-gold/30">
                        #{order.id}
                      </span>
                      <span className="text-xs font-dm text-muted flex items-center gap-1">
                        <Clock className="w-3 h-3 text-saffron" />
                        {formattedDate}
                      </span>
                      <span className="text-xs font-dm font-bold px-2 py-0.5 rounded-md bg-parchment text-charcoal/80 border border-gold/20">
                        {order.orderType === 'dine-in' ? '🍽️ Dine-In' : order.orderType === 'delivery' ? '🛵 Delivery' : order.orderType === 'pickup' ? '🛍️ Pickup' : '🍱 Office Box'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {getStatusBadge(order.status)}
                      <span className="font-yatra text-lg text-forest-dark font-bold pl-2 border-l border-gold/20">
                        {currencySymbol || '₹'}{order.totalAmount}
                      </span>
                    </div>
                  </div>

                  {/* Middle Line: Customer Info & Items Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    
                    {/* Customer & Location */}
                    <div className="md:col-span-4 space-y-1.5 text-xs font-dm">
                      <div className="font-bold text-sm text-charcoal flex items-center gap-1.5">
                        <span>{order.customerName}</span>
                      </div>
                      <div className="text-muted flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-forest" />
                        <span>{order.phone}</span>
                      </div>
                      {order.address && (
                        <div className="text-charcoal/80 flex items-start gap-1.5 bg-parchment-light/60 p-2 rounded-lg border border-gold/20">
                          <MapPin className="w-3.5 h-3.5 text-saffron shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{order.address}</span>
                        </div>
                      )}
                    </div>

                    {/* Ordered Items Breakdown */}
                    <div className="md:col-span-5 space-y-1">
                      <span className="text-[11px] font-dm text-muted uppercase font-bold tracking-wider">Ordered Items:</span>
                      <div className="p-2.5 bg-parchment/40 rounded-xl border border-gold/20 text-xs font-dm text-charcoal leading-relaxed font-medium">
                        {order.itemsSummary}
                      </div>
                    </div>

                    {/* Status Changer & Quick Actions */}
                    <div className="md:col-span-3 space-y-2 flex flex-col justify-end">
                      <label className="text-[11px] font-dm text-muted uppercase font-bold tracking-wider">Update Status:</label>
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatusById(order.id, e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-gold/40 rounded-xl text-xs font-dm font-bold text-forest-dark focus:outline-none focus:border-saffron cursor-pointer"
                      >
                        <option value="received">🟡 Received (Pending)</option>
                        <option value="preparing">👨‍🍳 Kitchen Preparing</option>
                        <option value="dispatched">🛵 Out for Delivery / Served</option>
                        <option value="delivered">✅ Delivered / Completed</option>
                        <option value="cancelled">🔴 Cancelled</option>
                      </select>

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSendWhatsAppUpdate(order)}
                          title="Send Status Update on WhatsApp"
                          className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-dm font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>WhatsApp Update</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedReceiptOrder(order)}
                          title="Print Kitchen Order Ticket (KOT)"
                          className="p-1.5 rounded-lg bg-parchment text-charcoal border border-gold/30 hover:bg-gold/20 transition-all cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Order Record',
                              message: `Delete order record #${order.id}?`,
                              confirmLabel: 'Delete',
                              tone: 'danger',
                            });
                            if (ok) {
                              deleteDispatchOrder(order.id);
                              toastSuccess(`Order #${order.id} deleted.`);
                            }
                          }}
                          title="Delete Order Record"
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Floating Bulk Actions Footer Action Bar */}
      <BulkActions
        selectedCount={selectedOrderIds.length}
        totalSelectableCount={filteredOrders.length}
        selectedTotalAmount={selectedTotalAmount}
        currencySymbol={currencySymbol || '₹'}
        onMarkAsDispatched={() => handleBatchUpdateStatus('dispatched')}
        onBulkStatusUpdate={(status) => handleBatchUpdateStatus(status)}
        onClearSelection={clearSelection}
        isUpdating={isUpdating}
      />

      {/* MODAL: Printable Kitchen Order Ticket (KOT) */}
      <AnimatePresence>
        {selectedReceiptOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl border border-gold max-w-md w-full p-6 shadow-2xl space-y-6 relative"
            >
              <button
                type="button"
                onClick={() => setSelectedReceiptOrder(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-parchment hover:bg-gold/20 text-charcoal cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Thermal Receipt Style Box */}
              <div id="printable-kot" className="p-6 bg-parchment-light border-2 border-dashed border-charcoal/30 rounded-2xl font-mono text-xs space-y-4">
                <div className="text-center border-b border-charcoal/20 pb-3 space-y-1">
                  <h3 className="font-bold text-base uppercase">{getTenantDisplayName(activeTenant, restaurantName)}</h3>
                  <p className="text-[10px] text-muted">KITCHEN ORDER TICKET (KOT)</p>
                  <p className="text-[10px]">{new Date(selectedReceiptOrder.createdAt).toLocaleString()}</p>
                </div>

                <div className="flex justify-between text-xs border-b border-charcoal/20 pb-2">
                  <span>ORDER: #{selectedReceiptOrder.id}</span>
                  <span className="font-bold uppercase">[{selectedReceiptOrder.orderType}]</span>
                </div>

                <div className="space-y-1 text-xs border-b border-charcoal/20 pb-3">
                  <div className="flex justify-between">
                    <span className="text-muted">Customer:</span>
                    <span className="font-bold">{selectedReceiptOrder.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Contact:</span>
                    <span>{selectedReceiptOrder.phone}</span>
                  </div>
                  {selectedReceiptOrder.address && (
                    <div className="flex justify-between">
                      <span className="text-muted">Table / Dest:</span>
                      <span className="font-bold">{selectedReceiptOrder.address}</span>
                    </div>
                  )}
                </div>

                {/* Items */}
                <div className="space-y-1.5 border-b border-charcoal/20 pb-3">
                  <p className="font-bold text-[11px] uppercase tracking-wider text-muted">ITEMS TO PREPARE:</p>
                  <div className="font-sans text-xs space-y-1">
                    {selectedReceiptOrder.itemsSummary.split(', ').map((it, idx) => (
                      <div key={idx} className="flex justify-between font-bold">
                        <span>• {it}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center text-sm font-bold pt-1">
                  <span>GRAND TOTAL:</span>
                  <span>{currencySymbol || '₹'}{selectedReceiptOrder.totalAmount}</span>
                </div>

                <div className="text-center text-[10px] text-muted pt-2 border-t border-charcoal/20">
                  <p>*** WhatsApp Digital QR Menu ***</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-3 rounded-xl bg-forest text-white font-dm text-xs font-bold hover:bg-forest-dark transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print KOT Ticket</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceiptOrder(null)}
                  className="px-5 py-3 rounded-xl bg-parchment text-charcoal font-dm text-xs font-bold hover:bg-gold/20 transition-all border border-gold/30 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Log Manual Order */}
      <AnimatePresence>
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl border border-gold max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 relative"
            >
              <button
                type="button"
                onClick={() => setShowAddOrderModal(false)}
                className="absolute top-5 right-5 p-2 rounded-full bg-parchment hover:bg-gold/20 text-charcoal cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1">
                <h3 className="font-yatra text-2xl text-forest-dark">Log Manual WhatsApp / Counter Order</h3>
                <p className="text-xs font-dm text-muted">
                  Record orders taken over WhatsApp chat or counter for centralized kitchen tracking.
                </p>
              </div>

              <form onSubmit={handleCreateManualOrder} className="space-y-4 text-xs font-dm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-charcoal mb-1">Customer / Table Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Table 04 or Ananya S"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-charcoal mb-1">Customer Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. +91 98765 43210"
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-charcoal mb-1">Order Fulfillment Channel</label>
                    <select
                      value={newOrderType}
                      onChange={(e) => setNewOrderType(e.target.value as any)}
                      className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron cursor-pointer"
                    >
                      <option value="dine-in">🍽️ Dine-In (Table)</option>
                      <option value="delivery">🛵 Home Delivery</option>
                      <option value="pickup">🛍️ Takeaway / Pickup</option>
                      <option value="office-box">🍱 Office Box Meal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-charcoal mb-1">Total Bill Amount ({currencySymbol || '₹'})</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={newTotalAmount}
                      onChange={(e) => setNewTotalAmount(Number(e.target.value))}
                      className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Items Breakdown *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="e.g. 2x Dal Baati Churma, 1x Badam Thandai, 2x Roti"
                    value={newItemsSummary}
                    onChange={(e) => setNewItemsSummary(e.target.value)}
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron"
                  />
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Delivery Address or Table Number</label>
                  <input
                    type="text"
                    placeholder="e.g. Table 04 / Flat 301, Emerald Heights"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl focus:border-saffron"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddOrderModal(false)}
                    className="px-5 py-2.5 rounded-xl bg-parchment text-charcoal font-bold hover:bg-gold/20"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-forest text-white font-bold hover:bg-forest-dark shadow-xs"
                  >
                    Save & Queue Order
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
