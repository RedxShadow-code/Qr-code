import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Clock, 
  Search, 
  Filter, 
  Mail, 
  Phone, 
  Building2, 
  ExternalLink, 
  FileText, 
  UserCheck, 
  Check, 
  X, 
  AlertCircle,
  Eye,
  RefreshCw,
  Sparkles,
  Zap,
  ArrowRight
} from 'lucide-react';
import { useMenu, TenantAccount } from '../../context/MenuContext';
import { buildQrTargetUrl } from '../../utils/qrUtils';
import { DEFAULT_PLAN_CONFIGS, normalizePlanId } from '../../types/entitlements';

interface RestaurantSignupsApprovalViewProps {
  onOpenDossier: (tenant: TenantAccount) => void;
  onImpersonate: (tenant: TenantAccount) => void;
}

export const RestaurantSignupsApprovalView: React.FC<RestaurantSignupsApprovalViewProps> = ({
  onOpenDossier,
  onImpersonate
}) => {
  const { 
    tenants, 
    approveTenantSignup, 
    flagTenantSignup, 
    resetTenantSignupReview,
    activeTenantId
  } = useMenu();

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'flagged'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Flagging modal state
  const [flaggingTenant, setFlaggingTenant] = useState<TenantAccount | null>(null);
  const [flagReason, setFlagReason] = useState<string>('Unverified phone or email credentials');
  const [customFlagReason, setCustomFlagReason] = useState<string>('');
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);

  // Derived counts
  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let flagged = 0;

    tenants.forEach(t => {
      const status = t.approvalStatus || (t.status === 'suspended' ? 'flagged' : 'approved');
      if (status === 'pending_review') pending++;
      else if (status === 'flagged') flagged++;
      else approved++;
    });

    return {
      total: tenants.length,
      pending,
      approved,
      flagged
    };
  }, [tenants]);

  // Filtered signups
  const filteredSignups = useMemo(() => {
    return tenants.filter(t => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        (t.phone && t.phone.toLowerCase().includes(q)) ||
        (t.ownerUid && t.ownerUid.toLowerCase().includes(q));

      const status = t.approvalStatus || (t.status === 'suspended' ? 'flagged' : 'approved');
      const matchesTab = 
        activeTab === 'all' ||
        (activeTab === 'pending' && status === 'pending_review') ||
        (activeTab === 'approved' && status === 'approved') ||
        (activeTab === 'flagged' && status === 'flagged');

      return matchesSearch && matchesTab;
    });
  }, [tenants, searchQuery, activeTab]);

  const handleApprove = (tenant: TenantAccount) => {
    approveTenantSignup(tenant.id);
    setActionSuccessToast(`✓ Approved signup for "${tenant.name}". Live menu portal is now fully activated!`);
    setTimeout(() => setActionSuccessToast(null), 3500);
  };

  const handleConfirmFlag = () => {
    if (!flaggingTenant) return;
    const finalReason = flagReason === 'Other' && customFlagReason.trim() ? customFlagReason.trim() : flagReason;
    flagTenantSignup(flaggingTenant.id, finalReason);
    setActionSuccessToast(`⚠️ Flagged "${flaggingTenant.name}" for review: "${finalReason}". Portal taken offline.`);
    setFlaggingTenant(null);
    setCustomFlagReason('');
    setTimeout(() => setActionSuccessToast(null), 3500);
  };

  const handleResetReview = (tenant: TenantAccount) => {
    resetTenantSignupReview(tenant.id);
    setActionSuccessToast(`Reset review status for "${tenant.name}" to Pending Review.`);
    setTimeout(() => setActionSuccessToast(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {actionSuccessToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-4 bg-warm-950 border border-gold-light text-amber-100 rounded-2xl text-xs font-dm font-bold flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-300" />
            <span>{actionSuccessToast}</span>
          </div>
          <button onClick={() => setActionSuccessToast(null)} className="text-amber-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Top Header & Overview Banner */}
      <div className="bg-gradient-to-r from-warm-900 via-warm-950 to-warm-900 p-6 rounded-3xl border border-amber-500/30 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 border border-gold/40 rounded-full text-gold-light text-xs font-dm font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" />
              <span>Super Admin Governance · Manual Signups & Verification Control</span>
            </div>
            <h2 className="font-yatra text-2xl text-white">
              Restaurant Signups & Identity Verification Queue
            </h2>
            <p className="font-dm text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Every restaurant owner is strictly authenticated with Firebase (Google / Gmail or Phone OTP) prior to portal creation. Review verification details, confirm credentials, and manually approve or flag restaurant portals.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-dm font-bold rounded-2xl flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>{counts.pending} Awaiting Review</span>
            </span>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              activeTab === 'all' 
                ? 'bg-saffron/30 border-gold shadow-md ring-2 ring-gold/30' 
                : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-dm text-slate-400 uppercase tracking-wider block font-bold">Total Signups</span>
            <div className="text-2xl font-yatra text-white mt-1">{counts.total}</div>
            <span className="text-[10px] text-slate-400 font-dm">All registered accounts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              activeTab === 'pending' 
                ? 'bg-amber-500/20 border-amber-400 shadow-md ring-2 ring-amber-400/30' 
                : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-dm text-amber-300 uppercase tracking-wider font-bold">Pending Review</span>
              {counts.pending > 0 && <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />}
            </div>
            <div className="text-2xl font-yatra text-amber-300 mt-1">{counts.pending}</div>
            <span className="text-[10px] text-amber-200/80 font-dm">Needs manual admin decision</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('approved')}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              activeTab === 'approved' 
                ? 'bg-amber-500/20 border-gold-light shadow-md ring-2 ring-gold-light/30' 
                : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-dm text-amber-300 uppercase tracking-wider block font-bold">Approved & Active</span>
            <div className="text-2xl font-yatra text-amber-300 mt-1">{counts.approved}</div>
            <span className="text-[10px] text-amber-200/80 font-dm">Live QR menus active</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('flagged')}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              activeTab === 'flagged' 
                ? 'bg-rose-500/20 border-rose-400 shadow-md ring-2 ring-rose-400/30' 
                : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
            }`}
          >
            <span className="text-[11px] font-dm text-rose-300 uppercase tracking-wider block font-bold">Flagged / Suspicious</span>
            <div className="text-2xl font-yatra text-rose-300 mt-1">{counts.flagged}</div>
            <span className="text-[10px] text-rose-200/80 font-dm">Menu taken offline</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-parchment-light rounded-xl border border-gold/20 overflow-x-auto w-full md:w-auto">
          {[
            { id: 'all', label: `All Signups (${counts.total})` },
            { id: 'pending', label: `Pending Review (${counts.pending})` },
            { id: 'approved', label: `Approved (${counts.approved})` },
            { id: 'flagged', label: `Flagged (${counts.flagged})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-forest text-white shadow-xs'
                  : 'text-charcoal/70 hover:text-charcoal hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-charcoal/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by restaurant, owner, email, phone, UID..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9.5 pr-4 py-2 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
          />
        </div>
      </div>

      {/* Signups List */}
      <div className="space-y-4">
        {filteredSignups.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-gold/30 text-center space-y-3">
            <Building2 className="w-10 h-10 text-gold/40 mx-auto" />
            <h4 className="font-yatra text-base text-charcoal">No restaurant signups in this filter</h4>
            <p className="text-xs text-charcoal/60 max-w-sm mx-auto">
              {searchQuery ? `No records matched "${searchQuery}". Try a different keyword.` : 'There are currently no restaurant signups under this status category.'}
            </p>
          </div>
        ) : (
          filteredSignups.map(t => {
            const approval = t.approvalStatus || (t.status === 'suspended' ? 'flagged' : 'approved');
            const isPending = approval === 'pending_review';
            const isApproved = approval === 'approved';
            const isFlagged = approval === 'flagged';
            const isCurrent = t.id === activeTenantId;
            const liveUrl = buildQrTargetUrl({ route: 'welcome', tenant: t.slug, tableNumber: '01' });

            const planAmount = t.planAmount !== undefined 
              ? t.planAmount 
              : DEFAULT_PLAN_CONFIGS[normalizePlanId(t.plan)].monthlyPrice;

            return (
              <div 
                key={t.id}
                className={`bg-white rounded-3xl border p-5 sm:p-6 transition-all shadow-xs space-y-4 ${
                  isPending 
                    ? 'border-amber-300 ring-2 ring-amber-100 bg-amber-50/10' 
                    : isFlagged 
                    ? 'border-rose-300 bg-rose-50/10' 
                    : 'border-gold/30 hover:border-forest/40'
                }`}
              >
                {/* Header row */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gold/20">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-forest/10 border border-gold/30 flex items-center justify-center font-yatra text-forest-dark text-lg shrink-0">
                      {t.name.charAt(0)}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-yatra text-lg text-charcoal">{t.name}</h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 bg-saffron text-white rounded-md text-[10px] font-bold">
                            CURRENT WORKSPACE
                          </span>
                        )}

                        {/* Approval Status Badge */}
                        {isPending && (
                          <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-full text-[10px] font-dm font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-700 animate-pulse" />
                            <span>Awaiting Admin Approval</span>
                          </span>
                        )}
                        {isApproved && (
                          <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-[10px] font-dm font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-saffron" />
                            <span>Approved & Active</span>
                          </span>
                        )}
                        {isFlagged && (
                          <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded-full text-[10px] font-dm font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            <span>Flagged / Suspended</span>
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-charcoal/60 font-dm flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="font-mono text-forest-dark font-bold">slug: /{t.slug}</span>
                        <span>•</span>
                        <span>{t.tagline || 'Artisanal Dining'}</span>
                        <span>•</span>
                        <span>Registered {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Recently'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Top Right Quick Action Buttons */}
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {/* Approve Button */}
                    {!isApproved && (
                      <button
                        type="button"
                        onClick={() => handleApprove(t)}
                        className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer hover:scale-[1.02] active:scale-95"
                      >
                        <Check className="w-4 h-4 text-amber-200" />
                        <span>Approve Signup</span>
                      </button>
                    )}

                    {/* Flag Button */}
                    {!isFlagged && (
                      <button
                        type="button"
                        onClick={() => setFlaggingTenant(t)}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        <span>Flag for Review</span>
                      </button>
                    )}

                    {/* Reset Button */}
                    {(isApproved || isFlagged) && (
                      <button
                        type="button"
                        onClick={() => handleResetReview(t)}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-charcoal rounded-xl text-xs font-dm font-bold flex items-center gap-1 transition-all cursor-pointer"
                        title="Reset to Pending Review state"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-charcoal/60" />
                        <span>Reset</span>
                      </button>
                    )}

                    {/* Full Dossier View */}
                    <button
                      type="button"
                      onClick={() => onOpenDossier(t)}
                      className="px-3 py-2 bg-parchment-light hover:bg-saffron-light text-warm-900 border border-gold/30 rounded-xl text-xs font-dm font-bold flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-saffron" />
                      <span>All Info Dossier</span>
                    </button>

                    {/* Preview Live Menu */}
                    <a
                      href={liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-forest/10 hover:bg-forest/20 text-forest border border-forest/20 rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="Open Live Menu in new tab"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                {/* Flagged warning if applicable */}
                {isFlagged && t.flaggedReason && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs font-dm text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      <strong>Admin Flag Reason: </strong> {t.flaggedReason} (Flagged {t.flaggedAt ? new Date(t.flaggedAt).toLocaleString() : 'Recently'})
                    </span>
                  </div>
                )}

                {/* Account Deep Credentials Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  {/* Card 1: Owner Identity & Firebase Verification */}
                  <div className="p-3.5 bg-parchment-light/60 rounded-2xl border border-gold/30 space-y-2">
                    <span className="text-[10px] font-dm font-bold text-charcoal/50 uppercase tracking-wider block">
                      Owner & Authentication
                    </span>
                    <div className="space-y-1">
                      <div className="font-bold text-charcoal text-xs flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-forest" />
                        <span>{t.ownerName}</span>
                      </div>
                      <div className="text-[11px] font-mono text-charcoal/70 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="truncate">{t.ownerEmail}</span>
                      </div>
                      <div className="text-[11px] font-mono text-charcoal/70 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-saffron shrink-0" />
                        <span>{t.phone}</span>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                      {t.verificationMethod === 'google' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-parchment-light text-warm-800 border border-gold/40">
                          <ShieldCheck className="w-3 h-3 text-saffron" />
                          <span>Google / Gmail Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Phone className="w-3 h-3 text-saffron" />
                          <span>Phone OTP Verified</span>
                        </span>
                      )}
                      {t.ownerUid && (
                        <span className="text-[9px] font-mono bg-white px-1.5 py-0.5 rounded border border-gold/30 text-charcoal/60" title={`Auth UID: ${t.ownerUid}`}>
                          UID: {t.ownerUid.slice(0, 10)}...
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card 2: Plan Selection & Payment Gateway Status */}
                  <div className="p-3.5 bg-parchment-light/60 rounded-2xl border border-gold/30 space-y-2">
                    <span className="text-[10px] font-dm font-bold text-charcoal/50 uppercase tracking-wider block">
                      Plan & Financial Status
                    </span>
                    <div className="flex items-center justify-between">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        t.plan === 'enterprise' 
                          ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                          : t.plan === 'pro' 
                          ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}>
                        <Zap className="w-3 h-3" />
                        <span>{t.plan} Plan</span>
                      </span>
                      <span className="text-xs font-bold text-charcoal font-mono">
                        ₹{planAmount.toLocaleString()}{t.billingCycle === 'annual' ? '/yr' : '/mo'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {t.paymentStatus === 'unpaid' || (!t.paymentStatus && t.status !== 'active') ? (
                        <div className="p-1.5 bg-amber-100/80 border border-amber-300 rounded-xl text-[10px] font-dm text-amber-900 font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Payment Pending (Gateway Soon): ₹{planAmount.toLocaleString()}</span>
                        </div>
                      ) : t.paymentStatus === 'paid' ? (
                        <div className="p-1.5 bg-amber-100/80 border border-amber-300 rounded-xl text-[10px] font-dm text-amber-800 font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
                          <span>Settled / Paid Account</span>
                        </div>
                      ) : (
                        <div className="p-1.5 bg-amber-100/80 border border-amber-300 rounded-xl text-[10px] font-dm text-amber-900 font-bold flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
                          <span>Free Trial Mode</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card 3: Dining Layout, Operations & Legal */}
                  <div className="p-3.5 bg-parchment-light/60 rounded-2xl border border-gold/30 space-y-2">
                    <span className="text-[10px] font-dm font-bold text-charcoal/50 uppercase tracking-wider block">
                      Operations & Dining Layout
                    </span>
                    <div className="text-xs font-dm text-charcoal space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-charcoal/60">Dining Tables:</span>
                        <span className="font-bold">{t.tableCount || 16} Tables ({t.floors?.length || 1} Floor Sections)</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-charcoal/60">Order Workflow:</span>
                        <span className="font-bold capitalize">{t.orderWorkflow || 'WhatsApp Ordering'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-charcoal/60">GSTIN / FSSAI:</span>
                        <span className="font-mono text-[11px]">{t.gstin || t.fssaiNumber ? 'Documented' : 'Pending upload'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Impersonate footer action */}
                <div className="flex items-center justify-between pt-2 border-t border-gold/15 text-xs font-dm text-charcoal/60">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    <span>Firestore Document ID: <code className="font-mono text-forest-dark">{t.id}</code></span>
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => onImpersonate(t)}
                      className="text-xs font-dm font-bold text-forest hover:text-forest-dark underline cursor-pointer"
                    >
                      Switch workspace to edit this restaurant →
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Flagging Modal Prompt */}
      <AnimatePresence>
        {flaggingTenant && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl border border-rose-300 shadow-2xl p-6 sm:p-7 max-w-lg w-full space-y-5"
            >
              <div className="flex items-center justify-between border-b border-rose-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-yatra text-lg text-rose-950">Flag Restaurant Signup</h3>
                    <p className="text-xs text-charcoal/60 font-dm">Suspend public portal and request manual review</p>
                  </div>
                </div>
                <button
                  onClick={() => setFlaggingTenant(null)}
                  className="p-1 rounded-lg text-charcoal/40 hover:text-charcoal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-dm text-charcoal">
                  You are flagging <strong>"{flaggingTenant.name}"</strong> ({flaggingTenant.slug}). Select the primary reason for flagging:
                </p>

                <div className="space-y-2">
                  {[
                    'Unverified phone or email credentials',
                    'Suspicious phone number or unreachable owner',
                    'Missing or invalid FSSAI food license / GSTIN',
                    'Potential spam or duplicate portal creation',
                    'Payment authorization pending manual verification',
                    'Other'
                  ].map(reason => (
                    <label
                      key={reason}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-dm cursor-pointer transition-all ${
                        flagReason === reason
                          ? 'border-rose-400 bg-rose-50/50 text-rose-950 font-bold'
                          : 'border-slate-200 text-charcoal hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="flagReason"
                        checked={flagReason === reason}
                        onChange={() => setFlagReason(reason)}
                        className="text-rose-600 focus:ring-rose-500"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>

                {flagReason === 'Other' && (
                  <textarea
                    rows={2}
                    placeholder="Enter custom flag explanation..."
                    value={customFlagReason}
                    onChange={e => setCustomFlagReason(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-rose-500"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFlaggingTenant(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-dm font-bold text-charcoal/70"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFlag}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-dm font-bold shadow-sm transition-all"
                >
                  Confirm & Flag Portal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
