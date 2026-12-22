import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  ClipboardList,
  PlusCircle,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useCurrencyStore } from '../../utils/currencyStore';
import {
  advanceDemoOrderStage,
  clearDemoOrders,
  createSampleDemoOrder,
  DEMO_ORDER_UPDATED_EVENT,
  DemoOrderStage,
  DemoSimulatedOrder,
  getDemoOrdersForTenant,
  updateDemoOrderStage,
} from '../../utils/demoOrderSession';

interface DemoOrderSimulatorProps {
  onNavigateToMenu?: () => void;
}

const STAGE_STEPS: Array<{
  id: DemoOrderStage;
  label: string;
  guestDesc: string;
  kdsActionLabel: string;
}> = [
  {
    id: 'received',
    label: 'Received',
    guestDesc: 'Logged on Kitchen Display & ticket printed.',
    kdsActionLabel: 'Start Cooking (Preparing)',
  },
  {
    id: 'preparing',
    label: 'Preparing',
    guestDesc: 'Chefs are preparing your dishes fresh.',
    kdsActionLabel: 'Mark Ready for Service',
  },
  {
    id: 'ready',
    label: 'Ready',
    guestDesc: 'Quality checked at pass and staged for delivery.',
    kdsActionLabel: 'Complete / Mark Served',
  },
  {
    id: 'served',
    label: 'Served',
    guestDesc: 'Delivered to guest. Feedback prompt unlocked.',
    kdsActionLabel: 'Order Completed',
  },
];

