import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  GitBranch, 
  ArrowRight, 
  ArrowLeft, 
  ShieldCheck, 
  QrCode, 
  Users, 
  Database, 
  CheckCircle2, 
  Smartphone, 
  Server, 
  ExternalLink, 
  Lock, 
  Sparkles, 
  Play, 
  RotateCcw,
  Layers,
  ChefHat,
  BellRing,
  HelpCircle,
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface FlowchartStep {
  id: number;
  title: string;
  actor: string;
  badge: string;
  badgeColor: string;
  description: string;
  technicalDetails: string;
  isDecision?: boolean;
  branches?: { label: string; outcome: string; isPositive: boolean }[];
}

interface FlowchartDefinition {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  category: string;
  icon: React.ElementType;
  overview: string;
  steps: FlowchartStep[];
  keyTakeaway: string;
}

const FLOWCHARTS: FlowchartDefinition[] = [
  {
    id: 'owner-onboarding',
    number: 1,
    title: 'Restaurant Owner Onboarding & Verification Flow',
    subtitle: 'From visitor arrival to authenticated tenant creation with pending payment tracking',
    category: 'Owner Journey',
    icon: ShieldCheck,
    overview: 'Strict onboarding pipeline enforcing Firebase Authentication (Google / Gmail or Phone OTP) before any restaurant portal or digital menu can be configured.',
    keyTakeaway: 'Prevents fraudulent or unverified portals by capturing the authenticated Firebase Auth UID on Step 1, locking downstream configuration until identity is established.',
    steps: [
      {
        id: 1,
        title: 'Visitor Navigates to /register',
        actor: 'Restaurant Owner',
        badge: 'Client Web Entry',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'Owner initiates new restaurant signup from landing page or direct URL.',
        technicalDetails: 'Loads RegisterRestaurant.tsx. Wizard step begins at Step 1 (Owner Identity Verification).'
      },
      {
        id: 2,
        title: 'Step 1: Firebase Auth Verification',
        actor: 'Firebase Auth & Owner',
        badge: 'OAuth & Phone OTP',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
        description: 'Owner chooses Google Sign-In (Gmail popup) or enters 10-digit mobile number for 6-digit SMS OTP verification.',
        technicalDetails: 'Calls signInWithPopup(auth, googleProvider) or executes SMS OTP verification. Captures authentic user.uid, email, and phone.'
      },
      {
        id: 3,
        title: 'Verification Decision Gate',
        actor: 'Validation Engine',
        badge: 'Security Gate',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
        isDecision: true,
        branches: [
          { label: 'Verified (YES)', outcome: 'Unlocks Step 2: Brand Identity', isPositive: true },
          { label: 'Unverified (NO)', outcome: 'Hard-blocked: cannot proceed', isPositive: false }
        ],
        description: 'System verifies isOwnerVerified === true and ownerUid exists.',
        technicalDetails: 'If unverified, validateStep(1) halts execution and displays security notice. Steps 2 through 5 remain inaccessible.'
      },
      {
        id: 4,
        title: 'Steps 2-4: Brand, Operations & Layout',
        actor: 'Owner & Live Mockup',
        badge: 'Catalog Builder',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Owner defines restaurant name, slug, cuisine types, dining table count, floor sections, and WhatsApp ordering workflow.',
        technicalDetails: 'Interactive form syncs in real-time with Desktop Side Live Phone Preview. Preloads starter authentic menu pack.'
      },
      {
        id: 5,
        title: 'Step 5: Plan Selection & Pending Payment',
        actor: 'Financial Engine',
        badge: 'Billing Status',
        badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        description: 'Owner selects Starter, Pro, or Enterprise tier with monthly or annual billing. Clear notice that payment integration is upcoming.',
        technicalDetails: 'Calculates plan amount (e.g., ₹1,499/mo or ₹14,388/yr). Flags account with paymentStatus: "unpaid" and approvalStatus: "pending_review".'
      },
      {
        id: 6,
        title: 'Portal Generation & QR Standee Provisioning',
        actor: 'Firestore & System',
        badge: 'Cloud Sync Complete',
        badgeColor: 'bg-green-100 text-green-800 border-green-300',
        description: 'Tenant document saved to Firestore. Instant Table #01 QR code standee generated for download and printing.',
        technicalDetails: 'Generates canonical QR URL (e.g., /welcome?tenant=slug&table=01). Logs centralized SaaS audit event and moves to StepSuccess.'
      }
    ]
  },
  {
    id: 'customer-dining',
    number: 2,
    title: 'Customer QR Scan & Contactless Table Dining',
    subtitle: 'From camera QR scan at table #01 to real-time menu browsing and dispatch ordering',
    category: 'Diner Experience',
    icon: QrCode,
    overview: 'Zero-app-download customer journey where physical table QR codes instantly connect the diner to the live Firestore menu with table and floor persistence.',
    keyTakeaway: 'Dynamically fetches newly registered restaurants from Firestore even on a fresh smartphone camera scan where local cache has no previous record.',
    steps: [
      {
        id: 1,
        title: 'Customer Scans Table QR Standee',
        actor: 'Dining Customer',
        badge: 'Physical Camera Scan',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Customer sits at Table #01, points smartphone camera at acrylic QR standee.',
        technicalDetails: 'Standard camera app decodes embedded URL: https://[domain]/welcome?tenant=slug&table=01&floor=Main+Dining&source=qr_standee'
      },
      {
        id: 2,
        title: 'Dynamic URL & Session Resolution',
        actor: 'WelcomeLanding Page',
        badge: 'Context Hydration',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'Browser opens Welcome landing page. Reads URL parameters and establishes table session.',
        technicalDetails: 'WelcomeLanding.tsx extracts tenant, table, and floor. Invokes switchTenant(tenantParam) and saves active table in sessionStorage.'
      },
      {
        id: 3,
        title: 'Real-Time Firestore Tenant Hydration',
        actor: 'Firestore Service',
        badge: 'Cloud Sync Listener',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
        isDecision: true,
        branches: [
          { label: 'Active Tenant', outcome: 'Loads categories & dishes directly', isPositive: true },
          { label: 'Suspended Tenant', outcome: 'Displays "Portal Currently Suspended"', isPositive: false }
        ],
        description: 'If tenant is not yet in phone cache, fetchTenantByIdOrSlug fetches the document directly from Firestore in real-time.',
        technicalDetails: 'subscribeToDishes and subscribeToCategories bind to subcollections under /tenants/{tenantId}. Zero mock fallbacks.'
      },
      {
        id: 4,
        title: 'Menu Browsing & Dietary Filtering',
        actor: 'Customer Interface',
        badge: 'Interactive Menu',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'Customer explores hierarchical categories, views dish ingredients, and applies dietary filters (Vegan, Gluten-free, Sattvic).',
        technicalDetails: 'MenuContext filters dishes instantly. 86 (out-of-stock) items are automatically grayed out or hidden in real-time.'
      },
      {
        id: 5,
        title: 'Table Order Dispatch & Waiter Bell',
        actor: 'Kitchen & Service',
        badge: 'Live Operations',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Customer places order via WhatsApp dispatch or rings the digital waiter service bell directly to Table #01.',
        technicalDetails: 'Writes order ticket to /tenants/{tenantId}/orders. Plays haptic feedback and triggers audio chime in Kitchen KDS.'
      }
    ]
  },
  {
    id: 'superadmin-approval',
    number: 3,
    title: 'Super Admin Governance & Approval Pipeline',
    subtitle: 'Admin review, identity audit, approval/flagging, and tenant lifecycle oversight',
    category: 'Admin Control',
    icon: Users,
    overview: 'Super Admin surveillance pipeline monitoring all newly registered restaurant accounts, checking verified Google/Phone credentials, and issuing approvals or flags.',
    keyTakeaway: 'Ensures quality control and spam prevention across the multi-tenant SaaS platform before restaurants receive official platform backing.',
    steps: [
      {
        id: 1,
        title: 'New Signup Enters Verification Queue',
        actor: 'Platform Engine',
        badge: 'Queue Ingestion',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        description: 'Newly registered tenant account is flagged as approvalStatus: "pending_review".',
        technicalDetails: 'Appears in Super Admin "Signups & Approvals" tab with notification indicator. All credentials stored in tenant state.'
      },
      {
        id: 2,
        title: 'Admin Inspects Owner Verification & UID',
        actor: 'Super Admin',
        badge: 'Identity Audit',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'Admin audits owner name, Google/Gmail or Phone OTP verification badge, Firebase Auth UID, FSSAI, GSTIN, and selected plan.',
        technicalDetails: 'TenantDossierModal displays complete account dossier with financial breakdown, plan cost, and dining layout.'
      },
      {
        id: 3,
        title: 'Admin Governance Decision Gate',
        actor: 'Super Admin',
        badge: 'Manual Gate',
        badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
        isDecision: true,
        branches: [
          { label: 'Approve Portal', outcome: 'Sets approvalStatus: "approved", status: "active"', isPositive: true },
          { label: 'Flag for Review', outcome: 'Sets approvalStatus: "flagged", suspends menu', isPositive: false }
        ],
        description: 'Admin either issues one-click approval or flags the account with a specific reason.',
        technicalDetails: 'Calls approveTenantSignup(id) or flagTenantSignup(id, reason). Updates Firestore and generates audit log entry.'
      },
      {
        id: 4,
        title: 'Approved: Public Menu Live & Verified',
        actor: 'Approved Restaurant',
        badge: 'Operational State',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Restaurant is marked as verified. Public QR menus remain active. Admin can comp access, extend trial, or record offline payments.',
        technicalDetails: 'TenantSubscriptionAdjustModal allows Super Admin to mark payment received offline or grant VIP comp status.'
      },
      {
        id: 5,
        title: 'Flagged: Account Suspended with Audit Trail',
        actor: 'Flagged Account',
        badge: 'Suspension State',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
        description: 'If flagged, digital menu is immediately taken offline with clean suspension banner explaining review requirements.',
        technicalDetails: 'Admin can reset review status once owner submits verified documentation or contacts support.'
      }
    ]
  },
  {
    id: 'firestore-architecture',
    number: 4,
    title: 'Multi-Tenant Data Isolation & Firestore Sync',
    subtitle: 'Hierarchical document data modeling, real-time snapshot listeners, and strict tenant boundaries',
    category: 'Cloud Architecture',
    icon: Database,
    overview: 'Architectural overview of how multi-tenant isolation is maintained in Google Cloud Firestore without cross-tenant data leaks or unauthorized mutations.',
    keyTakeaway: 'Each tenant owns a top-level document with isolated subcollections for dishes, categories, and orders, guarded by Firestore Security Rules.',
    steps: [
      {
        id: 1,
        title: 'Top-Level Tenant Document',
        actor: 'Firestore Root',
        badge: '/tenants/{tenantId}',
        badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
        description: 'Root document holds brand metadata, owner UID, verification status, plan tier, dining floors, and feature entitlements.',
        technicalDetails: 'Document ID matches tenant slug (e.g., /tenants/<restaurant-slug>). Public read allowed for diners; writes restricted to owner or Super Admin.'
      },
      {
        id: 2,
        title: 'Scoped Subcollections',
        actor: 'Firestore Subtrees',
        badge: 'Hierarchical Data',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        description: 'Menu categories, dishes, and orders reside strictly in tenant subcollections: /tenants/{tenantId}/dishes/{dishId}',
        technicalDetails: 'Prevents query cross-contamination. Any query for categories only inspects that specific restaurant\'s collection path.'
      },
      {
        id: 3,
        title: 'Real-Time Snapshot Listeners',
        actor: 'Client React Context',
        badge: 'onSnapshot() Active',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Active diner phones and kitchen displays open WebSocket listeners to that specific tenant\'s collections.',
        technicalDetails: 'subscribeToDishes(activeTenantId) triggers onDishesUpdated callback whenever an item price or stock changes.'
      },
      {
        id: 4,
        title: 'Instant 86 (Out-of-Stock) Sync',
        actor: 'Kitchen Staff / Owner',
        badge: 'Live State Propagation',
        badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'When kitchen marks an item unavailable, setDoc(merge: true) updates the dish document.',
        technicalDetails: 'All customer phones at dining tables update in <100ms without page refresh. Hides or grays out item instantly.'
      },
      {
        id: 5,
        title: 'Security Rules Enforce Boundaries',
        actor: 'Cloud Security Rules',
        badge: 'firestore.rules',
        badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
        description: 'Security rules inspect request.auth.uid against resource.data.ownerUid to prevent unauthorized mutations.',
        technicalDetails: 'Super Admins pass role check (user.role == "super-admin"); unauthenticated diners are granted read-only access.'
      }
    ]
  }
];

