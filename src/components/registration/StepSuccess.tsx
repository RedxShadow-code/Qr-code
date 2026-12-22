import React from 'react';
import { openExternalSafely } from '../../utils/safeExternalLink';
import { 
  CheckCircle2, 
  ExternalLink, 
  Download, 
  Copy, 
  Check, 
  ArrowRight, 
  QrCode, 
  Share2, 
  Sparkles,
  LayoutDashboard,
  ChefHat,
  BellRing
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';
import { buildQrTargetUrl } from '../../utils/qrUtils';
import { resolveTenantRouteUrl } from '../../utils/domainUtils';
import { KeyRound, ShieldCheck, Lock, Mail } from 'lucide-react';

interface StepSuccessProps {
  createdAccount: TenantAccount;
  qrPreviewUrl: string;
  copiedCustomerLink: boolean;
  copiedAdminLink: boolean;
  ownerPassword?: string;
  staffPin?: string;
  onCopyCustomerUrl: () => void;
  onCopyAdminUrl: () => void;
  onEnterDashboard: () => void;
  onDownloadQrCode: () => void;
}

export const StepSuccess: React.FC<StepSuccessProps> = ({
  createdAccount,
  qrPreviewUrl,
  copiedCustomerLink,
  copiedAdminLink,
  ownerPassword = '',
  staffPin = '',
  onCopyCustomerUrl,
  onCopyAdminUrl,
  onEnterDashboard,
  onDownloadQrCode
}) => {
  const [copiedCreds, setCopiedCreds] = React.useState(false);

  const customerMenuUrl = buildQrTargetUrl({ 
    route: 'welcome', 
    tenant: createdAccount.slug,
    customDomain: createdAccount.customDomain,
    subdomain: createdAccount.subdomain,
    tableNumber: '01'
  });

  const adminPortalUrl = resolveTenantRouteUrl('/owner', createdAccount, {
    tenant: createdAccount.slug
  });

  const handleCopyCredentials = () => {
    const credText = `Restaurant: ${createdAccount.name}\nEmail: ${createdAccount.ownerEmail}\nPassword: ${ownerPassword || '(Set during registration)'}\nStaff PIN: ${staffPin || '(Set during registration)'}\nDashboard URL: ${adminPortalUrl}\nCustomer Menu: ${customerMenuUrl}`;
    navigator.clipboard.writeText(credText);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const text = `Explore our contactless digital menu at ${createdAccount.name}!\n\nView menu and place your order directly:\n${customerMenuUrl}`;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    void openExternalSafely(whatsappUrl);
  };

  return (
    <div className="bg-white p-6 sm:p-10 rounded-3xl border border-gold/30 shadow-xs space-y-8 text-center">
      {/* Confirmation Header */}
      <div className="space-y-3 max-w-xl mx-auto">
        <div className="w-14 h-14 bg-forest text-white rounded-2xl mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-saffron" />
        </div>
        <span className="text-[11px] font-dm font-bold text-saffron-dark uppercase tracking-[0.2em] block">
          Restaurant Successfully Activated
        </span>
        <h2 className="font-yatra text-3xl sm:text-4xl text-forest-dark [text-wrap:balance]">
          {createdAccount.name} is Live on the Cloud
        </h2>
        <p className="font-dm text-xs sm:text-sm text-charcoal/70 leading-relaxed">
          Your multi-tenant digital menu portal, table QR standees, and real-time Kitchen Display System are provisioned and synced.
        </p>
      </div>

      {/* Generated Owner Account Credentials Card */}
      <div className="max-w-2xl mx-auto p-6 bg-parchment-light border border-gold/30 rounded-2xl text-left space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-saffron-dark" />
            <h3 className="font-dm font-bold text-sm text-forest-dark">
              Official Owner Login Credentials
            </h3>
          </div>
          <span className="text-[11px] font-dm font-semibold text-forest">
            Usable With or Without Gmail
          </span>
        </div>
        <p className="text-xs text-charcoal/70 font-dm">
          Save these credentials to sign in to your Owner Dashboard from any device:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-dm">
          <div className="p-3 bg-white rounded-xl border border-gold/25">
            <span className="block text-[10px] text-muted uppercase tracking-wider font-bold mb-0.5">
              Login Email / Member ID
            </span>
            <span className="text-forest-dark font-bold select-all break-all">{createdAccount.ownerEmail}</span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-gold/25">
            <span className="block text-[10px] text-muted uppercase tracking-wider font-bold mb-0.5">
              Password / Security PIN
            </span>
            <span className="text-forest-dark font-bold tabular-nums select-all">
              {ownerPassword || 'Configured'} {staffPin ? `(PIN: ${staffPin})` : ''}
            </span>
          </div>
        </div>
        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyCredentials}
            className="px-4 py-2 bg-white hover:bg-parchment border border-gold/35 rounded-xl text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5 cursor-pointer"
          >
            {copiedCreds ? <Check className="w-3.5 h-3.5 text-forest" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCreds ? 'Credentials Copied!' : 'Copy Login Credentials'}</span>
          </button>
          <a
            href={`/owner?tenant=${createdAccount.slug}`}
            className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Dashboard Directly</span>
            <ArrowRight className="w-3.5 h-3.5 text-saffron" />
          </a>
        </div>
      </div>

      {/* 2-Column Action Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
        {/* 1. Private Staff & Operations Console */}
        <div className="p-6 bg-parchment-light rounded-2xl border border-gold/30 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-dm font-bold text-forest uppercase tracking-[0.16em] flex items-center gap-1.5">
                <LayoutDashboard className="w-3.5 h-3.5 text-forest" />
                Staff Operations Portal
              </span>
              <span className="text-[11px] font-dm font-semibold text-muted">Private Access</span>
            </div>

            <p className="text-xs text-charcoal/70 font-dm">
              Direct links for your owner, chef, and dining room captains:
            </p>

            <div className="space-y-2">
              <a
                href={`/owner?tenant=${createdAccount.slug}`}
                className="p-3 bg-white rounded-xl border border-gold/25 hover:border-forest flex items-center justify-between transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <LayoutDashboard className="w-4 h-4 text-forest" />
                  <span className="text-xs font-dm font-bold text-charcoal">Owner Dashboard</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-forest group-hover:translate-x-0.5 transition-transform" />
              </a>

              <a
                href={`/kitchen-kds?tenant=${createdAccount.slug}`}
                className="p-3 bg-white rounded-xl border border-gold/25 hover:border-forest flex items-center justify-between transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ChefHat className="w-4 h-4 text-saffron-dark" />
                  <span className="text-xs font-dm font-bold text-charcoal">Kitchen KDS Screen</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-forest group-hover:translate-x-0.5 transition-transform" />
              </a>

              <a
                href={`/dispatch?tenant=${createdAccount.slug}`}
                className="p-3 bg-white rounded-xl border border-gold/25 hover:border-forest flex items-center justify-between transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <BellRing className="w-4 h-4 text-saffron-dark" />
                  <span className="text-xs font-dm font-bold text-charcoal">Captain & Dispatch Console</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-forest group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onCopyAdminUrl}
            className="w-full px-3 py-2.5 bg-white hover:bg-parchment border border-gold/35 rounded-xl text-xs font-dm font-bold text-forest-dark transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedAdminLink ? <Check className="w-3.5 h-3.5 text-forest" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAdminLink ? 'Admin Link Copied!' : 'Copy Private Dashboard Link'}</span>
          </button>
        </div>

        {/* 2. Public Diner Experience */}
        <div className="p-6 bg-parchment-light rounded-2xl border border-gold/30 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-dm font-bold text-saffron-dark uppercase tracking-[0.16em] flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" />
                Customer Digital Menu
              </span>
              <span className="text-[11px] font-dm font-semibold text-forest">Live Public</span>
            </div>

            <p className="text-xs text-charcoal/70 font-dm">
              Destination URL diners open when scanning your dining table QR code:
            </p>

            <div className="p-3 bg-white rounded-xl border border-gold/25 font-dm text-xs text-forest-dark break-all select-all">
              {customerMenuUrl}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopyCustomerUrl}
                className="flex-1 px-3 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedCustomerLink ? <Check className="w-3.5 h-3.5 text-saffron" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCustomerLink ? 'Diner Link Copied!' : 'Copy Menu URL'}</span>
              </button>

              <a
                href={customerMenuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1 cursor-pointer"
              >
                <span>Preview</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="w-full px-3 py-2.5 bg-white hover:bg-parchment border border-gold/35 text-forest-dark rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-forest" />
            <span>Share Digital Menu on WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Generated Multi-Page White-Label Website Suite */}
      <div className="p-6 bg-parchment-light rounded-2xl border border-gold/30 max-w-2xl mx-auto text-left space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-saffron-dark" />
            <h3 className="font-dm font-bold text-sm text-forest-dark">
              Complete Multi-Page Website Provisioned
            </h3>
          </div>
          <span className="text-[11px] font-mono text-muted">
            ?tenant={createdAccount.slug}
          </span>
        </div>
        <p className="text-xs text-charcoal/70 font-dm">
          Every page below is live and white-labeled for {createdAccount.name}. Share any URL with guests or test your storefront:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-dm">
          {[
            { label: 'Brand Home', href: `/home?tenant=${createdAccount.slug}` },
            { label: 'Table 01 QR Portal', href: `/welcome?tenant=${createdAccount.slug}&table=01` },
            { label: 'Interactive Menu', href: `/menu?tenant=${createdAccount.slug}` },
            { label: 'Table Reservations', href: `/reserve?tenant=${createdAccount.slug}` },
            { label: 'Corporate Meal Boxes', href: `/office-box?tenant=${createdAccount.slug}` },
            { label: 'Location & Contact', href: `/contact?tenant=${createdAccount.slug}` },
          ].map((page) => (
            <a
              key={page.label}
              href={page.href}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 bg-white hover:bg-parchment rounded-xl border border-gold/25 hover:border-forest flex items-center justify-between gap-1.5 font-semibold text-charcoal transition-colors"
            >
              <span className="truncate">{page.label}</span>
              <ExternalLink className="w-3 h-3 text-forest shrink-0" />
            </a>
          ))}
        </div>
      </div>

      {/* Generated Table #01 QR Code Standee Card */}
      <div className="p-6 bg-parchment-light rounded-2xl border border-gold/30 max-w-2xl mx-auto text-left">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {qrPreviewUrl ? (
            <div className="p-3 bg-white rounded-2xl border border-gold/30 shrink-0 flex flex-col items-center">
              <img
                src={qrPreviewUrl}
                alt="Generated Restaurant QR Code"
                className="w-36 h-36 object-contain rounded-lg"
              />
              <span className="block text-[10px] font-dm text-center text-forest-dark mt-2 font-bold uppercase tracking-wider">
                Table 01 · Master QR
              </span>
            </div>
          ) : (
            <div className="w-36 h-36 bg-white rounded-2xl border border-gold/25 flex items-center justify-center shrink-0">
              <QrCode className="w-10 h-10 text-forest/40" />
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div>
              <span className="text-[11px] font-dm font-bold uppercase tracking-[0.16em] text-forest block mb-1">
                Ready For Instant Printing
              </span>
              <h3 className="font-yatra text-2xl text-forest-dark">
                High-Resolution Table QR Standee
              </h3>
              <p className="font-dm text-xs text-charcoal/70 leading-relaxed mt-1">
                Download your Table 01 standee PNG and place it on dining tables so guests can browse immediately.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onDownloadQrCode}
                className="px-5 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-saffron" />
                <span>Download Table 01 QR (PNG)</span>
              </button>

              <a
                href={`/admin?tab=qr-studio&tenant=${createdAccount.slug}`}
                className="px-4 py-2.5 bg-white border border-gold/35 hover:bg-parchment text-forest-dark rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-forest" />
                <span>Open QR Standee Studio</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Steps to Launch Success */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
        <div className="p-4 bg-white rounded-2xl border border-gold/25 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-parchment-light text-forest flex items-center justify-center">
            <QrCode className="w-4 h-4" />
          </div>
          <span className="text-xs font-dm font-bold text-forest-dark block">1. Scan & Test Menu</span>
          <p className="text-[11px] font-dm text-charcoal/70">Scan the QR code with your phone camera to see the diner experience.</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gold/25 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-parchment-light text-saffron-dark flex items-center justify-center">
            <ChefHat className="w-4 h-4" />
          </div>
          <span className="text-xs font-dm font-bold text-forest-dark block">2. Tailor Your Dishes</span>
          <p className="text-[11px] font-dm text-charcoal/70">Adjust dish prices, upload photos, or highlight chef specials.</p>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-gold/25 space-y-2">
          <div className="w-8 h-8 rounded-xl bg-parchment-light text-forest flex items-center justify-center">
            <Download className="w-4 h-4" />
          </div>
          <span className="text-xs font-dm font-bold text-forest-dark block">3. Print QR Standees</span>
          <p className="text-[11px] font-dm text-charcoal/70 tabular-nums">
            Print standees for all {createdAccount.tableCount} tables in QR Studio.
          </p>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onEnterDashboard}
          className="px-10 py-4 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-sm transition-all inline-flex items-center gap-2.5 cursor-pointer shadow-sm"
        >
          <span>Launch {createdAccount.name} Workspace</span>
          <ArrowRight className="w-4 h-4 text-saffron" />
        </button>
      </div>
    </div>
  );
};
