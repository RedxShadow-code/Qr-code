import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Key, 
  Copy, 
  Check, 
  ExternalLink, 
  ArrowRight, 
  UserCheck, 
  Sparkles, 
  Lock, 
  Layers, 
  CheckCircle2, 
  ChefHat, 
  Store, 
  Users, 
  Smartphone, 
  Building2, 
  Info,
  Filter,
  RefreshCw,
  QrCode,
  Power
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMenu } from '../context/MenuContext';
import { useCart } from '../context/CartContext';
import { JaliTexture } from '../components/JaliTexture';
import { RestaurantTestingPanelModal } from '../components/testing/RestaurantTestingPanelModal';
import { 
  getMergedTestCredentials, 
  setTestCredentialStatus, 
  TestCredentialWithStatus 
} from '../services/testCredentialsService';

export const TestCredentialsSuite: React.FC = () => {
  const navigate = useNavigate();
  const { user, signInWithTestCredential, logout } = useAuth();
  const { switchTenant, activeTenant } = useMenu();
  const { addToCart, setIsCartOpen, clearCart } = useCart();
  
  const [credentials, setCredentials] = useState<TestCredentialWithStatus[]>(() => getMergedTestCredentials());
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showTestingModal, setShowTestingModal] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loggingInId, setLoggingInId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const refreshCredentials = () => {
    setCredentials(getMergedTestCredentials());
  };

  const handleTestUpiCart = (tenantId = 'sri-harivansh') => {
    switchTenant(tenantId);
    clearCart();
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
    setIsCartOpen(true);
    setToastMessage('Added items to Cart! Click "Pay via UPI (Dynamic QR)" to test.');
  };

  const categories = ['All', 'Platform Admin', 'Restaurant Management', 'Kitchen & Floor', 'Diner & Onboarding'];

  const filteredCredentials = selectedCategory === 'All'
    ? credentials
    : credentials.filter(c => c.category === selectedCategory);

  const copyToClipboard = (text: string, identifier: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(identifier);
    setToastMessage(`Copied ${label}: "${text}" to clipboard`);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleToggleStatus = (cred: TestCredentialWithStatus) => {
    const nextStatus = cred.status === 'active' ? 'deactivated' : 'active';
    const res = setTestCredentialStatus(cred.id, nextStatus);
    if (res.success) {
      refreshCredentials();
      setToastMessage(
        nextStatus === 'deactivated'
          ? `🚫 Credential "${cred.memberId}" DEACTIVATED. It cannot be used to log in.`
          : `✓ Credential "${cred.memberId}" ACTIVATED. Ready for testing with or without Gmail!`
      );
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const handleInstantLogin = async (cred: TestCredentialWithStatus) => {
    if (cred.status === 'deactivated') {
      setToastMessage(`🚫 Cannot log in: Credential "${cred.memberId}" is DEACTIVATED by Super Admin.`);
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    setLoggingInId(cred.id);
    setToastMessage(`Authenticating session as ${cred.title}...`);
    try {
      const res = await signInWithTestCredential(cred.id);
      if (res.success) {
        setToastMessage(`Logged in successfully! Redirecting to ${cred.targetUrl}...`);
        setTimeout(() => {
          navigate(cred.targetUrl);
        }, 700);
      } else {
        setToastMessage(`Login rejected: ${(res as any)?.error || 'Failed'}`);
      }
    } catch (err: any) {
      setToastMessage(`Error logging in: ${err?.message || 'Failed'}`);
    } finally {
      setTimeout(() => {
        setLoggingInId(null);
      }, 800);
    }
  };

  return (
    <div className="min-h-screen bg-parchment text-charcoal relative py-10 px-4 sm:px-6 lg:px-8">
      <JaliTexture opacity={0.03} />

      <div className="max-w-6xl mx-auto relative z-10">
        
        {/* Navigation Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-dm font-semibold text-charcoal/70 hover:text-saffron transition-colors px-3.5 py-1.5 rounded-full bg-white/70 border border-gold/30 shadow-2xs"
          >
            <span>← Return to Foodie Bite Platform</span>
          </Link>

          {user && (
            <div className="flex items-center gap-3 bg-white/90 border border-gold/40 px-3.5 py-1.5 rounded-full shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-dm font-medium text-charcoal">
                Active Session: <strong className="text-forest-dark">{user.name}</strong> ({user.role.toUpperCase()})
              </span>
              <button
                onClick={logout}
                className="text-[11px] font-dm text-red-600 hover:text-red-700 underline ml-1 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-saffron/10 border border-saffron/30 text-saffron text-xs font-dm font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Platform Verification & User Testing Suite</span>
          </div>

          <h1 className="font-yatra text-3xl sm:text-4xl text-forest-dark mb-3">
            10 Pre-Configured Test Credentials
          </h1>
          <p className="font-dm text-sm sm:text-base text-charcoal/80 leading-relaxed">
            Every section of the Multi-Tenant QR Digital Menu Platform is pre-configured with a dedicated verified test identity. Test role-based access control, operational terminals, and guest ordering in 1 click.
          </p>
        </div>

        {/* Global Toast Alert */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-forest-dark text-white border border-gold/50 shadow-xl text-xs font-dm font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Master Restaurant Owner Testing Suite Panel Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-charcoal-dark to-slate-900 border-2 border-amber-500/60 rounded-3xl p-6 sm:p-8 shadow-xl text-parchment mb-10 relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-mono text-xs font-bold border border-amber-500/40">
                  🧪 RESTAURANT TESTING PANEL
                </span>
                <span className="text-xs font-mono text-slate-400">
                  Account: <strong className="text-amber-300">officialgungungupta13@gmail.com</strong>
                </span>
              </div>
              <h2 className="font-yatra text-2xl sm:text-3xl text-gold-light">
                Restaurant Owner Master Testing Hub
              </h2>
              <p className="text-sm font-dm text-slate-300 leading-relaxed">
                Test all features as a verified Restaurant Owner: hierarchical menu builder, live 86 stockout toggles, floor layouts, multi-concept restaurant switching (Pure Veg Sattvic, Royal Biryani, Vegan Cafe), all department staff terminals, and the new <strong>Pay via UPI Dynamic QR code</strong> in Cart Drawer.
              </p>
              
              <div className="pt-2 flex flex-wrap gap-2 text-xs font-mono text-slate-300">
                <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
                  Password: <strong className="text-white">Owner@2026</strong>
                </span>
                <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
                  PIN: <strong className="text-emerald-400">1234</strong>
                </span>
                <span className="bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
                  Member ID: <strong className="text-amber-300">OWN-000</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full sm:w-auto shrink-0">
              <Link
                to="/super-admin"
                className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-dm font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.02]"
              >
                <Key className="w-4 h-4 text-slate-950" />
                <span>Super Admin: Make / Deactivate Credentials</span>
              </Link>

              <button
                type="button"
                onClick={() => setShowTestingModal(true)}
                className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-dm font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.02]"
              >
                <Store className="w-4 h-4 text-amber-400" />
                <span>Open Restaurant Testing Panel</span>
              </button>

              <button
                type="button"
                onClick={() => handleTestUpiCart('sri-harivansh')}
                className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-dm font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.02]"
              >
                <QrCode className="w-4 h-4" />
                <span>Test "Pay via UPI" Dynamic QR</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Testing Protocol Card */}
        <div className="bg-white/80 border-2 border-gold/30 rounded-3xl p-6 shadow-sm mb-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-forest/10 border border-forest/30 flex items-center justify-center text-forest shrink-0 mt-0.5">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-dm font-bold text-base text-forest-dark">
                  How To Test Every Platform Role
                </h3>
                <p className="text-xs text-charcoal/70 mt-0.5">
                  1. Click <strong className="text-forest-dark">"1-Tap Login"</strong> on any account to jump directly to its authorized console.<br/>
                  2. Or use the credentials manually at any login gate using the <strong className="text-forest-dark">Email & Password</strong> or <strong className="text-forest-dark">Staff PIN / Member ID</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.location.reload();
                }}
                className="px-3.5 py-2 rounded-xl bg-parchment-light hover:bg-parchment border border-gold/30 text-xs font-dm font-semibold text-charcoal flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Test State</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-dm font-bold transition-all cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-forest text-white border-forest shadow-sm scale-105'
                  : 'bg-white/80 hover:bg-white text-charcoal/80 border-gold/30 hover:border-gold'
              }`}
            >
              {cat} {cat === 'All' ? `(${credentials.length})` : `(${credentials.filter(c => c.category === cat).length})`}
            </button>
          ))}
        </div>

        {/* Credentials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCredentials.map((cred, idx) => {
            const isCopiedEmail = copiedId === `${cred.id}-email`;
            const isCopiedPass = copiedId === `${cred.id}-pass`;
            const isCopiedPin = copiedId === `${cred.id}-pin`;
            const isCopiedMember = copiedId === `${cred.id}-member`;
            const isLoggingIn = loggingInId === cred.id;

            return (
              <div
                key={cred.id}
                className="bg-white rounded-3xl border-2 border-gold/30 hover:border-gold transition-all p-6 shadow-xs hover:shadow-md flex flex-col justify-between relative overflow-hidden group"
              >
                {/* Index Pill */}
                <div className="absolute top-4 right-4 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-charcoal/5 text-charcoal/50">
                  Account #{idx + 1}
                </div>

                <div>
                  {/* Top Role Header */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-parchment to-parchment-light border border-gold/40 flex items-center justify-center text-forest shrink-0 shadow-2xs">
                      {cred.role === 'super-admin' ? <ShieldCheck className="w-6 h-6 text-amber-600" /> :
                       cred.role === 'owner' ? <Store className="w-6 h-6 text-saffron" /> :
                       cred.role === 'kitchen' ? <ChefHat className="w-6 h-6 text-emerald-600" /> :
                       cred.role === 'manager' ? <Layers className="w-6 h-6 text-purple-600" /> :
                       cred.role === 'cashier' ? <Building2 className="w-6 h-6 text-teal-600" /> :
                       cred.role === 'user' ? <UserCheck className="w-6 h-6 text-rose-600" /> :
                       <Smartphone className="w-6 h-6 text-indigo-600" />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-dm font-bold border ${cred.badgeColor}`}>
                          {cred.badge}
                        </span>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-charcoal/5 text-charcoal/70 border border-charcoal/10">
                          {cred.memberId}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          cred.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                            : 'bg-rose-50 text-rose-800 border-rose-300'
                        }`}>
                          {cred.status === 'active' ? '● Active' : '○ Deactivated'}
                        </span>
                        {cred.authType === 'without_gmail' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-dm font-bold bg-amber-50 text-amber-900 border border-amber-300">
                            Without Gmail
                          </span>
                        )}
                      </div>
                      <h3 className="font-dm font-bold text-base text-forest-dark leading-tight">
                        {cred.title}
                      </h3>
                      <p className="text-xs text-charcoal/60 mt-0.5">{cred.name}</p>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs font-dm text-charcoal/75 mb-4 line-clamp-2">
                    {cred.description}
                  </p>

                  {/* Credentials Data Box */}
                  <div className="bg-parchment/60 rounded-2xl p-3.5 border border-gold/25 space-y-2 mb-4 font-mono text-xs">
                    {/* Email */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-sans font-bold text-charcoal/60 uppercase">Email:</span>
                      <div className="flex items-center gap-1.5 max-w-[240px] truncate">
                        <span className="text-charcoal font-semibold truncate text-[11px]">{cred.email}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(cred.email, `${cred.id}-email`, 'Email')}
                          className="p-1 text-charcoal/40 hover:text-forest transition-colors rounded hover:bg-white cursor-pointer"
                          title="Copy Email"
                        >
                          {isCopiedEmail ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* Password */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-sans font-bold text-charcoal/60 uppercase">Password:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-charcoal font-semibold text-[11px] bg-white px-2 py-0.5 rounded border border-gold/30">
                          {cred.password}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(cred.password, `${cred.id}-pass`, 'Password')}
                          className="p-1 text-charcoal/40 hover:text-forest transition-colors rounded hover:bg-white cursor-pointer"
                          title="Copy Password"
                        >
                          {isCopiedPass ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* PIN & Member ID */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-gold/15 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-sans font-bold text-charcoal/60 uppercase">PIN:</span>
                        <span className="font-bold text-charcoal">{cred.pin}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(cred.pin, `${cred.id}-pin`, 'PIN')}
                          className="p-1 text-charcoal/40 hover:text-forest transition-colors rounded hover:bg-white cursor-pointer"
                          title="Copy PIN"
                        >
                          {isCopiedPin ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="font-sans font-bold text-charcoal/60 uppercase">Member ID:</span>
                        <span className="font-bold text-charcoal">{cred.memberId}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(cred.memberId, `${cred.id}-member`, 'Member ID')}
                          className="p-1 text-charcoal/40 hover:text-forest transition-colors rounded hover:bg-white cursor-pointer"
                          title="Copy Member ID"
                        >
                          {isCopiedMember ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Capabilities List */}
                  <div className="space-y-1 mb-5">
                    {cred.capabilities.slice(0, 3).map((cap, cIdx) => (
                      <div key={cIdx} className="flex items-center gap-2 text-[11px] font-dm text-charcoal/70">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">{cap}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={() => handleInstantLogin(cred)}
                    disabled={isLoggingIn || cred.status === 'deactivated'}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-2 ${
                      cred.status === 'active'
                        ? 'bg-forest hover:bg-forest-dark text-white cursor-pointer group/btn'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed border border-stone-300'
                    }`}
                  >
                    {isLoggingIn ? (
                      <span>Logging in...</span>
                    ) : cred.status === 'deactivated' ? (
                      <span>🚫 Deactivated</span>
                    ) : (
                      <>
                        <span>1-Tap Login as {cred.badge}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(cred)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-dm font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                      cred.status === 'active'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                    title={cred.status === 'active' ? 'Deactivate this testing credential' : 'Activate this testing credential'}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{cred.status === 'active' ? 'Deactivate' : 'Activate'}</span>
                  </button>

                  <Link
                    to={cred.targetUrl}
                    className="p-2.5 rounded-xl bg-parchment-light hover:bg-white border border-gold/30 text-charcoal/70 hover:text-forest transition-colors cursor-pointer"
                    title={`Direct Link to ${cred.targetUrl}`}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Summary Table */}
        <div className="mt-12 bg-white rounded-3xl border-2 border-gold/30 p-6 shadow-sm overflow-x-auto">
          <h3 className="font-yatra text-xl text-forest-dark mb-4">
            Master Verification Credentials Matrix
          </h3>
          <table className="w-full text-left text-xs font-dm">
            <thead>
              <tr className="border-b-2 border-gold/30 text-charcoal/70 uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3">Role / Identity</th>
                <th className="py-2.5 px-3">Member ID</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Password</th>
                <th className="py-2.5 px-3">Staff PIN</th>
                <th className="py-2.5 px-3">Target Panel</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {credentials.map((cred) => (
                <tr key={cred.id} className="hover:bg-parchment/40 transition-colors">
                  <td className="py-3 px-3 font-bold text-forest-dark">
                    <span className="inline-block mr-1.5">{cred.title}</span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-charcoal/80">{cred.memberId}</td>
                  <td className="py-3 px-3 font-mono text-charcoal/80">{cred.email}</td>
                  <td className="py-3 px-3 font-mono text-charcoal/80 bg-parchment/50 rounded">{cred.password}</td>
                  <td className="py-3 px-3 font-mono font-bold text-charcoal/90">{cred.pin}</td>
                  <td className="py-3 px-3 font-mono text-forest underline">
                    <Link to={cred.targetUrl}>{cred.targetUrl}</Link>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => handleInstantLogin(cred)}
                      className="px-3 py-1 bg-forest/10 hover:bg-forest text-forest hover:text-white border border-forest/30 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    >
                      Login
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* Interactive Restaurant Testing Panel Modal */}
      <RestaurantTestingPanelModal 
        isOpen={showTestingModal} 
        onClose={() => setShowTestingModal(false)} 
      />
    </div>
  );
};
