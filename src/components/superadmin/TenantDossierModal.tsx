import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, 
  X, 
  ShieldCheck, 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  CreditCard, 
  QrCode, 
  ExternalLink, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Utensils, 
  Layers, 
  Copy, 
  Check, 
  ChefHat, 
  Sparkles,
  Zap,
  FileText,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';
import { buildQrTargetUrl, generateQrDataUrl } from '../../utils/qrUtils';
import { DEFAULT_PLAN_CONFIGS, normalizePlanId } from '../../types/entitlements';

interface TenantDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount | null;
  onUpdatePaymentStatus?: (tenantId: string, status: TenantAccount['paymentStatus']) => void;
}

export const TenantDossierModal: React.FC<TenantDossierModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onUpdatePaymentStatus
}) => {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'owner' | 'financial' | 'menu-qr'>('overview');

  useEffect(() => {
    if (tenant) {
      const targetUrl = buildQrTargetUrl({
        route: 'welcome',
        tenant: tenant.slug || tenant.id,
        tableNumber: '01',
        source: 'superadmin_dossier'
      });

      generateQrDataUrl(targetUrl, {
        color: '#1E3D2F',
        bgColor: '#FFFFFF',
        width: 360,
        margin: 2
      }).then(url => setQrCodeDataUrl(url)).catch(() => {});
    }
  }, [tenant]);

  if (!isOpen || !tenant) return null;

  const dinerUrl = buildQrTargetUrl({
    route: 'welcome',
    tenant: tenant.slug || tenant.id,
    tableNumber: '01'
  });

  const handleCopyDinerUrl = () => {
    navigator.clipboard.writeText(dinerUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadQr = () => {
    if (!qrCodeDataUrl) return;
    const a = document.createElement('a');
    a.href = qrCodeDataUrl;
    a.download = `${tenant.slug || 'restaurant'}-table-01-qr.png`;
    a.click();
  };

  const canonicalMonthlyPrice = DEFAULT_PLAN_CONFIGS[normalizePlanId(tenant.plan)].monthlyPrice;
  const planAmountDisplay = tenant.planAmount !== undefined 
    ? `₹${tenant.planAmount.toLocaleString('en-IN')}/${tenant.billingCycle === 'annual' ? 'yr' : 'mo'}` 
    : `₹${canonicalMonthlyPrice.toLocaleString('en-IN')}/mo`;

  const isTrial = tenant.paymentStatus === 'trial';
  const isUnpaid = tenant.paymentStatus === 'unpaid' || (!tenant.paymentStatus && !isTrial && tenant.status !== 'active');

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white rounded-3xl border-2 border-gold/40 shadow-2xl max-w-4xl w-full overflow-hidden my-6 flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-forest-dark to-slate-900 text-white p-5 sm:p-6 flex items-center justify-between shrink-0 border-b border-gold/30">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-yatra text-xl shrink-0">
                {tenant.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-yatra text-xl sm:text-2xl text-white">
                    {tenant.name}
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-dm font-bold uppercase tracking-wider ${
                    tenant.status === 'active' 
                      ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/40' 
                      : 'bg-rose-500/30 text-rose-300 border border-rose-400/40'
                  }`}>
                    {tenant.status}
                  </span>
                  {isUnpaid && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-dm font-extrabold uppercase tracking-wider bg-rose-600 text-white border border-rose-400 flex items-center gap-1 animate-pulse">
                      <AlertTriangle className="w-3 h-3 text-amber-200" />
                      UNPAID ({planAmountDisplay})
                    </span>
                  )}
                </div>
                <p className="font-dm text-xs text-slate-300 mt-0.5 flex items-center gap-2">
                  <span>URL Slug: <code className="font-mono text-amber-300">/{tenant.slug}</code></span>
                  <span>•</span>
                  <span>Created: {new Date(tenant.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 px-6 pt-3 border-b border-gold/20 bg-parchment-light/60 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`py-2.5 px-3.5 text-xs font-dm font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'border-forest text-forest font-extrabold'
                  : 'border-transparent text-charcoal/60 hover:text-charcoal'
              }`}
            >
              Restaurant Profile & Identity
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('owner')}
              className={`py-2.5 px-3.5 text-xs font-dm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'owner'
                  ? 'border-forest text-forest font-extrabold'
                  : 'border-transparent text-charcoal/60 hover:text-charcoal'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Verified Owner Dossier</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('financial')}
              className={`py-2.5 px-3.5 text-xs font-dm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'financial'
                  ? 'border-forest text-forest font-extrabold'
                  : 'border-transparent text-charcoal/60 hover:text-charcoal'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 text-rose-600" />
              <span>Plan & Payment Status</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('menu-qr')}
              className={`py-2.5 px-3.5 text-xs font-dm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'menu-qr'
                  ? 'border-forest text-forest font-extrabold'
                  : 'border-transparent text-charcoal/60 hover:text-charcoal'
              }`}
            >
              <QrCode className="w-3.5 h-3.5 text-forest" />
              <span>Table 01 QR & Live Links</span>
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-left">
            {/* Tab 1: Overview */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-parchment-light rounded-2xl border border-gold/30 space-y-3">
                    <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest block">
                      Culinary & Brand Architecture
                    </span>
                    <div className="space-y-1.5 text-xs font-dm">
                      <div><span className="text-charcoal/60">Official Name:</span> <strong className="text-charcoal font-bold">{tenant.name}</strong></div>
                      <div><span className="text-charcoal/60">Tagline:</span> <span className="text-charcoal italic">{tenant.tagline || 'Sattvic Food. Pure Soul.'}</span></div>
                      <div><span className="text-charcoal/60">Dietary Model:</span> <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold capitalize text-[11px]">{tenant.websiteConfig?.dietaryModel || 'Pure Sattvic'}</span></div>
                      <div><span className="text-charcoal/60">Restaurant Category:</span> <strong className="text-charcoal">{tenant.websiteConfig?.restaurantType || 'Fine Dining'}</strong></div>
                      <div><span className="text-charcoal/60">Cuisines:</span> <span className="text-charcoal">{tenant.websiteConfig?.cuisineTypes?.join(', ') || 'Regional Thali'}</span></div>
                    </div>
                  </div>

                  <div className="p-4 bg-parchment-light rounded-2xl border border-gold/30 space-y-3">
                    <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest block">
                      Operations & Regulatory Credentials
                    </span>
                    <div className="space-y-1.5 text-xs font-dm">
                      <div><span className="text-charcoal/60">Physical Address:</span> <span className="text-charcoal font-medium">{tenant.websiteConfig?.restaurantAddress || tenant.address || 'Vrindavan, Uttar Pradesh'}</span></div>
                      <div><span className="text-charcoal/60">Operating Hours:</span> <span className="text-charcoal">{tenant.websiteConfig?.operatingHours || tenant.operatingHours || '10:00 AM – 11:00 PM (Daily)'}</span></div>
                      <div><span className="text-charcoal/60">FSSAI License:</span> <code className="font-mono bg-white px-2 py-0.5 rounded border border-gold/30 font-bold">{tenant.websiteConfig?.fssaiNumber || tenant.fssaiNumber || 'Pending Submission'}</code></div>
                      <div><span className="text-charcoal/60">GSTIN Tax ID:</span> <code className="font-mono bg-white px-2 py-0.5 rounded border border-gold/30 font-bold">{tenant.gstin || 'Unregistered / Composition'}</code></div>
                      <div><span className="text-charcoal/60">Order Workflow:</span> <span className="px-2 py-0.5 rounded-full bg-forest/10 text-forest font-bold text-[11px] uppercase">{tenant.orderWorkflow || 'WhatsApp Direct'}</span></div>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-gold/30 space-y-3 shadow-xs">
                  <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest block">
                    Dining Capacity & Physical Floor Layout
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-dm">
                    <div className="p-3 bg-parchment-light rounded-xl border border-gold/20">
                      <span className="text-charcoal/60 text-[11px] block">Dining Tables</span>
                      <strong className="text-forest text-lg font-bold">{tenant.tableCount || 16}</strong>
                    </div>
                    <div className="p-3 bg-parchment-light rounded-xl border border-gold/20">
                      <span className="text-charcoal/60 text-[11px] block">Floor Sections</span>
                      <strong className="text-forest text-lg font-bold">{tenant.floors?.length || 2} Floors</strong>
                    </div>
                    <div className="p-3 bg-parchment-light rounded-xl border border-gold/20">
                      <span className="text-charcoal/60 text-[11px] block">Catalog Items</span>
                      <strong className="text-forest text-lg font-bold">{tenant.dishes?.length || 0} Dishes</strong>
                    </div>
                    <div className="p-3 bg-parchment-light rounded-xl border border-gold/20">
                      <span className="text-charcoal/60 text-[11px] block">Total QR Scans</span>
                      <strong className="text-forest text-lg font-bold">{(tenant.qrScansCount || 0).toLocaleString()}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Owner Verification */}
            {activeTab === 'owner' && (
              <div className="space-y-4">
                <div className="p-5 bg-gradient-to-r from-emerald-50 via-white to-forest/5 rounded-3xl border-2 border-emerald-300 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 bg-emerald-600 text-white text-xs font-dm font-bold rounded-full flex items-center gap-1.5 shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified Owner Identity</span>
                    </span>
                    <span className="text-xs font-dm text-charcoal/60">
                      Verified On: {new Date(tenant.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-dm">
                    <div className="p-3.5 bg-white rounded-2xl border border-emerald-200 space-y-2">
                      <div className="text-charcoal/60 text-[11px]">Owner Full Name</div>
                      <div className="font-bold text-charcoal text-base">{tenant.ownerName}</div>
                      <div className="text-charcoal/60 text-[11px] pt-1">Official Role: Restaurant General Manager / Partner</div>
                    </div>

                    <div className="p-3.5 bg-white rounded-2xl border border-emerald-200 space-y-2">
                      <div className="text-charcoal/60 text-[11px]">Primary Contact & Phone</div>
                      <div className="font-bold text-forest-dark text-base flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-forest" />
                        <span>{tenant.phone || '+91 98765 43210'}</span>
                      </div>
                      <div className="text-charcoal/60 text-[11px]">WhatsApp: {tenant.whatsappNumber || tenant.phone}</div>
                    </div>

                    <div className="p-3.5 bg-white rounded-2xl border border-emerald-200 space-y-2">
                      <div className="text-charcoal/60 text-[11px]">Verified Email / Google ID</div>
                      <div className="font-bold text-charcoal text-sm flex items-center gap-1.5 break-all">
                        <Mail className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>{tenant.ownerEmail}</span>
                      </div>
                      <div className="text-emerald-700 font-bold text-[11px]">
                        ✓ Verified via {tenant.verificationMethod === 'google' ? 'Google OAuth (Gmail ID)' : 'Phone SMS OTP'}
                      </div>
                    </div>

                    <div className="p-3.5 bg-white rounded-2xl border border-emerald-200 space-y-2">
                      <div className="text-charcoal/60 text-[11px]">Firebase Authentication UID</div>
                      <code className="text-[11px] font-mono text-charcoal block break-all bg-parchment-light p-1.5 rounded">
                        {tenant.ownerUid || `uid-${tenant.id}`}
                      </code>
                      <div className="text-[11px] text-charcoal/60">
                        Zero-trust role clearance assigned to this account
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Financial & Payment Status */}
            {activeTab === 'financial' && (
              <div className="space-y-4">
                <div className="p-5 bg-gradient-to-r from-amber-50 via-white to-parchment-light rounded-3xl border-2 border-amber-300 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-amber-600" />
                      <h3 className="font-yatra text-lg text-charcoal">Selected Subscription & Billing State</h3>
                    </div>
                    {isUnpaid ? (
                      <span className="px-3 py-1 bg-rose-600 text-white text-xs font-dm font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-200" />
                        <span>Unpaid / Payment Pending</span>
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-emerald-600 text-white text-xs font-dm font-bold rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{tenant.paymentStatus?.toUpperCase()}</span>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-dm">
                    <div className="p-3.5 bg-white rounded-2xl border border-amber-200 space-y-1">
                      <span className="text-charcoal/60 text-[11px]">Chosen Plan Tier</span>
                      <strong className="text-charcoal text-base font-bold uppercase block">{tenant.plan}</strong>
                      <span className="text-[11px] text-charcoal/70">Cycle: {tenant.billingCycle || 'monthly'}</span>
                    </div>

                    <div className="p-3.5 bg-white rounded-2xl border border-amber-200 space-y-1">
                      <span className="text-charcoal/60 text-[11px]">Plan Amount</span>
                      <strong className="text-forest text-xl font-bold block">{planAmountDisplay}</strong>
                      <span className="text-[11px] text-charcoal/70">Payment gateway integration pending</span>
                    </div>

                    <div className="p-3.5 bg-white rounded-2xl border border-amber-200 space-y-1">
                      <span className="text-charcoal/60 text-[11px]">Current Payment State</span>
                      <strong className={`text-base font-bold capitalize block ${isUnpaid ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {tenant.paymentStatus || 'unpaid'}
                      </strong>
                      <span className="text-[11px] text-charcoal/70">Manual Super Admin override enabled</span>
                    </div>
                  </div>

                  {/* Super Admin Payment Actions */}
                  <div className="pt-2 border-t border-amber-200 space-y-2">
                    <span className="text-xs font-dm font-bold text-charcoal block">
                      Super Admin Payment Management:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdatePaymentStatus && onUpdatePaymentStatus(tenant.id, 'paid')}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark Payment Collected (Offline / UPI / Cash)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdatePaymentStatus && onUpdatePaymentStatus(tenant.id, 'comped')}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Comp 100% (Free Access)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdatePaymentStatus && onUpdatePaymentStatus(tenant.id, 'trial')}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Set 30-Day Free Trial</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onUpdatePaymentStatus && onUpdatePaymentStatus(tenant.id, 'unpaid')}
                        className="px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                      >
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>Flag as Unpaid</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: QR & Live Links */}
            {activeTab === 'menu-qr' && (
              <div className="space-y-5">
                <div className="p-5 bg-gradient-to-br from-parchment-light to-white rounded-3xl border-2 border-gold/40 flex flex-col sm:flex-row items-center gap-6">
                  {qrCodeDataUrl ? (
                    <div className="p-3 bg-white rounded-2xl border-2 border-gold/40 shadow-sm shrink-0 flex flex-col items-center">
                      <img 
                        src={qrCodeDataUrl} 
                        alt="Table 01 QR" 
                        className="w-40 h-40 object-contain rounded-lg" 
                      />
                      <span className="text-[10px] font-mono text-center text-forest-dark font-bold mt-1.5">
                        Table 01 • Master QR
                      </span>
                    </div>
                  ) : (
                    <div className="w-40 h-40 bg-parchment rounded-2xl flex items-center justify-center shrink-0">
                      <QrCode className="w-12 h-12 text-forest/40 animate-pulse" />
                    </div>
                  )}

                  <div className="space-y-3 flex-1 text-left">
                    <div>
                      <h4 className="font-yatra text-lg text-forest-dark">
                        Live Diner Menu & Table Standee
                      </h4>
                      <p className="font-dm text-xs text-charcoal/70 leading-relaxed mt-0.5">
                        Scan directly with your phone camera to test the live guest dining experience for {tenant.name}.
                      </p>
                    </div>

                    <div className="p-2.5 bg-white rounded-xl border border-gold/30 font-mono text-xs text-forest-dark break-all">
                      {dinerUrl}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCopyDinerUrl}
                        className="px-3.5 py-2 bg-white hover:bg-forest/10 border border-forest/30 text-forest text-xs font-dm font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Copied Link!' : 'Copy Diner Link'}</span>
                      </button>

                      <a
                        href={dinerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Preview Live Menu ↗</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleDownloadQr}
                        className="px-4 py-2 bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-300" />
                        <span>Download Standee (PNG)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tenant Website Admin Isolation Policy Notice */}
                <div className="p-4 bg-slate-900 text-slate-200 rounded-2xl border border-slate-700 flex items-start gap-3 text-xs font-dm">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-white block">Restaurant Website &amp; Operations Panel Isolation Active</span>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      By platform privacy policy, the restaurant owner workspace (<code className="font-mono text-amber-300">/owner</code>), menu builder, kitchen display (<code className="font-mono text-amber-300">/kitchen</code>), and dispatch panels are exclusively accessible to <strong>{tenant.ownerEmail}</strong> and this restaurant&apos;s authorized management team.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-slate-50 border-t border-gold/20 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-dm text-charcoal/60">Tenant ID: <code className="font-mono text-charcoal font-bold">{tenant.id}</code></span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-charcoal rounded-xl text-xs font-dm font-bold transition-all cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
