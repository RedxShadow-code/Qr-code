import React, { useState, useEffect, useMemo } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, 
  Clock, 
  Calendar, 
  MapPin, 
  ChevronRight, 
  RefreshCw, 
  Search, 
  Filter, 
  CheckCircle2, 
  ChefHat, 
  Bike, 
  X, 
  Copy, 
  Check, 
  RotateCcw, 
  FileText, 
  Printer, 
  Utensils, 
  Sparkles, 
  ShieldCheck, 
  ExternalLink,
  Share2,
  AlertCircle,
  Flame,
  ArrowRight,
  TrendingUp,
  Receipt,
  Download,
  Table2,
  LayoutGrid
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMenu, DispatchOrder, OrderItemDetail } from '../../context/MenuContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { 
  fetchUserOrdersFromFirestore, 
  subscribeToUserOrders, 
  saveOrderToFirestore 
} from '../../services/firebaseSyncService';
import { triggerHaptic } from '../../utils/haptics';
import { OrderTrackerModal } from '../OrderTrackerModal';
import { parseOrderItemsSummary } from '../../utils/receiptGenerator';
import {
  computeOrderAccountingRow,
  downloadOrdersAccountingCsv
} from '../../utils/orderCsvExport';
import {
  buildHistoricalPrepStats,
  calculateOrderCompletionEstimate,
  OrderCompletionEstimate
} from '../../utils/orderPrepEstimate';

interface OrderHistoryProps {
  onClose?: () => void;
  isModal?: boolean;
}

