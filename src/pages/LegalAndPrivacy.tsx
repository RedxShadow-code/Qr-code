import React, { useEffect } from 'react';
import { useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getPlatformBaseDomain } from '../utils/domainUtils';
import { 
  ShieldCheck, 
  FileText, 
  Lock, 
  Eye, 
  Database, 
  Server, 
  Users, 
  QrCode, 
  Building2, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight,
  Sparkles,
  Phone,
  Mail,
  Scale,
  ChefHat,
  Share2,
  Copy,
  ExternalLink
} from 'lucide-react';
import { JaliTexture } from '../components/JaliTexture';
import { useMenu } from '../context/MenuContext';

type LegalSectionKey = 'terms' | 'privacy' | 'compliance' | 'sla';

export const LegalAndPrivacy: React.FC = () => {
  const { restaurantName, activeTenant } = useMenu();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active tab from URL search param or pathname
  const rawTab = searchParams.get('tab') || searchParams.get('section');
  let initialTab: LegalSectionKey = 'terms';
  
  if (location.pathname.includes('/privacy') || rawTab === 'privacy') {
    initialTab = 'privacy';
  } else if (rawTab === 'compliance') {
    initialTab = 'compliance';
  } else if (rawTab === 'sla') {
    initialTab = 'sla';
  } else if (location.pathname.includes('/terms') || rawTab === 'terms') {
    initialTab = 'terms';
  }

  const [activeLegalTab, setActiveLegalTab] = React.useState<LegalSectionKey>(initialTab);
  const [copiedUrl, setCopiedUrl] = React.useState(false);

  // Sync state if URL search param changes
  useEffect(() => {
    const queryTab = searchParams.get('tab') || searchParams.get('section');
    if (queryTab === 'privacy' || queryTab === 'compliance' || queryTab === 'sla' || queryTab === 'terms') {
      setActiveLegalTab(queryTab as LegalSectionKey);
    } else if (location.pathname.includes('/privacy')) {
      setActiveLegalTab('privacy');
    } else if (location.pathname.includes('/terms')) {
      setActiveLegalTab('terms');
    }
  }, [searchParams, location.pathname]);

  const handleTabChange = (tab: LegalSectionKey) => {
    setActiveLegalTab(tab);
    setSearchParams({ tab });
  };

  const handleCopyLink = () => {
    const url = `https://${getPlatformBaseDomain()}/legal?tab=${activeLegalTab}`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  return (
    <div className="relative min-h-screen bg-parchment py-12 px-4 sm:px-6 lg:px-8">
      <JaliTexture variant="jali" opacity={0.15} />

      <div className="relative z-10 max-w-5xl mx-auto space-y-8">
        
        {/* Header Banner */}
        <div className="text-center space-y-3 bg-white/90 backdrop-blur-md p-8 rounded-3xl border border-gold/30 shadow-xs">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-forest/10 border border-forest/20 text-forest-dark rounded-full text-xs font-dm font-bold">
            <Scale className="w-3.5 h-3.5 text-forest" />
            <span>SaaS Legal, Compliance & Data Privacy</span>
          </div>
          <h1 className="font-yatra text-3xl sm:text-4xl text-forest-dark">
            Terms of Service & Privacy Policy
          </h1>
          <p className="font-dm text-sm text-charcoal/70 max-w-2xl mx-auto">
            Governing the Multi-Tenant Digital QR Menu Platform, Tenant Onboarding, Customer Data Isolation, and Service Level Guarantees for <strong>{restaurantName}</strong> and platform partners.
          </p>

          {/* Quick Share / Deep Link Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-parchment-light hover:bg-gold/10 border border-gold/40 text-charcoal/80 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer shadow-2xs"
            >
              {copiedUrl ? <CheckCircle2 className="w-3.5 h-3.5 text-forest" /> : <Copy className="w-3.5 h-3.5 text-saffron" />}
              <span>{copiedUrl ? 'Section Link Copied!' : 'Copy Direct Section Link'}</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher with Search Param Synchronization */}
        <div className="flex flex-wrap justify-center gap-2 bg-white/80 p-2 rounded-2xl border border-gold/30 shadow-2xs max-w-3xl mx-auto">
          <button
            type="button"
            onClick={() => handleTabChange('terms')}
            className={`px-4 py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeLegalTab === 'terms' ? 'bg-saffron text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment-light'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Terms of Service</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('privacy')}
            className={`px-4 py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeLegalTab === 'privacy' ? 'bg-saffron text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment-light'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Privacy & Tenant Isolation</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('compliance')}
            className={`px-4 py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeLegalTab === 'compliance' ? 'bg-saffron text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment-light'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>FSSAI & Dietary Compliance</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('sla')}
            className={`px-4 py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeLegalTab === 'sla' ? 'bg-saffron text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment-light'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>SaaS SLA & Uptime</span>
          </button>
        </div>

        {/* Content Card */}
        <div className="bg-white/95 backdrop-blur-md p-6 sm:p-10 rounded-3xl border border-gold/30 shadow-sm space-y-6">
          <AnimatePresence mode="wait">
            {activeLegalTab === 'terms' && (
              <motion.div 
                key="terms"
                initial={{ opacity: 0, y: 6 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -6 }}
                className="space-y-6 font-dm text-xs sm:text-sm text-charcoal/80 leading-relaxed"
              >
                <div className="border-b border-gold/20 pb-4">
                  <span className="px-2.5 py-0.5 bg-saffron/10 text-saffron-dark rounded-md text-[10px] font-bold uppercase tracking-wider">
                    Contractual Terms
                  </span>
                  <h2 className="font-yatra text-2xl text-forest-dark mt-1">1. Master Subscription & Platform Agreement</h2>
                  <p className="text-xs text-charcoal/50 mt-0.5">Last Updated: August 2026 · Version 1.0 (MVP Release)</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-base text-forest-dark">1.1 Scope of Service</h3>
                  <p>
                    This Multi-Tenant QR Digital Menu Platform provides restaurant tenants with digital menu management, QR code generation for dine-in tables, dish availability control (86 Stockout toggle), live kitchen queue dispatch, and staff role delegation.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">1.2 Tenant Responsibilities & Pricing Accuracy</h3>
                  <p>
                    Restaurant owners and staff are strictly responsible for maintaining accurate dish prices, dietary indicators (Pure Veg, Vegan, Jain, Gluten-Free, No Onion No Garlic), and food allergy notices. The SaaS platform does not intermediate in-restaurant food preparation or billing disputes.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">1.3 86 Item Availability & Zero Liability</h3>
                  <p>
                    The platform provides instant real-time toggling for out-of-stock items. Restaurant staff must promptly mark unavailable items to prevent guest order miscommunication.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">1.4 Super Admin Moderation & Account Suspension</h3>
                  <p>
                    The Super Admin platform reserves the right to suspend or deactivate any tenant account violating health guidelines, presenting false dietary claims, or violating platform fair usage limits.
                  </p>
                </div>
              </motion.div>
            )}

            {activeLegalTab === 'privacy' && (
              <motion.div 
                key="privacy"
                initial={{ opacity: 0, y: 6 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -6 }}
                className="space-y-6 font-dm text-xs sm:text-sm text-charcoal/80 leading-relaxed"
              >
                <div className="border-b border-gold/20 pb-4">
                  <span className="px-2.5 py-0.5 bg-forest/10 text-forest-dark rounded-md text-[10px] font-bold uppercase tracking-wider">
                    Data Privacy & Security
                  </span>
                  <h2 className="font-yatra text-2xl text-forest-dark mt-1">2. Tenant Data Privacy & Cryptographic Isolation</h2>
                  <p className="text-xs text-charcoal/50 mt-0.5">GDPR & Digital Personal Data Protection (DPDP) Standard</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-base text-forest-dark">2.1 Guest Anonymity & No Mandatory Login</h3>
                  <p>
                    Dine-in guests scanning table QR codes are never required to create accounts or download native apps. No personally identifiable information (PII) is tracked or sold to third-party ad networks.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">2.2 Multi-Tenant Data Siloing</h3>
                  <p>
                    Every restaurant's menu catalog, dish recipes, staff PIN passcodes, and order histories are cryptographically partitioned. A restaurant tenant can never access or view another restaurant's internal data.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">2.3 WhatsApp Communications</h3>
                  <p>
                    Order notifications routed through WhatsApp Web or the WhatsApp Business API utilize end-to-end encryption. Order messages contain only the itemized table receipt and delivery instructions.
                  </p>
                </div>
              </motion.div>
            )}

            {activeLegalTab === 'compliance' && (
              <motion.div 
                key="compliance"
                initial={{ opacity: 0, y: 6 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -6 }}
                className="space-y-6 font-dm text-xs sm:text-sm text-charcoal/80 leading-relaxed"
              >
                <div className="border-b border-gold/20 pb-4">
                  <span className="px-2.5 py-0.5 bg-forest/10 text-forest-dark rounded-md text-[10px] font-bold uppercase tracking-wider">
                    Food Safety Standards
                  </span>
                  <h2 className="font-yatra text-2xl text-forest-dark mt-1">3. Dietary Declarations & Food Safety Compliance</h2>
                  <p className="text-xs text-charcoal/50 mt-0.5">FSSAI & Ayush Nutritional Alignment</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-base text-forest-dark">3.1 Sattvic & Pure Vegetarian Guidelines</h3>
                  <p>
                    Restaurants utilizing the <em>Sattvic Vrindavan</em> preset certify that dishes marked with pure vegetarian green indicators contain no meat, fish, eggs, gelatin, or animal derivatives.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">3.2 Caloric & Nutritional Estimates</h3>
                  <p>
                    Calorie, macronutrient (proteins, carbs, fats), and Ayurvedic dosha attributes presented on dish cards are standard reference calculations and may vary based on portion sizes and kitchen cooking practices.
                  </p>
                </div>
              </motion.div>
            )}

            {activeLegalTab === 'sla' && (
              <motion.div 
                key="sla"
                initial={{ opacity: 0, y: 6 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -6 }}
                className="space-y-6 font-dm text-xs sm:text-sm text-charcoal/80 leading-relaxed"
              >
                <div className="border-b border-gold/20 pb-4">
                  <span className="px-2.5 py-0.5 bg-purple-100 text-purple-800 rounded-md text-[10px] font-bold uppercase tracking-wider">
                    Cloud Infrastructure SLA
                  </span>
                  <h2 className="font-yatra text-2xl text-forest-dark mt-1">4. Service Level Agreement (SLA) & Reliability</h2>
                  <p className="text-xs text-charcoal/50 mt-0.5">99.9% Uptime Guarantee for Live Table QR Codes</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-base text-forest-dark">4.1 QR Code Fast CDN Resolution</h3>
                  <p>
                    All guest-facing digital menus are edge-cached globally to ensure sub-500ms initial page load upon guest QR camera scan.
                  </p>

                  <h3 className="font-bold text-base text-forest-dark">4.2 Disaster Recovery & Menu Snapshot Backups</h3>
                  <p>
                    Tenant catalogs, dietary preferences, and custom staff PIN configuration snapshots are backed up continuously to prevent operational loss during dining service peak hours.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};

