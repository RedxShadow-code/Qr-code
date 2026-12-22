import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  ToggleLeft, 
  ToggleRight, 
  Clock, 
  Database, 
  Key, 
  ShieldAlert, 
  Layers, 
  Zap, 
  Server, 
  Download, 
  Copy, 
  Check, 
  FileCode, 
  Cpu, 
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Utensils,
  ClipboardList,
  ChefHat,
  BarChart2,
  Building2,
  LayoutGrid,
  Package,
  Search,
  HelpCircle,
  Users,
  Compass,
  ArrowRight
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { RealPageVisualizer } from './RealPageVisualizer';

interface DocArticle {
  id: string;
  category: 'on-off-switches' | 'timings' | 'storage' | 'checkpoints' | 'onboarding-guide';
  title: string;
  description: string;
  tags: string[];
  content: string;
}

export const KnowledgeBaseSection: React.FC = () => {
  const { activeTenant, tenants } = useMenu();
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'onboarding-guide' | 'svg-asset-library' | 'on-off-switches' | 'timing-schedules' | 'storage-architecture' | 'critical-checkpoints'
  >('onboarding-guide');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeOnboardingStep, setActiveOnboardingStep] = useState<number>(1);

  // Structured Onboarding Guide Steps
  const onboardingSteps = [
    {
      step: 1,
      title: 'Tenant Provisioning & Custom Domain/Slug',
      badge: 'Provisioning',
      summary: 'Register the restaurant legal identity, unique slug, and subscription tier.',
      details: [
        'Navigate to Super Admin > Tenant Management and tap "+ Create New Restaurant Tenant".',
        'Enter Restaurant Business Name (e.g., "Sri Harivansh Sattvic Kitchens") and define the URL slug (e.g., /sri-harivansh).',
        'Assign Dining Table Count (default 12–24 tables) and select Tier (Starter, Pro, or Enterprise).',
        'Confirm isolation namespace key (tenant_id) to initialize dedicated Firestore collections.'
      ]
    },
    {
      step: 2,
      title: 'Category Taxonomy & Menu Catalog Import',
      badge: 'Menu Architecture',
      summary: 'Set up menu categories, subcategories, dish prices, dietary tags, and photos.',
      details: [
        'Open Restaurant Workspace > Menu & 86 Toggles.',
        'Create Categories (e.g. Royal Thalis, Sattvic Gravies, Breads, Ayurvedic Elixirs).',
        'Populate dishes with base price, spice rating (1 to 3 chillies), Ayurvedic dosha (Vata/Pitta/Kapha), and dietary tags (100% Pure Veg, Jain Friendly, Gluten Free).',
        'Test instant 86 out-of-stock toggle to confirm real-time synchronization.'
      ]
    },
    {
      step: 3,
      title: 'Table Floor Plan & QR Standee Generation',
      badge: 'Physical Dining',
      summary: 'Generate high-resolution printable table standees with direct QR links.',
      details: [
        'Navigate to QR Generator & Table Links in the admin panel.',
        'Choose styling template (Classic Brass, Royal Maroon, or Minimal Clean).',
        'Set primary restaurant WhatsApp number for order tickets.',
        'Download the multi-table vector PDF standees for physical tabletop lamination.'
      ]
    },
    {
      step: 4,
      title: 'Staff Roles, Passcodes & Kitchen KDS Setup',
      badge: 'Team Security',
      summary: 'Configure Kitchen tablet PINs, Captain permissions, and Cashier terminals.',
      details: [
        'Assign a unique 4-digit passcode for Owner Panel and Kitchen Display in Staff Roster.',
        'Mount tablet in kitchen line pointing to /kitchen-kds.',
        'Enable acoustic bell ping in KDS settings for high-noise kitchen environments.',
        'Test order dispatch stages: Received ➜ Preparing ➜ Dispatched.'
      ]
    },
    {
      step: 5,
      title: 'Go-Live Verification & Test Order Simulation',
      badge: 'Launch Checklist',
      summary: 'Conduct end-to-end guest scan, WhatsApp routing, and receipt generation.',
      details: [
        'Scan Table 01 QR code from a smartphone camera.',
        'Add items to cart, select spice modifier, and tap "Order via WhatsApp".',
        'Verify instant ticket arrival on Kitchen KDS screen within 50ms.',
        'Mark order completed in KDS and confirm table revenue updates in live sales dashboard.'
      ]
    }
  ];

  return (
    <div className="bg-white rounded-3xl border border-gold/40 shadow-xs p-6 sm:p-8 space-y-7 select-none">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gold/20 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-900 rounded-full text-xs font-dm font-bold">
            <BookOpen className="w-3.5 h-3.5 text-amber-700" />
            <span>SUPER ADMIN MASTER SPECIFICATION & KNOWLEDGE BASE</span>
          </div>
          <h3 className="font-yatra text-2xl text-forest-dark flex items-center gap-2.5">
            <span>Platform Knowledge Base, Onboarding Protocols & SVG Asset Studio</span>
          </h3>
          <p className="text-xs text-charcoal/70 font-dm max-w-3xl">
            Searchable documentation for instant 86 toggles, tenant onboarding workflows, multi-tenant storage schemas, and production vector SVG assets.
          </p>
        </div>

        {/* Real-time Documentation Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-charcoal/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search docs, rules, APIs & SVGs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-parchment-light border border-gold/40 rounded-2xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-saffron shadow-2xs"
          />
        </div>
      </div>

      {/* Primary Category Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-parchment-light/70 p-1.5 rounded-2xl border border-gold/30">
        <button
          type="button"
          onClick={() => setActiveCategory('onboarding-guide')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'onboarding-guide'
              ? 'bg-forest text-white shadow-xs'
              : 'text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>1. Onboarding Guide</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('svg-asset-library')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'svg-asset-library'
              ? 'bg-saffron text-white shadow-xs'
              : 'text-saffron-dark bg-saffron/10 hover:bg-saffron/20 border border-saffron/30'
          }`}
        >
          <FileCode className="w-4 h-4" />
          <span>2. Real Screen & SVG Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('on-off-switches')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'on-off-switches'
              ? 'bg-forest text-white shadow-xs'
              : 'text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
          }`}
        >
          <ToggleRight className="w-4 h-4" />
          <span>3. On/Off Functions</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('timing-schedules')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'timing-schedules'
              ? 'bg-forest text-white shadow-xs'
              : 'text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>4. Timings & Latency</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('storage-architecture')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'storage-architecture'
              ? 'bg-forest text-white shadow-xs'
              : 'text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>5. Storage Schemas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('critical-checkpoints')}
          className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
            activeCategory === 'critical-checkpoints'
              ? 'bg-forest text-white shadow-xs'
              : 'text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>6. Critical Rules</span>
        </button>
      </div>

      {/* SECTION 1: INSTRUCTIONAL GUIDES FOR NEW RESTAURANT ONBOARDING */}
      {activeCategory === 'onboarding-guide' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="p-5 bg-parchment-light/80 border border-gold/30 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gold/20 pb-3">
              <div className="space-y-0.5">
                <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                  <Compass className="w-5 h-5 text-saffron" />
                  <span>Standard 5-Stage Restaurant Onboarding Protocol</span>
                </h4>
                <p className="text-xs font-dm text-charcoal/70">
                  Follow this standardized checklist when provisioning a new restaurant tenant on the platform.
                </p>
              </div>
              <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-dm font-bold flex items-center gap-1 border border-amber-300/60">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                <span>Go-Live Protocol v1.2</span>
              </span>
            </div>

            {/* Stepper Navigation */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1">
              {onboardingSteps.map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveOnboardingStep(s.step)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    activeOnboardingStep === s.step
                      ? 'bg-forest text-white border-forest shadow-xs'
                      : 'bg-white border-gold/30 text-charcoal/80 hover:bg-gold/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      activeOnboardingStep === s.step ? 'bg-saffron text-white' : 'bg-gold/20 text-forest-dark'
                    }`}>
                      {s.step}
                    </span>
                    <span className={`text-[10px] font-mono font-bold ${
                      activeOnboardingStep === s.step ? 'text-amber-200' : 'text-charcoal/60'
                    }`}>
                      {s.badge}
                    </span>
                  </div>
                  <div className="text-xs font-dm font-bold line-clamp-1">
                    {s.title.split('&')[0]}
                  </div>
                </button>
              ))}
            </div>

            {/* Active Step Detailed Content */}
            {(() => {
              const current = onboardingSteps.find(s => s.step === activeOnboardingStep) || onboardingSteps[0];
              return (
                <div className="p-6 bg-white rounded-2xl border border-gold/30 space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-gold/15 pb-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-saffron-dark uppercase">
                        STAGE {current.step} OF 5: {current.badge}
                      </span>
                      <h4 className="font-yatra text-xl text-forest-dark mt-0.5">
                        {current.title}
                      </h4>
                    </div>
                    <span className="px-3 py-1 bg-forest/10 text-forest-dark rounded-xl text-xs font-dm font-bold">
                      Estimated Time: 5-10 Mins
                    </span>
                  </div>

                  <p className="text-xs font-dm text-charcoal/80 leading-relaxed font-medium">
                    {current.summary}
                  </p>

                  <div className="space-y-2.5">
                    <div className="text-xs font-dm font-bold text-forest-dark uppercase tracking-wider">
                      Execution Directives:
                    </div>
                    <ul className="space-y-2 text-xs font-dm text-charcoal/90">
                      {current.details.map((detail, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 p-2.5 bg-parchment-light/60 rounded-xl border border-gold/20">
                          <span className="w-5 h-5 rounded-full bg-forest/10 text-forest-dark font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gold/15">
                    <button
                      type="button"
                      disabled={activeOnboardingStep === 1}
                      onClick={() => setActiveOnboardingStep(prev => Math.max(1, prev - 1))}
                      className="px-4 py-2 bg-parchment-light border border-gold/30 text-charcoal rounded-xl text-xs font-dm font-bold disabled:opacity-40 cursor-pointer"
                    >
                      ← Previous Stage
                    </button>

                    <button
                      type="button"
                      disabled={activeOnboardingStep === 5}
                      onClick={() => setActiveOnboardingStep(prev => Math.min(5, prev + 1))}
                      className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-xs"
                    >
                      <span>Next Stage</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })()}

          </div>
        </motion.div>
      )}

      {/* SECTION 2: REAL SCREEN & SVG STUDIO (LIVE PAGES, SCREENSHOTS & ACCURATE VECTORS) */}
      {activeCategory === 'svg-asset-library' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <RealPageVisualizer />
        </motion.div>
      )}

      {/* SECTION 3: ON/OFF FUNCTIONS EXPLAINER */}
      {activeCategory === 'on-off-switches' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Toggle 1: 86 Dish Out-of-Stock */}
            <div className="p-5 bg-amber-50/60 border border-amber-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-amber-200 text-amber-900">
                  <Utensils className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 text-[10px] font-mono font-bold">
                  LATENCY &lt; 25ms
                </span>
              </div>
              <h4 className="font-yatra text-base text-amber-950">
                1. 86 Out-of-Stock Dish Toggle
              </h4>
              <p className="text-xs font-dm text-amber-900/80 leading-relaxed">
                When a dish runs out in the kitchen during dinner service:
              </p>
              <ul className="text-xs font-dm text-amber-950 space-y-1.5 list-disc list-inside pl-1">
                <li><strong>ON:</strong> Dish is active, orderable, and appears in category listings.</li>
                <li><strong>OFF (86ed):</strong> Instantly grayed out across all guest QR phone screens with a "Sold Out / 86" badge. The "+ Add" button is locked.</li>
                <li><strong>How it works:</strong> Updates the boolean field <code className="bg-amber-100 px-1 py-0.5 rounded text-[11px] font-mono">isAvailable: false</code> and pushes an SSE/WebSocket broadcast.</li>
              </ul>
            </div>

            {/* Toggle 2: Tenant Active vs Suspended */}
            <div className="p-5 bg-rose-50/60 border border-rose-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-rose-200 text-rose-900">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded-md bg-rose-200 text-rose-900 text-[10px] font-mono font-bold">
                  SUPER ADMIN
                </span>
              </div>
              <h4 className="font-yatra text-base text-rose-950">
                2. Tenant Activation / Suspension
              </h4>
              <p className="text-xs font-dm text-rose-900/80 leading-relaxed">
                Controls whether a restaurant is legally operational on the platform:
              </p>
              <ul className="text-xs font-dm text-rose-950 space-y-1.5 list-disc list-inside pl-1">
                <li><strong>ACTIVE:</strong> Guests can scan table QRs and browse menus; restaurant staff can access their admin dashboard.</li>
                <li><strong>SUSPENDED:</strong> Guest QR scans immediately show the polite <code className="bg-rose-100 px-1 py-0.5 rounded text-[11px] font-mono">TenantNotFound (reason=suspended)</code> page. Staff login is blocked.</li>
              </ul>
            </div>

            {/* Toggle 3: Feature Allotments */}
            <div className="p-5 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2 rounded-xl bg-purple-200 text-purple-900">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="px-2 py-0.5 rounded-md bg-purple-200 text-purple-900 text-[10px] font-mono font-bold">
                  TIER ALLOTMENT
                </span>
              </div>
              <h4 className="font-yatra text-base text-purple-950">
                3. Feature Module Allotments
              </h4>
              <p className="text-xs font-dm text-purple-900/80 leading-relaxed">
                Enables or locks features based on the restaurant's subscription tier:
              </p>
              <ul className="text-xs font-dm text-purple-950 space-y-1.5 list-disc list-inside pl-1">
                <li><strong>Ayurvedic Harmonizer:</strong> Allows interactive dosha balancing.</li>
                <li><strong>Office Box Designer:</strong> Corporate meal thali builder.</li>
                <li><strong>Live KDS Queue:</strong> Real-time ticket dispatch screen.</li>
                <li><strong>If OFF:</strong> Module navigation tab is hidden from staff.</li>
              </ul>
            </div>

          </div>
        </motion.div>
      )}

      {/* SECTION 4: TIMING & SCHEDULES */}
      {activeCategory === 'timing-schedules' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="p-5 bg-parchment-light/80 border border-gold/30 rounded-2xl space-y-4">
            <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
              <Clock className="w-5 h-5 text-saffron" />
              <span>Operational Timings & Latency Benchmarks</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-dm">
              <div className="p-4 bg-white rounded-xl border border-gold/20 space-y-2">
                <div className="font-bold text-forest-dark flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>Digital Menu Edge Cache Refresh Timing</span>
                </div>
                <p className="text-charcoal/70">
                  Guest-facing menus are edge-cached via Cloudflare with a <strong>60-second TTL</strong> (Time To Live). When an admin modifies pricing or dish descriptions, the edge cache purges automatically in &lt; 2 seconds.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-gold/20 space-y-2">
                <div className="font-bold text-forest-dark flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-saffron" />
                  <span>Meal Window Scheduling (Breakfast / Lunch / Dinner)</span>
                </div>
                <p className="text-charcoal/70">
                  Categories can be tied to local restaurant operating hours (e.g. <em>Pratah Breakfast: 07:00 – 11:00</em>, <em>Madhyahna Thali: 11:30 – 15:30</em>). Items automatically switch visibility based on the browser's local timezone.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-gold/20 space-y-2">
                <div className="font-bold text-forest-dark flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-crimson" />
                  <span>Live KDS WhatsApp Notification Timing</span>
                </div>
                <p className="text-charcoal/70">
                  When a guest taps "Order via WhatsApp", the signed order ticket payload is generated in <strong>&lt; 50ms</strong> and dispatches directly to the restaurant's dedicated WhatsApp business line.
                </p>
              </div>

              <div className="p-4 bg-white rounded-xl border border-gold/20 space-y-2">
                <div className="font-bold text-forest-dark flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                  <span>Daily Sales & Analytics Aggregation</span>
                </div>
                <p className="text-charcoal/70">
                  Revenue, top-ordered dishes, and table turnover stats recalculate in real-time on every order state change (`completed` / `dispatched`), with automated midnight UTC rollups for historical trend lines.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 5: STORAGE ARCHITECTURE */}
      {activeCategory === 'storage-architecture' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="p-5 bg-parchment-light/80 border border-gold/30 rounded-2xl space-y-4">
            <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
              <Database className="w-5 h-5 text-saffron" />
              <span>Where Every Piece of Data is Stored</span>
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-dm text-left border-collapse">
                <thead>
                  <tr className="border-b border-gold/30 bg-gold/10 text-forest-dark">
                    <th className="p-3 font-bold">Data Entity</th>
                    <th className="p-3 font-bold">Primary Storage Location</th>
                    <th className="p-3 font-bold">Offline / Fallback Cache</th>
                    <th className="p-3 font-bold">Isolation Key</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/15 text-charcoal/80">
                  <tr>
                    <td className="p-3 font-bold text-forest-dark">Dish Catalog & Prices</td>
                    <td className="p-3 font-mono text-[11px]">Firestore / PostgreSQL (`menu_items`)</td>
                    <td className="p-3">Browser LocalStorage (`sattvic_dishes_v1`)</td>
                    <td className="p-3 font-mono text-[11px] text-saffron-dark">tenant_id</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-forest-dark">Active Orders & KDS Tickets</td>
                    <td className="p-3 font-mono text-[11px]">Real-time Database / Redis (`orders`)</td>
                    <td className="p-3">IndexedDB + SessionStorage</td>
                    <td className="p-3 font-mono text-[11px] text-saffron-dark">tenant_id + table_num</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-forest-dark">Table QR Code Vectors</td>
                    <td className="p-3 font-mono text-[11px]">Computed Client-side (SVG/PNG Blob)</td>
                    <td className="p-3">CDN Static Assets (/t/:table)</td>
                    <td className="p-3 font-mono text-[11px] text-saffron-dark">tenant_slug + table_id</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-forest-dark">Staff Roles & PIN Hashes</td>
                    <td className="p-3 font-mono text-[11px]">Cloud Database (`staff_roles`)</td>
                    <td className="p-3">Memory State (Session only)</td>
                    <td className="p-3 font-mono text-[11px] text-saffron-dark">tenant_id + role_id</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-forest-dark">Super Admin Audit Logs</td>
                    <td className="p-3 font-mono text-[11px]">Cloud Logging / BigQuery (`audit_logs`)</td>
                    <td className="p-3">Persistent Append-Only Log</td>
                    <td className="p-3 font-mono text-[11px] text-saffron-dark">platform_global</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION 6: CRITICAL CHECKPOINTS */}
      {activeCategory === 'critical-checkpoints' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="p-5 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Checkpoint 1: Zero-Leak Multi-Tenant Isolation</span>
              </div>
              <p className="text-xs font-dm text-rose-950/80 leading-relaxed">
                Never execute a database read or write without filtering by <code className="bg-rose-100 px-1 py-0.5 rounded font-mono">tenant_id</code>. Every API request must pass through tenant authorization middleware to guarantee that Restaurant A can never view or modify Restaurant B's sales or orders.
              </p>
            </div>

            <div className="p-5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Checkpoint 2: Offline Resilience in Dining Basements</span>
              </div>
              <p className="text-xs font-dm text-amber-950/80 leading-relaxed">
                Many dining rooms and rooftop terraces experience spotty cellular service. The platform includes a proactive <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">NetworkStatusBanner</code> and local cache engine so guests can view the menu with zero network drops.
              </p>
            </div>

            <div className="p-5 bg-amber-50/70 border border-gold/40 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-saffron-dark" />
                <span>Checkpoint 3: PIN Protection for Kitchen & Owner Panels</span>
              </div>
              <p className="text-xs font-dm text-amber-950/80 leading-relaxed">
                When kitchen tablets or floor devices are left on the counter, switching to the Master Owner panel or adjusting prices requires an owner-configured 4-digit staff passcode set inside <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">Staff &amp; RBAC Roster</code>.
              </p>
            </div>

            <div className="p-5 bg-parchment-light border border-gold/40 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-warm-900 font-bold text-sm">
                <Info className="w-4 h-4 text-saffron-dark" />
                <span>Checkpoint 4: Super Admin Verified Access</span>
              </div>
              <p className="text-xs font-dm text-warm-800/80 leading-relaxed">
                The Super Admin console requires verified Google OAuth allowlist authorization to switch between tenant workspaces, manage tenant lifecycles, or inspect platform health logs.
              </p>
            </div>

          </div>
        </motion.div>
      )}

    </div>
  );
};