export const OrderHistory: React.FC<OrderHistoryProps> = ({ onClose, isModal = false }) => {
  const { user, isAuthModalOpen, setIsAuthModalOpen } = useAuth();
  const { 
    activeTenant, 
    restaurantName, 
    currencySymbol, 
    startOrderTracking, 
    whatsappNumber,
    dispatchOrders = [],
    dishes = []
  } = useMenu();
  const { addToCart, setIsCartOpen, setOrderNotes } = useCart();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();

  const [orders, setOrders] = useState<DispatchOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest'>('newest');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  
  // Interactive modal states
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<DispatchOrder | null>(null);
  const [autoPrintPending, setAutoPrintPending] = useState<boolean>(false);
  const [activeTrackingId, setActiveTrackingId] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [isPlacingDemoOrder, setIsPlacingDemoOrder] = useState<boolean>(false);

  // Trigger thermal print preview after #printable-order-receipt mounts
  useEffect(() => {
    if (!selectedReceiptOrder || !autoPrintPending) return;
    const timer = window.setTimeout(() => {
      window.print();
      setAutoPrintPending(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [selectedReceiptOrder, autoPrintPending]);

  const handlePrintOrder = (order: DispatchOrder) => {
    triggerHaptic('light');
    setSelectedReceiptOrder(order);
    setAutoPrintPending(true);
  };

  // Load and subscribe to user orders from Cloud Firestore
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    // Initial fetch from Firestore
    fetchUserOrdersFromFirestore(user.uid, user.email, activeTenant?.id)
      .then(fetchedOrders => {
        // If Firestore had orders, populate
        if (fetchedOrders && fetchedOrders.length > 0) {
          setOrders(fetchedOrders);
        } else {
          // Merge with any orders matching user from MenuContext dispatchOrders or localStorage
          const localMatching = dispatchOrders.filter(
            o => o.userId === user.uid || (o.userEmail && o.userEmail === user.email)
          );
          setOrders(localMatching);
        }
      })
      .catch(err => {
        console.warn('[OrderHistory] Error fetching orders from Firestore:', err);
        // Fallback to local matching
        const localMatching = dispatchOrders.filter(
          o => o.userId === user.uid || (o.userEmail && o.userEmail === user.email)
        );
        setOrders(localMatching);
      })
      .finally(() => {
        setIsLoading(false);
      });

    // Real-time Firestore subscription
    const unsubscribe = subscribeToUserOrders(
      user.uid,
      (liveOrders) => {
        if (liveOrders && liveOrders.length > 0) {
          setOrders(liveOrders);
        }
      },
      (err) => {
        console.warn('[OrderHistory] Subscription warning:', err);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [user, activeTenant?.id, dispatchOrders]);

  // Refresh handler
  const handleRefresh = async () => {
    if (!user) return;
    setIsRefreshing(true);
    triggerHaptic('light');
    try {
      const freshOrders = await fetchUserOrdersFromFirestore(user.uid, user.email, activeTenant?.id);
      setOrders(freshOrders);
      toastSuccess('Order history refreshed from Firestore');
    } catch {
      toastError('Could not refresh orders. Please try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Copy Order ID to clipboard
  const handleCopyOrderId = (orderId: string) => {
    triggerHaptic('light');
    navigator.clipboard.writeText(orderId).then(() => {
      setCopiedOrderId(orderId);
      toastInfo(`Order reference ${orderId} copied`);
      setTimeout(() => setCopiedOrderId(null), 2500);
    });
  };

  // Repeat Order (Adds all available items from a previous order back into the customer's cart)
  const handleRepeatOrder = (order: DispatchOrder) => {
    triggerHaptic('success');

    const sourceItems: Array<{
      dishId?: string;
      name: string;
      price: number;
      quantity: number;
      spiceLevel?: string;
      notes?: string;
    }> =
      order.items && order.items.length > 0
        ? order.items.map(item => ({
            dishId: item.dishId || item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity || 1,
            spiceLevel: item.spiceLevel,
            notes: item.notes
          }))
        : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount).map(item => ({
            dishId: item.id,
            name: item.name,
            price: item.unitPrice,
            quantity: item.quantity || 1,
            spiceLevel: 'Medium',
            notes: item.notes || ''
          }));

    let addedItemCount = 0;
    const unavailableNames: string[] = [];

    sourceItems.forEach(item => {
      const normalizedName = item.name.trim().toLowerCase();
      const matchedDish = dishes.find(
        d =>
          (item.dishId && d.id === item.dishId) ||
          d.name.trim().toLowerCase() === normalizedName
      );

      if (matchedDish && (matchedDish.isAvailable === false || matchedDish.stockCount === 0)) {
        unavailableNames.push(matchedDish.name);
        return;
      }

      const qty = Math.max(1, item.quantity || 1);
      addToCart({
        dishId: matchedDish?.id || item.dishId || `dish-${normalizedName.replace(/\s+/g, '-')}`,
        name: matchedDish?.name || item.name,
        region: matchedDish?.region || 'Sattvic Kitchens',
        basePrice: matchedDish ? matchedDish.price : item.price,
        quantity: qty,
        spiceLevel: item.spiceLevel || 'Mild',
        components: [],
        specialRequest: item.notes || ''
      });
      addedItemCount += qty;
    });

    if (typeof setOrderNotes === 'function' && order.notes && order.notes.trim()) {
      setOrderNotes(order.notes.trim());
    }

    if (addedItemCount === 0 && unavailableNames.length > 0) {
      toastError(`Items from #${order.id} are currently sold out (${unavailableNames.join(', ')}).`);
      return;
    }

    const soldOutSuffix =
      unavailableNames.length > 0 ? ` (${unavailableNames.join(', ')} currently sold out)` : '';
    toastSuccess(`Added ${addedItemCount} item${addedItemCount === 1 ? '' : 's'} from #${order.id} to your cart.${soldOutSuffix}`);
    setIsCartOpen(true);
    if (onClose) onClose();
  };

  // Create a realistic sample order directly in Firestore to test immediate roundtrip
  const handleCreateSampleOrder = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    setIsPlacingDemoOrder(true);
    triggerHaptic('success');

    const sampleItems: OrderItemDetail[] = [
      {
        id: 'dish-paneer-tikka-shk',
        dishId: 'dish-paneer-tikka',
        name: 'Royal Shahi Paneer (Sattvic)',
        price: 260,
        quantity: 1,
        spiceLevel: 'Medium',
        dietary: 'Sattvic',
        notes: 'Made with fresh A2 Gir Cow Mawa, no onion/garlic',
        itemTotal: 260
      },
      {
        id: 'dish-butter-roti-shk',
        dishId: 'dish-butter-roti',
        name: 'Desi Ghee Tandoori Roti',
        price: 35,
        quantity: 3,
        spiceLevel: 'None',
        dietary: 'Sattvic',
        notes: 'Crispy and hot',
        itemTotal: 105
      },
      {
        id: 'dish-kesar-kheer-shk',
        dishId: 'dish-kesar-kheer',
        name: 'Vrindavan Kesar Kheer',
        price: 135,
        quantity: 1,
        spiceLevel: 'None',
        dietary: 'Sattvic',
        notes: 'Garnished with Kashmiri saffron and pistachios',
        itemTotal: 135
      }
    ];

    const grandTotal = 500;
    const sampleOrder: DispatchOrder = {
      id: `SHK-${Math.floor(200000 + Math.random() * 800000)}`,
      tenantId: getTenantSlug(activeTenant),
      restaurantId: getTenantSlug(activeTenant),
      restaurantName: getTenantDisplayName(activeTenant, restaurantName),
      userId: user.uid,
      userEmail: user.email || '',
      customerName: user.name || 'Valued Diner',
      phone: user.phone || '+91 98765 43210',
      orderType: 'dine-in',
      tableNumber: 4,
      itemsSummary: sampleItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
      items: sampleItems,
      totalAmount: grandTotal,
      subtotal: grandTotal,
      taxAmount: 25,
      address: 'Dine-In • Table 04 (Vrindavan Courtyard)',
      status: 'preparing',
      priority: 'high',
      isPriority: true,
      paymentMethod: 'UPI (Confirmed)',
      paymentStatus: 'paid',
      createdAt: new Date().toISOString()
    };

    try {
      await saveOrderToFirestore(getTenantSlug(activeTenant), sampleOrder);
      setOrders(prev => [sampleOrder, ...prev]);
      toastSuccess(`Sample order #${sampleOrder.id} saved to Cloud Firestore!`);
    } catch (err) {
      console.error('[OrderHistory] Failed to create demo order:', err);
      toastError('Could not save sample order to Firestore.');
    } finally {
      setIsPlacingDemoOrder(false);
    }
  };

  // Filtered & Sorted orders list
  const filteredOrders = useMemo(() => {
    return orders
      .filter(order => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesId = order.id.toLowerCase().includes(q);
          const matchesSummary = order.itemsSummary?.toLowerCase().includes(q);
          const matchesRestaurant = order.restaurantName?.toLowerCase().includes(q);
          const matchesItems = order.items?.some(i => i.name.toLowerCase().includes(q));
          if (!matchesId && !matchesSummary && !matchesRestaurant && !matchesItems) {
            return false;
          }
        }

        // Status filter
        if (statusFilter === 'active') {
          return ['received', 'preparing', 'dispatched'].includes(order.status);
        }
        if (statusFilter === 'delivered') {
          return ['delivered', 'completed'].includes(order.status);
        }
        if (statusFilter === 'cancelled') {
          return order.status === 'cancelled';
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        }
        if (sortBy === 'highest') {
          return (b.totalAmount || 0) - (a.totalAmount || 0);
        }
        return 0;
      });
  }, [orders, searchQuery, statusFilter, sortBy]);

  // Historical prep stats & per-order Estimated Completion Time map
  const historicalPrepStats = useMemo(
    () => buildHistoricalPrepStats([...dispatchOrders, ...orders], dishes),
    [dispatchOrders, orders, dishes]
  );

  const completionEstimatesById = useMemo(() => {
    const map = new Map<string, OrderCompletionEstimate>();
    for (const order of orders) {
      map.set(order.id, calculateOrderCompletionEstimate(order, dishes, historicalPrepStats));
    }
    return map;
  }, [orders, dishes, historicalPrepStats]);

  // Aggregate user order analytics
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const activeOrders = orders.filter(o => ['received', 'preparing', 'dispatched'].includes(o.status)).length;
    return { totalOrders, totalSpent, activeOrders };
  }, [orders]);

  // Accounting summary for currently displayed filteredOrders
  const displayedAccountingTotals = useMemo(() => {
    return filteredOrders.reduce(
      (acc, order) => {
        const row = computeOrderAccountingRow(order, {
          restaurantName: getTenantDisplayName(activeTenant, restaurantName),
        });
        acc.subtotal += row.taxableSubtotal;
        acc.gst += row.totalGst;
        acc.grandTotal += row.grandTotal;
        return acc;
      },
      { subtotal: 0, gst: 0, grandTotal: 0 }
    );
  }, [filteredOrders, activeTenant?.name, restaurantName]);

  const handleDownloadCsv = () => {
    if (filteredOrders.length === 0) {
      toastInfo('No displayed orders to export to CSV.');
      return;
    }
    triggerHaptic('light');
    const currencyCode =
      currencySymbol === '$' ? 'USD' : currencySymbol === '€' ? 'EUR' : 'INR';
    const result = downloadOrdersAccountingCsv(filteredOrders, {
      restaurantName: getTenantDisplayName(activeTenant, restaurantName),
      currencyCode,
      filenamePrefix: 'order_history_accounting',
    });
    toastSuccess(`Downloaded ${result.rowCount} order${result.rowCount === 1 ? '' : 's'} as ${result.filename}`);
  };

  // Format timestamp utility
  const formatTimestamp = (isoDate: string) => {
    if (!isoDate) return { full: 'Recently', relative: '' };
    try {
      const date = new Date(isoDate);
      const full = date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.round(diffMs / (1000 * 60));
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

      let relative = '';
      if (diffMins < 5) relative = 'Just now';
      else if (diffMins < 60) relative = `${diffMins}m ago`;
      else if (diffHours < 24) relative = `${diffHours}h ago`;
      else if (diffDays === 1) relative = 'Yesterday';
      else relative = `${diffDays}d ago`;

      return { full, relative };
    } catch {
      return { full: isoDate, relative: '' };
    }
  };

  // Helper for status badge presentation
  const getStatusBadge = (status: DispatchOrder['status']) => {
    switch (status) {
      case 'received':
        return {
          label: 'Order Placed',
          bg: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500',
          icon: <Clock className="w-3.5 h-3.5" />
        };
      case 'preparing':
        return {
          label: 'In The Kitchen',
          bg: 'bg-orange-100 text-orange-900 border-orange-300',
          dot: 'bg-orange-500 animate-pulse',
          icon: <Flame className="w-3.5 h-3.5 text-orange-600" />
        };
      case 'dispatched':
        return {
          label: 'Dispatched / On Table',
          bg: 'bg-blue-100 text-blue-900 border-blue-300',
          dot: 'bg-blue-500 animate-pulse',
          icon: <Bike className="w-3.5 h-3.5 text-blue-600" />
        };
      case 'delivered':
        return {
          label: 'Delivered & Enjoyed',
          bg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          dot: 'bg-emerald-500',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          bg: 'bg-rose-100 text-rose-900 border-rose-300',
          dot: 'bg-rose-500',
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
        };
      default:
        return {
          label: 'Confirmed',
          bg: 'bg-stone-100 text-stone-800 border-stone-300',
          dot: 'bg-stone-500',
          icon: <Clock className="w-3.5 h-3.5" />
        };
    }
  };

  return (
    <div className={`w-full max-w-5xl mx-auto ${isModal ? 'p-4 sm:p-6' : 'px-4 py-8 sm:px-6 lg:px-8'}`}>
      
      {/* 1. Header Bar with Firestore Connectivity Badge */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200/80 mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-amber-100/50 via-amber-50/20 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-dm font-bold bg-amber-100 text-amber-900 border border-amber-200">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-700" />
                Customer Account Portal
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Cloud Firestore Synced
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-yatra font-bold text-stone-900 tracking-tight">
              Past Orders & Live Tickets
            </h1>
            <p className="text-sm font-dm text-stone-600 mt-1 max-w-xl">
              Real-time synchronized history of all your dine-in feasts, takeaway pickups, and office orders with item breakdowns and downloadable tax receipts.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {user && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={filteredOrders.length === 0}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-emerald-700/20 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-dm font-semibold transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
                  title="Download displayed orders as a structured restaurant accounting CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-dm font-semibold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  title="Fetch latest updates from Firestore"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-amber-700 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Syncing...' : 'Sync Firestore'}</span>
                </button>
              </>
            )}

            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* User Account Info Bar (if signed in) */}
        {user ? (
          <div className="mt-6 pt-5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 text-white flex items-center justify-center font-bold font-dm shadow-xs">
                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                  <span>{user.name || 'Valued Diner'}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 capitalize">
                    {user.role || 'Guest'}
                  </span>
                </div>
                <div className="text-xs text-stone-500 font-mono">
                  {user.email}
                </div>
              </div>
            </div>

            {/* Quick aggregate counters */}
            <div className="flex items-center gap-3 sm:gap-6">
              <div className="text-right">
                <div className="text-[11px] font-dm text-stone-500 uppercase tracking-wider">Total Orders</div>
                <div className="text-lg font-bold font-mono text-stone-900">{stats.totalOrders}</div>
              </div>
              <div className="h-8 w-px bg-stone-200" />
              <div className="text-right">
                <div className="text-[11px] font-dm text-stone-500 uppercase tracking-wider">Lifetime Spend</div>
                <div className="text-lg font-bold font-mono text-amber-700">
                  {currencySymbol}{stats.totalSpent.toLocaleString()}
                </div>
              </div>
              {stats.activeOrders > 0 && (
                <>
                  <div className="h-8 w-px bg-stone-200" />
                  <div className="text-right">
                    <div className="text-[11px] font-dm text-stone-500 uppercase tracking-wider">Active Tickets</div>
                    <div className="text-lg font-bold font-mono text-orange-600 flex items-center gap-1 justify-end">
                      <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                      {stats.activeOrders} Live
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Unauthenticated State (Prompt to Log In) */}
      {!user ? (
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-stone-200/80 shadow-sm"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4 border border-amber-200 shadow-xs">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-yatra text-stone-900 mb-2">
            Sign In to View Your Past Orders
          </h2>
          <p className="text-sm font-dm text-stone-600 max-w-md mx-auto mb-6 leading-relaxed">
            Please log in with your email or Google account to access your personal order history, track active kitchen tickets in real-time, and easily reorder your favorite meals.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setIsAuthModalOpen(true);
              }}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-amber-700 to-amber-800 text-white font-dm font-bold text-sm hover:from-amber-800 hover:to-amber-900 shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Log In or Register</span>
            </button>
            <button
              type="button"
              onClick={handleCreateSampleOrder}
              disabled={isPlacingDemoOrder}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 border border-stone-300"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>Sign In to Try Demo Order</span>
            </button>
          </div>

          {/* Value props preview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto mt-10 pt-8 border-t border-stone-100 text-left">
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60">
              <Clock className="w-4 h-4 text-amber-700 mb-1.5" />
              <div className="font-bold text-xs text-stone-900">Live Stage Tracking</div>
              <div className="text-[11px] text-stone-500">Watch your ticket progress from chef stove to table</div>
            </div>
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60">
              <RotateCcw className="w-4 h-4 text-amber-700 mb-1.5" />
              <div className="font-bold text-xs text-stone-900">1-Click Reordering</div>
              <div className="text-[11px] text-stone-500">Add beloved dishes and notes straight back to your cart</div>
            </div>
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/60">
              <Receipt className="w-4 h-4 text-amber-700 mb-1.5" />
              <div className="font-bold text-xs text-stone-900">Itemized Tax Invoices</div>
              <div className="text-[11px] text-stone-500">Instant GST breakdown and thermal print receipts</div>
            </div>
          </div>
        </motion.div>
      ) : (
        <>
          {/* 3. Controls Bar: Search, Filters & Sorting */}
          <div className="bg-white rounded-2xl p-4 shadow-2xs border border-stone-200/80 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search past orders by dish name, order #, or restaurant..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-8 py-2 rounded-xl bg-stone-50 border border-stone-200 text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm font-dm focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
              {(['all', 'active', 'delivered', 'cancelled'] as const).map(tab => {
                const labels: Record<string, string> = {
                  all: 'All',
                  active: 'Active (Live)',
                  delivered: 'Completed',
                  cancelled: 'Cancelled'
                };
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setStatusFilter(tab);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-dm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-amber-800 text-white shadow-xs'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {labels[tab]}
                  </button>
                );
              })}
            </div>

            {/* Sort & View Switcher */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs font-dm">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'table' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                  title="Accounting Table View"
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'cards' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                  title="Receipt Cards View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Cards</span>
                </button>
              </div>

              <span className="text-xs font-dm text-stone-500 hidden lg:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-800 text-xs font-dm font-medium focus:outline-none focus:ring-2 focus:ring-amber-600/30 cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest">Highest Amount</option>
              </select>
            </div>
          </div>

          {/* 4. Orders List Container */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-stone-200 animate-pulse">
                  <div className="flex justify-between items-center mb-4">
                    <div className="h-5 w-32 bg-stone-200 rounded" />
                    <div className="h-5 w-24 bg-stone-200 rounded-full" />
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-4 w-3/4 bg-stone-100 rounded" />
                    <div className="h-4 w-1/2 bg-stone-100 rounded" />
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-stone-100">
                    <div className="h-6 w-20 bg-stone-200 rounded" />
                    <div className="h-8 w-28 bg-stone-200 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border border-stone-200 shadow-2xs">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4 border border-amber-200">
                <Utensils className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-yatra text-stone-900 mb-1">
                {searchQuery ? 'No matching orders found' : 'No past orders yet'}
              </h3>
              <p className="text-xs sm:text-sm font-dm text-stone-500 max-w-md mx-auto mb-6">
                {searchQuery 
                  ? `No orders matching "${searchQuery}". Try searching with a different dish name or clear filters.`
                  : 'You have not placed any orders with this account yet. Browse our curated digital menu to experience authentic sattvic dining.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCreateSampleOrder}
                  disabled={isPlacingDemoOrder}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-700 to-amber-800 text-white font-dm font-bold text-xs sm:text-sm hover:from-amber-800 hover:to-amber-900 transition-all shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isPlacingDemoOrder ? 'Saving to Firestore...' : 'Place a Test Order (1-Click)'}</span>
                </button>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-dm font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'table' ? (
            /* Accounting Ledger Table View */
            <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 bg-stone-50/70">
                <div className="text-xs font-dm text-stone-700">
                  Showing <strong className="font-mono tabular-nums text-stone-900">{filteredOrders.length}</strong> displayed {filteredOrders.length === 1 ? 'record' : 'records'}
                  <span className="mx-2 text-stone-300" aria-hidden="true">·</span>
                  <span>Accounting Breakdown (Taxable Subtotal + 5% GST)</span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-dm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Download CSV ({filteredOrders.length})</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-dm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-mono uppercase tracking-wider text-stone-500">
                      <th className="py-3 px-4 font-semibold">Order ID</th>
                      <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Estimated Completion Time</th>
                      <th className="py-3 px-4 font-semibold">Channel / Ref</th>
                      <th className="py-3 px-4 font-semibold">Items</th>
                      <th className="py-3 px-4 font-semibold text-right">Subtotal</th>
                      <th className="py-3 px-4 font-semibold text-right">GST (5%)</th>
                      <th className="py-3 px-4 font-semibold text-right">Grand Total</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredOrders.map(order => {
                      const badge = getStatusBadge(order.status);
                      const row = computeOrderAccountingRow(order, {
                        restaurantName: getTenantDisplayName(activeTenant, restaurantName),
                      });
                      const estimate =
                        completionEstimatesById.get(order.id) ||
                        calculateOrderCompletionEstimate(order, dishes, historicalPrepStats);

                      return (
                        <tr key={order.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-stone-900 whitespace-nowrap">
                            #{order.id}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-stone-600 whitespace-nowrap">
                            {row.orderDateLocal}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono tabular-nums font-semibold text-stone-900 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span>{estimate.formattedCompletionTime}</span>
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-stone-500">
                              ~{estimate.estimatedPrepMinutes} min avg prep
                              {estimate.actualCompletionTime ? ` · Ready ${estimate.actualCompletionTime}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-stone-700">
                            <span className="font-semibold capitalize">{row.channel}</span>
                            <span className="block text-[11px] text-stone-500 truncate max-w-[160px]" title={row.tableOrAddress}>
                              {row.tableOrAddress}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-stone-700 max-w-[240px]">
                            <span className="block truncate font-medium" title={row.itemsBreakdown}>
                              {row.itemsBreakdown}
                            </span>
                            <span className="text-[11px] font-mono text-stone-500 tabular-nums">
                              {row.itemCount} {row.itemCount === 1 ? 'item' : 'items'} · {row.paymentMethod}
                            </span>
                            {order.notes && order.notes.trim() && (
                              <span
                                className="block text-[11px] text-amber-800 font-medium truncate mt-0.5"
                                title={order.notes}
                              >
                                Note: {order.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-700 whitespace-nowrap">
                            {currencySymbol}{row.taxableSubtotal.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-600 whitespace-nowrap">
                            {currencySymbol}{row.totalGst.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-stone-900 whitespace-nowrap">
                            {currencySymbol}{row.grandTotal.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-semibold text-stone-800">
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handlePrintOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                title="Print 80mm thermal receipt"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print Order</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRepeatOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                title="Repeat Order — add items back to cart"
                              >
                                <RotateCcw className="w-3 h-3 text-amber-400" />
                                <span>Repeat Order</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-stone-200 bg-stone-50 font-mono text-xs font-bold text-stone-900">
                      <td colSpan={5} className="py-3 px-4 text-right font-dm uppercase tracking-wider text-[11px] text-stone-600">
                        Displayed Totals ({filteredOrders.length} Orders)
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        {currencySymbol}{displayedAccountingTotals.subtotal.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        {currencySymbol}{displayedAccountingTotals.gst.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-amber-900 whitespace-nowrap">
                        {currencySymbol}{displayedAccountingTotals.grandTotal.toFixed(2)}
                      </td>
                      <td colSpan={2} className="py-3 px-4" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ) : (
            /* Orders Cards List */
            <div className="space-y-5">
              <AnimatePresence>
                {filteredOrders.map(order => {
                  const badge = getStatusBadge(order.status);
                  const { full: dateFull, relative: dateRelative } = formatTimestamp(order.createdAt);
                  const isCopied = copiedOrderId === order.id;
                  const estimate =
                    completionEstimatesById.get(order.id) ||
                    calculateOrderCompletionEstimate(order, dishes, historicalPrepStats);

                  // Parse items if not explicitly stored as array
                  const resolvedItems: OrderItemDetail[] = (order.items && order.items.length > 0)
                    ? order.items
                    : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount).map(i => ({
                        id: i.id,
                        name: i.name,
                        price: i.unitPrice,
                        quantity: i.quantity,
                        itemTotal: i.totalPrice
                      }));

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.25 }}
                      className="bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/90 shadow-2xs hover:shadow-md transition-shadow relative overflow-hidden group"
                    >
                      {/* Top Bar: Order ID, Timestamp & Status Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleCopyOrderId(order.id)}
                            className="group/btn flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-100 hover:bg-amber-50 text-stone-800 hover:text-amber-900 border border-stone-200 text-xs font-mono font-bold transition-all cursor-pointer"
                            title="Click to copy order reference"
                          >
                            <span>#{order.id}</span>
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3 text-stone-400 group-hover/btn:text-amber-700" />
                            )}
                          </button>

                          <div className="flex items-center gap-1.5 text-xs text-stone-500 font-dm">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            <span>{dateFull}</span>
                            {dateRelative && (
                              <span className="text-[11px] text-stone-400 font-mono">({dateRelative})</span>
                            )}
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-dm font-bold border ${badge.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.icon}
                          <span>{badge.label}</span>
                        </div>
                      </div>

                      {/* Middle: Fulfillment Details, Restaurant info & Estimated Completion Time */}
                      <div className="py-4 flex flex-wrap items-center justify-between gap-3 text-xs font-dm text-stone-600">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900">
                            {order.restaurantName || getTenantDisplayName(activeTenant, restaurantName)}
                          </span>
                          <span className="text-stone-300">•</span>
                          <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 capitalize font-medium">
                            {order.orderType === 'dine-in' ? `🍽️ Dine-In (${order.tableNumber ? `Table ${order.tableNumber}` : 'Seated'})` : order.orderType === 'delivery' ? '🛵 Home Delivery' : '🛍️ Self-Pickup'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-1.5 text-stone-700 font-mono tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span className="font-dm text-stone-500">Estimated Completion Time:</span>
                            <span className="font-bold text-stone-900">{estimate.formattedCompletionTime}</span>
                            <span className="text-[11px] text-stone-500">
                              (~{estimate.estimatedPrepMinutes} min avg prep)
                            </span>
                          </div>

                          {order.address && (
                            <div className="flex items-center gap-1 text-stone-500">
                              <MapPin className="w-3.5 h-3.5 text-stone-400" />
                              <span className="truncate max-w-xs">{order.address}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Items Details List (Clean itemized table) */}
                      <div className="bg-stone-50/70 rounded-2xl p-4 border border-stone-200/70 my-2 space-y-2.5">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-bold mb-1 flex justify-between">
                          <span>Ordered Dish Items & Quantities</span>
                          <span>Line Total</span>
                        </div>

                        {resolvedItems.map((item, idx) => (
                          <div key={idx} className="flex items-start justify-between gap-3 text-xs font-dm">
                            <div className="flex items-start gap-2.5">
                              <span className="px-2 py-0.5 rounded-md bg-amber-100/80 text-amber-900 font-mono font-bold text-[11px] shrink-0 mt-0.5">
                                {item.quantity}x
                              </span>
                              <div>
                                <div className="font-bold text-stone-900 flex items-center gap-2">
                                  <span>{item.name}</span>
                                  {item.dietary && (
                                    <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-normal">
                                      {item.dietary}
                                    </span>
                                  )}
                                  {item.spiceLevel && item.spiceLevel !== 'None' && (
                                    <span className="text-[10px] text-orange-600 font-normal">
                                      🌶️ {item.spiceLevel}
                                    </span>
                                  )}
                                </div>
                                {item.notes && (
                                  <div className="text-[11px] text-stone-500 italic mt-0.5">
                                    Note: {item.notes}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0 font-mono font-bold text-stone-800">
                              {currencySymbol}{(item.itemTotal || (item.price * item.quantity)).toLocaleString()}
                            </div>
                          </div>
                        ))}

                        {order.notes && order.notes.trim() && (
                          <div className="mt-2 pt-2 border-t border-stone-200/80 text-xs font-dm text-amber-900 bg-amber-50/70 px-3 py-2 rounded-xl border border-amber-200/70">
                            <span className="font-bold">Order Notes:</span> {order.notes}
                          </div>
                        )}
                      </div>

                      {/* Bottom Footer: Total Price Breakdown & Action Buttons */}
                      <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="text-[11px] text-stone-500 font-dm">Grand Total (Incl. Taxes)</div>
                          <div className="text-xl sm:text-2xl font-bold font-mono text-amber-900 flex items-center gap-2">
                            <span>{currencySymbol}{order.totalAmount?.toLocaleString()}</span>
                            {order.paymentMethod && (
                              <span className="text-[10px] font-dm px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                                {order.paymentMethod}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Live Track */}
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              startOrderTracking(order.id);
                              setActiveTrackingId(order.id);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-dm font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          >
                            <Clock className="w-3.5 h-3.5 text-amber-700" />
                            <span>Track Status</span>
                          </button>

                          {/* Repeat Order */}
                          <button
                            type="button"
                            onClick={() => handleRepeatOrder(order)}
                            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-dm font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
                            title="Repeat Order — add items back to cart"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                            <span>Repeat Order</span>
                          </button>

                          {/* Print Order (Direct 80mm Thermal Print) */}
                          <button
                            type="button"
                            onClick={() => handlePrintOrder(order)}
                            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 font-dm font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                            title="Print 80mm thermal receipt for this order"
                          >
                            <Printer className="w-3.5 h-3.5 text-stone-700" />
                            <span>Print Order</span>
                          </button>

                          {/* Receipt Preview */}
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('light');
                              setAutoPrintPending(false);
                              setSelectedReceiptOrder(order);
                            }}
                            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-dm text-xs transition-colors cursor-pointer border border-stone-200"
                            title="Preview Tax Receipt"
                          >
                            <Receipt className="w-4 h-4 text-stone-600" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      {/* 5. Live Order Tracker Modal */}
      {activeTrackingId && (
        <OrderTrackerModal
          isOpen={!!activeTrackingId}
          onClose={() => setActiveTrackingId(null)}
        />
      )}

      {/* 6. Itemized Thermal Receipt Modal (Targets #printable-order-receipt in src/index.css) */}
      {selectedReceiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs print:static print:p-0 print:bg-transparent">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 relative max-h-[90vh] overflow-y-auto font-mono text-xs print:max-h-none print:overflow-visible print:shadow-none print:border-0 print:p-0 print:rounded-none"
          >
            <div className="no-print flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-amber-700" />
                <span className="font-bold text-sm text-stone-900 font-dm">80mm Thermal Tax Invoice</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAutoPrintPending(false);
                  setSelectedReceiptOrder(null);
                }}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                aria-label="Close receipt preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Thermal Receipt Surface */}
            <div
              id="printable-order-receipt"
              className="printable-receipt-target thermal-preview-container thermal-print-slip mx-auto"
            >
              {/* Receipt Header */}
              <div className="text-center pb-2">
                <span className="thermal-badge mb-2">TAX INVOICE / ORDER RECEIPT</span>
                <div className="font-yatra text-lg font-bold text-black mt-1">
                  {selectedReceiptOrder.restaurantName || activeTenant?.name || restaurantName}
                </div>
                <div className="text-[10px] text-black/80 font-dm">
                  {activeTenant?.tagline || 'Authentic Sattvic & Regional Dining'}
                </div>
                <div className="text-[9px] text-black/75 mt-1">
                  FSSAI: {activeTenant?.fssaiNumber || '12723055000189'} • GSTIN: {activeTenant?.gstin || '07AABCS1429B1Z8'}
                </div>
              </div>

              <div className="thermal-divider-double" />

              {selectedReceiptOrder.tableNumber ? (
                <div className="thermal-table-callout">
                  TABLE {selectedReceiptOrder.tableNumber}
                </div>
              ) : null}

              <div className="py-1 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span>Order ID:</span>
                  <span className="font-bold">#{selectedReceiptOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Date:</span>
                  <span>{new Date(selectedReceiptOrder.createdAt).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span>{selectedReceiptOrder.customerName || 'Valued Diner'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fulfillment:</span>
                  <span className="uppercase">{selectedReceiptOrder.orderType || 'dine-in'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="uppercase font-bold">{selectedReceiptOrder.status}</span>
                </div>
              </div>

              <div className="thermal-divider-dashed" />

              {/* Line Items */}
              <div className="py-1">
                <div className="thermal-item-row text-[9px] uppercase font-bold border-b border-black pb-1 mb-1.5">
                  <span className="thermal-item-qty">Qty</span>
                  <span className="thermal-item-name">Item</span>
                  <span className="thermal-item-price">Amount</span>
                </div>
                {((selectedReceiptOrder.items && selectedReceiptOrder.items.length > 0)
                  ? selectedReceiptOrder.items
                  : parseOrderItemsSummary(selectedReceiptOrder.itemsSummary, selectedReceiptOrder.totalAmount).map(i => ({
                      name: i.name,
                      quantity: i.quantity,
                      price: i.unitPrice,
                      itemTotal: i.totalPrice,
                      notes: ''
                    }))
                ).map((it: any, idx: number) => (
                  <div key={idx}>
                    <div className="thermal-item-row">
                      <span className="thermal-item-qty">{it.quantity}x</span>
                      <span className="thermal-item-name">{it.name}</span>
                      <span className="thermal-item-price">
                        {currencySymbol}{it.itemTotal || it.price * it.quantity}
                      </span>
                    </div>
                    {it.notes && (
                      <div className="thermal-notes-box">Note: {it.notes}</div>
                    )}
                  </div>
                ))}
              </div>

              <div className="thermal-divider-dashed" />

              {/* Financial Totals */}
              <div className="py-1 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{currencySymbol}{selectedReceiptOrder.subtotal || Math.round(selectedReceiptOrder.totalAmount * 0.95)}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST (2.5%):</span>
                  <span>{currencySymbol}{Math.round(selectedReceiptOrder.totalAmount * 0.025)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST (2.5%):</span>
                  <span>{currencySymbol}{Math.round(selectedReceiptOrder.totalAmount * 0.025)}</span>
                </div>
                <div className="thermal-divider-solid" />
                <div className="flex justify-between text-sm font-bold pt-0.5">
                  <span>GRAND TOTAL:</span>
                  <span>{currencySymbol}{selectedReceiptOrder.totalAmount}</span>
                </div>
              </div>

              <div className="thermal-divider-dashed" />

              <div className="text-center text-[9px] pt-1">
                <div>Thank you for dining with us!</div>
                <div className="mt-0.5">Verified QR Digital Menu Receipt</div>
              </div>
              <div className="thermal-tear-feed" />
            </div>

            {/* Print & Share Actions */}
            <div className="no-print pt-4 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-dm font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Order</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const text = `Order Receipt #${selectedReceiptOrder.id}\nRestaurant: ${selectedReceiptOrder.restaurantName || restaurantName}\nTotal: ₹${selectedReceiptOrder.totalAmount}\nStatus: ${selectedReceiptOrder.status}`;
                  navigator.clipboard.writeText(text);
                  toastSuccess('Receipt summary copied to clipboard');
                }}
                className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-dm font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
