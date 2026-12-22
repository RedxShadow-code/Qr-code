import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  RotateCcw,
  Mic,
  ShoppingBag,
  Store,
  Sparkles,
  Home,
  Utensils,
  Package,
  CalendarCheck,
  ChefHat,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useMenu } from '../../context/MenuContext';
import { triggerHaptic } from '../../utils/haptics';
import { HeaderOutletSwitcher } from '../navigation/HeaderOutletSwitcher';
import { CartPulseBadge } from '../common/CartPulseBadge';

export type DemoViewId =
  | 'welcome'
  | 'home'
  | 'menu'
  | 'lunch-box'
  | 'reserve'
  | 'order';

interface DemoTopNavBarProps {
  onOpenVoiceAssistant?: () => void;
  onResetDemo?: () => void;
}

const getShortDietaryLabel = (dietaryModel?: string): string => {
  if (dietaryModel === 'non-veg') return 'Non-Veg & Veg';
  if (dietaryModel === 'vegan') return '100% Vegan';
  if (dietaryModel === 'veg-nonveg') return 'Veg & Non-Veg';
  return 'Pure Veg';
};

const DEMO_NAV_VIEWS: Array<{
  id: DemoViewId;
  label: string;
  testId: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'welcome', label: 'Welcome', testId: 'demo-step-welcome-btn', icon: Sparkles },
  { id: 'home', label: 'Home', testId: 'demo-step-home-btn', icon: Home },
  { id: 'menu', label: 'Menu', testId: 'demo-step-menu-btn', icon: Utensils },
  { id: 'lunch-box', label: 'Lunch Box', testId: 'demo-step-lunchbox-btn', icon: Package },
  { id: 'reserve', label: 'Reserve', testId: 'demo-step-reserve-btn', icon: CalendarCheck },
  { id: 'order', label: 'Order Sim', testId: 'demo-step-order-btn', icon: ChefHat },
];

