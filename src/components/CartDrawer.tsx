import React, { useState } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../utils/tenantDisplay';
import { openExternalSafely } from '../utils/safeExternalLink';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
} from '../utils/whatsappOrderFormatter';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  CreditCard, 
  ShoppingBag, 
  MapPin, 
  Calendar, 
  Clock, 
  ClipboardList, 
  ChefHat, 
  Bike,
  UtensilsCrossed,
  Utensils,
  Store,
  Package,
  User,
  Phone,
  Sparkles,
  CheckCircle2,
  QrCode,
  History,
  ShieldCheck,
  ArrowRight,
  MessageSquarePlus,
  Ban,
  AlertTriangle,
  Gift,
  Check
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart, CartItem, DeliveryType } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { slideUpPanel } from '../animations/variants';
import { EmptyCartState } from './EmptyState';
import { triggerHaptic } from '../utils/haptics';
import { UpiPaymentModal } from './cart/UpiPaymentModal';
import { offlineOrderSync } from '../services/offlineOrderSync';
import { isDeviceOnline } from '../services/serviceWorkerRegistration';
import { useCurrencyStore } from '../utils/currencyStore';
import { recordDemoOrder } from '../utils/demoOrderSession';
import {
  DEFAULT_LOYALTY_CONFIG,
  calculateMaxRedeemableDiscount,
  normalizePhoneKey
} from '../utils/loyaltyEngine';

const SATTVIC_NOTE_PRESETS = [
  'No Onion / No Garlic',
  'Jain Prep',
  'Mild Spice',
  'Less Oil / Ghee',
  'Nut Allergy Alert',
];

const GENERAL_NOTE_PRESETS = [
  'Nut Allergy Alert',
  'Gluten-Free Prep',
  'Mild Spice',
  'Less Oil',
  'Extra Sauce / Dip',
];

