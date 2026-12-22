import React, { useState, useMemo } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { 
  ClipboardList, 
  CheckCircle2, 
  Utensils, 
  ChefHat, 
  QrCode, 
  BarChart2, 
  Sparkles, 
  LayoutGrid, 
  Package, 
  Building2, 
  ExternalLink, 
  Check, 
  AlertTriangle, 
  X, 
  RefreshCw, 
  ShieldCheck, 
  Key, 
  Layers, 
  ChevronRight,
  Sliders,
  Flame,
  Activity,
  Boxes,
  FileText,
  Server,
  Palette,
  ToggleRight,
  Lock,
  CalendarCheck,
  Gift
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenu } from '../../context/MenuContext';
import { useOptionalAuth, isSuperAdminEmailAddress } from '../../context/AuthContext';
import { 
  AdminFeatureKey, 
  AdminFeatureMeta, 
  DEFAULT_RESTAURANT_ROLES, 
  CustomRolePanel 
} from '../../types/adminRoles';

interface RestaurantAdminSidebarProps {
  activeTab: AdminFeatureKey;
  onSelectTab: (tab: AdminFeatureKey) => void;
  onOpenRoleModal?: () => void;
  activeOrdersCount: number;
}

export const RestaurantAdminSidebar: React.FC<RestaurantAdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenRoleModal,
  activeOrdersCount
}) => {
  const auth = useOptionalAuth();
  const hasSuperAdminAccess = Boolean(
    auth?.isSuperAdmin ||
      auth?.user?.isSuperAdmin ||
      auth?.user?.role === 'super-admin' ||
      isSuperAdminEmailAddress(auth?.user?.email)
  );
  const { 
    activeTenant, 
    dishes, 
    toggleDishAvailability, 
    activeStaffRoleId,
    activeTableNumber,
    tableOccupancy,
    tableBookings,
    loyaltyMembers
  } = useMenu();
  const isViewOnlyWorkflow = activeTenant?.orderWorkflow === 'view_only';
  const isOfficeBoxLocked = activeTenant?.featureEntitlements?.officeBoxService === false;
  const isReservationsLocked = isViewOnlyWorkflow || activeTenant?.featureEntitlements?.tableReservations === false;
  const isLoyaltyLocked = isViewOnlyWorkflow || activeTenant?.featureEntitlements?.loyaltyRewards === false;
  const activeReservationsCount = useMemo(
    () => (Array.isArray(tableBookings) ? tableBookings.filter(b => b.status === 'confirmed' || b.status === 'waitlisted').length : 0),
    [tableBookings]
  );

  const closedTablesCount = useMemo(
    () =>
      Array.isArray(tableOccupancy)
        ? tableOccupancy.filter(
            (rec) => rec.status === 'closed' || rec.status === 'inactive' || rec.isActive === false
          ).length
        : 0,
    [tableOccupancy]
  );

  const [showSanityModal, setShowSanityModal] = useState(false);

  // -------------------------------------------------------------
  // Live Kitchen Operational Sanity Check Logic
  // -------------------------------------------------------------
  // Key items: Signature dishes, thalis, or core main dishes
  const keyDishes = useMemo(() => {
    return dishes.filter(dish => {
      if (dish.isActive === false) return false;
      const isSignature = dish.isSignature === true;
      const isThali = Array.isArray(dish.category)
        ? dish.category.some(c => c.toLowerCase().includes('thali'))
        : (dish.category as string || '').toLowerCase().includes('thali');
      const isKeyNamed = dish.name.toLowerCase().includes('thali') || 
                         dish.name.toLowerCase().includes('dal baati') ||
                         dish.name.toLowerCase().includes('paneer') ||
                         dish.name.toLowerCase().includes('shrikhand');
      return isSignature || isThali || isKeyNamed;
    });
  }, [dishes]);

  const availableKeyDishes = useMemo(() => {
    return keyDishes.filter(d => d.isAvailable !== false);
  }, [keyDishes]);

  const unavailableKeyDishes = useMemo(() => {
    return keyDishes.filter(d => d.isAvailable === false);
  }, [keyDishes]);

  const operationalPercentage = keyDishes.length > 0
    ? Math.round((availableKeyDishes.length / keyDishes.length) * 100)
    : 100;

  // Operational status level
  const statusLevel: 'optimal' | 'warning' | 'degraded' = useMemo(() => {
    if (unavailableKeyDishes.length === 0) return 'optimal';
    if (unavailableKeyDishes.length <= 2) return 'warning';
    return 'degraded';
  }, [unavailableKeyDishes.length]);

  // Restore all key items to available in 1-click
  const handleRestoreAllKeyItems = () => {
    unavailableKeyDishes.forEach(dish => {
      toggleDishAvailability(dish.id);
    });
  };

  // -------------------------------------------------------------
  // Clean, Role-Specific Navigation Groups
  // (Strictly restaurant features - NO Super Admin, NO Rate Limiting, NO Audit Logs)
  // -------------------------------------------------------------
  const navGroups: {
    groupTitle: string;
    items: {
      key: AdminFeatureKey;
      label: string;
      icon: React.ReactNode;
      badge?: string | number;
      badgeColor?: string;
      isV2Locked?: boolean;
    }[];
  }[] = [
    {
      groupTitle: '⚡ Service & Kitchen',
      items: [
        {
          key: 'live-orders',
          label: 'Live Kitchen Orders',
          icon: <ClipboardList className="w-4 h-4" />,
          badge: !isViewOnlyWorkflow && activeOrdersCount > 0 ? activeOrdersCount : undefined,
          badgeColor: 'bg-saffron text-white',
          isV2Locked: isViewOnlyWorkflow
        },
        {
          key: 'completed-orders',
          label: 'Completed Orders',
          icon: <CheckCircle2 className="w-4 h-4" />,
          isV2Locked: isViewOnlyWorkflow
        },
        {
          key: 'menu-catalog',
          label: 'Menu Catalog & 86',
          icon: <Utensils className="w-4 h-4" />,
          badge: dishes.filter(d => d.isActive !== false).length,
          badgeColor: 'bg-forest/10 text-forest-dark border border-forest/20'
        },
        {
          key: 'table-dispatch',
          label: 'Table Seating & Dispatch',
          icon: <ChefHat className="w-4 h-4" />,
          isV2Locked: isViewOnlyWorkflow
        },
        {
          key: 'reservations',
          label: 'Reservations & Waitlist',
          icon: <CalendarCheck className="w-4 h-4" />,
          badge: !isReservationsLocked && activeReservationsCount > 0 ? activeReservationsCount : undefined,
          badgeColor: 'bg-forest/10 text-forest-dark border border-forest/20',
          isV2Locked: isReservationsLocked
        }
      ]
    },
    {
      groupTitle: '📱 Guest Experience & QR',
      items: [
        {
          key: 'table-occupancy',
          label: 'Table Occupancy',
          icon: <ToggleRight className="w-4 h-4" />,
          badge: closedTablesCount > 0 ? `${closedTablesCount} Off` : 'Live',
          badgeColor:
            closedTablesCount > 0
              ? 'bg-rose-100 text-rose-800 border border-rose-200'
              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
        },
        {
          key: 'qr-codes',
          label: 'QR Code Generator',
          icon: <QrCode className="w-4 h-4" />
        },
        {
          key: 'loyalty-rewards',
          label: 'Loyalty & Rewards',
          icon: <Gift className="w-4 h-4" />,
          badge: !isLoyaltyLocked && loyaltyMembers.length > 0 ? loyaltyMembers.length : undefined,
          badgeColor: 'bg-amber-100 text-amber-900 border border-amber-200',
          isV2Locked: isLoyaltyLocked
        },
        {
          key: 'welcome-studio',
          label: 'Welcome Page Studio',
          icon: <Sparkles className="w-4 h-4" />,
          badge: 'Studio'
        },
        {
          key: 'office-box',
          label: 'Office Box Subscriptions',
          icon: <Package className="w-4 h-4" />,
          isV2Locked: isOfficeBoxLocked
        }
      ]
    },
    {
      groupTitle: '📈 Performance & Storefront',
      items: [
        {
          key: 'sales-analytics',
          label: 'Sales & Dish Analytics',
          icon: <BarChart2 className="w-4 h-4" />
        },
        {
          key: 'content-cms',
          label: 'Content CMS & Stories',
          icon: <FileText className="w-4 h-4" />,
          badge: 'CMS'
        },
        {
          key: 'storefront-gateway',
          label: 'Storefront Customizer',
          icon: <LayoutGrid className="w-4 h-4" />
        },
        {
          key: 'restaurant-profile',
          label: 'Restaurant Settings',
          icon: <Building2 className="w-4 h-4" />
        },
        {
          key: 'figma-export',
          label: 'Figma Design Exporter',
          icon: <Palette className="w-4 h-4" />,
          badge: 'Figma'
        }
      ]
    }
  ];

  const previewSlug = getTenantSlug(activeTenant);

  // -------------------------------------------------------------
  // Dynamic Role-Based Sidebar Navigation Filtering
  // Only shows allowed features for the active staff role
  // (Strictly restaurant features - Super Admin is isolated)
  // -------------------------------------------------------------
  const activeRoles: CustomRolePanel[] = activeTenant?.customRoles && activeTenant.customRoles.length > 0
    ? activeTenant.customRoles
    : DEFAULT_RESTAURANT_ROLES;

  const currentRole = activeRoles.find(r => r.id === activeStaffRoleId) || activeRoles[0] || DEFAULT_RESTAURANT_ROLES[0];

  const filteredNavGroups = useMemo(() => {
    const allowed = currentRole?.allowedFeatures || [];
    return navGroups
      .map(group => ({
        ...group,
        items: group.items.filter(item => allowed.includes(item.key) && (item.key !== 'figma-export' || hasSuperAdminAccess))
      }))
      .filter(group => group.items.length > 0);
  }, [navGroups, currentRole, hasSuperAdminAccess]);

  return (
    <>
      <aside className="w-full lg:w-72 bg-white/95 backdrop-blur-md border-r border-gold/20 flex flex-col justify-between shrink-0 shadow-xs">
        
        {/* Top Section: Brand Identity + Operational Status Sanity Indicator */}
        <div className="p-4 space-y-4">
          
          {/* Restaurant Header */}
          <div className="p-3 bg-gradient-to-br from-parchment-light to-white rounded-2xl border border-gold/30 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest-dark shrink-0">
                  <Utensils className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-yatra text-sm text-forest-dark truncate" title={activeTenant?.name || 'Restaurant Admin'}>
                    {getTenantDisplayName(activeTenant)}
                  </h2>
                  <p className="font-dm text-[11px] text-charcoal/60 truncate">
                    /{previewSlug}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Guest Menu Link */}
            <div className="pt-1 flex items-center justify-between border-t border-gold/15 text-[11px] font-dm">
              <span className="text-charcoal/60">Live Customer Portal:</span>
              <a 
                href="/menu" 
                target="_blank" 
                rel="noreferrer"
                className="text-forest hover:text-forest-dark font-semibold inline-flex items-center gap-1 hover:underline"
              >
                <span>View Menu</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* LIVE OPERATIONAL STATUS SANITY CHECK INDICATOR CARD           */}
          {/* ------------------------------------------------------------- */}
          <div 
            id="operational-status-card"
            onClick={() => setShowSanityModal(true)}
            className={`p-3 rounded-2xl border transition-all cursor-pointer shadow-xs hover:shadow-md active:scale-98 ${
              statusLevel === 'optimal'
                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 hover:bg-emerald-50'
                : statusLevel === 'warning'
                ? 'bg-amber-50/80 border-amber-300 text-amber-950 hover:bg-amber-50'
                : 'bg-rose-50/80 border-rose-300 text-rose-950 hover:bg-rose-50'
            }`}
            title="Click for Kitchen Sanity Check & Quick Availability Toggles"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5 font-dm text-[11px] font-bold uppercase tracking-wider">
                <span className={`inline-flex rounded-full h-2 w-2 ${
                  statusLevel === 'optimal' ? 'bg-emerald-600' : statusLevel === 'warning' ? 'bg-amber-600' : 'bg-rose-600'
                }`} />
                <span>Operational Status</span>
              </div>
              <span className="font-dm font-extrabold text-xs">
                {operationalPercentage}%
              </span>
            </div>

            <div className="text-xs font-dm font-semibold truncate">
              {statusLevel === 'optimal' && 'Kitchen Ready • 100% Core Items'}
              {statusLevel === 'warning' && `Partial Outage • ${unavailableKeyDishes.length} Item(s) 86'd`}
              {statusLevel === 'degraded' && `Service Bottleneck • ${unavailableKeyDishes.length} Sold Out`}
            </div>

            <div className="mt-2 w-full bg-black/10 rounded-full h-1.5 overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 rounded-full ${
                  statusLevel === 'optimal' ? 'bg-emerald-600' : statusLevel === 'warning' ? 'bg-amber-500' : 'bg-rose-600'
                }`}
                style={{ width: `${operationalPercentage}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] text-charcoal/70">
              <span>{availableKeyDishes.length}/{keyDishes.length} Key Dishes Ready</span>
              <span className="font-bold underline text-forest hover:text-forest-dark">Check & 86 →</span>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* NAVIGATION LINKS                                              */}
          {/* ------------------------------------------------------------- */}
          <nav className="space-y-4 pt-1">
            {filteredNavGroups.map((group) => (
              <div key={group.groupTitle} className="space-y-1">
                <div className="px-3 py-1 text-[11px] font-dm font-bold text-charcoal/50 uppercase tracking-wider">
                  {group.groupTitle}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onSelectTab(item.key)}
                        className={`w-full px-3 py-2.5 rounded-xl font-dm text-xs font-medium flex items-center justify-between transition-all cursor-pointer ${
                          isActive
                            ? 'bg-forest text-white shadow-sm font-semibold'
                            : 'text-charcoal hover:bg-gold/10 hover:text-forest-dark'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={isActive ? 'text-parchment-light' : 'text-charcoal/60'}>
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.isV2Locked ? (
                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-100 text-amber-900 border border-amber-200'
                          }`}>
                            <Lock className="w-2.5 h-2.5" />
                            <span>v2</span>
                          </span>
                        ) : item.badge !== undefined && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : item.badgeColor || 'bg-slate-100 text-slate-700'
                          }`}>
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Section: Staff Role & Access Control */}
        <div className="p-4 border-t border-gold/15 bg-slate-50/70 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-dm">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-forest/10 rounded-lg text-forest">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-[10px] text-charcoal/50 font-bold uppercase">Staff Role</p>
                <p className="font-semibold text-charcoal capitalize">
                  {activeStaffRoleId?.replace('-', ' ') || 'Restaurant Owner'}
                </p>
              </div>
            </div>

            {onOpenRoleModal && (
              <button
                type="button"
                onClick={onOpenRoleModal}
                className="px-2.5 py-1 bg-white border border-gold/30 hover:border-forest text-forest rounded-lg text-[11px] font-bold shadow-2xs hover:bg-forest/5 cursor-pointer transition-colors"
                title="Switch role via PIN"
              >
                Switch
              </button>
            )}
          </div>

          {hasSuperAdminAccess && (
            <div className="pt-2 border-t border-gold/15">
              <a
                href="/verify"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-xl text-xs font-dm font-bold flex items-center justify-between transition-colors border border-emerald-200"
                title="Run end-to-end launch readiness diagnostics"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Pre-Launch Diagnostics</span>
                </span>
                <ExternalLink className="w-3 h-3 text-emerald-700" />
              </a>

              <Link
                to="/scalability"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full mt-2 py-2 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 rounded-xl text-xs font-dm font-bold flex items-center justify-between transition-colors border border-indigo-200"
                title="View live concurrent capacity and Firebase limits"
              >
                <span className="flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Scalability &amp; Firebase Limits</span>
                </span>
                <ExternalLink className="w-3 h-3 text-indigo-700" />
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* ------------------------------------------------------------- */}
      {/* KITCHEN SANITY CHECK MODAL / DRAWER                           */}
      {/* ------------------------------------------------------------- */}
      {showSanityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="p-5 bg-forest text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/15 rounded-xl">
                  <Activity className="w-5 h-5 text-saffron" />
                </div>
                <div>
                  <h3 className="font-yatra text-lg">Kitchen Operational Sanity Check</h3>
                  <p className="font-dm text-xs text-parchment-light/80">
                    Real-time availability of core signature dishes & key kitchen items
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSanityModal(false)}
                className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Summary Bar */}
            <div className="p-4 bg-slate-50 border-b border-gold/15 flex flex-wrap items-center justify-between gap-3 font-dm text-xs">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-charcoal/60">Total Key Items:</span>{' '}
                  <strong className="text-charcoal">{keyDishes.length}</strong>
                </div>
                <div>
                  <span className="text-charcoal/60">Ready:</span>{' '}
                  <strong className="text-emerald-700">{availableKeyDishes.length}</strong>
                </div>
                <div>
                  <span className="text-charcoal/60">86'd Out:</span>{' '}
                  <strong className="text-rose-700">{unavailableKeyDishes.length}</strong>
                </div>
              </div>

              {unavailableKeyDishes.length > 0 && (
                <button
                  type="button"
                  onClick={handleRestoreAllKeyItems}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restore All Key Items</span>
                </button>
              )}
            </div>

            {/* Dish List */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2.5">
              {keyDishes.map((dish) => {
                const isAvail = dish.isAvailable !== false;
                return (
                  <div
                    key={dish.id}
                    className={`p-3 sm:p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isAvail 
                        ? 'bg-white border-gold/20 shadow-2xs' 
                        : 'bg-rose-50/60 border-rose-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-3 h-3 rounded-full shrink-0 ${
                        isAvail ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-rose-500 ring-4 ring-rose-100'
                      }`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className={`font-dm text-xs font-bold truncate ${isAvail ? 'text-charcoal' : 'text-rose-900 line-through'}`}>
                            {dish.name}
                          </h4>
                          {dish.isSignature && (
                            <span className="px-1.5 py-0.2 bg-amber-100 text-amber-900 rounded text-[9px] font-bold shrink-0">
                              Signature
                            </span>
                          )}
                        </div>
                        <p className="font-dm text-[11px] text-charcoal/50 truncate">
                          ₹{dish.price} • {Array.isArray(dish.category) ? dish.category.join(', ') : dish.category}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleDishAvailability(dish.id)}
                      className={`px-3 py-1.5 rounded-xl font-dm text-xs font-bold transition-all cursor-pointer shrink-0 ${
                        isAvail
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : 'bg-rose-600 text-white hover:bg-rose-700'
                      }`}
                    >
                      {isAvail ? 'Ready (Available)' : "86'd (Sold Out)"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 border-t border-gold/15 flex items-center justify-between text-xs font-dm text-charcoal/60">
              <span>Changes reflect in real-time across QR guest menus and kitchen KDS.</span>
              <button
                type="button"
                onClick={() => setShowSanityModal(false)}
                className="px-4 py-2 bg-charcoal text-white rounded-xl font-bold hover:bg-black transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
