import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  History, 
  X, 
  RotateCcw, 
  Clock, 
  ShoppingBag, 
  CheckCircle2, 
  ChefHat, 
  Bike, 
  Utensils, 
  AlertCircle, 
  Search, 
  Sparkles,
  ArrowRight,
  Plus
} from 'lucide-react';
import { collection, query, where, getDocs, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useMenu, DispatchOrder } from '../context/MenuContext';
import { useCart } from '../context/CartContext';
import { Dish } from '../data/menuData';
import { soundEffects } from '../utils/soundEffects';
import { triggerHaptic } from '../utils/haptics';
import { buildHistoricalPrepStats, calculateOrderCompletionEstimate } from '../utils/orderPrepEstimate';

interface OrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OrderHistoryModal: React.FC<OrderHistoryModalProps> = ({ isOpen, onClose }) => {
  const { activeTenant, dishes, dispatchOrders } = useMenu();
  const { addToCart, setIsCartOpen } = useCart();

  const [firestoreOrders, setFirestoreOrders] = useState<DispatchOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [reorderNotification, setReorderNotification] = useState<string | null>(null);

  const tenantId = activeTenant?.id || 'sri-harivansh-kitchens';

  // Fetch orders from Firestore with fallback to local storage
  useEffect(() => {
    if (!isOpen) return;

    setIsLoading(true);
    let unsubscribe: (() => void) | null = null;

    try {
      const ordersColRef = collection(db, 'tenants', tenantId, 'orders');

      unsubscribe = onSnapshot(
        ordersColRef,
        (snapshot) => {
          const fetched: DispatchOrder[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data() as DispatchOrder;
            fetched.push({
              ...data,
              id: doc.id
            });
          });

          // Sort descending by creation date
          fetched.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
          setFirestoreOrders(fetched);
          setIsLoading(false);
        },
        (error) => {
          console.warn('[OrderHistory] Firestore snapshot error, falling back to local dispatch orders:', error);
          // Fallback to local dispatchOrders
          setFirestoreOrders(dispatchOrders);
          setIsLoading(false);
        }
      );
    } catch (err) {
      console.warn('[OrderHistory] Error initializing Firestore subscription:', err);
      setFirestoreOrders(dispatchOrders);
      setIsLoading(false);
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isOpen, tenantId, dispatchOrders]);

  // Combine and deduplicate orders from Firestore & local state
  const allOrders = useMemo(() => {
    const map = new Map<string, DispatchOrder>();
    
    // Add local orders first
    (dispatchOrders || []).forEach(o => {
      if (o.id) map.set(o.id, o);
    });

    // Merge Firestore orders (authoritative)
    (firestoreOrders || []).forEach(o => {
      if (o.id) map.set(o.id, o);
    });

    const list = Array.from(map.values());
    list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return list;
  }, [firestoreOrders, dispatchOrders]);

