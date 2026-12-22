import React, { useState } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Shield, 
  Sparkles, 
  Key, 
  UserCheck, 
  ArrowRight, 
  Check, 
  Copy, 
  Building2, 
  UtensilsCrossed, 
  ChefHat, 
  ShoppingBag, 
  ExternalLink,
  QrCode,
  Smartphone,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Sliders,
  Store,
  Layers,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TEST_CREDENTIALS, TestCredential } from '../../data/testCredentials';
import { useAuth } from '../../context/AuthContext';
import { useMenu } from '../../context/MenuContext';
import { useCart } from '../../context/CartContext';
import { triggerHaptic } from '../../utils/haptics';

interface RestaurantTestingPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'owners' | 'departments' | 'diner-upi' | 'credentials';
}

export const RestaurantTestingPanelModal: React.FC<RestaurantTestingPanelModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'owners'
}) => {
  const navigate = useNavigate();
  const { user, signInWithTestCredential, logout } = useAuth();
  const { switchTenant, activeTenant, tenants } = useMenu();
  const { addToCart, setIsCartOpen, clearCart } = useCart();

  const [activeTab, setActiveTab] = useState<'owners' | 'departments' | 'diner-upi' | 'credentials'>(defaultTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [testNotification, setTestNotification] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    triggerHaptic('light');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSwitchAccount = async (cred: TestCredential) => {
    setSwitchingId(cred.id);
    triggerHaptic('medium');

    try {
      // If tenantId specified, switch tenant first
      if (cred.tenantId) {
        switchTenant(cred.tenantId);
      }

      const res = await signInWithTestCredential(cred.id);
      if (res.success && res.targetUrl) {
        setTestNotification(`Switched to ${cred.name} (${cred.title})`);
        setTimeout(() => {
          onClose();
          navigate(res.targetUrl || '/owner');
        }, 400);
      }
    } catch (err) {
      console.error('Failed to switch persona:', err);
    } finally {
      setSwitchingId(null);
    }
  };

  // 1-Click UPI & Cart Tester
  const handleLaunchUpiCartTest = (tenantId = getTenantSlug(activeTenant)) => {
    triggerHaptic('success');
    switchTenant(tenantId);
    clearCart();

    // Add 2 sample dishes
    addToCart({
      dishId: 'dish-royal-thali-test',
      name: 'Royal Marwari Thali',
      region: 'Rajasthan',
      basePrice: 450,
      quantity: 1,
      spiceLevel: 'Medium Spice',
      components: [],
      specialRequest: ''
    });

    addToCart({
      dishId: 'dish-malpua-test',
      name: 'Kesar Rabdi Malpua',
      region: 'Braj Heritage',
      basePrice: 180,
      quantity: 1,
      sweetnessLevel: 'Traditional Sweet',
      components: [],
      specialRequest: ''
    });

    onClose();
    setIsCartOpen(true);
  };

  // Grouped Personas
  const masterOwner = TEST_CREDENTIALS.find(c => c.id === 'cred-owner-gungun') || TEST_CREDENTIALS[0];
  const restaurantOwners = TEST_CREDENTIALS.filter(c => 
    c.id.startsWith('cred-owner-') || c.id === 'cred-onboarding'
  );
  const departmentAccounts = TEST_CREDENTIALS.filter(c => 
    ['super-admin', 'manager', 'kitchen', 'cashier', 'dispatch', 'waiter'].includes(c.role)
  );
  const dinerAccounts = TEST_CREDENTIALS.filter(c => 
    ['guest', 'user'].includes(c.role)
  );

  return (
    <AnimatePresence>
      <div 
        id="restaurant-testing-panel-backdrop"
        className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 z-60 overflow-y-auto"
      >
        <motion.div
          id="restaurant-testing-panel-modal"
          initial={{ scale: 0.94, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 15 }}
          transition={{ duration: 0.25 }}
          className="bg-slate-900 border-2 border-amber-500/50 rounded-3xl shadow-2xl max-w-4xl w-full text-parchment overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Top Bar */}
          <div className="bg-slate-950 p-4 sm:p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-dm font-bold text-white tracking-wide">
                    Restaurant Testing Panel
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    MASTER TESTING ACCOUNT
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-dm">
                  Configured for: <strong className="text-amber-300 font-mono">officialgungungupta13@gmail.com</strong> • Full Owner Access & Sub-Roles
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Current Session Indicator */}
          <div className="bg-slate-800/80 px-4 sm:px-6 py-2.5 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-xs font-dm">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Active Test Session:</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-semibold font-mono border border-amber-500/30">
                {user?.email || 'Guest Session'}
              </span>
              <span className="text-slate-400 hidden sm:inline">Role:</span>
              <span className="capitalize text-emerald-400 font-semibold hidden sm:inline">
                {user?.role || 'Guest'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-400">Active Concept:</span>
              <span className="text-gold-light font-bold">
                {getTenantDisplayName(activeTenant)}
              </span>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    triggerHaptic('light');
                  }}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-300 transition-colors ml-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Nav Tabs */}
          <div className="flex border-b border-slate-800 bg-slate-950/60 px-4 sm:px-6 gap-2 sm:gap-4 overflow-x-auto shrink-0">
            {[
              { id: 'owners', label: '👑 Restaurant Owner Accounts', count: restaurantOwners.length },
              { id: 'departments', label: '🏢 Department Accounts', count: departmentAccounts.length },
              { id: 'diner-upi', label: '💳 Pay via UPI & Diner Test', count: 'Live' },
              { id: 'credentials', label: '📋 All Passwords & PINs', count: TEST_CREDENTIALS.length }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id as any);
                  triggerHaptic('light');
                }}
                className={`py-3 px-3 text-xs sm:text-sm font-dm font-semibold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-amber-400 text-amber-300 font-bold bg-amber-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Modal Content Scrollable Area */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">

            {/* TAB 1: RESTAURANT OWNER ACCOUNTS */}
            {activeTab === 'owners' && (
              <div className="space-y-4">
                
                {/* Master Account Banner for officialgungungupta13@gmail.com */}
                <div className="bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 rounded-2xl p-5 border-2 border-amber-500/50 shadow-lg relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-400 text-slate-950">
                          PRIMARY TEST ACCOUNT
                        </span>
                        <span className="text-xs text-amber-300 font-mono">
                          ID: {masterOwner.memberId}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-dm font-bold text-white">
                        {masterOwner.name}
                      </h3>
                      <p className="text-xs text-slate-300 max-w-xl font-dm">
                        {masterOwner.description}
                      </p>
                      <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-mono text-slate-300">
                        <span className="bg-slate-800 px-2 py-1 rounded-md border border-slate-700">
                          Email: <strong>{masterOwner.email}</strong>
                        </span>
                        <span className="bg-slate-800 px-2 py-1 rounded-md border border-slate-700">
                          Password: <strong>{masterOwner.password}</strong>
                        </span>
                        <span className="bg-slate-800 px-2 py-1 rounded-md border border-slate-700">
                          PIN: <strong>{masterOwner.pin}</strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSwitchAccount(masterOwner)}
                      disabled={switchingId === masterOwner.id}
                      className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-dm font-bold text-sm shadow-md flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] shrink-0"
                    >
                      {switchingId === masterOwner.id ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                          <span>Switching...</span>
                        </>
                      ) : (
                        <>
                          <Store className="w-4 h-4" />
                          <span>Launch Master Owner Panel</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Specific Restaurant Owner Types Grid */}
                <div>
                  <h4 className="text-xs font-dm font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Test Different Restaurant Owner Archetypes:
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {restaurantOwners.filter(c => c.id !== 'cred-owner-gungun').map(owner => (
                      <div 
                        key={owner.id}
                        className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 border border-slate-700">
                              {owner.memberId}
                            </span>
                            <span className="text-[10px] font-dm text-slate-400 font-semibold">
                              {owner.restaurantType || 'Restaurant'}
                            </span>
                          </div>

                          <h5 className="font-dm font-bold text-sm text-white">
                            {owner.title}
                          </h5>

                          <p className="text-xs text-slate-400 font-dm line-clamp-3">
                            {owner.description}
                          </p>

                          <div className="text-[11px] font-mono text-slate-300 bg-slate-900/60 p-2 rounded-xl space-y-1">
                            <div className="truncate">
                              <span className="text-slate-500">Email:</span> {owner.email}
                            </div>
                            <div className="flex items-center justify-between">
                              <span><span className="text-slate-500">PIN:</span> {owner.pin}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(`${owner.email} / ${owner.password}`, owner.id)}
                                className="text-amber-400 hover:text-amber-300 cursor-pointer text-[10px]"
                              >
                                {copiedId === owner.id ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSwitchAccount(owner)}
                          disabled={switchingId === owner.id}
                          className="mt-4 w-full py-2.5 rounded-xl bg-slate-700 hover:bg-amber-500 hover:text-slate-950 text-white font-dm font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          <span>Test as this Owner</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 2: DEPARTMENT ACCOUNTS FOR ADMIN PANEL */}
            {activeTab === 'departments' && (
              <div className="space-y-4">
                <div className="bg-slate-800/40 p-3.5 rounded-2xl border border-slate-700 text-xs text-slate-300 font-dm">
                  💡 <strong>Department Accounts:</strong> Each operational department has a dedicated terminal optimized for touch screens, barcode scanning, order bumping, or POS billing. Click any account to switch instantly.
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {departmentAccounts.map(dept => (
                    <div 
                      key={dept.id}
                      className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border ${dept.badgeColor}`}>
                            {dept.badge}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {dept.memberId}
                          </span>
                        </div>

                        <h5 className="font-dm font-bold text-sm text-white">
                          {dept.name}
                        </h5>

                        <p className="text-xs text-slate-400 font-dm line-clamp-2">
                          {dept.description}
                        </p>

                        <div className="text-[11px] font-mono text-slate-300 bg-slate-900/60 p-2 rounded-xl space-y-1">
                          <div className="truncate">
                            <span className="text-slate-500">Email:</span> {dept.email}
                          </div>
                          <div className="flex items-center justify-between">
                            <span><span className="text-slate-500">PIN:</span> <strong>{dept.pin}</strong></span>
                            <span className="text-slate-500 text-[10px]">URL: {dept.targetUrl}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSwitchAccount(dept)}
                        disabled={switchingId === dept.id}
                        className="mt-4 w-full py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-dm font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                        <span>Open {dept.role.toUpperCase()} Terminal</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: PAY VIA UPI & DINER TESTING */}
            {activeTab === 'diner-upi' && (
              <div className="space-y-5">
                
                {/* Feature Spotlight: Pay via UPI Dynamic QR */}
                <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-emerald-950/60 rounded-2xl p-5 border-2 border-emerald-500/50 shadow-lg">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                          <QrCode className="w-3 h-3" />
                          <span>NEW FEATURE TRIGGER</span>
                        </span>
                        <span className="text-xs text-slate-400 font-dm">
                          Integrated in CartDrawer
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-dm font-bold text-white">
                        Pay via UPI Dynamic QR Code Trigger
                      </h3>
                      <p className="text-xs text-slate-300 max-w-xl font-dm leading-relaxed">
                        Generates a real-time, NPCI-compliant UPI static QR code encoded with the restaurant's VPA, merchant name, and exact order total. Diners scan with Google Pay, PhonePe, Paytm, BHIM, or Cred to pay instantly without entering amounts.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLaunchUpiCartTest(getTenantSlug(activeTenant))}
                      className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-dm font-bold text-sm shadow-md flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] shrink-0"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Auto-Load Cart & Test Pay via UPI</span>
                    </button>
                  </div>
                </div>

                {/* Diner Account Options */}
                <div>
                  <h4 className="text-xs font-dm font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Test as Guest Diner or VIP Member:
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dinerAccounts.map(diner => (
                      <div 
                        key={diner.id}
                        className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border ${diner.badgeColor}`}>
                              {diner.badge}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {diner.memberId}
                            </span>
                          </div>

                          <h5 className="font-dm font-bold text-sm text-white">
                            {diner.title}
                          </h5>

                          <p className="text-xs text-slate-400 font-dm">
                            {diner.description}
                          </p>

                          <div className="text-[11px] font-mono text-slate-300 bg-slate-900/60 p-2.5 rounded-xl space-y-1">
                            <div><span className="text-slate-500">Email:</span> {diner.email}</div>
                            <div><span className="text-slate-500">Password:</span> {diner.password}</div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-700 flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSwitchAccount(diner)}
                            className="flex-1 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-dm font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
                            <span>Launch Diner View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleLaunchUpiCartTest(getTenantSlug(activeTenant))}
                            className="py-2 px-3 rounded-xl bg-emerald-700/60 hover:bg-emerald-600 text-emerald-200 font-dm font-bold text-xs transition-all flex items-center gap-1 cursor-pointer"
                            title="Load Cart with Test Items"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Test UPI</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB 4: ALL CREDENTIALS DIRECTORY */}
            {activeTab === 'credentials' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-400 font-dm mb-2 flex items-center justify-between">
                  <span>Complete directory of all test personas, emails, passwords, and PINs:</span>
                  <span className="font-mono text-amber-300">{TEST_CREDENTIALS.length} Accounts Configured</span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                  <table className="w-full text-left text-xs font-dm">
                    <thead className="bg-slate-900/90 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="p-3">Member ID</th>
                        <th className="p-3">Title & Persona</th>
                        <th className="p-3">Email Address</th>
                        <th className="p-3">Password</th>
                        <th className="p-3">PIN</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      {TEST_CREDENTIALS.map(c => (
                        <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-mono font-bold text-amber-400">
                            {c.memberId}
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-white block">{c.name}</span>
                            <span className="text-[10px] text-slate-400">{c.title}</span>
                          </td>
                          <td className="p-3 font-mono text-slate-300">
                            {c.email}
                          </td>
                          <td className="p-3 font-mono">
                            {c.password}
                          </td>
                          <td className="p-3 font-mono font-bold text-emerald-400">
                            {c.pin}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleSwitchAccount(c)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-300 font-bold transition-all cursor-pointer"
                            >
                              Sign In
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>

          {/* Footer */}
          <div className="bg-slate-950 p-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-dm shrink-0">
            <span className="text-slate-500">
              Multi-Tenant Testing Suite • Client &amp; Firestore Synchronized
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/menu');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              >
                Go to Menu
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/owner');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold transition-colors cursor-pointer"
              >
                Go to Owner Panel
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