export const DemoOrderSimulator: React.FC<DemoOrderSimulatorProps> = ({
  onNavigateToMenu,
}) => {
  const { activeTenant, activeTableNumber, dishes, websiteConfig } = useMenu();
  const { formatMenuPrice, displayMenuCurrency } = useCurrencyStore();

  const tenantId = activeTenant?.id || 'sri-harivansh';
  const tenantName = activeTenant?.name || websiteConfig?.restaurantName || 'Sri Harivansh Kitchens';

  const [orders, setOrders] = useState<DemoSimulatedOrder[]>(() =>
    getDemoOrdersForTenant(tenantId)
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    () => getDemoOrdersForTenant(tenantId)[0]?.orderId || null
  );
  const [printFeedback, setPrintFeedback] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = getDemoOrdersForTenant(tenantId);
      setOrders(next);
      setSelectedOrderId((prev) =>
        prev && next.some((o) => o.orderId === prev) ? prev : next[0]?.orderId || null
      );
    };
    sync();
    window.addEventListener(DEMO_ORDER_UPDATED_EVENT, sync);
    return () => window.removeEventListener(DEMO_ORDER_UPDATED_EVENT, sync);
  }, [tenantId]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.orderId === selectedOrderId) || orders[0] || null,
    [orders, selectedOrderId]
  );

  const handleSeedSampleOrder = () => {
    const created = createSampleDemoOrder({
      tenantId,
      tenantName,
      tableNumber: activeTableNumber || '04',
      dishes: dishes.filter((d) => d.isActive !== false && d.isAvailable !== false),
    });
    setSelectedOrderId(created.orderId);
  };

  const activeStageIndex = activeOrder
    ? STAGE_STEPS.findIndex((s) => s.id === activeOrder.status)
    : 0;
  const activeStageMeta = STAGE_STEPS[Math.max(0, activeStageIndex)];

  return (
    <section
      id="demo-order-simulator"
      data-testid="demo-order-simulator"
      className="bg-parchment min-h-[calc(100vh-3.5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Context Header */}
        <div className="bg-white border border-gold/30 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-dm font-semibold text-saffron-dark uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Interactive Checkout &amp; Kitchen KOT Simulator</span>
            </div>
            <h1 className="font-yatra text-2xl sm:text-3xl text-charcoal">
              Live Order Flow · {tenantName}
            </h1>
            <p className="font-dm text-xs sm:text-sm text-muted max-w-2xl">
              Test how a guest&apos;s cart checkout flows instantaneously from the dining table to the Kitchen Display ticket and back to the guest&apos;s tracker—zero live database impact.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="demo-sim-seed-btn"
              onClick={handleSeedSampleOrder}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold shadow-xs transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Simulate Sample Order</span>
            </button>
            {onNavigateToMenu && (
              <button
                type="button"
                onClick={onNavigateToMenu}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-parchment border border-gold/40 text-charcoal text-xs font-dm font-bold transition-all cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5 text-saffron-dark" />
                <span>Order from Menu</span>
              </button>
            )}
          </div>
        </div>

        {/* Order History Selector Bar (if multiple simulated orders exist) */}
        {orders.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white/80 border border-gold/25 rounded-xl px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-muted">
                Active Tickets:
              </span>
              {orders.map((ord) => (
                <button
                  key={ord.orderId}
                  type="button"
                  onClick={() => setSelectedOrderId(ord.orderId)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    activeOrder?.orderId === ord.orderId
                      ? 'bg-charcoal text-white shadow-2xs'
                      : 'bg-parchment text-charcoal hover:bg-gold/15'
                  }`}
                >
                  #{ord.orderId} · {ord.status.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => clearDemoOrders(tenantId)}
              className="inline-flex items-center gap-1 text-xs font-dm font-semibold text-muted hover:text-rose-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Tickets</span>
            </button>
          </div>
        )}

        {/* Main Workspace: Empty State OR Split Live Tracker + Kitchen KOT */}
        {!activeOrder ? (
          <div className="bg-white border border-gold/30 rounded-3xl p-8 sm:p-12 text-center space-y-5 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-saffron/10 border border-saffron/25 text-saffron-dark mx-auto flex items-center justify-center">
              <ChefHat className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-cormorant font-bold text-2xl sm:text-3xl text-charcoal">
                Ready to Simulate an Order
              </h2>
              <p className="font-dm text-xs sm:text-sm text-muted leading-relaxed">
                Add dishes from <strong>{tenantName}&apos;s</strong> menu and complete checkout in your Cart Drawer, or launch an instant sample ticket below to inspect the Guest Tracker and Kitchen KOT side-by-side.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                data-testid="demo-sim-empty-seed-btn"
                onClick={handleSeedSampleOrder}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs sm:text-sm font-dm font-bold shadow-sm transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Sample Kitchen Order</span>
              </button>
              {onNavigateToMenu && (
                <button
                  type="button"
                  onClick={onNavigateToMenu}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-parchment border border-gold/40 text-charcoal text-xs sm:text-sm font-dm font-bold transition-all cursor-pointer"
                >
                  <Utensils className="w-4 h-4 text-saffron-dark" />
                  <span>Browse Menu Items</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT (6 Cols): Guest Live Order Status View */}
            <div
              data-testid="demo-guest-tracker-card"
              className="lg:col-span-6 bg-white border border-gold/30 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6"
            >
              <div className="flex items-start justify-between gap-3 border-b border-gold/20 pb-4">
                <div>
                  <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest">
                    Guest Phone View · Live Tracker
                  </span>
                  <h2 className="font-cormorant font-bold text-2xl text-charcoal mt-0.5">
                    Order #{activeOrder.orderId}
                  </h2>
                  <p className="text-xs font-dm text-muted mt-0.5">
                    {activeOrder.deliveryType === 'dine-in'
                      ? `Dine-In · Table ${activeOrder.tableNumber || '04'}`
                      : activeOrder.deliveryType === 'pickup'
                      ? `Pickup · ${activeOrder.pickupTime || 'Ready in 20 mins'}`
                      : activeOrder.deliveryType === 'office'
                      ? 'Office Box Delivery'
                      : 'Delivery Order'}{' '}
                    · Currency: {displayMenuCurrency}
                  </p>
                </div>
                <span
                  data-testid="demo-order-status-label"
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase ${
                    activeOrder.status === 'served'
                      ? 'bg-emerald-100 text-emerald-900'
                      : activeOrder.status === 'ready'
                      ? 'bg-saffron text-white'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {activeStageMeta.label}
                </span>
              </div>

              {/* 4-Stage Visual Progress */}
              <div className="space-y-4">
                {STAGE_STEPS.map((step, index) => {
                  const isCompleted = index < activeStageIndex;
                  const isCurrent = index === activeStageIndex;
                  return (
                    <div
                      key={step.id}
                      className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
                        isCurrent
                          ? 'bg-saffron/10 border-saffron/40'
                          : isCompleted
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-parchment-light/50 border-gold/15 opacity-60'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-mono font-bold ${
                          isCompleted
                            ? 'bg-forest text-white'
                            : isCurrent
                            ? 'bg-saffron text-white'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-dm font-bold text-sm text-charcoal">
                            {step.label}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-mono font-bold uppercase text-saffron-dark">
                              Active Stage
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-dm text-muted mt-0.5">{step.guestDesc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-parchment-light border border-gold/25 flex items-center justify-between text-xs font-dm">
                <span className="flex items-center gap-2 text-charcoal font-medium">
                  <Clock className="w-4 h-4 text-saffron-dark shrink-0" />
                  <span>
                    {activeOrder.status === 'served'
                      ? 'Order completed at table'
                      : 'Estimated kitchen prep: ~12 mins'}
                  </span>
                </span>
                <span className="font-mono font-bold text-charcoal tabular-nums">
                  {formatMenuPrice(activeOrder.totalAmount)}
                </span>
              </div>
            </div>

            {/* RIGHT (6 Cols): Kitchen Display System & Thermal KOT Ticket */}
            <div
              data-testid="demo-kds-ticket-card"
              className="lg:col-span-6 bg-charcoal text-parchment rounded-2xl p-5 sm:p-6 border border-gold/40 shadow-lg space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-4">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-gold">
                    Kitchen Display (KDS) · KOT Ticket
                  </span>
                  <h3 className="font-cormorant font-bold text-2xl text-white mt-0.5 flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-saffron" />
                    <span>KOT #{activeOrder.orderId}</span>
                  </h3>
                  <p className="text-xs font-dm text-parchment/75 mt-0.5">
                    {activeOrder.deliveryType === 'dine-in'
                      ? `TABLE ${activeOrder.tableNumber || '04'}`
                      : activeOrder.deliveryType.toUpperCase()}{' '}
                    · {activeOrder.customerName || 'Guest'} · {activeOrder.paymentMethod}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPrintFeedback(true);
                    window.setTimeout(() => setPrintFeedback(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-dm font-semibold border border-white/15 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-gold" />
                  <span>{printFeedback ? 'KOT Sent!' : 'Print KOT'}</span>
                </button>
              </div>

              {/* Ticket Items */}
              <div className="bg-black/30 border border-white/10 rounded-xl p-4 space-y-2.5">
                {activeOrder.items.map((item, i) => (
                  <div
                    key={`${item.name}-${i}`}
                    className="flex items-start justify-between gap-3 text-xs font-dm border-b border-white/10 last:border-b-0 pb-2 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white">
                        <span className="font-mono text-saffron mr-1.5">{item.quantity}×</span>
                        {item.name}
                      </div>
                      {(item.portionSize || item.spiceLevel || item.specialRequest) && (
                        <div className="text-[11px] text-parchment/70 mt-0.5">
                          {[item.portionSize, item.spiceLevel, item.specialRequest]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                    <span className="font-mono font-bold text-parchment tabular-nums shrink-0">
                      {formatMenuPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}

                {activeOrder.notes && (
                  <div className="mt-2 p-2.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-dm text-amber-100">
                    <strong>Kitchen Note:</strong> {activeOrder.notes}
                  </div>
                )}

                <div className="pt-2 border-t border-white/15 flex items-center justify-between text-sm font-dm font-bold">
                  <span className="text-parchment/80">Total ({displayMenuCurrency})</span>
                  <span className="font-mono text-gold tabular-nums">
                    {formatMenuPrice(activeOrder.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Interactive Kitchen Stage Controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-dm text-parchment/75">
                  <span className="uppercase tracking-wider font-bold">
                    Simulate Chef Status Update:
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <Bell className="w-3.5 h-3.5" />
                    <span>Syncs Guest Tracker Instantly</span>
                  </span>
                </div>

                {activeOrder.status !== 'served' ? (
                  <button
                    type="button"
                    data-testid="demo-kds-advance-btn"
                    onClick={() => advanceDemoOrderStage(activeOrder.orderId)}
                    className="w-full py-3 px-4 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs sm:text-sm font-dm font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ChefHat className="w-4 h-4" />
                    <span>{activeStageMeta.kdsActionLabel}</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-center text-xs font-dm text-emerald-200 font-semibold">
                    Order served! You can rewind any stage below or generate a new ticket.
                  </div>
                )}

                <div className="grid grid-cols-4 gap-1.5">
                  {STAGE_STEPS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => updateDemoOrderStage(activeOrder.orderId, st.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-dm font-bold transition-colors cursor-pointer ${
                        activeOrder.status === st.id
                          ? 'bg-white text-charcoal'
                          : 'bg-white/10 text-parchment/80 hover:bg-white/20'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
