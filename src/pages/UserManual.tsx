import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Utensils, 
  ChefHat, 
  QrCode, 
  ShieldCheck, 
  Users, 
  Sliders, 
  CheckCircle2, 
  ExternalLink, 
  Layers, 
  TrendingUp, 
  Palette, 
  Package, 
  AlertCircle, 
  Key, 
  Eye, 
  Clock, 
  Building2, 
  ArrowRight,
  Sparkles,
  Zap,
  Info,
  PhoneCall,
  Search,
  Check,
  Smartphone,
  Flame,
  Tag,
  DollarSign,
  Plus,
  RefreshCw,
  Image as ImageIcon
} from 'lucide-react';
import { JaliTexture } from '../components/JaliTexture';
import { useMenu } from '../context/MenuContext';
import { Link } from 'react-router-dom';

export const UserManual: React.FC = () => {
  const { restaurantName, activeTenant } = useMenu();
  const [activeSection, setActiveSection] = useState<'overview' | 'menu_update_workflow' | 'owner' | 'kitchen' | 'superadmin' | 'qr' | 'roles' | '86stockout'>('menu_update_workflow');
  const [activeWorkflowStep, setActiveWorkflowStep] = useState<number>(1);

  const manualSections = [
    { id: 'menu_update_workflow', title: '🖼️ Visual Workflow: Update Daily Menu', icon: <Utensils className="w-4 h-4 text-saffron" /> },
    { id: 'overview', title: 'Platform Overview & Architecture', icon: <Building2 className="w-4 h-4" /> },
    { id: 'superadmin', title: 'Developer & Super Admin Hub', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'owner', title: '👑 Restaurant Owner Panel', icon: <Utensils className="w-4 h-4" /> },
    { id: 'kitchen', title: '👨‍🍳 Kitchen Operations Panel', icon: <ChefHat className="w-4 h-4" /> },
    { id: '86stockout', title: '⚡ Real-Time 86 (Stockout) Flow', icon: <Zap className="w-4 h-4" /> },
    { id: 'qr', title: '🖨️ Table QR Standee Setup', icon: <QrCode className="w-4 h-4" /> },
    { id: 'roles', title: '🔑 Custom Staff Roles & PINs', icon: <Key className="w-4 h-4" /> },
  ];

  const workflowSteps = [
    {
      step: 1,
      title: '1. Select Category & Open Dish Editor',
      subtitle: 'Locate the dish in the hierarchical menu catalog or click "+ Add New Dish"',
      description: 'Navigate to Admin > Menu Catalog. Use category filter tabs (e.g. Royal Thalis, Starters) to quickly find the dish or click "+ Add Dish to Category".',
      badge: 'Admin Catalog',
      mockUI: {
        header: 'Admin Panel > Menu Catalog > Royal Braj Thalis',
        actionLabel: 'Edit Item: Maharaja Shahi Thali',
        highlight: 'Categories: [All] [Braj Thalis] [Starters] [Sweets]'
      }
    },
    {
      step: 2,
      title: '2. Adjust Price, Portions & Spice Levels',
      subtitle: 'Configure daily rates, half/full portions, and spicy/mild indicators',
      description: 'Input today’s price (e.g., ₹380), optional calorie count (620 kcal), prep time (15 mins), and spice level (Mild, Medium, Royal Spicy).',
      badge: 'Pricing & Nutrition',
      mockUI: {
        header: 'Price: ₹380  |  Prep: 15 mins  |  Spice: 🌶️ Medium',
        actionLabel: 'Portion: Full Thali (Serves 1-2)',
        highlight: 'Calories: 620 kcal • Pure Desi Ghee preparation'
      }
    },
    {
      step: 3,
      title: '3. Set Dietary Tags (Jain, Pure Veg, Vegan)',
      subtitle: 'Ensure FSSAI compliance and religious dietary transparency',
      description: 'Toggle standard dietary badges: 🟢 Pure Veg, 🌿 Jain (No Onion / No Garlic), 🌱 Vegan, or 🌾 Gluten-Free. Guests can filter with 1 click.',
      badge: 'Dietary Compliance',
      mockUI: {
        header: 'Dietary Filters: [✓ Pure Veg] [✓ Jain Friendly] [✓ No Onion/Garlic]',
        actionLabel: 'Active Badges: 🟢 Pure Veg  |  🌿 Jain Friendly',
        highlight: 'Ayurvedic Dosha: Pitta-Pacifying Sattvic'
      }
    },
    {
      step: 4,
      title: '4. Instant 86 (Stockout) Availability Switch',
      subtitle: 'Mark sold-out dishes in 1 click without deleting dish data',
      description: 'When the kitchen runs out of a thali or dessert, toggle the green "In Stock" pill to "86 / Sold Out". Guest menus immediately lock ordering.',
      badge: 'Live Stock Control',
      mockUI: {
        header: 'Availability Status: [🟢 In Stock] ⇄ [🔴 86 / Sold Out]',
        actionLabel: 'Current Status: 🟢 Available for Table Ordering',
        highlight: 'Zero latency: Propagates instantly across all active table QR sessions'
      }
    },
    {
      step: 5,
      title: '5. Instant QR Menu Mobile Sync',
      subtitle: 'Changes are live immediately on guest mobile screens',
      description: 'When guests scan the table QR standee, they see the updated pricing, dietary badges, and fresh items without app downloads or page reloads.',
      badge: 'Guest Mobile View',
      mockUI: {
        header: 'Guest Phone: Table 04 • Maharaja Shahi Thali — ₹380',
        actionLabel: '🟢 In Stock  |  🌿 Jain  |  ⭐ 4.9 (120+ reviews)',
        highlight: 'Ready for 1-click WhatsApp or Counter Dispatch'
      }
    }
  ];

  return (
    <div className="relative min-h-screen bg-parchment py-10 px-4 sm:px-6 lg:px-8">
      <JaliTexture variant="jali" opacity={0.15} />

      <div className="relative z-10 max-w-7xl mx-auto space-y-8">
        
        {/* Header Title */}
        <div className="bg-white/90 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-forest/10 border border-forest/20 text-forest-dark rounded-full text-xs font-dm font-bold">
              <BookOpen className="w-3.5 h-3.5 text-forest" />
              <span>Official Platform Documentation & Operational Manual</span>
            </div>
            <h1 className="font-yatra text-3xl sm:text-4xl text-forest-dark">
              Restaurant Admin & Super Admin User Manual
            </h1>
            <p className="font-dm text-xs sm:text-sm text-charcoal/70 max-w-2xl">
              Complete visual diagrams, operational workflows, and step-by-step guides for Super Admins, Restaurant Owners, and Kitchen Staff.
            </p>
          </div>

          <Link
            to="/admin"
            className="px-5 py-3 bg-saffron hover:bg-saffron-dark text-white rounded-2xl font-dm text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 self-start md:self-auto cursor-pointer"
          >
            <span>Open Admin Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Two-Column Grid: Sidebar Nav + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Navigation Sidebar */}
          <div className="lg:col-span-1 space-y-2">
            <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-gold/30 shadow-2xs space-y-1.5 sticky top-6">
              <div className="text-[11px] font-dm font-bold text-charcoal/50 uppercase px-3 py-1">
                Documentation Modules
              </div>
              {manualSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id as any)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2.5 cursor-pointer ${
                    activeSection === sec.id
                      ? 'bg-forest text-white shadow-xs'
                      : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                  }`}
                >
                  {sec.icon}
                  <span>{sec.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Manual Content */}
          <div className="lg:col-span-3">
            <div className="bg-white/95 backdrop-blur-md p-6 sm:p-10 rounded-3xl border border-gold/30 shadow-sm space-y-8">
              
              {/* SECTION: VISUAL WORKFLOW GALLERY (HOW TO UPDATE DAILY MENU) */}
              {activeSection === 'menu_update_workflow' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-saffron text-white rounded-md text-[10px] font-dm font-bold uppercase tracking-wider shadow-2xs">
                      Visual Workflow Gallery
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      Visual Guide: How to Update Daily Menu Items & Availability
                    </h2>
                    <p className="text-xs sm:text-sm font-dm text-charcoal/70 mt-1">
                      Step-by-step visual diagram illustrating how restaurant owners and staff modify dishes, adjust daily rates, apply dietary tags, and trigger real-time 86 stockouts.
                    </p>
                  </div>

                  {/* Step Selector Horizontal Gallery */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {workflowSteps.map((s) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => setActiveWorkflowStep(s.step)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          activeWorkflowStep === s.step
                            ? 'bg-saffron text-white border-saffron shadow-xs ring-2 ring-saffron/30'
                            : 'bg-white hover:bg-parchment-light border-gold/30 text-charcoal/70'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-1">
                          <span className={`text-[10px] font-dm font-bold uppercase ${activeWorkflowStep === s.step ? 'text-white/80' : 'text-saffron'}`}>
                            Step 0{s.step}
                          </span>
                          {activeWorkflowStep === s.step && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <span className="text-xs font-dm font-bold line-clamp-2">
                          {s.title.split('. ')[1]}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Active Step Deep Breakdown with Visual UI Diagram Card */}
                  {(() => {
                    const stepData = workflowSteps[activeWorkflowStep - 1];
                    return (
                      <div className="bg-parchment-light/70 border border-gold/40 rounded-3xl p-6 sm:p-8 space-y-6">
                        
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/30 pb-4">
                          <div>
                            <span className="px-2.5 py-0.5 bg-forest text-white rounded-md text-[10px] font-dm font-bold uppercase">
                              {stepData.badge}
                            </span>
                            <h3 className="font-yatra text-xl sm:text-2xl text-forest-dark mt-1">
                              {stepData.title}
                            </h3>
                            <p className="text-xs font-dm text-charcoal/70">
                              {stepData.subtitle}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              disabled={activeWorkflowStep === 1}
                              onClick={() => setActiveWorkflowStep(prev => prev - 1)}
                              className="px-3 py-1.5 bg-white border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal/70 disabled:opacity-40 cursor-pointer"
                            >
                              Previous Step
                            </button>
                            <button
                              disabled={activeWorkflowStep === workflowSteps.length}
                              onClick={() => setActiveWorkflowStep(prev => prev + 1)}
                              className="px-3 py-1.5 bg-saffron text-white rounded-xl text-xs font-dm font-bold disabled:opacity-40 cursor-pointer"
                            >
                              Next Step
                            </button>
                          </div>
                        </div>

                        {/* Detailed Description */}
                        <p className="text-xs sm:text-sm font-dm text-charcoal/80 leading-relaxed">
                          {stepData.description}
                        </p>

                        {/* Visual Mock UI / Diagram Screenshot Component - Musical Acoustic Palette */}
                        <div className="bg-[#1A120B] text-amber-100/90 rounded-2xl p-5 border border-amber-900/60 shadow-xl space-y-4">
                          <div className="flex items-center justify-between border-b border-amber-900/40 pb-3">
                            <div className="flex items-center gap-2">
                              <div className="flex gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-600/80"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80"></div>
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
                              </div>
                              <span className="text-[11px] font-mono text-amber-200/70 pl-2">
                                {stepData.mockUI.header}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-950/90 text-amber-300 border border-amber-800/50 rounded-sm flex items-center gap-1">
                              <span>🎵 LIVE PREVIEW</span>
                            </span>
                          </div>

                          <div className="p-4 bg-[#140D07] border border-amber-900/40 rounded-xl space-y-2.5 font-dm">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                {stepData.mockUI.actionLabel}
                              </span>
                              <span className="text-[10px] text-emerald-400 font-mono">
                                Status: Synced
                              </span>
                            </div>
                            <div className="p-3 bg-[#24170E] border border-amber-800/40 rounded-lg text-xs text-amber-100">
                              {stepData.mockUI.highlight}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-dm text-amber-300/60 pt-1">
                            <span>⚡ Changes take effect in &lt; 300 milliseconds.</span>
                            <span>Harmonious zero-latency live sync.</span>
                          </div>
                        </div>

                      </div>
                    );
                  })()}

                  {/* End-to-End Lifecycle Flowcard */}
                  <div className="bg-white border border-gold/30 rounded-3xl p-6 space-y-4 shadow-2xs">
                    <h3 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-saffron" />
                      <span>Full Daily Menu Lifecycle at a Glance</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-dm">
                      <div className="p-4 bg-parchment-light border border-gold/20 rounded-2xl space-y-1.5">
                        <div className="font-bold text-forest-dark flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-saffron text-white text-[10px] flex items-center justify-center font-mono">1</span>
                          <span>Morning Prep</span>
                        </div>
                        <p className="text-charcoal/70">
                          Review today's fresh thali specials, verify prices, and set available portions in the Menu Catalog.
                        </p>
                      </div>

                      <div className="p-4 bg-parchment-light border border-gold/20 rounded-2xl space-y-1.5">
                        <div className="font-bold text-forest-dark flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-saffron text-white text-[10px] flex items-center justify-center font-mono">2</span>
                          <span>Rush Hour 86 Toggle</span>
                        </div>
                        <p className="text-charcoal/70">
                          If a dessert or special curries run out during lunch service, toggle 86 Stockout with one tap.
                        </p>
                      </div>

                      <div className="p-4 bg-parchment-light border border-gold/20 rounded-2xl space-y-1.5">
                        <div className="font-bold text-forest-dark flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-saffron text-white text-[10px] flex items-center justify-center font-mono">3</span>
                          <span>Night Reset</span>
                        </div>
                        <p className="text-charcoal/70">
                          Reset stock status or prepare tomorrow's festival menu preset with instant database replication.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 1: OVERVIEW */}
              {activeSection === 'overview' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-forest/10 text-forest-dark rounded-md text-[10px] font-dm font-bold uppercase">
                      Architecture
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      Platform Overview & Architecture
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    The platform is a <strong>Multi-Tenant Digital QR Menu SaaS</strong> engineered for restaurants. It separates high-speed guest QR browsing from deep back-office restaurant management and developer governance.
                  </p>

                  {/* Visual Diagram Mockup */}
                  <div className="bg-parchment-light border border-gold/40 rounded-2xl p-5 space-y-4">
                    <h3 className="font-yatra text-base text-forest-dark">SaaS Role Hierarchy at a Glance</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-dm">
                      <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                          <ShieldCheck className="w-4 h-4" />
                          <span>1. Developer / Super Admin</span>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          Onboard restaurants, suspend bad tenants, monitor server latency, and define global role permissions.
                        </p>
                      </div>

                      <div className="p-3 bg-amber-50 text-amber-950 border border-amber-200 rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                          <Utensils className="w-4 h-4" />
                          <span>2. Restaurant Owner</span>
                        </div>
                        <p className="text-[11px] text-amber-900/80">
                          Control menu items, categories, pricing, table QR printouts, branding, and allocate staff PINs.
                        </p>
                      </div>

                      <div className="p-3 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                          <ChefHat className="w-4 h-4" />
                          <span>3. Kitchen Staff</span>
                        </div>
                        <p className="text-[11px] text-emerald-900/80">
                          High-speed queue for live WhatsApp orders and table dispatch without seeing financials.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 2: DEVELOPER & SUPER ADMIN HUB */}
              {activeSection === 'superadmin' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-slate-900 text-amber-300 rounded-md text-[10px] font-dm font-bold uppercase">
                      Developer Control
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      Developer & Super Admin Hub
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    As the platform developer and super admin, you can manage all restaurants and global configurations <strong>directly from the UI without modifying source code</strong>:
                  </p>

                  <div className="space-y-4 font-dm text-xs sm:text-sm">
                    <div className="p-4 bg-parchment-light border border-gold/30 rounded-2xl space-y-2">
                      <h4 className="font-bold text-forest-dark flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-saffron" />
                        <span>How to Onboard a New Restaurant in 30 Seconds:</span>
                      </h4>
                      <ol className="list-decimal list-inside space-y-1.5 pl-1 text-charcoal/80">
                        <li>Open <strong>Admin</strong> from the navigation bar.</li>
                        <li>Click the <strong>Super Admin</strong> mode switch button in the top right.</li>
                        <li>Click the <strong>"+ Register New Restaurant"</strong> button.</li>
                        <li>Enter Restaurant Name, Slug (e.g. <code>vrindavan-rasoi</code>), Table Count, Phone, and select a starter menu preset (*Sattvic Heritage*, *Royal Thali*, or *Bikaneri Chaat*).</li>
                        <li>Click <strong>Provision Restaurant Tenant</strong>. The new restaurant is instantly live and accessible via its custom URL.</li>
                      </ol>
                    </div>

                    <div className="p-4 bg-parchment-light border border-gold/30 rounded-2xl space-y-2">
                      <h4 className="font-bold text-forest-dark flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Other No-Code Super Admin Capabilities:</span>
                      </h4>
                      <ul className="list-disc list-inside space-y-1 pl-1 text-charcoal/80">
                        <li><strong>Suspend / Reactivate Tenants:</strong> Immediately locks suspended restaurants with an out-of-service screen.</li>
                        <li><strong>Live Capacity & Metric Gauges:</strong> View real-time active menus, table count loads, and system audit logs.</li>
                        <li><strong>Global Role Permissions:</strong> Update allowed features for owner, kitchen, or custom staff roles across all tenants.</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 3: RESTAURANT OWNER PANEL */}
              {activeSection === 'owner' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-md text-[10px] font-dm font-bold uppercase">
                      Store Manager
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      👑 Restaurant Owner Panel
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    The Restaurant Owner panel is the primary master control center for daily restaurant operations:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-dm text-xs">
                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-1.5 shadow-2xs">
                      <h4 className="font-bold text-forest-dark flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-saffron" />
                        <span>Menu Catalog Builder</span>
                      </h4>
                      <p className="text-charcoal/70">
                        Add categories (e.g. <em>Braj Thali, Starters, Beverages</em>), define subcategories, set pricing, upload dish photos, and apply dietary tags (Jain, Pure Veg, Vegan).
                      </p>
                    </div>

                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-1.5 shadow-2xs">
                      <h4 className="font-bold text-forest-dark flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-saffron" />
                        <span>Branding & Storefront Identity</span>
                      </h4>
                      <p className="text-charcoal/70">
                        Upload custom logo, modify hero slogans, configure WhatsApp order dispatch numbers, and select from authentic Rajasthani Jali textures.
                      </p>
                    </div>

                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-1.5 shadow-2xs">
                      <h4 className="font-bold text-forest-dark flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-saffron" />
                        <span>Table QR Standee Generator</span>
                      </h4>
                      <p className="text-charcoal/70">
                        Generate high-resolution 1200px print-ready QR standees for each table number with instant browser print and PNG download.
                      </p>
                    </div>

                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-1.5 shadow-2xs">
                      <h4 className="font-bold text-forest-dark flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-saffron" />
                        <span>Staff Role Delegation</span>
                      </h4>
                      <p className="text-charcoal/70">
                        Create custom staff logins for floor captains, bar leads, or marketing specialists with optional 4-digit PIN security.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 4: KITCHEN OPERATIONS */}
              {activeSection === 'kitchen' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-dm font-bold uppercase">
                      Kitchen & Counter Staff
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      👨‍🍳 Kitchen Operations Panel
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    Designed for kitchen chefs, expediters, and floor runners on kitchen display tablets:
                  </p>

                  <div className="space-y-3 font-dm text-xs sm:text-sm">
                    <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                      <h4 className="font-bold text-emerald-900 flex items-center gap-2">
                        <ChefHat className="w-4 h-4 text-emerald-700" />
                        <span>Live WhatsApp & Table Order Pipeline:</span>
                      </h4>
                      <p className="text-emerald-950/80">
                        Orders progress through 4 clear, color-coded stages:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-bold text-center">
                        <div className="p-2 bg-amber-100 text-amber-900 border border-amber-200 rounded-lg">1. Received 📥</div>
                        <div className="p-2 bg-blue-100 text-blue-900 border border-blue-200 rounded-lg">2. Preparing 🔥</div>
                        <div className="p-2 bg-orange-100 text-orange-950 border border-orange-200 rounded-lg">3. Dispatched 🏃</div>
                        <div className="p-2 bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-lg">4. Delivered ✅</div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 5: REAL-TIME 86 (STOCKOUT) */}
              {activeSection === '86stockout' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 rounded-md text-[10px] font-dm font-bold uppercase">
                      Live Stock Management
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      ⚡ Real-Time 86 (Stockout) Flow
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    When a kitchen runs out of an ingredient or dish, staff can 86 (mark unavailable) the item in one click:
                  </p>

                  <div className="p-4 bg-parchment-light border border-gold/30 rounded-2xl space-y-3 font-dm text-xs sm:text-sm">
                    <h4 className="font-bold text-forest-dark flex items-center gap-2">
                      <Zap className="w-4 h-4 text-saffron" />
                      <span>How to 86 an Item:</span>
                    </h4>
                    <ol className="list-decimal list-inside space-y-1.5 pl-1 text-charcoal/80">
                      <li>Go to <strong>Admin ➜ Menu Catalog</strong>.</li>
                      <li>Locate the dish in the menu list.</li>
                      <li>Toggle the <strong>Availability Switch</strong> from green (*In Stock*) to red (*86 / Sold Out*).</li>
                      <li>The guest QR menu immediately shows a <strong>"Currently Unavailable"</strong> badge and disables ordering for that item.</li>
                    </ol>
                  </div>
                </motion.div>
              )}

              {/* SECTION 6: TABLE QR STANDEES */}
              {activeSection === 'qr' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300/80 rounded-md text-[10px] font-dm font-bold uppercase flex items-center gap-1.5 w-fit">
                      <span>Physical Setup & Acoustics</span>
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      🖨️ Table QR Standee Setup
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    Generate elegant, acrylic-ready QR standees that seat guests directly at their assigned table:
                  </p>

                  <div className="space-y-3 font-dm text-xs sm:text-sm">
                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-2">
                      <h4 className="font-bold text-forest-dark flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-amber-700" />
                        <span>Printing Standees for Tables 01 to N:</span>
                      </h4>
                      <ul className="list-disc list-inside space-y-1.5 pl-1 text-charcoal/80">
                        <li>Navigate to <strong>Admin ➜ Table QR Codes</strong>.</li>
                        <li>Select a table number or choose <strong>Batch Print All Tables</strong>.</li>
                        <li>Click <strong>Download High-Res 1200px PNG</strong> or <strong>Print Standee</strong>.</li>
                        <li>Place the printed QR standees inside acrylic holders on dining tables.</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* SECTION 7: ROLES & PINS */}
              {activeSection === 'roles' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="border-b border-gold/20 pb-4">
                    <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[10px] font-dm font-bold uppercase">
                      Team Security
                    </span>
                    <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark mt-1">
                      🔑 Custom Staff Roles & PINs
                    </h2>
                  </div>

                  <p className="font-dm text-sm text-charcoal/80 leading-relaxed">
                    Control what each staff member can see on shared POS tablets and mobile devices:
                  </p>

                  <div className="space-y-3 font-dm text-xs sm:text-sm">
                    <div className="p-4 bg-white border border-gold/30 rounded-2xl space-y-2">
                      <h4 className="font-bold text-forest-dark flex items-center gap-2">
                        <Key className="w-4 h-4 text-blue-700" />
                        <span>Assigning 4-Digit Passcodes:</span>
                      </h4>
                      <p className="text-charcoal/80">
                        When switching to sensitive panels (like *Restaurant Owner* or *Sales Analytics*), a 4-digit PIN popup protects confidential pricing and revenue data from floor staff.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};