export const DemoTopNavBar: React.FC<DemoTopNavBarProps> = ({
  onOpenVoiceAssistant,
  onResetDemo,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { cartCount, cartPulseSeq = 0, setIsCartOpen, clearCart } = useCart();
  const { activeTableNumber, setActiveTableNumber, tenants, activeTenant, switchTenant } = useMenu();
  const [resetSuccess, setResetSuccess] = React.useState(false);
  const [logoFailed, setLogoFailed] = React.useState(false);
  const demoBrandLogo = activeTenant?.websiteConfig?.restaurantLogo || '/logo.png';

  React.useEffect(() => {
    setLogoFailed(false);
  }, [demoBrandLogo]);

  const demoTables = ['01', '04', '12'];
  const rawView = searchParams.get('view') || 'welcome';
  const activeView: DemoViewId = DEMO_NAV_VIEWS.some((v) => v.id === rawView)
    ? (rawView as DemoViewId)
    : 'welcome';

  const handleViewSwitch = (view: DemoViewId) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('view', view);
    if (activeTenant?.slug) nextParams.set('tenant', activeTenant.slug);
    if (activeTableNumber) nextParams.set('table', activeTableNumber);
    setSearchParams(nextParams, { replace: true });
    triggerHaptic('light');
  };

  const handleTableSwitch = (tbl: string) => {
    setActiveTableNumber(tbl);
    triggerHaptic('light');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('table', tbl);
    setSearchParams(nextParams, { replace: true });
  };

  const handleOutletSwitch = (slug: string) => {
    switchTenant(slug);
    clearCart();
    triggerHaptic('light');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tenant', slug);
    setSearchParams(nextParams, { replace: true });
  };

  const handleReset = () => {
    clearCart();
    triggerHaptic('success');
    setResetSuccess(true);
    if (onResetDemo) onResetDemo();
    setTimeout(() => setResetSuccess(false), 2000);
  };

  return (
    <header
      id="demo-single-navbar"
      className="sticky top-0 z-50 bg-parchment/95 backdrop-blur-md text-charcoal border-b border-gold/30 shadow-xs select-none transition-colors"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 gap-2">
          {/* Left Zone: Exit + Brand Emblem + Restaurant Outlet Switcher */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              id="demo-back-to-landing-btn"
              onClick={() => navigate('/')}
              aria-label="Exit demo and return to landing page"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-charcoal hover:bg-charcoal-dark text-white font-dm font-bold text-xs shadow-xs transition-all cursor-pointer group shrink-0"
              title="Return to landing page"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-amber-300" />
              <span className="hidden lg:inline">Exit</span>
            </button>

            <Link
              to="/"
              aria-label={`${activeTenant?.name || 'Food Bite'} — Return to platform home`}
              className="w-7 h-7 sm:w-8 sm:h-8 aspect-square rounded-full border border-gold/45 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs"
            >
              {!logoFailed ? (
                <img
                  src={demoBrandLogo}
                  alt={activeTenant?.name ? `${activeTenant.name} logo` : 'Food Bite logo'}
                  width={32}
                  height={32}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="w-full h-full bg-saffron text-white font-dm font-bold text-[10px] flex items-center justify-center rounded-full"
                >
                  {(activeTenant?.name || 'FB').slice(0, 2).toUpperCase()}
                </span>
              )}
            </Link>

            {tenants.length > 0 && (
              <label className="flex items-center gap-1 bg-white border border-gold/35 rounded-xl px-2 sm:px-2.5 py-1 text-xs font-dm min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted hidden xl:inline">
                  Outlet:
                </span>
                <select
                  aria-label="Switch demo restaurant cuisine"
                  data-testid="demo-outlet-switcher"
                  value={activeTenant?.slug || 'sri-harivansh'}
                  onChange={(e) => handleOutletSwitch(e.target.value)}
                  className="bg-transparent text-xs font-bold text-charcoal focus:outline-none cursor-pointer max-w-[120px] sm:max-w-[175px] truncate"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.name} ({getShortDietaryLabel(t.websiteConfig?.dietaryModel)})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {/* Center Zone: Full Website Multi-Page View Tabs */}
          <nav
            role="navigation"
            aria-label="Demo experience view"
            className="flex items-center gap-0.5 bg-parchment-dark/85 p-0.5 rounded-xl border border-gold/30 overflow-x-auto no-scrollbar max-w-full"
          >
            {DEMO_NAV_VIEWS.map((view) => {
              const Icon = view.icon;
              const isActive = activeView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  data-testid={view.testId}
                  aria-pressed={isActive}
                  onClick={() => handleViewSwitch(view.id)}
                  className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? view.id === 'menu' || view.id === 'order'
                        ? 'bg-saffron text-white shadow-xs'
                        : 'bg-charcoal text-white shadow-xs'
                      : 'text-charcoal/75 hover:bg-white hover:text-charcoal'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{view.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Zone: Location Selector, Table Selector, Voice, Reset, Cart, Ops Sandbox */}
          <div className="flex items-center gap-1.5 shrink-0">
            <HeaderOutletSwitcher compact />

            <div className="hidden xl:flex items-center gap-0.5 bg-parchment-dark/80 p-0.5 rounded-xl border border-gold/25 shrink-0">
              {demoTables.map((tbl) => {
                const isActive = (activeTableNumber || '04') === tbl;
                return (
                  <button
                    key={tbl}
                    type="button"
                    onClick={() => handleTableSwitch(tbl)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer tabular-nums ${
                      isActive
                        ? 'bg-charcoal text-white shadow-xs'
                        : 'text-charcoal/75 hover:bg-white hover:text-charcoal'
                    }`}
                    title={`Switch dining demo to Table ${tbl}`}
                  >
                    T-{tbl}
                  </button>
                );
              })}
            </div>

            {onOpenVoiceAssistant && (
              <button
                type="button"
                onClick={onOpenVoiceAssistant}
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-dm font-bold transition-all cursor-pointer"
                title="Speak dish name to order"
              >
                <Mic className="w-3.5 h-3.5 text-amber-700" />
                <span className="hidden 2xl:inline">Voice</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="hidden md:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white hover:bg-parchment-dark text-charcoal border border-gold/35 text-xs font-dm font-medium transition-all cursor-pointer"
              title="Clear demo cart and reset sample selections"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${resetSuccess ? 'rotate-180 text-saffron-dark' : 'text-muted'} transition-transform`} />
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold shadow-xs transition-all cursor-pointer"
              title="Open Demo Cart"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <CartPulseBadge
                  count={cartCount}
                  pulseKey={cartPulseSeq}
                  variant="light"
                  testId="demo-cart-badge"
                />
              )}
            </button>

            <Link
              to="/admin?preview=sandbox"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-parchment-dark text-charcoal border border-gold/35 text-xs font-dm font-bold transition-all whitespace-nowrap"
              title="Inspect the Owner Dashboard preview"
            >
              <Store className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};