  // Filter orders
  const filteredOrders = useMemo(() => {
    return allOrders.filter(order => {
      // 1. Status Filter
      if (filterStatus === 'active') {
        if (order.status === 'delivered' || (order.status as string) === 'completed' || order.status === 'cancelled') {
          return false;
        }
      } else if (filterStatus === 'completed') {
        if (order.status !== 'delivered' && (order.status as string) !== 'completed') {
          return false;
        }
      }

      // 2. Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = order.id.toLowerCase().includes(q);
        const matchesSummary = order.itemsSummary?.toLowerCase().includes(q);
        const matchesCustomer = order.customerName?.toLowerCase().includes(q);
        const matchesAddress = order.address?.toLowerCase().includes(q);
        if (!matchesId && !matchesSummary && !matchesCustomer && !matchesAddress) {
          return false;
        }
      }

      return true;
    });
  }, [allOrders, filterStatus, searchQuery]);

  const historicalPrepStats = useMemo(
    () => buildHistoricalPrepStats(allOrders, dishes),
    [allOrders, dishes]
  );

  // Parse items from itemsSummary or items array to re-order
  const handleReorder = (order: DispatchOrder) => {
    let reorderedCount = 0;
    const unavailableItems: string[] = [];

    // Parse itemsSummary e.g. "2x Masala Dosa, 1x Paneer Butter Masala"
    const summaryParts = (order.itemsSummary || '').split(',').map(s => s.trim()).filter(Boolean);

    for (const part of summaryParts) {
      // Match pattern: "2x Dish Name" or "1 Dish Name" or just "Dish Name"
      const match = part.match(/^(\d+)x?\s+(.+)$/i);
      let quantity = 1;
      let dishName = part;

      if (match) {
        quantity = parseInt(match[1], 10) || 1;
        dishName = match[2].trim();
      }

      // Find matching dish in active menu
      const foundDish = dishes.find(d => 
        d.name.toLowerCase() === dishName.toLowerCase() ||
        d.name.toLowerCase().includes(dishName.toLowerCase()) ||
        dishName.toLowerCase().includes(d.name.toLowerCase())
      );

      if (foundDish) {
        if (foundDish.isAvailable === false || foundDish.stockCount === 0) {
          unavailableItems.push(foundDish.name);
        } else {
          addToCart({
            dishId: foundDish.id,
            name: foundDish.name,
            region: foundDish.region || 'Sattvic',
            basePrice: foundDish.price,
            quantity: quantity,
            components: [],
            specialRequest: `Re-ordered from #${order.id}`
          });
          reorderedCount += quantity;
        }
      } else {
        // Fallback: add item as generic dish if not in catalogue
        addToCart({
          dishId: `reorder-${dishName.toLowerCase().replace(/\s+/g, '-')}`,
          name: dishName,
          region: 'Sattvic Feast',
          basePrice: Math.round(order.totalAmount / (summaryParts.length || 1)),
          quantity: quantity,
          components: [],
          specialRequest: `Re-ordered from #${order.id}`
        });
        reorderedCount += quantity;
      }
    }

    soundEffects.playVoiceMatchChime();
    triggerHaptic('success');

    let msg = `Added ${reorderedCount} items from #${order.id} to your cart!`;
    if (unavailableItems.length > 0) {
      msg += ` (${unavailableItems.join(', ')} currently sold out)`;
    }
    setReorderNotification(msg);

    // Open Cart Drawer
    setTimeout(() => {
      onClose();
      setIsCartOpen(true);
    }, 1000);
  };

  // 1-Click add single dish to cart
  const handleAddSingleItem = (dishName: string) => {
    const foundDish = dishes.find(d => 
      d.name.toLowerCase() === dishName.toLowerCase() ||
      d.name.toLowerCase().includes(dishName.toLowerCase())
    );

    if (foundDish) {
      addToCart({
        dishId: foundDish.id,
        name: foundDish.name,
        region: foundDish.region || 'Sattvic',
        basePrice: foundDish.price,
        quantity: 1,
        components: [],
        specialRequest: 'Re-ordered favorite item'
      });
      soundEffects.playVoiceMatchChime();
      triggerHaptic('light');
      setReorderNotification(`Added 1x ${foundDish.name} to cart!`);
      setTimeout(() => setReorderNotification(null), 3000);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-55 flex items-center justify-center p-4">
        {/* Backdrop dismissal */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 20 }}
          className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-xl w-full overflow-hidden z-10 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-forest via-forest-dark to-charcoal p-5 text-white flex items-center justify-between border-b border-gold/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-gold-light border border-gold/30">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-yatra text-lg tracking-wide flex items-center gap-2">
                  <span>Order History</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-saffron/30 text-gold-light border border-gold/30">
                    Live Firestore
                  </span>
                </h3>
                <p className="text-xs font-dm text-parchment-light/80">
                  Track your previous dining sessions and re-order with 1-click
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search & Filter Tabs Bar */}
          <div className="p-4 border-b border-gold/20 bg-parchment-light space-y-3">
            {/* Quick Search inside past orders */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search past meals by dish name, order ID, or table..."
                className="w-full pl-9 pr-8 py-2 bg-white border border-gold/30 rounded-xl font-dm text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-forest"
              />
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-muted hover:text-charcoal absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-2">
              {[
                { id: 'all', label: `All Orders (${allOrders.length})` },
                { id: 'active', label: `Active (${allOrders.filter(o => o.status !== 'delivered' && (o.status as string) !== 'completed').length})` },
                { id: 'completed', label: `Completed (${allOrders.filter(o => o.status === 'delivered' || (o.status as string) === 'completed').length})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id as any)}
                  className={`px-3 py-1.5 rounded-full text-xs font-dm font-semibold transition-all cursor-pointer ${
                    filterStatus === tab.id
                      ? 'bg-forest text-white shadow-xs'
                      : 'bg-white text-charcoal/70 border border-gold/30 hover:bg-gold/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Success Reorder Toast */}
          <AnimatePresence>
            {reorderNotification && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-3 bg-emerald-800 text-white text-xs font-dm font-semibold flex items-center justify-between px-4"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{reorderNotification}</span>
                </div>
                <button onClick={() => setReorderNotification(null)} className="p-1 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Orders Scroll Container */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-grow">
            {isLoading ? (
              <div className="py-12 text-center space-y-2">
                <div className="w-8 h-8 border-2 border-forest border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-dm text-muted">Retrieving order history from Firestore...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-parchment-light border border-gold/30 flex items-center justify-center mx-auto text-muted">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h4 className="font-yatra text-base text-charcoal">No Orders Found</h4>
                <p className="text-xs font-dm text-muted max-w-xs mx-auto">
                  {searchQuery 
                    ? `No previous orders matched "${searchQuery}".`
                    : "You haven't placed any orders in this session yet. Explore our fresh Sattvic menu to order!"}
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-forest text-white rounded-xl text-xs font-dm font-bold hover:bg-forest-dark transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Browse Menu</span>
                </button>
              </div>
            ) : (
              filteredOrders.map(order => {
                const dateStr = order.createdAt 
                  ? new Date(order.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                  : 'Recent';

                const isDelivered = order.status === 'delivered' || (order.status as string) === 'completed';
                const isPreparing = order.status === 'preparing';
                const isDispatched = order.status === 'dispatched';
                const estimate = calculateOrderCompletionEstimate(order, dishes, historicalPrepStats);

                return (
                  <motion.div
                    key={order.id}
                    layout
                    className="p-4 rounded-2xl bg-white border border-gold/30 shadow-xs hover:shadow-md transition-all space-y-3"
                  >
                    {/* Top Row: ID, Time & Status */}
                    <div className="flex items-center justify-between border-b border-gold/20 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-charcoal">
                          #{order.id}
                        </span>
                        <span className="text-[11px] font-dm text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{dateStr}</span>
                        </span>
                      </div>

                      {/* Status Tag */}
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-dm font-bold ${
                        isDelivered
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : isDispatched
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : isPreparing
                          ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse'
                          : 'bg-purple-100 text-purple-800 border border-purple-200'
                      }`}>
                        {isDelivered && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                        {isDispatched && <Bike className="w-3 h-3 text-blue-600" />}
                        {isPreparing && <ChefHat className="w-3 h-3 text-amber-600" />}
                        {!isDelivered && !isDispatched && !isPreparing && <Clock className="w-3 h-3 text-purple-600" />}
                        <span className="capitalize">{order.status}</span>
                      </span>
                    </div>

                    {/* Middle Row: Items breakdown & Location */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-dm font-semibold text-charcoal leading-relaxed">
                        {order.itemsSummary || 'Sattvic Meal Selection'}
                      </div>
                      
                      <div className="flex items-center justify-between text-[11px] font-dm text-muted">
                        <span>
                          {order.orderType === 'dine-in' ? `🍽️ ${order.address || 'Table Dine-In'}` : `🛵 ${order.address || 'Delivery'}`}
                        </span>
                        <span className="font-dm font-bold text-sm text-forest">
                          ₹{order.totalAmount}
                        </span>
                      </div>

                      <div className="text-[11px] font-mono tabular-nums text-charcoal/80 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-saffron shrink-0" />
                        <span>Estimated Completion Time:</span>
                        <strong className="text-charcoal">{estimate.formattedCompletionTime}</strong>
                        <span className="text-muted">(~{estimate.estimatedPrepMinutes} min avg prep)</span>
                      </div>
                    </div>

                    {/* Bottom Action: 1-Click Repeat Order Button */}
                    <div className="pt-2 border-t border-gold/15 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-dm text-muted flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-gold" />
                        <span>Sattvic Kitchen Recipe</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        className="px-3.5 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs hover:scale-102 active:scale-98 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Repeat Order</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Footer Info */}
          <div className="p-3 bg-parchment-dark/70 border-t border-gold/20 flex items-center justify-between text-[11px] font-dm text-muted">
            <span>Synchronized with Firestore Database</span>
            <button
              onClick={onClose}
              className="text-xs font-bold text-forest hover:underline cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
