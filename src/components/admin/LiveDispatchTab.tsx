import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Calendar, Clock, MapPin, Phone, MessageSquare, 
  Trash2, CheckCircle, ChefHat, Bike, AlertCircle, RefreshCw, 
  Filter, IndianRupee, ShoppingBag, ClipboardList, Eye, CheckSquare, Square,
  LayoutGrid, Table as TableIcon, Truck, Printer
} from 'lucide-react';
import { EmptyOrdersState } from '../EmptyState';
import { useMenu, TableBooking, DispatchOrder } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { BulkOrderSelectionBar } from './BulkOrderSelectionBar';
import { BulkActions } from './BulkActions';
import { GlobalOrderSearchBar, OrderStatusFilter, OrderChannelFilter } from './GlobalOrderSearchBar';
import { OrderReceiptPrintModal } from './OrderReceiptPrintModal';

export const LiveDispatchTab: React.FC = () => {
  const { 
    tableBookings, 
    updateBookingStatus, 
    deleteBooking,
    dispatchOrders,
    updateOrderStatusById,
    deleteDispatchOrder,
    whatsappNumber,
    currencySymbol
  } = useMenu();
  const { success: toastSuccess, error: toastError } = useToast();
  const { confirm } = useConfirmDialog();

  const [historyFilter, setHistoryFilter] = useState<'all' | 'weekly' | 'monthly'>('all');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [channelFilter, setChannelFilter] = useState<OrderChannelFilter>('all');
  const [receiptOrder, setReceiptOrder] = useState<DispatchOrder | null>(null);

  // Active orders: received, preparing, or dispatched
  const activeOrders = dispatchOrders.filter(o => 
    o.status === 'received' || o.status === 'preparing' || o.status === 'dispatched'
  );

  // Filter active orders by search query, status filter, and dining channel
  const filteredActiveOrders = useMemo(() => {
    return activeOrders.filter(order => {
      // 1. Status Filter
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      // 2. Channel Filter
      if (channelFilter !== 'all' && order.orderType !== channelFilter) {
        return false;
      }

      // 3. Search Query (Customer Name, Order ID, Phone, Address, Items)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = order.customerName?.toLowerCase().includes(q);
        const matchId = order.id?.toLowerCase().includes(q);
        const matchPhone = order.phone?.toLowerCase().includes(q);
        const matchAddress = order.address?.toLowerCase().includes(q);
        const matchItems = order.itemsSummary?.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchPhone && !matchAddress && !matchItems) {
          return false;
        }
      }

      return true;
    });
  }, [activeOrders, statusFilter, channelFilter, searchQuery]);

  // Previous orders: delivered or cancelled
  const allPreviousOrders = dispatchOrders.filter(o => 
    o.status === 'delivered' || o.status === 'cancelled'
  );

  // Filter logic for previous orders
  const now = new Date();
  const filteredPreviousOrders = allPreviousOrders.filter(o => {
    if (historyFilter === 'all') return true;
    const orderDate = new Date(o.createdAt);
    const diffTime = Math.abs(now.getTime() - orderDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (historyFilter === 'weekly') return diffDays <= 7;
    if (historyFilter === 'monthly') return diffDays <= 30;
    return true;
  });

  const totalFilteredRevenue = filteredPreviousOrders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const formatOrderType = (type: string) => {
    switch (type) {
      case 'delivery': return 'Home Delivery';
      case 'pickup': return 'Store Pickup';
      case 'dine-in': return 'Dine-In Table';
      case 'office-box': return 'Office Box Subscription';
      default: return type;
    }
  };

  // Bulk Selection Calculations (based on filteredActiveOrders)
  const isAllSelected = filteredActiveOrders.length > 0 && selectedOrderIds.length === filteredActiveOrders.length;
  const selectedOrders = useMemo(() => {
    return filteredActiveOrders.filter(o => selectedOrderIds.includes(o.id));
  }, [filteredActiveOrders, selectedOrderIds]);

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
      setSelectedOrderIds(filteredActiveOrders.map(o => o.id));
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

  return (
    <div className="space-y-12">
      
      {/* SECTION 1: LIVE TABLE BOOKINGS & RESERVATIONS */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gold/20 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-forest/10 text-forest rounded-2xl border border-forest/20">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">
                Live Dining Hall & Table Bookings <span className="text-saffron">({tableBookings.length})</span>
              </h3>
              <p className="text-xs font-dm text-muted">Complete reservation details submitted by guests</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {tableBookings.map((booking) => (
              <motion.div
                key={booking.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-parchment-light/60 border border-gold/40 rounded-2xl p-5 space-y-4 hover:border-gold transition-all flex flex-col justify-between relative shadow-2xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-gold/20 pb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-saffron uppercase tracking-wider">{booking.id}</span>
                      <h4 className="font-yatra text-lg text-forest-dark">{booking.name}</h4>
                      <div className="flex items-center gap-1.5 text-xs font-dm text-charcoal/80 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-muted shrink-0" />
                        <span>{booking.phone}</span>
                      </div>
                    </div>
                    <span className="bg-saffron/15 text-saffron-dark font-yatra text-xs px-2.5 py-1 rounded-xl border border-saffron/30 shrink-0">
                      {booking.guests} Guests
                    </span>
                  </div>

                  <div className="space-y-2 text-xs font-dm pt-3 text-charcoal/80">
                    <div className="flex items-center justify-between">
                      <span className="text-muted flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-saffron" /> Date & Time:
                      </span>
                      <span className="font-bold">{booking.date} at {booking.time}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-saffron" /> Seating Area:
                      </span>
                      <span className="font-bold text-forest-dark">{booking.seatingArea}</span>
                    </div>
                    {booking.dietaryPreferences && (
                      <div className="bg-white/80 p-2 rounded-xl border border-gold/20 text-[11px]">
                        <strong className="text-forest block mb-0.5">Dietary / Sattvic Need:</strong>
                        <span>{booking.dietaryPreferences}</span>
                      </div>
                    )}
                    {booking.specialOccasion && (
                      <div className="text-[11px] text-saffron-dark font-medium italic">
                        ✦ Occasion: {booking.specialOccasion}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gold/20 flex items-center justify-between gap-2">
                  <select
                    value={booking.status}
                    onChange={(e) => updateBookingStatus(booking.id, e.target.value as any)}
                    className="bg-white border border-gold/40 rounded-xl px-3 py-1.5 text-xs font-dm font-bold text-forest-dark focus:outline-none focus:border-saffron cursor-pointer"
                  >
                    <option value="confirmed">🟢 Confirmed</option>
                    <option value="seated">🪑 Seated in Hall</option>
                    <option value="completed">✅ Completed</option>
                    <option value="cancelled">🔴 Cancelled</option>
                  </select>

                  <button
                    type="button"
                    onClick={async () => {
                      const confirmed = await confirm({
                        title: 'Delete Reservation?',
                        message: `Delete reservation for ${booking.name}?`,
                        confirmLabel: 'Delete',
                        tone: 'danger'
                      });
                      if (confirmed) {
                        deleteBooking(booking.id);
                      }
                    }}
                    className="p-2 text-crimson hover:bg-crimson/10 rounded-xl transition-all cursor-pointer border border-transparent hover:border-crimson/20"
                    title="Delete Booking"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {tableBookings.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted font-dm">
              No active table bookings currently listed.
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: ACTIVE LIVE ORDERS */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gold/20 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-saffron/15 text-saffron-dark rounded-2xl border border-saffron/20">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">
                Active Live Dispatch Orders <span className="text-saffron">({activeOrders.length})</span>
              </h3>
              <p className="text-xs font-dm text-muted">Orders currently in kitchen preparation or transit</p>
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-parchment p-1 rounded-xl border border-gold/30 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal hover:bg-white/60'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal hover:bg-white/60'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards View</span>
            </button>
          </div>
        </div>

        <div className="space-y-6">
          {/* Global Search and Filter Bar */}
          <GlobalOrderSearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            channelFilter={channelFilter}
            onChannelChange={setChannelFilter}
            totalOrdersCount={activeOrders.length}
            filteredOrdersCount={filteredActiveOrders.length}
            onClearFilters={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setChannelFilter('all');
            }}
          />

          {/* Quick Selection Summary Header */}
          <BulkOrderSelectionBar
            selectedCount={selectedOrderIds.length}
            totalSelectableCount={filteredActiveOrders.length}
            selectedTotalAmount={selectedTotalAmount}
            currencySymbol={currencySymbol || '₹'}
            isAllSelected={isAllSelected}
            onToggleSelectAll={toggleSelectAll}
            onClearSelection={clearSelection}
            onBatchUpdateStatus={handleBatchUpdateStatus}
            onBatchDelete={handleBatchDelete}
            isUpdating={isUpdating}
          />

          {viewMode === 'table' ? (
            /* Tabular Order List with Header Select-All and Row Checkboxes */
            <div className="overflow-x-auto rounded-2xl border border-gold/30 shadow-2xs">
              <table className="w-full text-left border-collapse font-dm">
                <thead>
                  <tr className="bg-parchment-light border-b border-gold/30 text-[11px] font-mono font-bold uppercase tracking-wider text-muted">
                    <th className="p-3.5 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={toggleSelectAll}
                        disabled={filteredActiveOrders.length === 0 || isUpdating}
                        aria-label="Select all orders in table"
                        className="w-4 h-4 rounded text-forest border-gold/50 focus:ring-forest cursor-pointer"
                      />
                    </th>
                    <th className="p-3.5">Order ID & Type</th>
                    <th className="p-3.5">Guest / Phone</th>
                    <th className="p-3.5">Items Summary</th>
                    <th className="p-3.5 text-right">Amount</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Dispatch Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/15 bg-white text-xs">
                  {filteredActiveOrders.map((order) => {
                    const isSelected = selectedOrderIds.includes(order.id);
                    return (
                      <tr
                        key={order.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-amber-50/70' : 'hover:bg-parchment-light/30'
                        }`}
                      >
                        <td className="p-3.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOrder(order.id)}
                            aria-label={`Select order ${order.id}`}
                            className="w-4 h-4 rounded text-forest border-gold/50 focus:ring-forest cursor-pointer"
                          />
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-saffron bg-saffron/10 px-2 py-0.5 rounded border border-saffron/20">
                              #{order.id}
                            </span>
                          </div>
                          <div className="mt-1">
                            <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-forest-dark bg-forest/10 px-1.5 py-0.5 rounded">
                              {formatOrderType(order.orderType)}
                            </span>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold text-charcoal">{order.customerName}</div>
                          <div className="text-muted text-[11px] font-mono">{order.phone}</div>
                          {order.address && (
                            <div className="text-[10px] text-muted flex items-center gap-1 mt-0.5 max-w-xs truncate">
                              <MapPin className="w-3 h-3 text-gold shrink-0" />
                              <span>{order.address}</span>
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 max-w-xs">
                          <p className="text-charcoal/85 line-clamp-2 text-[11px] leading-relaxed">
                            {order.itemsSummary}
                          </p>
                        </td>
                        <td className="p-3.5 text-right">
                          <span className="font-yatra text-sm font-bold text-charcoal">
                            ₹{order.totalAmount}
                          </span>
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border inline-block ${
                            order.status === 'dispatched'
                              ? 'bg-purple-100 text-purple-800 border-purple-300'
                              : order.status === 'preparing'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : order.status === 'delivered'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-stone-100 text-stone-700 border-stone-300'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Print Order Receipt / KOT Button */}
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(order)}
                              className="p-1.5 rounded-lg text-charcoal hover:text-forest hover:bg-forest/10 border border-gold/30 transition-all cursor-pointer shadow-2xs"
                              title="Print Clean Order Receipt / KOT"
                            >
                              <Printer className="w-3.5 h-3.5 text-forest" />
                            </button>

                            {order.status !== 'dispatched' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatusById(order.id, 'dispatched')}
                                className="px-2.5 py-1 rounded-lg text-[10px] font-dm font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1 cursor-pointer transition-all"
                                title="Mark order dispatched"
                              >
                                <Truck className="w-3 h-3" />
                                <span>Dispatch</span>
                              </button>
                            )}
                            {order.status !== 'delivered' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatusById(order.id, 'delivered')}
                                className="px-2.5 py-1 rounded-lg text-[10px] font-dm font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 cursor-pointer transition-all"
                                title="Mark order delivered"
                              >
                                <CheckCircle className="w-3 h-3" />
                                <span>Deliver</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredActiveOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-muted">
                        {searchQuery || statusFilter !== 'all' || channelFilter !== 'all'
                          ? 'No active orders match your search and filter criteria.'
                          : 'No active live orders in queue.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <AnimatePresence>
                {filteredActiveOrders.map((order) => {
                  const isSelected = selectedOrderIds.includes(order.id);
                  return (
                    <motion.div
                      key={order.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`bg-parchment-light/60 border rounded-2xl p-5 space-y-4 transition-all shadow-2xs ${
                        isSelected
                          ? 'border-amber-500 ring-2 ring-amber-400/40 bg-amber-50/60'
                          : 'border-gold/40 hover:border-gold'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-gold/20 pb-3">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOrder(order.id)}
                            aria-label={`Select order ${order.id}`}
                            className="w-4 h-4 mt-1 rounded text-forest border-gold/50 focus:ring-forest cursor-pointer"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-bold text-saffron bg-saffron/10 px-2 py-0.5 rounded border border-saffron/20">
                                #{order.id}
                              </span>
                            </div>
                            <h4 className="font-yatra text-lg text-forest-dark mt-1">{order.customerName}</h4>
                            <span className="text-xs font-dm text-charcoal/70">{order.phone}</span>
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(order)}
                              className="p-1 rounded-lg bg-white border border-gold/30 hover:bg-parchment text-forest-dark transition-all cursor-pointer shadow-2xs"
                              title="Print Clean Order Receipt / KOT"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <span className="bg-forest/15 text-forest-dark font-dm font-bold text-xs px-2.5 py-1 rounded-full border border-forest/30 inline-block">
                              {formatOrderType(order.orderType)}
                            </span>
                          </div>
                          <div className="font-yatra text-lg text-saffron">₹{order.totalAmount}</div>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs font-dm">
                        <div className="bg-white p-3 rounded-xl border border-gold/20">
                          <strong className="text-charcoal block mb-1">Ordered Sattvic Items:</strong>
                          <p className="text-charcoal/80 font-mono text-[11px] leading-relaxed">{order.itemsSummary}</p>
                        </div>
                        {order.address && (
                          <div className="flex items-start gap-1.5 text-muted">
                            <MapPin className="w-3.5 h-3.5 text-saffron shrink-0 mt-0.5" />
                            <span>{order.address}</span>
                          </div>
                        )}
                      </div>

                      {/* Status Progression Bar */}
                      <div className="pt-2">
                        <label className="block text-[10px] font-dm font-bold uppercase tracking-wider text-muted mb-1.5">
                          Update Dispatch Stage:
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 bg-white p-1.5 rounded-xl border border-gold/30">
                          {(['received', 'preparing', 'dispatched', 'delivered'] as const).map((stepLabel) => {
                            const isActive = order.status === stepLabel;
                            return (
                              <button
                                key={stepLabel}
                                type="button"
                                onClick={() => updateOrderStatusById(order.id, stepLabel)}
                                className={`py-1.5 px-2 rounded-lg text-[10px] font-dm font-bold uppercase tracking-wider transition-all cursor-pointer text-center ${
                                  isActive
                                    ? 'bg-forest text-white shadow-2xs'
                                    : 'hover:bg-parchment text-muted'
                                }`}
                              >
                                {stepLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {filteredActiveOrders.length === 0 && (
                <div className="col-span-full">
                  <EmptyOrdersState
                    title={searchQuery || statusFilter !== 'all' || channelFilter !== 'all' ? 'No Matching Orders' : 'No Active Orders in Queue'}
                    description={searchQuery || statusFilter !== 'all' || channelFilter !== 'all' ? 'Try adjusting your search keywords or resetting status filters.' : 'Live dine-in table scans, takeaways, and WhatsApp orders will immediately appear here with audio notifications.'}
                    categoryName="Live Dispatch Queue"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Floating Bulk Actions Footer Action Bar */}
        <BulkActions
          selectedCount={selectedOrderIds.length}
          totalSelectableCount={filteredActiveOrders.length}
          selectedTotalAmount={selectedTotalAmount}
          currencySymbol={currencySymbol || '₹'}
          onMarkAsDispatched={() => handleBatchUpdateStatus('dispatched')}
          onBulkStatusUpdate={(status) => handleBatchUpdateStatus(status)}
          onClearSelection={clearSelection}
          isUpdating={isUpdating}
        />
      </div>

      {/* SECTION 3: DATABASE OF PREVIOUS ORDERS (FILTERABLE) */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gold/20 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gold/20 text-charcoal rounded-2xl border border-gold/40">
              <Filter className="w-6 h-6 text-forest-dark" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">
                Database of Previous Orders
              </h3>
              <p className="text-xs font-dm text-muted">Archived delivered orders with financial filtration</p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-parchment-light p-1 rounded-xl border border-gold/40">
            {(['all', 'weekly', 'monthly'] as const).map((filterType) => (
              <button
                key={filterType}
                type="button"
                onClick={() => setHistoryFilter(filterType)}
                className={`px-4 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer uppercase tracking-wider ${
                  historyFilter === filterType
                    ? 'bg-forest text-white shadow-2xs'
                    : 'text-charcoal/70 hover:text-charcoal'
                }`}
              >
                {filterType === 'all' ? 'All History' : filterType === 'weekly' ? 'Weekly (7 Days)' : 'Monthly (30 Days)'}
              </button>
            ))}
          </div>
        </div>

        {/* Financial KPI Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-parchment-light border border-gold/30 rounded-2xl p-4">
            <span className="text-[10px] font-dm font-bold text-muted uppercase tracking-wider">Filtered Past Orders</span>
            <div className="text-2xl font-yatra text-forest-dark mt-1">{filteredPreviousOrders.length} Orders</div>
          </div>
          <div className="bg-parchment-light border border-gold/30 rounded-2xl p-4">
            <span className="text-[10px] font-dm font-bold text-muted uppercase tracking-wider">Filtered Revenue</span>
            <div className="text-2xl font-yatra text-saffron mt-1">₹{totalFilteredRevenue.toLocaleString()}</div>
          </div>
          <div className="bg-parchment-light border border-gold/30 rounded-2xl p-4">
            <span className="text-[10px] font-dm font-bold text-muted uppercase tracking-wider">Average Order Value</span>
            <div className="text-2xl font-yatra text-charcoal mt-1">
              ₹{filteredPreviousOrders.length ? Math.round(totalFilteredRevenue / filteredPreviousOrders.length) : 0}
            </div>
          </div>
        </div>

        {/* Table of Orders */}
        <div className="overflow-x-auto rounded-2xl border border-gold/30">
          <table className="w-full text-left border-collapse text-xs font-dm">
            <thead>
              <tr className="bg-parchment-dark/70 text-charcoal font-extrabold uppercase tracking-wider border-b border-gold/30">
                <th className="p-3.5">Order ID</th>
                <th className="p-3.5">Customer & Phone</th>
                <th className="p-3.5">Order Type</th>
                <th className="p-3.5">Items Summary</th>
                <th className="p-3.5">Total</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {filteredPreviousOrders.map((o) => (
                <tr key={o.id} className="hover:bg-parchment-light/40 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-saffron">{o.id}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-forest-dark">{o.customerName}</div>
                    <div className="text-muted text-[11px]">{o.phone}</div>
                  </td>
                  <td className="p-3.5">
                    <span className="bg-gold/20 text-charcoal px-2 py-0.5 rounded font-bold">
                      {formatOrderType(o.orderType)}
                    </span>
                  </td>
                  <td className="p-3.5 max-w-xs truncate text-charcoal/80 font-mono" title={o.itemsSummary}>
                    {o.itemsSummary}
                  </td>
                  <td className="p-3.5 font-yatra text-sm text-saffron">₹{o.totalAmount}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-1 rounded-full font-bold uppercase text-[10px] ${
                      o.status === 'delivered' ? 'bg-forest/15 text-forest border border-forest/30' : 'bg-crimson/15 text-crimson'
                    }`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(o)}
                        className="p-1.5 text-forest hover:text-forest-dark hover:bg-forest/10 rounded-lg transition-all cursor-pointer"
                        title="Print Clean Order Receipt / KOT"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmed = await confirm({
                            title: `Remove Order #${o.id}?`,
                            message: `Remove order record #${o.id} from the database?`,
                            confirmLabel: 'Remove Order',
                            tone: 'danger'
                          });
                          if (confirmed) {
                            deleteDispatchOrder(o.id);
                          }
                        }}
                        className="p-1.5 text-crimson/70 hover:text-crimson hover:bg-crimson/10 rounded-lg transition-all cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPreviousOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No previous orders match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <OrderReceiptPrintModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}
    </div>
  );
};