export const CartDrawer: React.FC = () => {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    cartTotal,
    deliveryType,
    setDeliveryType,
    deliveryAddress,
    setDeliveryAddress,
    tableNumber,
    setTableNumber,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    pickupTime,
    setPickupTime,
    orderNotes,
    setOrderNotes,
    clearCart
  } = useCart();

  const {
    orderStatus,
    setOrderStatus,
    activeOrderId,
    startOrderTracking,
    clearOrderTracking,
    whatsappNumber,
    addDispatchOrder,
    activeTableNumber,
    activeTenant,
    selectedDietaryPreferences,
    isTableBlockedForOrders,
    floors,
    loyaltyMembers = [],
    redeemAndEarnLoyaltyPoints
  } = useMenu();
  const { displayMenuCurrency, formatMenuPrice } = useCurrencyStore();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isSattvicOutlet =
    !activeTenant ||
    activeTenant.slug === 'sri-harivansh' ||
    activeTenant.id === 'sri-harivansh' ||
    activeTenant.websiteConfig?.dietaryModel === 'pure-sattvic';
  const QUICK_ORDER_NOTE_PRESETS = isSattvicOutlet ? SATTVIC_NOTE_PRESETS : GENERAL_NOTE_PRESETS;

  const [applyLoyaltyDiscount, setApplyLoyaltyDiscount] = useState(false);
  const [selectedGateway, setSelectedGateway] = useState<'razorpay' | 'stripe'>('razorpay');
  const [isCapturingPayment, setIsCapturingPayment] = useState(false);

  const isLoyaltyEnabled =
    activeTenant?.orderWorkflow !== 'view_only' &&
    activeTenant?.featureEntitlements?.loyaltyRewards !== false &&
    activeTenant?.loyaltyConfig?.enabled !== false;

  const effectiveLoyaltyConfig = React.useMemo(
    () => ({
      ...DEFAULT_LOYALTY_CONFIG,
      ...(activeTenant?.loyaltyConfig || {}),
    }),
    [activeTenant?.loyaltyConfig]
  );

  const matchedLoyaltyMember = React.useMemo(() => {
    const rawPhone = (customerPhone || user?.phone || '').trim();
    const key = normalizePhoneKey(rawPhone);
    if (!key) return null;
    return (
      loyaltyMembers.find((m) => normalizePhoneKey(m.phone) === key || m.id === `lm_${key}`) || null
    );
  }, [customerPhone, user?.phone, loyaltyMembers]);

  const loyaltyCalculation = React.useMemo(() => {
    if (!isLoyaltyEnabled || !matchedLoyaltyMember) {
      return { canRedeem: false, maxPointsUsable: 0, maxDiscountAmount: 0 };
    }
    return calculateMaxRedeemableDiscount(
      matchedLoyaltyMember.pointsBalance,
      cartTotal,
      effectiveLoyaltyConfig
    );
  }, [isLoyaltyEnabled, matchedLoyaltyMember, cartTotal, effectiveLoyaltyConfig]);

  const loyaltyDiscountAmount =
    applyLoyaltyDiscount && loyaltyCalculation.canRedeem ? loyaltyCalculation.maxDiscountAmount : 0;
  const loyaltyPointsToRedeem =
    applyLoyaltyDiscount && loyaltyCalculation.canRedeem ? loyaltyCalculation.maxPointsUsable : 0;
  const payableTotal = Math.max(0, cartTotal - loyaltyDiscountAmount);

  const trimmedOrderNotes = orderNotes.trim();

  const appendOrderNotePreset = (preset: string) => {
    const normalizedCurrent = orderNotes.trim();
    if (normalizedCurrent.toLowerCase().includes(preset.toLowerCase())) {
      return;
    }
    const nextValue = normalizedCurrent ? `${normalizedCurrent}; ${preset}` : preset;
    setOrderNotes(nextValue.slice(0, 400));
  };

  // Helper to map cart items to structured order items
  const getStructuredOrderItems = () => {
    return cartItems.map(item => ({
      id: item.id,
      dishId: item.dishId,
      name: item.name,
      price: item.basePrice || (item.itemTotal && item.quantity ? Math.round(item.itemTotal / item.quantity) : 0),
      quantity: item.quantity,
      ...(item.portionSize ? { portionSize: item.portionSize } : {}),
      ...(item.excludedSides && item.excludedSides.length > 0 ? { excludedSides: item.excludedSides } : {}),
      spiceLevel: item.spiceLevel,
      notes: item.specialRequest,
      itemTotal: item.itemTotal
    }));
  };

  const [blockedOrderNotice, setBlockedOrderNotice] = useState<string | null>(null);

  const effectiveTargetTable = (tableNumber || activeTableNumber || '01').trim();
  const tableLock = React.useMemo(() => {
    if (deliveryType !== 'dine-in') {
      return { blocked: false as const };
    }
    if (typeof isTableBlockedForOrders === 'function') {
      return isTableBlockedForOrders(effectiveTargetTable);
    }
    return { blocked: false as const };
  }, [deliveryType, effectiveTargetTable, isTableBlockedForOrders]);

  const isSelectedTableBlocked = deliveryType === 'dine-in' && Boolean(tableLock?.blocked);

  React.useEffect(() => {
    if (!isSelectedTableBlocked) {
      setBlockedOrderNotice(null);
    }
  }, [isSelectedTableBlocked, effectiveTargetTable]);

  // Send order to /api/orders with offline/non-2xx queue fallback (deduplicated per order ID)
  const submitOrderToServerOrQueue = (
    orderPayload: Record<string, any>,
    fallbackQueueInput: Parameters<typeof offlineOrderSync.queueOrder>[0]
  ) => {
    let queued = false;
    const ensureQueued = () => {
      if (queued) return;
      queued = true;
      void offlineOrderSync.queueOrder(fallbackQueueInput);
    };

    if (!isDeviceOnline()) {
      ensureQueued();
    }

    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    })
      .then(async (res) => {
        if (res.status === 409) {
          const data = await res.json().catch(() => ({}));
          setBlockedOrderNotice(
            data?.error || `Table ${effectiveTargetTable} is currently closed and not accepting new orders.`
          );
          return;
        }
        if (!res.ok) {
          ensureQueued();
        }
      })
      .catch(() => {
        ensureQueued();
      });
  };

  // Auto sync active table from QR scan
  React.useEffect(() => {
    if (activeTableNumber && !tableNumber) {
      setTableNumber(activeTableNumber);
      setDeliveryType('dine-in');
    }
  }, [activeTableNumber, tableNumber, setTableNumber, setDeliveryType]);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showUpiPaymentModal, setShowUpiPaymentModal] = useState(false);
  const [showDemoOrderModal, setShowDemoOrderModal] = useState(false);
  const [demoOrderSnapshot, setDemoOrderSnapshot] = useState<{
    orderId: string;
    tableNumber: string;
    itemsSummary: string;
    itemCount: number;
    totalAmount: number;
    notes?: string;
  } | null>(null);

  const isDemoMode = typeof window !== 'undefined' && (
    window.location.pathname === '/demo' ||
    window.location.search.includes('demo=true')
  );

  const logDemoSimulationOrder = (paymentMethodLabel: string) => {
    const finalTotal = payableTotal > 0 ? payableTotal : cartTotal;
    const simulated = recordDemoOrder({
      tenantId: getTenantSlug(activeTenant),
      tenantName: getTenantDisplayName(activeTenant),
      deliveryType,
      tableNumber: deliveryType === 'dine-in' ? tableNumber || activeTableNumber || '04' : undefined,
      customerName: customerName || (deliveryType === 'dine-in' ? `Table ${tableNumber || activeTableNumber || '04'}` : 'Guest'),
      customerPhone: customerPhone || undefined,
      deliveryAddress: deliveryType === 'delivery' || deliveryType === 'office' ? deliveryAddress || undefined : undefined,
      pickupTime: deliveryType === 'pickup' ? pickupTime : undefined,
      paymentMethod: paymentMethodLabel,
      notes: trimmedOrderNotes || undefined,
      items: cartItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.basePrice || (item.quantity ? Math.round(item.itemTotal / item.quantity) : 0),
        portionSize: item.portionSize,
        spiceLevel: item.spiceLevel,
        specialRequest: item.specialRequest,
      })),
      totalAmount: finalTotal,
    });

    setDemoOrderSnapshot({
      orderId: simulated.orderId,
      tableNumber: simulated.tableNumber || '04',
      itemsSummary: cartItems.map((i) => `${i.quantity}x ${i.name}`).join(', '),
      itemCount: cartItems.reduce((acc, i) => acc + i.quantity, 0),
      totalAmount: finalTotal,
      notes: trimmedOrderNotes || undefined,
    });
    triggerHaptic('success');
    setShowDemoOrderModal(true);
  };

  const handleUpiPaymentSuccess = (details: {
    transactionRef: string;
    paidAmount: number;
    paymentMethod: 'UPI';
    upiVpa: string;
  }) => {
    if (isSelectedTableBlocked) {
      setBlockedOrderNotice(
        tableLock.reason || `Table ${effectiveTargetTable} is currently ${tableLock.status || 'closed'} and not accepting new orders.`
      );
      setShowUpiPaymentModal(false);
      return;
    }
    setShowUpiPaymentModal(false);

    if (isDemoMode) {
      logDemoSimulationOrder('UPI QR (Simulated)');
      return;
    }

    triggerHaptic('success');

    // Register active order with tracking ID
    const trackId = startOrderTracking();
    const finalAmount = payableTotal > 0 ? payableTotal : cartTotal;

    addDispatchOrder({
      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Diner (UPI)'),
      phone: customerPhone || user?.phone || '+91 UPI Payment',
      orderType: deliveryType === 'dine-in' ? 'dine-in' : deliveryType === 'delivery' ? 'delivery' : 'pickup',
      tableNumber: tableNumber || activeTableNumber || undefined,
      itemsSummary: cartItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
      items: getStructuredOrderItems(),
      totalAmount: finalAmount,
      subtotal: cartTotal,
      userId: user?.uid,
      userEmail: user?.email,
      notes: trimmedOrderNotes || undefined,
      paymentMethod: 'UPI (Verified)',
      paymentStatus: 'paid',
      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || (deliveryType === 'pickup' ? `Pickup (${pickupTime})` : 'Counter Order')),
      status: 'received'
    });

    if (isLoyaltyEnabled && (customerPhone || user?.phone)) {
      void redeemAndEarnLoyaltyPoints({
        phone: customerPhone || user?.phone || '',
        name: customerName || user?.name,
        email: user?.email,
        orderTotal: finalAmount,
        pointsRedeemed: loyaltyPointsToRedeem,
      });
    }

    fetch('/api/v2/payments/capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenantId: getTenantSlug(activeTenant),
        orderId: trackId,
        gateway: 'upi',
        amount: Math.max(1, finalAmount),
        currency: displayMenuCurrency,
        customerName: customerName || user?.name || 'Guest Diner',
        customerPhone: customerPhone || user?.phone || '',
        loyaltyDiscountApplied: loyaltyDiscountAmount,
        upiTransactionRef: details.transactionRef,
      }),
    }).catch(() => {});

    const structuredItems = getStructuredOrderItems();
    const summaryText = cartItems.map(i => `${i.quantity}x ${i.name}`).join(', ');
    const effectiveTenantId = getTenantSlug(activeTenant);
    const orderPayload = {
      orderId: trackId,
      offlineId: trackId,
      tenantId: effectiveTenantId,
      ...(user?.uid ? { userId: user.uid } : {}),
      ...(user?.email ? { userEmail: user.email } : {}),
      tableNumber: tableNumber || activeTableNumber || '01',
      items: structuredItems,
      itemsSummary: summaryText,
      totalAmount: cartTotal,
      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Diner (UPI)'),
      customerPhone: customerPhone || user?.phone || '+91 UPI Payment',
      orderType: deliveryType,
      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || (deliveryType === 'pickup' ? `Pickup (${pickupTime})` : 'Counter Order')),
      paymentMethod: 'UPI (Online)',
      ...(trimmedOrderNotes ? { notes: trimmedOrderNotes } : {}),
      isOfflineSync: !isDeviceOnline(),
      createdAt: new Date().toISOString()
    };

    // Always issue POST /api/orders so Workbox BackgroundSyncPlugin intercepts failed offline requests
    // and queue locally if offline or server returns an HTTP error
    submitOrderToServerOrQueue(orderPayload, {
      id: trackId,
      tenantId: effectiveTenantId,
      tenantName: getTenantDisplayName(activeTenant),
      tableNumber: tableNumber || activeTableNumber || '01',
      userId: user?.uid,
      userEmail: user?.email,
      items: cartItems,
      itemsSummary: summaryText,
      totalAmount: cartTotal,
      customerName: customerName,
      customerPhone: customerPhone,
      deliveryType: deliveryType,
      deliveryAddress: deliveryAddress,
      pickupTime: pickupTime,
      specialRequest: trimmedOrderNotes || undefined,
      paymentMethod: 'upi_pending'
    });

    clearCart();
    setIsCartOpen(false);
    navigate(`/order-status/${trackId}`);
  };

  const handleDirectTableOrder = async () => {
    if (isSelectedTableBlocked) {
      setBlockedOrderNotice(
        tableLock.reason || `Table ${effectiveTargetTable} is currently ${tableLock.status || 'closed'} and not accepting new orders.`
      );
      return;
    }

    if (isDemoMode) {
      logDemoSimulationOrder('Pay at Table / Counter (Simulated)');
      return;
    }

    triggerHaptic('success');
    const trackId = startOrderTracking();
    const isOnlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;

    const newDispatchOrder = {
      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Diner'),
      phone: customerPhone || user?.phone || 'Direct Table Order',
      orderType: deliveryType === 'dine-in' ? ('dine-in' as const) : deliveryType === 'delivery' ? ('delivery' as const) : ('pickup' as const),
      tableNumber: tableNumber || activeTableNumber || undefined,
      itemsSummary: cartItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
      items: getStructuredOrderItems(),
      totalAmount: cartTotal,
      subtotal: cartTotal,
      userId: user?.uid,
      userEmail: user?.email,
      notes: trimmedOrderNotes || undefined,
      paymentMethod: 'Pay at Counter / Table',
      paymentStatus: 'pending' as const,
      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || (deliveryType === 'pickup' ? `Pickup (${pickupTime})` : 'Counter Order')),
      status: 'received' as const
    };

    addDispatchOrder(newDispatchOrder);

    const structuredItems = getStructuredOrderItems();
    const summaryText = cartItems.map(i => `${i.quantity}x ${i.name}`).join(', ');
    const effectiveTenantId = getTenantSlug(activeTenant);

    const orderPayload = {
      orderId: trackId,
      offlineId: trackId,
      tenantId: effectiveTenantId,
      ...(user?.uid ? { userId: user.uid } : {}),
      ...(user?.email ? { userEmail: user.email } : {}),
      tableNumber: tableNumber || activeTableNumber || '01',
      items: structuredItems,
      itemsSummary: summaryText,
      totalAmount: cartTotal,
      customerName: newDispatchOrder.customerName,
      customerPhone: newDispatchOrder.phone,
      orderType: deliveryType,
      address: newDispatchOrder.address,
      paymentMethod: 'Pay at Counter / Table',
      ...(trimmedOrderNotes ? { notes: trimmedOrderNotes } : {}),
      isOfflineSync: !isOnlineNow,
      createdAt: new Date().toISOString()
    };

    // Always send POST /api/orders so Workbox BackgroundSyncPlugin queues offline requests in IndexedDB
    // and fall back cleanly to offlineOrderSync on non-2xx or network disconnect
    submitOrderToServerOrQueue(orderPayload, {
      id: trackId,
      tenantId: effectiveTenantId,
      tenantName: getTenantDisplayName(activeTenant),
      tableNumber: tableNumber || activeTableNumber || '01',
      userId: user?.uid,
      userEmail: user?.email,
      items: cartItems,
      itemsSummary: summaryText,
      totalAmount: cartTotal,
      customerName: customerName,
      customerPhone: customerPhone,
      deliveryType: deliveryType,
      deliveryAddress: deliveryAddress,
      pickupTime: pickupTime,
      specialRequest: trimmedOrderNotes || undefined,
      paymentMethod: 'cash_at_table'
    });

    clearCart();
    setIsCartOpen(false);
    navigate(`/order-status/${trackId}`);
  };

  if (!isCartOpen) return null;

  const handleCheckoutWhatsApp = () => {
    if (isSelectedTableBlocked) {
      setBlockedOrderNotice(
        tableLock.reason || `Table ${effectiveTargetTable} is currently ${tableLock.status || 'closed'} and not accepting new orders.`
      );
      return;
    }

    if (isDemoMode) {
      logDemoSimulationOrder('WhatsApp Dispatch (Simulated)');
      return;
    }

    // Generate unique Track ID and start order tracking
    const trackId = startOrderTracking();

    // Trigger celebratory haptic feedback for mobile users upon completing checkout
    triggerHaptic('success');

    addDispatchOrder({
      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Order'),
      phone: customerPhone || user?.phone || '+91 Live Order',
      orderType: deliveryType === 'dine-in' ? 'dine-in' : deliveryType === 'delivery' ? 'delivery' : 'pickup',
      tableNumber: tableNumber || activeTableNumber || undefined,
      itemsSummary: cartItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
      items: getStructuredOrderItems(),
      totalAmount: cartTotal,
      subtotal: cartTotal,
      userId: user?.uid,
      userEmail: user?.email,
      notes: trimmedOrderNotes || undefined,
      paymentMethod: 'WhatsApp / Cash at Counter',
      paymentStatus: 'pending',
      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || (deliveryType === 'pickup' ? `Pickup (${pickupTime})` : 'Counter Order')),
      status: 'received'
    });

    const text = buildWhatsAppOrderMessage({
      tenantName: getTenantDisplayName(activeTenant),
      trackId,
      cartItems,
      cartTotal,
      deliveryType,
      tableNumber,
      deliveryAddress,
      pickupTime,
      customerName,
      customerPhone,
      orderNotes: trimmedOrderNotes,
      formatPrice: formatMenuPrice,
    });

    const url = buildWhatsAppOrderUrl(whatsappNumber, text);
    void openExternalSafely(url);
    
    clearCart();
  };

  return (
    <>
      {/* Drawer Overlay Backdrop */}
      <div id="cart-backdrop" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
        {/* Click outside to close */}
        <div className="absolute inset-0 cursor-default" onClick={() => setIsCartOpen(false)} />

        {/* Sliding Panel */}
        <motion.div
          id="cart-drawer-container"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative w-full sm:max-w-md h-full bg-white shadow-2xl flex flex-col z-10 border-l border-gold"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-gold/20 bg-parchment-light">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-saffron" />
              <h2 className="text-xl font-yatra text-charcoal">Your Cart</h2>
              <span className="bg-saffron text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">
                {cartItems.reduce((acc, item) => acc + item.quantity, 0)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/orders');
                }}
                className="px-2.5 py-1 rounded-lg text-xs font-dm font-semibold text-stone-700 hover:text-amber-900 bg-amber-50/80 hover:bg-amber-100 border border-amber-200/80 flex items-center gap-1 transition-colors cursor-pointer"
                title="View your Past Order History"
              >
                <History className="w-3.5 h-3.5 text-amber-700" />
                <span>Orders</span>
              </button>
              <button
                id="close-cart-btn"
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 rounded-full hover:bg-gold/10 text-charcoal/70 hover:text-charcoal transition-colors cursor-pointer border border-gold/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Dynamic Live Visual Order Status Tracker */}
          {orderStatus !== 'none' && (
            <div className="bg-parchment-light border-b border-gold/30 p-5 space-y-4 shadow-inner">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex rounded-full h-2 w-2 bg-forest" />
                  <span className="text-xs font-dm font-bold text-charcoal">
                    Tracking Order: <span className="text-saffron">#{activeOrderId}</span>
                  </span>
                </div>
                <button 
                  onClick={clearOrderTracking}
                  className="text-[10px] font-dm font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100/80 px-2.5 py-1 rounded-full border border-red-200/50 transition-colors cursor-pointer"
                  title="Stop tracking this order"
                >
                  Clear Track
                </button>
              </div>

              {/* Steps visual line layout */}
              <div className="relative py-2 mt-1">
                {/* Horizontal connector lines */}
                <div className="absolute top-[22px] left-[12%] right-[12%] h-0.5 bg-gold/20 rounded-full" />
                
                {/* Filled progress bar */}
                <motion.div 
                  className="absolute top-[22px] left-[12%] h-0.5 bg-forest rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ 
                    width: 
                      orderStatus === 'received' ? '0%' :
                      orderStatus === 'preparing' ? '38%' :
                      orderStatus === 'delivered' ? '76%' : '0%'
                  }}
                  transition={{ duration: 0.6, ease: 'easeInOut' }}
                />

                <div className="relative flex justify-between items-center">
                  {/* Step 1: Received */}
                  <div className="flex flex-col items-center gap-1.5 w-24">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${
                      orderStatus === 'received' || orderStatus === 'preparing' || orderStatus === 'delivered'
                        ? 'bg-forest text-white border-forest shadow-sm'
                        : 'bg-white text-muted border-gold/30'
                    }`}>
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-dm text-center font-bold tracking-tight uppercase ${
                      orderStatus === 'received' || orderStatus === 'preparing' || orderStatus === 'delivered'
                        ? 'text-forest'
                        : 'text-muted'
                    }`}>
                      Received
                    </span>
                  </div>

                  {/* Step 2: Preparing */}
                  <div className="flex flex-col items-center gap-1.5 w-24">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${
                      orderStatus === 'preparing' || orderStatus === 'delivered'
                        ? 'bg-forest text-white border-forest shadow-sm'
                        : 'bg-white text-muted border-gold/30'
                    }`}>
                      <ChefHat className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-dm text-center font-bold tracking-tight uppercase ${
                      orderStatus === 'preparing' || orderStatus === 'delivered'
                        ? 'text-forest'
                        : 'text-muted'
                    }`}>
                      Preparing
                    </span>
                  </div>

                  {/* Step 3: Out for Delivery */}
                  <div className="flex flex-col items-center gap-1.5 w-24">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${
                      orderStatus === 'delivered'
                        ? 'bg-saffron text-white border-saffron shadow-sm animate-bounce'
                        : 'bg-white text-muted border-gold/30'
                    }`}>
                      <Bike className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-dm text-center font-bold tracking-tight uppercase ${
                      orderStatus === 'delivered'
                        ? 'text-saffron font-extrabold'
                        : 'text-muted'
                    }`}>
                      Out for Delivery
                    </span>
                  </div>
                </div>
              </div>

              {/* Dynamic Descriptive Status Box */}
              <div className="p-3 bg-white border border-gold/20 rounded-xl flex items-start gap-2.5 text-xs">
                <div className="p-1.5 bg-parchment rounded-lg border border-gold/15 text-saffron">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-dm font-bold text-charcoal">
                    {orderStatus === 'received' && 'Awaiting Kitchen Confirmation'}
                    {orderStatus === 'preparing' && (isSattvicOutlet ? 'The Chef is Assembling Your Thali' : 'Chefs Are Preparing Your Order')}
                    {orderStatus === 'delivered' && 'Out for Delivery - On Its Way!'}
                  </p>
                  <p className="font-dm text-muted text-[11px] mt-0.5">
                    {orderStatus === 'received' &&
                      (isSattvicOutlet
                        ? 'Your pure sattvic meal has been logged and the kitchen staff is preparing fresh ingredients.'
                        : 'Your order has been logged on the Kitchen Display and queued for fresh preparation.')}
                    {orderStatus === 'preparing' &&
                      (isSattvicOutlet
                        ? 'Spices are being freshly prepared in small batches for balanced flavor.'
                        : 'Chefs are cooking your items fresh to your dietary & spice notes.')}
                    {orderStatus === 'delivered' && 'Your food is packed warm and heading to you now.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Cart Items Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cartItems.length === 0 ? (
              <EmptyCartState
                onExploreMenu={() => {
                  setIsCartOpen(false);
                  if (window.location.pathname !== '/menu') {
                    window.location.href = '/menu';
                  }
                }}
                onSelectSuggestion={(query) => {
                  setIsCartOpen(false);
                  window.location.href = `/menu?search=${encodeURIComponent(query)}`;
                }}
              />
            ) : (
              cartItems.map((item) => {
                const customizationSummary = [
                  item.portionSize ? `Portion: ${item.portionSize}` : '',
                  ...(item.excludedSides && item.excludedSides.length > 0
                    ? item.excludedSides.map((s) => `No ${s}`)
                    : []),
                  item.spiceLevel ? `Spice: ${item.spiceLevel}` : '',
                  item.sweetnessLevel ? `Sweet: ${item.sweetnessLevel}` : '',
                  ...item.components.filter(c => c.countAdjustment > 0).map(c => `+${c.countAdjustment} Extra ${c.name}`),
                  item.specialRequest ? `Note: "${item.specialRequest}"` : ''
                ].filter(Boolean).join(', ');

                return (
                  <div
                    key={item.id}
                    id={`cart-item-${item.id}`}
                    className="p-4 border border-gold/20 rounded-xl bg-white flex flex-col justify-between shadow-xs hover:border-saffron/20 transition-all"
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h4 className="font-cormorant font-bold text-lg text-charcoal">
                          {item.name}
                        </h4>
                        <span className="text-[11px] font-dm text-saffron px-2 py-0.5 bg-parchment rounded-full">
                          {item.region}
                        </span>
                        {customizationSummary && (
                          <p className="text-xs font-dm text-muted mt-2 bg-parchment-light p-2 rounded-md border border-gold/10">
                            {customizationSummary}
                          </p>
                        )}
                      </div>
                      <span className="font-dm font-semibold text-sm text-charcoal whitespace-nowrap tabular-nums">
                        {formatMenuPrice(item.itemTotal)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gold/10">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-7 h-7 rounded-full border border-gold/20 flex items-center justify-center hover:bg-gold/10 text-charcoal cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-dm font-semibold text-sm w-4 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-7 h-7 rounded-full border border-gold/20 flex items-center justify-center hover:bg-gold/10 text-charcoal cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Checkout Controls Area */}
          {cartItems.length > 0 && (
            <div className="border-t border-gold/20 bg-parchment-light p-5 space-y-4 max-h-[60vh] overflow-y-auto shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
              {/* Delivery / Dining Fulfillment Mode Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                    Dining / Order Fulfillment Mode:
                  </span>
                  <span className="text-[11px] font-dm text-saffron font-bold">
                    {deliveryType === 'dine-in' ? '🍽️ Dine-In' : deliveryType === 'delivery' ? '🛵 Delivery' : deliveryType === 'pickup' ? '🛍️ Pickup' : '🍱 Office Box'}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1 p-1 bg-white border border-gold/30 rounded-2xl shadow-xs">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('dine-in')}
                    className={`py-2 px-1 rounded-xl text-[11px] font-dm font-bold text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                      deliveryType === 'dine-in'
                        ? 'bg-forest text-white shadow-xs'
                        : 'text-charcoal hover:bg-gold/10'
                    }`}
                  >
                    <span className="text-sm">🍽️</span>
                    <span>Dine-In</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryType('delivery')}
                    className={`py-2 px-1 rounded-xl text-[11px] font-dm font-bold text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                      deliveryType === 'delivery'
                        ? 'bg-saffron text-white shadow-xs'
                        : 'text-charcoal hover:bg-gold/10'
                    }`}
                  >
                    <span className="text-sm">🛵</span>
                    <span>Delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
                    className={`py-2 px-1 rounded-xl text-[11px] font-dm font-bold text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                      deliveryType === 'pickup'
                        ? 'bg-amber-700 text-white shadow-xs'
                        : 'text-charcoal hover:bg-gold/10'
                    }`}
                  >
                    <span className="text-sm">🛍️</span>
                    <span>Pickup</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryType('office')}
                    className={`py-2 px-1 rounded-xl text-[11px] font-dm font-bold text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                      deliveryType === 'office'
                        ? 'bg-forest-dark text-white shadow-xs'
                        : 'text-charcoal hover:bg-gold/10'
                    }`}
                  >
                    <span className="text-sm">🍱</span>
                    <span>Office Box</span>
                  </button>
                </div>
              </div>

              {/* Mode 1: Dine-In at Table */}
              {deliveryType === 'dine-in' && (
                <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-forest/20 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-forest" />
                      <span>Table Identification</span>
                    </span>
                    <span className="text-[10px] font-dm text-muted">Direct Table Delivery</span>
                  </div>

                  {/* Table quick-selection chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {(floors && floors.length > 0
                      ? Array.from(new Set(floors.flatMap((f) => f.tables))).slice(0, 10)
                      : ['01', '02', '03', '04', '05', '06', 'VIP 1', 'Patio']
                    ).map((tbl) => {
                      const chipLock =
                        typeof isTableBlockedForOrders === 'function'
                          ? isTableBlockedForOrders(tbl)
                          : { blocked: false };
                      return (
                        <button
                          key={tbl}
                          type="button"
                          onClick={() => setTableNumber(tbl)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold border transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            chipLock.blocked
                              ? tableNumber === tbl
                                ? 'bg-rose-700 text-white border-rose-800'
                                : 'bg-rose-50 text-rose-700 border-rose-300'
                              : tableNumber === tbl
                              ? 'bg-forest text-white border-forest'
                              : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                          }`}
                        >
                          <span>Table {tbl}</span>
                          {chipLock.blocked && (
                            <span className="text-[9px] uppercase tracking-wider opacity-90">
                              ({chipLock.status === 'inactive' ? 'Inactive' : 'Closed'})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Custom Table / Seat:</span>
                      <input
                        type="text"
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        placeholder="e.g. Table 12, Courtyard 4"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm font-bold focus:outline-none focus:border-saffron"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Guest Name (Optional):</span>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your Name"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                  </div>

                  {isSelectedTableBlocked ? (
                    <div
                      role="alert"
                      data-testid="cart-table-blocked-alert"
                      className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start gap-2 text-[11px] font-dm"
                    >
                      <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">
                          Table {effectiveTargetTable} is {tableLock.status === 'inactive' ? 'Inactive' : 'Closed'}
                        </div>
                        <p className="text-rose-800/90 mt-0.5">
                          {tableLock.reason ||
                            `New dine-in orders are currently disabled for Table ${effectiveTargetTable}. Please select an active table or choose Pickup / Delivery.`}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 rounded-xl bg-forest-light/30 border border-forest/15 flex items-center gap-1.5 text-[11px] font-dm text-forest-dark">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-forest" />
                      <span>Food will be served hot and fresh right to your table!</span>
                    </div>
                  )}
                </div>
              )}

              {/* Mode 2: Home Delivery */}
              {deliveryType === 'delivery' && (
                <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-saffron/20 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-dm font-bold text-saffron-dark flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-saffron" />
                      <span>{isSattvicOutlet ? 'Delivery Address (Hyderabad Only)' : 'Delivery Address'}</span>
                    </span>
                    <span className="text-[10px] font-dm text-muted">Fresh &amp; Hot Delivery</span>
                  </div>

                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={
                      isSattvicOutlet
                        ? 'Enter flat/house no., building, street, area in Hyderabad...'
                        : 'Enter apartment, street address, landmark & delivery instructions...'
                    }
                    className="w-full h-16 p-2 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm focus:outline-hidden focus:border-saffron"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Customer Name:</span>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your Name"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Contact Phone:</span>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-saffron-light/30 border border-saffron/20 flex items-center gap-2 text-[11px] font-dm text-saffron-dark">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Estimated Delivery: 45–60 mins in eco-friendly brass-styled pack</span>
                  </div>
                </div>
              )}

              {/* Mode 3: Self-Pickup / Takeaway */}
              {deliveryType === 'pickup' && (
                <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-amber-700/20 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-dm font-bold text-amber-900 flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-amber-700" />
                      <span>Takeaway / Self-Pickup Details</span>
                    </span>
                    <span className="text-[10px] font-dm text-muted">Ready at Counter</span>
                  </div>

                  {/* Ready time slots */}
                  <div>
                    <span className="text-[10px] font-dm text-muted block mb-1 font-bold">Pickup Time Slot:</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['In 15–20 mins', 'In 30 mins', 'In 45 mins'].map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setPickupTime(time)}
                          className={`py-1.5 px-2 rounded-lg text-xs font-dm font-bold border transition-all cursor-pointer ${
                            pickupTime === time
                              ? 'bg-amber-800 text-white border-amber-800'
                              : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                          }`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Your Name:</span>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Customer Name"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Phone Number:</span>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center gap-1.5 text-[11px] font-dm text-amber-900">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                    <span>
                      Pickup Counter: {getTenantDisplayName(activeTenant)}
                      {isSattvicOutlet ? ', Jubilee Hills & Financial District' : ' Front Desk'}
                    </span>
                  </div>
                </div>
              )}

              {/* Mode 4: Office Box Service */}
              {deliveryType === 'office' && (
                <div className="space-y-2.5 bg-white p-3.5 rounded-2xl border border-forest/20 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-forest" />
                      <span>Corporate Office Delivery</span>
                    </span>
                    <span className="text-[10px] font-dm text-muted">IT Corridors</span>
                  </div>

                  <textarea
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Enter Company Name, Tech Park (e.g. Mindspace, Cyber Towers), Tower, Floor & Desk..."
                    className="w-full h-16 p-2 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm focus:outline-hidden focus:border-saffron"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Recipient / HR Name:</span>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your Name"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-dm text-muted block mb-0.5 font-bold">Contact Phone:</span>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Customer Order Notes (Dietary instructions & special requests to kitchen) */}
              <div className="bg-white p-3.5 rounded-2xl border border-gold/30 shadow-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="checkout-order-notes"
                    className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5 text-saffron shrink-0" />
                    <span>Order Notes</span>
                    <span className="text-[10px] font-normal text-muted">(Sent to Kitchen)</span>
                  </label>
                  <span className="text-[10px] font-mono text-muted tabular-nums">
                    {orderNotes.length}/400
                  </span>
                </div>

                {selectedDietaryPreferences.length > 0 && (
                  <button
                    type="button"
                    onClick={() => appendOrderNotePreset(`Dietary: ${selectedDietaryPreferences.join(', ')}`)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-forest-light/40 hover:bg-forest-light/70 border border-forest/20 text-[11px] font-dm font-medium text-forest-dark transition-colors cursor-pointer"
                  >
                    + Apply menu dietary filters ({selectedDietaryPreferences.join(', ')})
                  </button>
                )}

                <textarea
                  id="checkout-order-notes"
                  name="orderNotes"
                  rows={2}
                  maxLength={400}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Add dietary instructions, allergies, spice preference, or requests to the kitchen..."
                  className="w-full p-2.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-saffron resize-none"
                />

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ORDER_NOTE_PRESETS.map((preset) => {
                    const isApplied = orderNotes.toLowerCase().includes(preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => appendOrderNotePreset(preset)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-dm font-semibold border transition-colors cursor-pointer ${
                          isApplied
                            ? 'bg-saffron text-white border-saffron'
                            : 'bg-parchment-light text-charcoal/80 border-gold/30 hover:border-saffron/50'
                        }`}
                      >
                        {isApplied ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest Loyalty Wallet & Point Redemption (v2) */}
              {isLoyaltyEnabled && (
                <div className="bg-white p-3.5 rounded-2xl border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-amber-600" />
                      <span>Loyalty Rewards Wallet</span>
                    </span>
                    {matchedLoyaltyMember && (
                      <span className="text-[11px] font-mono font-bold text-amber-800 tabular-nums">
                        {matchedLoyaltyMember.tier} · {matchedLoyaltyMember.pointsBalance} pts
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Enter phone to earn/redeem points..."
                      className="flex-1 bg-parchment-light border border-gold/30 rounded-xl px-2.5 py-1.5 text-xs font-dm focus:outline-none focus:border-saffron"
                    />
                  </div>

                  {matchedLoyaltyMember ? (
                    loyaltyCalculation.canRedeem ? (
                      <label className="flex items-center justify-between gap-2 p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-dm cursor-pointer">
                        <span className="flex items-center gap-2 font-semibold text-amber-950">
                          <input
                            type="checkbox"
                            checked={applyLoyaltyDiscount}
                            onChange={(e) => setApplyLoyaltyDiscount(e.target.checked)}
                            className="rounded border-amber-400"
                          />
                          <span>Redeem {loyaltyCalculation.maxPointsUsable} pts</span>
                        </span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          -{formatMenuPrice(loyaltyCalculation.maxDiscountAmount)}
                        </span>
                      </label>
                    ) : (
                      <p className="text-[11px] font-dm text-slate-500">
                        {loyaltyCalculation.reason || `You will earn points on this order.`}
                      </p>
                    )
                  ) : customerPhone.trim().length >= 6 ? (
                    <p className="text-[11px] font-dm text-emerald-700 font-medium">
                      New guest! Earn {effectiveLoyaltyConfig.welcomeBonusPoints} welcome bonus pts on checkout.
                    </p>
                  ) : null}
                </div>
              )}

              {/* Accepted Outlet Currency Readout & Running Total */}
              <div className="pt-2 border-t border-gold/10 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-dm">
                  <span className="font-semibold text-charcoal/70">Accepted Currency:</span>
                  <span
                    data-testid="cart-accepted-currency"
                    className="font-mono font-bold text-charcoal bg-white border border-gold/30 px-2 py-0.5 rounded-md"
                  >
                    {displayMenuCurrency}
                  </span>
                </div>
                {loyaltyDiscountAmount > 0 && (
                  <div className="flex items-center justify-between text-xs font-dm text-emerald-700">
                    <span>Loyalty Discount ({loyaltyPointsToRedeem} pts):</span>
                    <span className="font-mono font-bold tabular-nums">-{formatMenuPrice(loyaltyDiscountAmount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-dm font-medium text-charcoal">Total Payable:</span>
                  <span className="font-dm font-bold text-xl text-saffron tabular-nums" data-testid="cart-subtotal-value">
                    {formatMenuPrice(payableTotal)}
                  </span>
                </div>
              </div>

              {blockedOrderNotice && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 flex items-center gap-2 text-xs font-dm font-semibold"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{blockedOrderNotice}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2">
                {/* 1. Primary Direct Table Order Button (Instant Send to Kitchen + Offline Sync) */}
                <button
                  id="place-table-order-btn"
                  disabled={isSelectedTableBlocked}
                  onClick={handleDirectTableOrder}
                  className="group w-full py-3.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-gold/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChefHat className="w-4 h-4 text-gold group-hover:rotate-12 transition-transform" />
                  <span>
                    {isSelectedTableBlocked
                      ? `Table ${effectiveTargetTable} ${tableLock.status === 'inactive' ? 'Inactive' : 'Closed'} — Ordering Disabled`
                      : deliveryType === 'dine-in' 
                      ? `Place Table Order (Table ${tableNumber || activeTableNumber || '01'})` 
                      : 'Place Order & Send to Kitchen'}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/20 text-white tabular-nums">
                    {formatMenuPrice(payableTotal)}
                  </span>
                </button>

                {/* Pay via UPI (Dynamic QR for Exact Total) */}
                <button
                  id="pay-via-upi-btn"
                  disabled={isSelectedTableBlocked}
                  onClick={() => {
                    if (isSelectedTableBlocked) return;
                    setShowUpiPaymentModal(true);
                  }}
                  className="group w-full py-3 bg-gradient-to-r from-forest-dark via-forest to-forest-dark hover:from-forest hover:to-forest-dark text-white rounded-xl font-dm text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-gold/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="w-5 h-5 rounded-md bg-white/20 flex items-center justify-center text-gold">
                    <QrCode className="w-3.5 h-3.5" />
                  </div>
                  <span>Pay via UPI (Dynamic QR)</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-gold/20 text-gold-light border border-gold/30 tabular-nums">
                    {formatMenuPrice(payableTotal)}
                  </span>
                </button>

                <button
                  id="pay-online-btn"
                  disabled={isSelectedTableBlocked}
                  onClick={() => {
                    if (isSelectedTableBlocked) return;
                    setShowPaymentModal(true);
                  }}
                  className="group w-full py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-dm text-sm font-semibold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Utensils className="w-4 h-4 text-parchment-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>Pay Online & Confirm</span>
                </button>
                <button
                  id="checkout-wa-btn"
                  disabled={isSelectedTableBlocked}
                  onClick={handleCheckoutWhatsApp}
                  className="group w-full py-2.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl font-dm text-sm font-semibold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <UtensilsCrossed className="w-4 h-4 text-white group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>Send Order via WhatsApp</span>
                </button>

                {/* Explicit Guest Assurance: Zero login / signup needed for food buyers */}
                <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] font-dm text-forest font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-forest shrink-0" />
                  <span>100% Guest Checkout · No Account or Login Required</span>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Online Payment Placeholder Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <div id="payment-modal-backdrop" className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-55">
            <motion.div
              id="payment-modal"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border border-gold p-6 rounded-2xl max-w-sm w-full text-center space-y-4 shadow-2xl relative"
            >
              <button
                id="close-payment-modal"
                onClick={() => setShowPaymentModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-gold/10 text-charcoal/70 hover:text-charcoal transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-14 h-14 bg-saffron-light rounded-full flex items-center justify-center mx-auto text-saffron border border-saffron/20">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-yatra text-charcoal">Online Payment Capture</h3>
              <div className="text-2xl font-dm font-bold text-saffron tabular-nums">
                {formatMenuPrice(payableTotal)}
              </div>

              {/* Gateway Selector */}
              <div className="grid grid-cols-2 gap-2 text-xs font-dm">
                <button
                  type="button"
                  onClick={() => setSelectedGateway('razorpay')}
                  className={`py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    selectedGateway === 'razorpay'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {selectedGateway === 'razorpay' && <Check className="w-3.5 h-3.5" />}
                  <span>Razorpay (INR/Cards)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGateway('stripe')}
                  className={`py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                    selectedGateway === 'stripe'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {selectedGateway === 'stripe' && <Check className="w-3.5 h-3.5" />}
                  <span>Stripe Express</span>
                </button>
              </div>

              <p className="text-xs font-dm text-muted leading-relaxed">
                Settling via <strong className="text-charcoal uppercase">{selectedGateway}</strong> in {displayMenuCurrency}. Verified settlement dispatches directly to the kitchen and updates live tracking.
              </p>
              <div className="space-y-2 pt-2">
                <button
                  disabled={isCapturingPayment}
                  onClick={async () => {
                    if (isSelectedTableBlocked) {
                      setShowPaymentModal(false);
                      setBlockedOrderNotice(
                        tableLock.reason || `Table ${effectiveTargetTable} is currently ${tableLock.status || 'closed'} and not accepting new orders.`
                      );
                      return;
                    }
                    if (isDemoMode) {
                      setShowPaymentModal(false);
                      logDemoSimulationOrder(
                        selectedGateway === 'stripe' ? 'Stripe Express (Simulated)' : 'Online Card (Simulated)'
                      );
                      return;
                    }

                    setIsCapturingPayment(true);
                    triggerHaptic('success');
                    const trackId = startOrderTracking();
                    const finalPayable = payableTotal > 0 ? payableTotal : cartTotal;
                    const effectiveTenantId = getTenantSlug(activeTenant);
                    const gatewayLabel =
                      selectedGateway === 'stripe' ? 'Stripe Express (Paid)' : 'Razorpay Online (Paid)';

                    try {
                      await fetch('/api/v2/payments/capture', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          tenantId: effectiveTenantId,
                          orderId: trackId,
                          gateway: selectedGateway,
                          amount: Math.max(1, finalPayable),
                          currency: displayMenuCurrency,
                          customerName: customerName || user?.name || 'Guest Diner',
                          customerPhone: customerPhone || user?.phone || '',
                          loyaltyDiscountApplied: loyaltyDiscountAmount,
                        }),
                      });
                    } catch {
                      // Non-blocking fallback for offline resilience
                    }

                    if (isLoyaltyEnabled && (customerPhone || user?.phone)) {
                      void redeemAndEarnLoyaltyPoints({
                        phone: customerPhone || user?.phone || '',
                        name: customerName || user?.name,
                        email: user?.email,
                        orderTotal: finalPayable,
                        pointsRedeemed: loyaltyPointsToRedeem,
                      });
                    }

                    setShowPaymentModal(false);
                    setIsCapturingPayment(false);

                    addDispatchOrder({
                      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Diner'),
                      phone: customerPhone || user?.phone || '+91 Online Pay',
                      orderType: deliveryType === 'dine-in' ? 'dine-in' : deliveryType === 'delivery' ? 'delivery' : 'pickup',
                      tableNumber: tableNumber || activeTableNumber || undefined,
                      itemsSummary: cartItems.map(i => `${i.quantity}x ${i.name}`).join(', '),
                      items: getStructuredOrderItems(),
                      totalAmount: finalPayable,
                      subtotal: cartTotal,
                      userId: user?.uid,
                      userEmail: user?.email,
                      notes: trimmedOrderNotes || undefined,
                      paymentMethod: gatewayLabel,
                      paymentStatus: 'paid',
                      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || 'Counter Order'),
                      status: 'received'
                    });

                    const orderSummaryText = cartItems.map(i => `${i.quantity}x ${i.name}`).join(', ');
                    const orderPayload = {
                      orderId: trackId,
                      offlineId: trackId,
                      tenantId: effectiveTenantId,
                      ...(user?.uid ? { userId: user.uid } : {}),
                      ...(user?.email ? { userEmail: user.email } : {}),
                      tableNumber: tableNumber || activeTableNumber || '01',
                      items: getStructuredOrderItems(),
                      itemsSummary: orderSummaryText,
                      totalAmount: finalPayable,
                      customerName: customerName || user?.name || (deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : 'Guest Diner'),
                      customerPhone: customerPhone || user?.phone || '+91 Online Pay',
                      orderType: deliveryType,
                      address: deliveryType === 'dine-in' ? `Table ${tableNumber || '01'}` : (deliveryAddress || 'Counter Order'),
                      paymentMethod: gatewayLabel,
                      ...(trimmedOrderNotes ? { notes: trimmedOrderNotes } : {}),
                      isOfflineSync: !isDeviceOnline(),
                      createdAt: new Date().toISOString()
                    };

                    submitOrderToServerOrQueue(orderPayload, {
                      id: trackId,
                      tenantId: effectiveTenantId,
                      tenantName: activeTenant?.name || 'Restaurant',
                      tableNumber: tableNumber || activeTableNumber || '01',
                      userId: user?.uid,
                      userEmail: user?.email,
                      items: cartItems,
                      itemsSummary: orderSummaryText,
                      totalAmount: finalPayable,
                      customerName: customerName,
                      customerPhone: customerPhone,
                      deliveryType: deliveryType,
                      deliveryAddress: deliveryAddress,
                      pickupTime: pickupTime,
                      specialRequest: trimmedOrderNotes || undefined,
                      paymentMethod: selectedGateway
                    });

                    clearCart();
                    setIsCartOpen(false);
                    navigate(`/order-status/${trackId}`);
                  }}
                  className="group w-full py-2.5 bg-forest text-white rounded-lg font-dm text-sm font-bold hover:bg-forest-dark transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60"
                >
                  <Utensils className="w-4 h-4 text-gold-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>
                    {isCapturingPayment
                      ? 'Capturing Payment...'
                      : `Pay & Confirm Order (${formatMenuPrice(payableTotal)})`}
                  </span>
                </button>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    handleCheckoutWhatsApp();
                  }}
                  className="w-full py-2 bg-parchment text-charcoal/80 border border-gold/30 rounded-lg font-dm text-xs font-semibold hover:bg-gold/10 transition-all cursor-pointer"
                >
                  Send Order via WhatsApp Instead
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic UPI QR Code Payment Modal */}
      <UpiPaymentModal
        isOpen={showUpiPaymentModal}
        onClose={() => setShowUpiPaymentModal(false)}
        amount={payableTotal}
        displayAmountText={formatMenuPrice(payableTotal)}
        tableNumber={tableNumber || activeTableNumber || '01'}
        deliveryType={deliveryType}
        customerName={customerName}
        customerPhone={customerPhone}
        restaurantName={getTenantDisplayName(activeTenant)}
        upiId={activeTenant?.websiteConfig?.upiId || ''}
        onConfirmPayment={handleUpiPaymentSuccess}
      />

      {/* Interactive Demo Order Simulation Modal */}
      <AnimatePresence>
        {showDemoOrderModal && demoOrderSnapshot && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border-2 border-emerald-500/40 max-w-lg w-full overflow-hidden p-6 sm:p-7 text-center space-y-5"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center shadow-inner">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-mono font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Sandbox Demonstration Mode</span>
                </span>
                <h3 className="font-yatra text-2xl text-charcoal">
                  Demo Order Simulated Successfully!
                </h3>
                <p className="font-dm text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
                  Because you are testing the platform in <strong>Demo Mode</strong>, this order was executed purely in client memory. <strong>No real order was sent to any restaurant</strong>, no credit cards were charged, and <strong>no queries or test records were written to the live database</strong>.
                </p>
              </div>

              {/* Order Simulation Details Card */}
              <div className="bg-[#FAF7F2] p-4 rounded-2xl border border-stone-200/90 text-left space-y-2 text-xs font-dm">
                <div className="flex justify-between pb-2 border-b border-stone-200">
                  <span className="text-stone-500">Service Mode:</span>
                  <span className="font-bold text-stone-800">Dine-In (Table {demoOrderSnapshot.tableNumber})</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-stone-200">
                  <span className="text-stone-500">Items Ordered ({demoOrderSnapshot.itemCount}):</span>
                  <span className="font-bold text-stone-800 text-right truncate max-w-[200px]">{demoOrderSnapshot.itemsSummary}</span>
                </div>
                {demoOrderSnapshot.notes && (
                  <div className="flex justify-between pb-2 border-b border-stone-200 gap-2">
                    <span className="text-stone-500 shrink-0">Order Notes:</span>
                    <span className="font-semibold text-saffron-dark text-right break-words max-w-[220px]">
                      {demoOrderSnapshot.notes}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-forest pt-1">
                  <span>Simulated Total:</span>
                  <span className="tabular-nums">{formatMenuPrice(demoOrderSnapshot.totalAmount)}</span>
                </div>
              </div>

              {/* Real Production Explanation */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-left text-xs text-blue-900 font-dm space-y-1">
                <div className="font-bold flex items-center gap-1 text-blue-950">
                  <ChefHat className="w-4 h-4 text-blue-700" />
                  <span>What happens in Live Production:</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  In live mode for your restaurant, this customer action instantly beeps on your <strong>Kitchen KDS Screen</strong>, generates an automated <strong>300 DPI thermal KOT ticket</strong>, and transmits SMS/WhatsApp dispatch tracking to the customer.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="demo-modal-open-simulator-btn"
                  onClick={() => {
                    setShowDemoOrderModal(false);
                    clearCart();
                    setIsCartOpen(false);
                    const params = new URLSearchParams();
                    params.set('view', 'order');
                    if (activeTenant?.slug) params.set('tenant', activeTenant.slug);
                    navigate(`/demo?${params.toString()}`);
                  }}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChefHat className="w-4 h-4" />
                  <span>Track Order &amp; Kitchen KOT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowDemoOrderModal(false);
                    clearCart();
                    setIsCartOpen(false);
                  }}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm font-bold text-xs transition-all border border-stone-300 cursor-pointer"
                >
                  Continue Demo Menu
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
