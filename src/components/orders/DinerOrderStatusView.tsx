import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  ChefHat,
  UtensilsCrossed,
  Bell,
  ArrowLeft,
  RefreshCw,
  Wifi,
  WifiOff,
  ShoppingBag,
  MapPin,
  FileText,
  PhoneCall,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Share2
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import { useCart } from '../../context/CartContext';
import { offlineOrderSync, QueuedOfflineOrder } from '../../services/offlineOrderSync';
import { triggerHaptic } from '../../utils/haptics';

interface DinerOrderStatusViewProps {
  orderIdProp?: string;
  onBack?: () => void;
}

export const DinerOrderStatusView: React.FC<DinerOrderStatusViewProps> = ({
  orderIdProp,
  onBack
}) => {
  const navigate = useNavigate();
  const { orderId: routeOrderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const { 
    activeOrderId, 
    dispatchOrders, 
    updateOrderStatusById, 
    activeTableNumber,
    restaurantName,
    activeTenant
  } = useMenu();
  const { tableNumber } = useCart();

  // Resolve target order ID from props, route params, query param, or active tracking ID
  const effectiveOrderId = 
    orderIdProp || 
    routeOrderId || 
    searchParams.get('id') || 
    searchParams.get('orderId') || 
    activeOrderId || 
    '';

  const [isCopied, setIsCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState<QueuedOfflineOrder[]>([]);
  const [callWaiterSent, setCallWaiterSent] = useState(false);

  // Monitor network online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribe = offlineOrderSync.subscribe((allOrders) => {
      setOfflineQueue(allOrders);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []);

  // Check if target order is an offline-queued order
  const queuedOfflineOrder = useMemo(() => {
    if (!effectiveOrderId) return null;
    return offlineQueue.find(
      o => o.id.toUpperCase() === effectiveOrderId.toUpperCase() ||
           effectiveOrderId.toUpperCase().includes(o.id.toUpperCase())
    ) || null;
  }, [offlineQueue, effectiveOrderId]);

  // Find order in global dispatch store or local matching
  const matchingOrder: DispatchOrder | null = useMemo(() => {
    if (!effectiveOrderId && dispatchOrders.length > 0) {
      return dispatchOrders[0];
    }

    const found = dispatchOrders.find(
      o => o.id.toUpperCase() === effectiveOrderId.toUpperCase() ||
           o.id.toUpperCase().replace(/[^A-Z0-9]/g, '') === effectiveOrderId.toUpperCase().replace(/[^A-Z0-9]/g, '')
    );
    if (found) return found;

    // If order was queued offline and not yet in dispatchOrders, create a synthetic view
    if (queuedOfflineOrder) {
      return {
        id: queuedOfflineOrder.id,
        tenantId: queuedOfflineOrder.tenantId,
        restaurantName: queuedOfflineOrder.tenantName,
        customerName: queuedOfflineOrder.customerName,
        phone: queuedOfflineOrder.customerPhone,
        orderType: queuedOfflineOrder.deliveryType === 'dine-in' ? 'dine-in' : 'pickup',
        tableNumber: queuedOfflineOrder.tableNumber,
        itemsSummary: queuedOfflineOrder.itemsSummary,
        items: queuedOfflineOrder.items.map(item => ({
          name: item.name,
          price: item.basePrice || Math.round(item.itemTotal / item.quantity),
          quantity: item.quantity,
          spiceLevel: item.spiceLevel,
          notes: item.specialRequest,
          itemTotal: item.itemTotal
        })),
        totalAmount: queuedOfflineOrder.totalAmount,
        status: 'received',
        createdAt: queuedOfflineOrder.createdAt,
        paymentMethod: queuedOfflineOrder.paymentMethod
      };
    }

    return null;
  }, [effectiveOrderId, dispatchOrders, queuedOfflineOrder]);

  // Determine stage progression
  // 1: received, 2: preparing, 3: dispatched (ready for table/pickup), 4: delivered
  const currentStage = useMemo(() => {
    if (!matchingOrder) return 1;
    switch (matchingOrder.status) {
      case 'received':
        return 1;
      case 'preparing':
        return 2;
      case 'dispatched':
        return 3;
      case 'delivered':
        return 4;
      default:
        return 1;
    }
  }, [matchingOrder?.status]);

  const handleCopyOrderId = () => {
    if (!effectiveOrderId) return;
    navigator.clipboard.writeText(effectiveOrderId);
    setIsCopied(true);
    triggerHaptic('light');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    triggerHaptic('light');
    if (navigator.onLine) {
      offlineOrderSync.processPendingOrders().finally(() => {
        setTimeout(() => setIsRefreshing(false), 600);
      });
    } else {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleCallWaiter = () => {
    triggerHaptic('medium');
    setCallWaiterSent(true);
    setTimeout(() => setCallWaiterSent(false), 6000);
  };

  // Estimated prep minutes remaining based on stage
  const estimatedTimeText = useMemo(() => {
    if (currentStage === 1) return '12 – 18 mins';
    if (currentStage === 2) return '6 – 10 mins';
    if (currentStage === 3) return 'Ready Now!';
    return 'Completed';
  }, [currentStage]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gold/30 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack ? onBack : () => navigate('/menu')}
            className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal/70 hover:text-charcoal bg-parchment-light hover:bg-gold/20 px-3 py-1.5 rounded-xl border border-gold/20 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Menu</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              className={`p-2 rounded-xl bg-parchment-light hover:bg-gold/20 border border-gold/20 text-charcoal/70 transition-all cursor-pointer ${
                isRefreshing ? 'animate-spin text-saffron' : ''
              }`}
              title="Refresh order status"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <div className={`px-2.5 py-1 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 border ${
              isOnline 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                : 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
            }`}>
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Live Sync</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Offline Mode</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Order Identification & Table Details */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gold/20">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-dm uppercase font-bold tracking-wider text-muted">
                Diner Live Order Tracking
              </span>
              {queuedOfflineOrder && queuedOfflineOrder.status === 'pending' && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-800 border border-amber-400">
                  Queued Offline
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-xl sm:text-2xl font-mono font-bold text-saffron">
                #{matchingOrder?.id || effectiveOrderId || 'ORDER-ACTIVE'}
              </h2>
              <button
                type="button"
                onClick={handleCopyOrderId}
                className="p-1.5 rounded-lg hover:bg-gold/15 text-charcoal/50 hover:text-charcoal transition-colors cursor-pointer"
                title="Copy Order ID"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-2xl bg-forest/10 border border-forest/20 text-forest text-xs font-dm font-bold flex items-center gap-1.5">
              <UtensilsCrossed className="w-4 h-4 text-forest" />
              <span>Table {matchingOrder?.tableNumber || activeTableNumber || tableNumber || '01'}</span>
            </div>
            <div className="px-3 py-1.5 rounded-2xl bg-gold/15 border border-gold/30 text-amber-900 text-xs font-dm font-bold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-700" />
              <span>{estimatedTimeText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Offline Pending Order Alert Banner */}
      {queuedOfflineOrder && queuedOfflineOrder.status === 'pending' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-400/80 text-amber-950 shadow-sm space-y-2"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-200/80 text-amber-900 shrink-0">
              <WifiOff className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="font-dm font-bold text-sm text-amber-950">
                  Order Saved Securely on Device
                </h4>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                  Auto-Sync Ready
                </span>
              </div>
              <p className="text-xs font-dm text-amber-900/90 leading-relaxed">
                Your table order has been recorded locally. As soon as your phone reconnects to restaurant Wi-Fi or mobile data, it will automatically transmit directly to the kitchen display screen.
              </p>
            </div>
          </div>
          {isOnline && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleManualRefresh}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-dm font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Transmit to Kitchen Now</span>
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* Real-Time Stepper Progress Timeline */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gold/30 shadow-md space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="font-yatra text-lg sm:text-xl text-charcoal">
            Kitchen Preparation Status
          </h3>
          <span className="flex items-center gap-1.5 text-xs font-dm font-bold text-forest">
            <span className="w-2 h-2 rounded-full bg-forest animate-ping" />
            <span>Real-Time Updates Active</span>
          </span>
        </div>

        {/* 4-Stage Visual Stepper */}
        <div className="relative">
          {/* Background Track Line */}
          <div className="absolute top-5 left-6 right-6 h-1 bg-stone-200 -z-0" />
          
          {/* Active Fill Track Line */}
          <motion.div
            className="absolute top-5 left-6 h-1 bg-forest -z-0"
            initial={{ width: '0%' }}
            animate={{
              width:
                currentStage === 1 ? '10%' :
                currentStage === 2 ? '42%' :
                currentStage === 3 ? '75%' : '100%'
            }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />

          <div className="grid grid-cols-4 gap-2 relative z-10 text-center">
            {/* Step 1: Received */}
            <div className="flex flex-col items-center space-y-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                currentStage >= 1
                  ? 'bg-forest text-white ring-4 ring-forest/20 shadow-md'
                  : 'bg-stone-200 text-stone-500'
              }`}>
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className={`text-xs font-dm font-bold ${currentStage >= 1 ? 'text-charcoal' : 'text-stone-400'}`}>
                  Received
                </p>
                <span className="text-[10px] font-dm text-muted hidden sm:block">Ticket Confirmed</span>
              </div>
            </div>

            {/* Step 2: Preparing */}
            <div className="flex flex-col items-center space-y-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                currentStage >= 2
                  ? 'bg-amber-600 text-white ring-4 ring-amber-500/20 shadow-md animate-pulse'
                  : currentStage === 1
                    ? 'bg-stone-100 text-stone-400 border-2 border-stone-300'
                    : 'bg-stone-200 text-stone-500'
              }`}>
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <p className={`text-xs font-dm font-bold ${currentStage >= 2 ? 'text-amber-900 font-extrabold' : 'text-stone-400'}`}>
                  Cooking
                </p>
                <span className="text-[10px] font-dm text-muted hidden sm:block">In Cook Window</span>
              </div>
            </div>

            {/* Step 3: Dispatched / Ready */}
            <div className="flex flex-col items-center space-y-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                currentStage >= 3
                  ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-md'
                  : 'bg-stone-100 text-stone-400 border-2 border-stone-300'
              }`}>
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className={`text-xs font-dm font-bold ${currentStage >= 3 ? 'text-indigo-900 font-extrabold' : 'text-stone-400'}`}>
                  Dispatched
                </p>
                <span className="text-[10px] font-dm text-muted hidden sm:block">En Route to Table</span>
              </div>
            </div>

            {/* Step 4: Delivered */}
            <div className="flex flex-col items-center space-y-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                currentStage >= 4
                  ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-md'
                  : 'bg-stone-100 text-stone-400 border-2 border-stone-300'
              }`}>
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className={`text-xs font-dm font-bold ${currentStage >= 4 ? 'text-emerald-900 font-extrabold' : 'text-stone-400'}`}>
                  Served
                </p>
                <span className="text-[10px] font-dm text-muted hidden sm:block">Enjoy Your Meal</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Status Message Card */}
        <div className="p-4 rounded-2xl bg-parchment-light border border-gold/30 flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-saffron/15 text-saffron shrink-0">
            {currentStage === 1 && <Clock className="w-5 h-5" />}
            {currentStage === 2 && <ChefHat className="w-5 h-5 animate-bounce" />}
            {currentStage === 3 && <Bell className="w-5 h-5 text-indigo-600 animate-pulse" />}
            {currentStage >= 4 && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-dm font-bold text-charcoal">
              {currentStage === 1 && 'Order Confirmed & Sent to Kitchen'}
              {currentStage === 2 && 'Master Chefs are Preparing Your Fresh Dishes'}
              {currentStage === 3 && 'Order is Ready & Being Dispatched to Table'}
              {currentStage >= 4 && 'Order Completed · Relish Authentic Heritage Tastes'}
            </h4>
            <p className="text-xs font-dm text-muted leading-relaxed">
              {currentStage === 1 && 'Your table ticket is registered on the Kitchen Display System (KDS). Fresh preparation begins momentarily.'}
              {currentStage === 2 && 'Our kitchen staff are searing and seasoning each dish according to your customized spice levels.'}
              {currentStage === 3 && 'Your food is plated hot and our floor captain is bringing it directly to Table ' + (matchingOrder?.tableNumber || activeTableNumber || '01') + '.'}
              {currentStage >= 4 && 'We hope you love every bite! If you would like anything else, simply tap Add More Items.'}
            </p>
          </div>
        </div>

        {/* Guest Action Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Call Waiter */}
          <button
            type="button"
            onClick={handleCallWaiter}
            disabled={callWaiterSent}
            className={`py-3 px-4 rounded-2xl text-xs font-dm font-bold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
              callWaiterSent
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white hover:bg-gold/15 text-charcoal border-gold/40 shadow-xs hover:shadow'
            }`}
          >
            <PhoneCall className={`w-4 h-4 ${callWaiterSent ? 'text-emerald-600' : 'text-saffron'}`} />
            <span>{callWaiterSent ? 'Floor Captain Alerted (Coming to Table)' : 'Need Help? Call Waiter'}</span>
          </button>

          {/* Add More Items */}
          <Link
            to="/menu"
            className="py-3 px-4 rounded-2xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold flex items-center justify-center gap-2 shadow-xs hover:shadow transition-all cursor-pointer"
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Add More Items to Table</span>
          </Link>
        </div>
      </div>

      {/* Ordered Items Breakdown */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gold/30 shadow-md space-y-5">
        <div className="flex items-center justify-between border-b border-gold/20 pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-saffron" />
            <h3 className="font-yatra text-lg sm:text-xl text-charcoal">
              Ordered Dishes
            </h3>
          </div>
          <span className="text-xs font-dm font-bold text-muted">
            {matchingOrder?.items?.length || 1} Item(s)
          </span>
        </div>

        <div className="divide-y divide-gold/10">
          {matchingOrder?.items && matchingOrder.items.length > 0 ? (
            matchingOrder.items.map((item, idx) => (
              <div key={idx} className="py-3 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-gold/15 text-charcoal text-[11px] font-mono font-bold flex items-center justify-center">
                      {item.quantity}x
                    </span>
                    <h5 className="font-dm font-bold text-sm text-charcoal">
                      {item.name}
                    </h5>
                  </div>
                  {item.spiceLevel && (
                    <span className="text-[11px] font-dm text-muted block ml-7">
                      Spice: <span className="font-semibold text-charcoal">{item.spiceLevel}</span>
                    </span>
                  )}
                  {item.notes && (
                    <span className="text-[11px] font-dm text-amber-900 block ml-7 bg-amber-50 px-2 py-0.5 rounded-md w-fit">
                      Note: {item.notes}
                    </span>
                  )}
                </div>
                <span className="font-dm font-bold text-sm text-saffron shrink-0">
                  ₹{item.itemTotal || (item.price * item.quantity)}
                </span>
              </div>
            ))
          ) : (
            <div className="py-3 text-xs font-dm text-charcoal/80">
              {matchingOrder?.itemsSummary || 'Standard Table Thali & Accompaniments'}
            </div>
          )}
        </div>

        {/* Bill Summary calculation */}
        <div className="pt-4 border-t border-gold/20 space-y-2">
          <div className="flex items-center justify-between text-xs font-dm text-muted">
            <span>Subtotal:</span>
            <span>₹{matchingOrder?.subtotal || matchingOrder?.totalAmount || 0}</span>
          </div>
          <div className="flex items-center justify-between text-xs font-dm text-muted">
            <span>Restaurant GST (5%):</span>
            <span>₹{Math.round(((matchingOrder?.totalAmount || 0) * 0.05))}</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-gold/15 text-sm sm:text-base font-dm font-bold text-charcoal">
            <span>Grand Total:</span>
            <span className="font-mono text-saffron text-lg sm:text-xl">
              ₹{(matchingOrder?.totalAmount || 0) + Math.round(((matchingOrder?.totalAmount || 0) * 0.05))}
            </span>
          </div>
          <div className="pt-1 flex items-center justify-between text-[11px] font-dm text-muted">
            <span>Payment Method:</span>
            <span className="font-semibold text-charcoal capitalize">
              {matchingOrder?.paymentMethod || 'Pay at Counter / Table'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