export const PlatformFlowchartsView: React.FC = () => {
  const [currentFlowchartIndex, setCurrentFlowchartIndex] = useState<number>(0);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const currentFlowchart = FLOWCHARTS[currentFlowchartIndex];
  const IconComponent = currentFlowchart.icon;

  const handleNextFlowchart = () => {
    setCurrentFlowchartIndex(prev => (prev + 1) % FLOWCHARTS.length);
    setActiveStepIndex(0);
    setIsSimulating(false);
  };

  const handlePrevFlowchart = () => {
    setCurrentFlowchartIndex(prev => (prev - 1 + FLOWCHARTS.length) % FLOWCHARTS.length);
    setActiveStepIndex(0);
    setIsSimulating(false);
  };

  const handleSelectFlowchart = (idx: number) => {
    setCurrentFlowchartIndex(idx);
    setActiveStepIndex(0);
    setIsSimulating(false);
  };

  const handleStepClick = (stepIdx: number) => {
    setActiveStepIndex(stepIdx);
    setIsSimulating(false);
  };

  const handleSimulateNext = () => {
    setActiveStepIndex(prev => Math.min(prev + 1, currentFlowchart.steps.length - 1));
  };

  const handleResetSimulation = () => {
    setActiveStepIndex(0);
  };

  const activeStep = currentFlowchart.steps[activeStepIndex];

  return (
    <div className="space-y-6">
      {/* Top Header Card with Quick Navigation */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl border border-indigo-500/30 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 border border-indigo-400/40 rounded-full text-indigo-300 text-xs font-dm font-bold mb-2">
              <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
              <span>Interactive Platform Workflows · Step-by-Step Architecture</span>
            </div>
            <h2 className="font-yatra text-2xl text-white">
              Website & SaaS Platform Workflows (Flowchart {currentFlowchart.number} of {FLOWCHARTS.length})
            </h2>
            <p className="font-dm text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Explore how each core module operates under the hood. Navigate one by one through the restaurant registration flow, customer QR code dining journey, admin approval pipeline, and multi-tenant cloud sync.
            </p>
          </div>

          {/* Previous / Next Flowchart Switchers */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevFlowchart}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous Flowchart</span>
            </button>

            <button
              type="button"
              onClick={handleNextFlowchart}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer hover:scale-[1.02]"
            >
              <span>Next Flowchart</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Flowcharts Tab Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-6">
          {FLOWCHARTS.map((flow, idx) => {
            const FlowIcon = flow.icon;
            const isSelected = idx === currentFlowchartIndex;

            return (
              <button
                key={flow.id}
                type="button"
                onClick={() => handleSelectFlowchart(idx)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600/30 border-indigo-400 shadow-md ring-2 ring-indigo-400/40'
                    : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-dm font-bold uppercase tracking-wider ${
                    isSelected ? 'text-indigo-300' : 'text-slate-400'
                  }`}>
                    Flowchart #{flow.number}
                  </span>
                  <FlowIcon className={`w-4 h-4 ${isSelected ? 'text-indigo-300' : 'text-slate-400'}`} />
                </div>
                <h4 className="font-yatra text-xs text-white line-clamp-1">{flow.title}</h4>
                <p className="text-[10px] text-slate-400 font-dm line-clamp-1 mt-0.5">{flow.category}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Flowchart Focus Showcase */}
      <div className="bg-white rounded-3xl border border-gold/40 p-6 sm:p-8 shadow-sm space-y-6">
        {/* Flowchart Title & Category Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-forest/10 border border-gold/30 flex items-center justify-center text-forest-dark shrink-0">
              <IconComponent className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-forest/10 text-forest text-[10px] font-dm font-bold rounded-full border border-forest/20 uppercase tracking-wider">
                  {currentFlowchart.category}
                </span>
                <span className="text-xs text-charcoal/50 font-dm font-mono">
                  {currentFlowchart.steps.length} Sequenced Architecture Steps
                </span>
              </div>
              <h3 className="font-yatra text-xl text-forest-dark mt-0.5">
                {currentFlowchart.title}
              </h3>
              <p className="font-dm text-xs text-charcoal/70 mt-0.5 max-w-2xl">
                {currentFlowchart.subtitle}
              </p>
            </div>
          </div>

          {/* Interactive Simulation Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetSimulation}
              className="p-2 border border-gold/30 rounded-xl text-charcoal/60 hover:text-charcoal hover:bg-parchment-light transition-colors"
              title="Reset simulation to step 1"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleSimulateNext}
              disabled={activeStepIndex >= currentFlowchart.steps.length - 1}
              className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-40"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Step-Through Next Step ({activeStepIndex + 1}/{currentFlowchart.steps.length})</span>
            </button>
          </div>
        </div>

        {/* Overview Box */}
        <div className="p-4 bg-parchment-light/70 rounded-2xl border border-gold/30 text-xs font-dm text-charcoal leading-relaxed flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
          <div>
            <strong>Architecture Overview: </strong>
            {currentFlowchart.overview}
          </div>
        </div>

        {/* Visual Horizontal/Vertical Node Flowchart */}
        <div className="space-y-4">
          <div className="text-[11px] font-dm font-bold text-charcoal/60 uppercase tracking-wider flex items-center justify-between">
            <span>Visual Flowchart Diagram (Click any node to inspect)</span>
            <span>Step {activeStepIndex + 1} of {currentFlowchart.steps.length} Highlighted</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentFlowchart.steps.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              const isPast = idx < activeStepIndex;

              return (
                <div
                  key={step.id}
                  onClick={() => handleStepClick(idx)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                    isActive
                      ? 'border-forest bg-forest/5 ring-4 ring-forest/20 shadow-md scale-[1.02]'
                      : isPast
                      ? 'border-emerald-200 bg-emerald-50/20 hover:border-emerald-300'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  {/* Step Sequence Badge */}
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                      isActive
                        ? 'bg-forest text-white'
                        : isPast
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 border border-slate-300'
                    }`}>
                      {isPast ? '✓' : step.id}
                    </span>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-dm font-bold border ${step.badgeColor}`}>
                      {step.badge}
                    </span>
                  </div>

                  <h4 className="font-yatra text-sm text-charcoal">
                    {step.title}
                  </h4>

                  <span className="text-[10px] text-charcoal/50 font-dm block mt-0.5 font-bold">
                    Actor: {step.actor}
                  </span>

                  <p className="text-xs text-charcoal/70 font-dm mt-2 leading-relaxed">
                    {step.description}
                  </p>

                  {/* Decision diamond branches */}
                  {step.isDecision && step.branches && (
                    <div className="mt-3 pt-2 border-t border-slate-100 space-y-1">
                      {step.branches.map((b, bIdx) => (
                        <div key={bIdx} className="flex items-center justify-between text-[10px] font-dm">
                          <span className={b.isPositive ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                            [{b.label}]
                          </span>
                          <span className="text-charcoal/60 truncate max-w-[140px]">{b.outcome}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Active node glow */}
                  {isActive && (
                    <div className="mt-3 pt-2 border-t border-forest/20 flex items-center gap-1.5 text-forest text-[11px] font-bold">
                      <span className="w-2 h-2 rounded-full bg-forest animate-ping"></span>
                      <span>Currently Inspected Stage</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Deep Stage Inspector Box */}
        <div className="p-5 bg-slate-900 rounded-3xl border border-slate-800 text-white space-y-3 shadow-md">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[10px] font-mono rounded font-bold">
                STAGE {activeStep.id} OF {currentFlowchart.steps.length}
              </span>
              <h4 className="font-yatra text-sm text-white">
                Technical Execution: {activeStep.title}
              </h4>
            </div>

            <span className="text-[11px] font-dm text-slate-400">
              Responsible Component: <strong className="text-slate-200">{activeStep.actor}</strong>
            </span>
          </div>

          <p className="text-xs font-dm text-slate-300 leading-relaxed">
            {activeStep.description}
          </p>

          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 font-mono text-xs text-emerald-400">
            <span className="text-slate-500 block text-[10px] uppercase font-bold mb-0.5">// Internal Logic & Data Boundary:</span>
            {activeStep.technicalDetails}
          </div>
        </div>

        {/* Key Takeaway & Security Guarantee */}
        <div className="p-4 bg-emerald-50/70 border border-emerald-300 rounded-2xl flex items-start gap-3 text-xs font-dm text-emerald-950">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <strong>Architecture Guarantee: </strong>
            {currentFlowchart.keyTakeaway}
          </div>
        </div>
      </div>
    </div>
  );
};
