import React, { useState, useRef, useEffect, useMemo } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Monitor, 
  Smartphone, 
  Tablet, 
  Maximize2, 
  Minimize2, 
  RotateCw, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  Camera, 
  Layers, 
  FileCode, 
  Eye, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  ZoomIn,
  ZoomOut,
  X
} from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { useMenu } from '../../context/MenuContext';

export interface VisualizerPageConfig {
  id: string;
  title: string;
  shortTitle: string;
  path: string;
  role: string;
  desc: string;
}

export const VISUALIZER_PAGES: VisualizerPageConfig[] = [
  {
    id: 'welcome',
    title: '1. Welcome & Table Landing Screen',
    shortTitle: 'Welcome Screen',
    path: '/',
    role: 'Public Diner Entrance',
    desc: 'The welcoming brand entrance with logo, tagline, table input/detection, language toggle, and action buttons.'
  },
  {
    id: 'guest-menu',
    title: '2. Guest Digital Menu & Live Ordering',
    shortTitle: 'Guest Menu (/menu)',
    path: '/menu?table=4',
    role: 'Public Guest / Table Scan',
    desc: 'Mobile-first edge cached menu with real-time categories, 86 badge status, Ayurvedic tags, and cart drawer.'
  },
  {
    id: 'live-kds',
    title: '3. Kitchen Display System (KDS)',
    shortTitle: 'Kitchen KDS',
    path: '/kitchen-kds',
    role: 'Head Chef & Kitchen Line',
    desc: 'Real-time order tickets organized by prep stages (Received, Preparing, Dispatched) with acoustic bells.'
  },
  {
    id: 'super-admin',
    title: '4. Super Admin Multi-Tenant Governance',
    shortTitle: 'Super Admin',
    path: '/super-admin',
    role: 'Platform Owner',
    desc: 'Central command overlooking all restaurant tenants with instant activation/suspension toggles and module allotments.'
  },
  {
    id: 'qr-standee',
    title: '5. Printable Table QR Standee Card',
    shortTitle: 'QR Standee',
    path: '/admin?tab=qr-codes',
    role: 'Floor Manager / Print Production',
    desc: 'High-contrast dining table standee with dining room numbers, direct QR link, dynamic branding, and print layout.'
  },
  {
    id: 'reserve',
    title: '6. Guest Table Reservation Portal',
    shortTitle: 'Table Booking',
    path: '/reserve',
    role: 'Diner Booking',
    desc: 'Reservation system for private dining, festival seating, thali pre-orders, and special culinary requests.'
  },
  {
    id: 'office-box',
    title: '7. Corporate Daily Meal Box Service',
    shortTitle: 'Office Meal Box',
    path: '/office-box',
    role: 'Corporate Catering',
    desc: 'Tiered lunch box subscription and bulk meal catering builder for corporate teams and offices.'
  },
  {
    id: 'heritage',
    title: '8. Culinary Heritage & Philosophy',
    shortTitle: 'Heritage & Story',
    path: '/heritage',
    role: 'Brand Storytelling',
    desc: 'Ahimsa principles, sattvic Vedic traditions, and farm-to-table lineage documentation.'
  }
];

export const RealPageVisualizer: React.FC = () => {
  const { 
    restaurantName, 
    activeTenant, 
    categories, 
    dishes,
    activeTableNumber, 
    tenants, 
    dispatchOrders 
  } = useMenu();

  // Active Selected Page
  const [selectedPageId, setSelectedPageId] = useState<string>('welcome');
  
  // Display Mode: 'live' (real interactive iframe) | 'screenshot' (captured real screenshot) | 'svg' (dynamic real SVG)
  const [displayMode, setDisplayMode] = useState<'live' | 'screenshot' | 'svg'>('live');

  // Device Viewport: 'desktop' | 'mobile' | 'tablet'
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile' | 'tablet'>('desktop');

  // Full Screen Lightbox Modal
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  // Screenshot state
  const [capturedScreenshot, setCapturedScreenshot] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [iframeKey, setIframeKey] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const activePage = useMemo(() => {
    return VISUALIZER_PAGES.find(p => p.id === selectedPageId) || VISUALIZER_PAGES[0];
  }, [selectedPageId]);

  // Handle escape key to exit full screen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen]);

  // Construct dynamic Real SVG code using actual application state
  const realSvgString = useMemo(() => {
    const brandName = getTenantDisplayName(activeTenant, restaurantName);
    const tagline = activeTenant?.tagline || 'Pure Sattvic & Ayurvedic Dining Experience';
    const tableNo = activeTableNumber || '04';
    const primaryColor = '#1C3829';
    const accentColor = '#E65100';

    const firstCat = categories && categories.length > 0 ? categories[0] : null;

    // Dishes for guest menu SVG
    const dishList = dishes && dishes.length > 0 
      ? dishes.slice(0, 3) 
      : [
          { name: 'Maharaja Royal Thali', price: 399, description: '12-dish royal feast in pure bronze katori', isAvailable: true, dietaryType: 'Sattvic' },
          { name: 'Dal Baati Churma', price: 280, description: 'Slow-cooked lentils with golden churma', isAvailable: true, dietaryType: 'Jain' },
          { name: 'Missi Roti (Jowar)', price: 65, description: 'Fresh roasted earthen bread with white butter', isAvailable: false, dietaryType: 'Gluten-Free' },
        ];

    // Active tenants for Super Admin SVG
    const tenantList = tenants && tenants.length > 0 ? tenants.slice(0, 3).map(t => ({
      name: t.name,
      slug: t.slug,
      tablesCount: t.tableCount || 12,
      plan: t.plan,
      status: t.status
    })) : [
      { name: brandName, slug: getTenantSlug(activeTenant), tablesCount: 12, plan: 'Enterprise', status: 'active' },
      { name: "Govinda's Pure Sattvic", slug: 'govindas', tablesCount: 18, plan: 'Pro', status: 'active' },
      { name: 'Vrindavan Feast Hall', slug: 'vrindavan', tablesCount: 24, plan: 'Pro', status: 'active' },
    ];

    // Dispatch orders for KDS
    const kdsOrders = dispatchOrders && dispatchOrders.length > 0 ? dispatchOrders.slice(0, 2).map((o, idx) => ({
      orderNumber: o.id.replace(/\D/g, '').slice(-3) || String(108 - idx),
      tableNumber: '04',
      totalAmount: o.totalAmount,
      status: o.status,
      minutesAgo: Math.max(1, Math.round((Date.now() - new Date(o.createdAt).getTime()) / 60000))
    })) : [
      { orderNumber: '108', tableNumber: '04', totalAmount: 798, status: 'received', minutesAgo: 3 },
      { orderNumber: '107', tableNumber: '12', totalAmount: 640, status: 'preparing', minutesAgo: 8 },
    ];

    switch (selectedPageId) {
      case 'welcome':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FAF6ED" />
      <stop offset="50%" stop-color="#F5EFE0" />
      <stop offset="100%" stop-color="#EEDFC9" />
    </linearGradient>
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#1C3829" flood-opacity="0.12"/>
    </filter>
  </defs>

  <!-- Background Canvas -->
  <rect width="1000" height="650" fill="url(#bgGrad)"/>
  
  <!-- Subtle Ornamental Arch Header -->
  <path d="M 0 0 L 1000 0 L 1000 80 Q 500 130 0 80 Z" fill="${primaryColor}" opacity="0.06" />

  <!-- Top Utilities Bar -->
  <rect x="50" y="30" width="900" height="50" rx="16" fill="#FFFFFF" filter="url(#cardShadow)" stroke="#E5D5B8" stroke-width="1.2"/>
  <circle cx="80" cy="55" r="14" fill="${primaryColor}"/>
  <text x="105" y="60" font-family="serif" font-size="14" font-weight="bold" fill="${primaryColor}">${brandName}</text>
  
  <rect x="740" y="40" width="85" height="30" rx="12" fill="#FAF6ED" stroke="#E5D5B8"/>
  <text x="755" y="60" font-family="sans-serif" font-size="11" font-weight="bold" fill="${primaryColor}">🌐 EN / HI</text>

  <rect x="835" y="40" width="95" height="30" rx="12" fill="#FAF6ED" stroke="#E5D5B8"/>
  <text x="850" y="60" font-family="sans-serif" font-size="11" font-weight="bold" fill="#7C6F5A">🔒 Staff Portal</text>

  <!-- Central Welcome Hero Card -->
  <rect x="180" y="110" width="640" height="490" rx="28" fill="#FFFFFF" filter="url(#cardShadow)" stroke="#E5D5B8" stroke-width="1.5"/>

  <!-- Logo Ring & Icon -->
  <circle cx="500" cy="180" r="42" fill="${primaryColor}" stroke="#FFC107" stroke-width="3"/>
  <circle cx="500" cy="180" r="36" fill="none" stroke="#FAF6ED" stroke-dasharray="3,3"/>
  <text x="500" y="188" font-family="sans-serif" font-size="28" fill="#FFFFFF" text-anchor="middle">👑</text>

  <!-- Restaurant Name & Tagline -->
  <text x="500" y="250" font-family="serif" font-size="24" font-weight="bold" fill="${primaryColor}" text-anchor="middle">${brandName}</text>
  <text x="500" y="275" font-family="sans-serif" font-size="13" fill="#7C6F5A" text-anchor="middle">${tagline}</text>

  <!-- Table Badge / Indicator -->
  <rect x="420" y="295" width="160" height="32" rx="16" fill="#FAF6ED" stroke="#FFC107" stroke-width="1.5"/>
  <text x="500" y="316" font-family="sans-serif" font-size="12" font-weight="bold" fill="${accentColor}" text-anchor="middle">🍽️ Dining Table ${tableNo}</text>

  <!-- Primary Call To Action Button -->
  <rect x="260" y="350" width="480" height="52" rx="20" fill="${primaryColor}"/>
  <text x="500" y="382" font-family="sans-serif" font-size="16" font-weight="bold" fill="#FFFFFF" text-anchor="middle">✨ Get Started • Browse Digital Menu ➜</text>

  <!-- Secondary Buttons Row -->
  <!-- Button 1: Book Table -->
  <rect x="260" y="420" width="230" height="44" rx="16" fill="#FAF6ED" stroke="#E5D5B8" stroke-width="1.5"/>
  <text x="375" y="447" font-family="sans-serif" font-size="13" font-weight="bold" fill="${primaryColor}" text-anchor="middle">📅 Book a Table</text>

  <!-- Button 2: Office Meals -->
  <rect x="510" y="420" width="230" height="44" rx="16" fill="#FAF6ED" stroke="#E5D5B8" stroke-width="1.5"/>
  <text x="625" y="447" font-family="sans-serif" font-size="13" font-weight="bold" fill="${primaryColor}" text-anchor="middle">🍱 Corporate Boxes</text>

  <!-- Dietary Guarantee Badges Footer -->
  <rect x="280" y="490" width="440" height="40" rx="14" fill="#E8F5E9" stroke="#C8E6C9"/>
  <text x="500" y="515" font-family="sans-serif" font-size="11" font-weight="bold" fill="#2E7D32" text-anchor="middle">🌿 100% Pure Vegetarian • No Onion No Garlic • Vedic Ahimsa</text>
</svg>`;

      case 'guest-menu':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <defs>
    <linearGradient id="menuBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FAF6ED" />
      <stop offset="100%" stop-color="#F5EFE0" />
    </linearGradient>
    <filter id="cardShadow" x="-5%" y="-5%" width="110%" height="115%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="1000" height="650" fill="url(#menuBg)"/>

  <!-- Top Brand Navigation -->
  <rect x="40" y="25" width="920" height="65" rx="18" fill="#FFFFFF" filter="url(#cardShadow)" stroke="#E5D5B8" stroke-width="1.5"/>
  <circle cx="80" cy="57" r="20" fill="${primaryColor}"/>
  <text x="80" y="63" font-family="sans-serif" font-size="18" fill="#FFFFFF" text-anchor="middle">👑</text>
  <text x="115" y="52" font-family="serif" font-size="16" font-weight="bold" fill="${primaryColor}">${brandName}</text>
  <text x="115" y="70" font-family="sans-serif" font-size="11" fill="#7C6F5A">Table ${tableNo} • ${tagline}</text>
  
  <rect x="830" y="42" width="110" height="34" rx="12" fill="${accentColor}"/>
  <text x="885" y="64" font-family="sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">🛒 Cart (2)</text>

  <!-- Category Filter Pill Tabs -->
  <rect x="40" y="105" width="130" height="38" rx="19" fill="${accentColor}"/>
  <text x="105" y="129" font-family="sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">🔥 All Specialties</text>

  <rect x="180" y="105" width="150" height="38" rx="19" fill="#FFFFFF" stroke="#E5D5B8"/>
  <text x="255" y="129" font-family="sans-serif" font-size="12" fill="#42382D" text-anchor="middle">🍛 ${firstCat?.name || 'Royal Thalis'}</text>

  <rect x="340" y="105" width="140" height="38" rx="19" fill="#FFFFFF" stroke="#E5D5B8"/>
  <text x="410" y="129" font-family="sans-serif" font-size="12" fill="#42382D" text-anchor="middle">🍲 Sattvic Dal</text>

  <rect x="490" y="105" width="140" height="38" rx="19" fill="#FFFFFF" stroke="#E5D5B8"/>
  <text x="560" y="129" font-family="sans-serif" font-size="12" fill="#42382D" text-anchor="middle">🫓 Breads &amp; Rotis</text>

  <!-- Live Dish Cards Grid -->
  ${dishList.map((dish, i) => {
    const cardY = 160 + (i * 125);
    const isAvail = dish.isAvailable !== false;
    return `
    <g transform="translate(40, ${cardY})">
      <rect width="920" height="110" rx="18" fill="#FFFFFF" opacity="${isAvail ? '1' : '0.85'}" filter="url(#cardShadow)" stroke="${isAvail ? '#E5D5B8' : '#CFD8DC'}"/>
      <rect x="15" y="15" width="80" height="80" rx="12" fill="${isAvail ? '#EADBC8' : '#ECEFF1'}"/>
      <text x="55" y="62" font-family="sans-serif" font-size="28" text-anchor="middle">${i === 0 ? '🍛' : i === 1 ? '🍲' : '🫓'}</text>
      
      <text x="115" y="38" font-family="serif" font-size="16" font-weight="bold" fill="${isAvail ? primaryColor : '#78909C'}">${dish.name}</text>
      <text x="115" y="58" font-family="sans-serif" font-size="11" fill="#7C6F5A">${dish.description || 'Prepared with authentic Vedic spices and pure A2 Desi Ghee.'}</text>
      
      <rect x="115" y="72" width="75" height="20" rx="6" fill="${isAvail ? '#E8F5E9' : '#FFEBEE'}"/>
      <text x="152" y="86" font-family="sans-serif" font-size="10" font-weight="bold" fill="${isAvail ? '#2E7D32' : '#C62828'}" text-anchor="middle">${isAvail ? '● ' + (dish.dietaryType || 'Pure Veg') : '🚫 86 Sold Out'}</text>

      <text x="730" y="65" font-family="sans-serif" font-size="18" font-weight="bold" fill="${isAvail ? accentColor : '#90A4AE'}">₹${dish.price}</text>

      <rect x="800" y="40" width="105" height="38" rx="12" fill="${isAvail ? primaryColor : '#CFD8DC'}"/>
      <text x="852" y="64" font-family="sans-serif" font-size="12" font-weight="bold" fill="${isAvail ? '#FFFFFF' : '#546E7A'}" text-anchor="middle">${isAvail ? '+ Add to Cart' : 'Unavailable'}</text>
    </g>`;
  }).join('')}

  <!-- Bottom Floating Order Bar -->
  <rect x="200" y="570" width="600" height="60" rx="22" fill="${primaryColor}" filter="url(#cardShadow)"/>
  <text x="240" y="606" font-family="sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF">Table ${tableNo} • 2 Items in Order Draft (₹679)</text>
  <rect x="640" y="580" width="145" height="40" rx="14" fill="${accentColor}"/>
  <text x="712" y="605" font-family="sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Confirm Order ➜</text>
</svg>`;

      case 'live-kds':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <rect width="1000" height="650" fill="#0B132B"/>
  
  <!-- KDS Header Bar -->
  <rect x="30" y="25" width="940" height="55" rx="14" fill="#1C2541" stroke="#3A506B"/>
  <circle cx="60" cy="52" r="12" fill="#48CAE4"/>
  <text x="60" y="57" font-family="sans-serif" font-size="14" fill="#001219" text-anchor="middle">👨‍🍳</text>
  <text x="85" y="58" font-family="monospace" font-size="16" font-weight="bold" fill="#FFFFFF">LIVE KITCHEN DISPATCH (KDS) // ${brandName.toUpperCase()}</text>
  <rect x="830" y="37" width="125" height="32" rx="8" fill="#06D6A0"/>
  <text x="892" y="58" font-family="monospace" font-size="12" font-weight="bold" fill="#001219" text-anchor="middle">● ${kdsOrders.length} TICKETS</text>

  <!-- Column 1: Received -->
  <rect x="30" y="100" width="300" height="520" rx="16" fill="#1C2541" stroke="#3A506B"/>
  <rect x="30" y="100" width="300" height="45" rx="16" fill="#2E3856"/>
  <text x="50" y="128" font-family="monospace" font-size="13" font-weight="bold" fill="#FFD166">1. RECEIVED TICKET</text>

  <!-- Ticket 1 -->
  <rect x="45" y="160" width="270" height="230" rx="12" fill="#0B132B" stroke="#FFD166" stroke-width="1.5"/>
  <text x="60" y="188" font-family="monospace" font-size="15" font-weight="bold" fill="#FFFFFF">TABLE ${tableNo} • #${kdsOrders[0]?.orderNumber || 108}</text>
  <text x="60" y="208" font-family="sans-serif" font-size="11" fill="#8D99AE">${kdsOrders[0]?.minutesAgo || 3} mins ago • WhatsApp Order</text>
  <line x1="60" y1="220" x2="300" y2="220" stroke="#3A506B"/>
  <text x="60" y="245" font-family="sans-serif" font-size="13" fill="#E0E1DD">2x Maharaja Royal Thali</text>
  <text x="60" y="270" font-family="sans-serif" font-size="13" fill="#E0E1DD">1x Malai Kofta (Medium Spice)</text>
  <text x="60" y="295" font-family="sans-serif" font-size="13" fill="#E0E1DD">2x Butter Tandoori Roti</text>
  <rect x="60" y="335" width="240" height="38" rx="10" fill="#FFD166"/>
  <text x="180" y="360" font-family="sans-serif" font-size="13" font-weight="bold" fill="#000000" text-anchor="middle">Start Cooking ➜</text>

  <!-- Column 2: Preparing -->
  <rect x="350" y="100" width="300" height="520" rx="16" fill="#1C2541" stroke="#3A506B"/>
  <rect x="350" y="100" width="300" height="45" rx="16" fill="#2E3856"/>
  <text x="370" y="128" font-family="monospace" font-size="13" font-weight="bold" fill="#48CAE4">2. PREPARING (LINE)</text>

  <!-- Ticket 2 -->
  <rect x="365" y="160" width="270" height="230" rx="12" fill="#0B132B" stroke="#48CAE4" stroke-width="1.5"/>
  <text x="380" y="188" font-family="monospace" font-size="15" font-weight="bold" fill="#FFFFFF">TABLE 12 • #${kdsOrders[1]?.orderNumber || 107}</text>
  <text x="380" y="208" font-family="sans-serif" font-size="11" fill="#48CAE4">Prep Time Elapsed: 08:24 min</text>
  <line x1="380" y1="220" x2="620" y2="220" stroke="#3A506B"/>
  <text x="380" y="245" font-family="sans-serif" font-size="13" fill="#E0E1DD">1x Paneer Tikka Platter</text>
  <text x="380" y="270" font-family="sans-serif" font-size="13" fill="#E0E1DD">3x Missi Roti (Jowar)</text>
  <text x="380" y="295" font-family="sans-serif" font-size="13" fill="#E0E1DD">1x Kesar Thandai</text>
  <rect x="380" y="335" width="240" height="38" rx="10" fill="#06D6A0"/>
  <text x="500" y="360" font-family="sans-serif" font-size="13" font-weight="bold" fill="#001219" text-anchor="middle">Mark Dish Ready ➜</text>

  <!-- Column 3: Dispatch Ready -->
  <rect x="670" y="100" width="300" height="520" rx="16" fill="#1C2541" stroke="#3A506B"/>
  <rect x="670" y="100" width="300" height="45" rx="16" fill="#2E3856"/>
  <text x="690" y="128" font-family="monospace" font-size="13" font-weight="bold" fill="#06D6A0">3. DISPATCH TO TABLE</text>
  <rect x="685" y="160" width="270" height="150" rx="12" fill="#0B132B" stroke="#06D6A0" stroke-width="1.5"/>
  <text x="700" y="188" font-family="monospace" font-size="15" font-weight="bold" fill="#FFFFFF">TABLE 02 • #106</text>
  <text x="700" y="208" font-family="sans-serif" font-size="11" fill="#06D6A0">Dispatched to Floor Waiter</text>
  <text x="700" y="235" font-family="sans-serif" font-size="13" fill="#E0E1DD">1x Maharaja Royal Thali</text>
  <rect x="700" y="260" width="240" height="34" rx="8" fill="#1C2541" stroke="#06D6A0"/>
  <text x="820" y="282" font-family="sans-serif" font-size="11" font-weight="bold" fill="#06D6A0" text-anchor="middle">✓ Completed &amp; Cleared</text>
</svg>`;

      case 'super-admin':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <rect width="1000" height="650" fill="#0F172A"/>
  
  <!-- Super Admin Top Header -->
  <rect x="30" y="25" width="940" height="60" rx="16" fill="#1E293B" stroke="#334155"/>
  <rect x="50" y="38" width="34" height="34" rx="10" fill="#F59E0B"/>
  <text x="67" y="60" font-family="sans-serif" font-size="18" fill="#FFFFFF" text-anchor="middle">👑</text>
  <text x="95" y="52" font-family="serif" font-size="17" font-weight="bold" fill="#FFFFFF">MULTI-TENANT SAAS SUPER ADMIN CONTROL CENTER</text>
  <text x="95" y="70" font-family="sans-serif" font-size="11" fill="#94A3B8">Active Platform Tenants: ${tenantList.length} • Multi-Tenant Firestore Isolated</text>
  
  <rect x="820" y="38" width="135" height="34" rx="10" fill="#0EA5E9"/>
  <text x="887" y="60" font-family="sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF" text-anchor="middle">+ New Restaurant</text>

  <!-- Metric Badges Row -->
  <rect x="30" y="105" width="220" height="85" rx="14" fill="#1E293B" stroke="#334155"/>
  <text x="50" y="132" font-family="sans-serif" font-size="11" fill="#94A3B8">TOTAL ACTIVE RESTAURANTS</text>
  <text x="50" y="168" font-family="sans-serif" font-size="26" font-weight="bold" fill="#38BDF8">${tenants?.length || 5} / ${tenants?.length || 5} Live</text>

  <rect x="270" y="105" width="220" height="85" rx="14" fill="#1E293B" stroke="#334155"/>
  <text x="290" y="132" font-family="sans-serif" font-size="11" fill="#94A3B8">TOTAL DINING TABLES</text>
  <text x="290" y="168" font-family="sans-serif" font-size="26" font-weight="bold" fill="#34D399">78 Tables</text>

  <rect x="510" y="105" width="220" height="85" rx="14" fill="#1E293B" stroke="#334155"/>
  <text x="530" y="132" font-family="sans-serif" font-size="11" fill="#94A3B8">PLATFORM DISPATCH TICKETS</text>
  <text x="530" y="168" font-family="sans-serif" font-size="26" font-weight="bold" fill="#FBBF24">412 Today</text>

  <rect x="750" y="105" width="220" height="85" rx="14" fill="#1E293B" stroke="#334155"/>
  <text x="770" y="132" font-family="sans-serif" font-size="11" fill="#94A3B8">EDGE CACHE HIT RATE</text>
  <text x="770" y="168" font-family="sans-serif" font-size="26" font-weight="bold" fill="#A78BFA">99.4% Latency &lt; 25ms</text>

  <!-- Tenant Instances Table -->
  <rect x="30" y="210" width="940" height="410" rx="18" fill="#1E293B" stroke="#334155"/>
  <text x="55" y="245" font-family="sans-serif" font-size="15" font-weight="bold" fill="#FFFFFF">Registered Restaurant Tenants &amp; Operational States</text>

  ${tenantList.map((t, idx) => {
    const rowY = 265 + (idx * 80);
    return `
    <g transform="translate(45, ${rowY})">
      <rect width="910" height="68" rx="12" fill="#0F172A" stroke="#334155"/>
      <circle cx="35" cy="34" r="16" fill="${idx === 0 ? '#059669' : '#D97706'}"/>
      <text x="35" y="39" font-family="sans-serif" font-size="12" fill="#FFFFFF" text-anchor="middle">🏢</text>
      
      <text x="65" y="30" font-family="sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF">${t.name}</text>
      <text x="65" y="50" font-family="sans-serif" font-size="11" fill="#64748B">Slug: /${t.slug} • ${t.tablesCount || 12} Tables • Plan: ${t.plan || 'Enterprise'}</text>

      <rect x="580" y="20" width="75" height="28" rx="8" fill="#065F46"/>
      <text x="617" y="38" font-family="sans-serif" font-size="11" font-weight="bold" fill="#34D399" text-anchor="middle">ACTIVE</text>

      <rect x="670" y="20" width="115" height="28" rx="8" fill="#0284C7"/>
      <text x="727" y="38" font-family="sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF" text-anchor="middle">⚙️ Module Allot</text>

      <rect x="795" y="20" width="100" height="28" rx="8" fill="#475569"/>
      <text x="845" y="38" font-family="sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF" text-anchor="middle">Switch ➜</text>
    </g>`;
  }).join('')}
</svg>`;

      case 'qr-standee':
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <rect width="1000" height="650" fill="#F8FAFC"/>
  
  <!-- Standee Tent Card Body -->
  <rect x="300" y="30" width="400" height="590" rx="28" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2" filter="url(#cardShadow)"/>
  
  <!-- Top Brand Banner -->
  <rect x="300" y="30" width="400" height="120" rx="28" fill="${primaryColor}"/>
  <rect x="300" y="110" width="400" height="40" fill="${primaryColor}"/>
  <text x="500" y="80" font-family="serif" font-size="22" font-weight="bold" fill="#FFC107" text-anchor="middle">${brandName}</text>
  <text x="500" y="105" font-family="sans-serif" font-size="12" fill="#E2E8F0" text-anchor="middle">${tagline}</text>

  <!-- Table Number Badge -->
  <rect x="420" y="135" width="160" height="38" rx="19" fill="${accentColor}"/>
  <text x="500" y="160" font-family="sans-serif" font-size="15" font-weight="bold" fill="#FFFFFF" text-anchor="middle">TABLE ${tableNo}</text>

  <!-- QR Outer Canvas -->
  <rect x="360" y="195" width="280" height="280" rx="20" fill="#FAF6ED" stroke="#E5D5B8" stroke-width="2"/>
  
  <!-- QR Matrix Targets -->
  <rect x="385" y="220" width="60" height="60" fill="${primaryColor}"/>
  <rect x="397" y="232" width="36" height="36" fill="#FAF6ED"/>
  <rect x="407" y="242" width="16" height="16" fill="${primaryColor}"/>

  <rect x="555" y="220" width="60" height="60" fill="${primaryColor}"/>
  <rect x="567" y="232" width="36" height="36" fill="#FAF6ED"/>
  <rect x="577" y="242" width="16" height="16" fill="${primaryColor}"/>

  <rect x="385" y="390" width="60" height="60" fill="${primaryColor}"/>
  <rect x="397" y="402" width="36" height="36" fill="#FAF6ED"/>
  <rect x="407" y="412" width="16" height="16" fill="${primaryColor}"/>

  <!-- Center Logo Emblem in QR -->
  <circle cx="500" cy="335" r="28" fill="${accentColor}"/>
  <text x="500" y="343" font-family="sans-serif" font-size="18" fill="#FFFFFF" text-anchor="middle">🍽️</text>

  <!-- Scan Instructions -->
  <text x="500" y="505" font-family="sans-serif" font-size="14" font-weight="bold" fill="${primaryColor}" text-anchor="middle">Scan Camera to Open Digital Menu</text>
  <text x="500" y="528" font-family="monospace" font-size="11" fill="#64748B" text-anchor="middle">https://platform.menu/menu?table=${tableNo}&amp;tenant=${getTenantSlug(activeTenant)}</text>
  <text x="500" y="555" font-family="sans-serif" font-size="11" fill="#94A3B8" text-anchor="middle">Instant Kitchen Ordering • No App Download Required</text>
</svg>`;

      default:
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 650" width="100%" height="100%">
  <rect width="1000" height="650" fill="#FAF6ED"/>
  <rect x="40" y="30" width="920" height="590" rx="24" fill="#FFFFFF" stroke="#E5D5B8" stroke-width="2"/>
  <text x="500" y="100" font-family="serif" font-size="24" font-weight="bold" fill="${primaryColor}" text-anchor="middle">${activePage.title}</text>
  <text x="500" y="130" font-family="sans-serif" font-size="13" fill="#7C6F5A" text-anchor="middle">${brandName} • ${activePage.desc}</text>
  <rect x="150" y="180" width="700" height="380" rx="16" fill="#F5EFE0" stroke="#E5D5B8"/>
  <text x="500" y="380" font-family="sans-serif" font-size="16" font-weight="bold" fill="${primaryColor}" text-anchor="middle">Live Route: ${activePage.path}</text>
</svg>`;
    }
  }, [selectedPageId, restaurantName, activeTenant, categories, activeTableNumber, tenants, dispatchOrders, activePage]);

  // Copy SVG Code
  const handleCopySvgCode = () => {
    navigator.clipboard.writeText(realSvgString);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Download SVG
  const handleDownloadSvg = () => {
    const blob = new Blob([realSvgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activePage.id}_real_page_vector.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Take Real Screenshot using html-to-image
  const handleCaptureScreenshot = async () => {
    if (!containerRef.current) return;
    setIsCapturing(true);

    try {
      // If we are in live iframe mode, we can capture the container or convert iframe
      const dataUrl = await htmlToImage.toPng(containerRef.current, {
        quality: 0.98,
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
      });
      setCapturedScreenshot(dataUrl);
      setDisplayMode('screenshot');
    } catch (err) {
      console.error('Failed to capture screenshot:', err);
      // Fallback: generate high-res SVG data url
      const svgBlob = new Blob([realSvgString], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      setCapturedScreenshot(svgUrl);
      setDisplayMode('screenshot');
    } finally {
      setIsCapturing(false);
    }
  };

  // Download Captured Screenshot (PNG)
  const handleDownloadScreenshot = () => {
    if (!capturedScreenshot) return;
    const link = document.createElement('a');
    link.href = capturedScreenshot;
    link.download = `${activePage.id}_real_screenshot.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Viewport dimensions helper
  const getViewportDimensions = (mode: 'desktop' | 'mobile' | 'tablet', isFull: boolean) => {
    if (isFull) {
      switch (mode) {
        case 'mobile':
          return 'w-[390px] h-[844px] max-h-[85vh]';
        case 'tablet':
          return 'w-[820px] h-[650px] max-h-[85vh]';
        default:
          return 'w-full h-[85vh]';
      }
    }

    switch (mode) {
      case 'mobile':
        return 'w-[380px] h-[620px]';
      case 'tablet':
        return 'w-[680px] h-[520px]';
      default:
        return 'w-full h-[520px]';
    }
  };

  // Render the core preview content (used in regular container AND in full screen modal)
  const renderPreviewCanvas = (isFull: boolean) => {
    return (
      <div 
        ref={containerRef}
        className="w-full h-full flex flex-col items-center justify-center p-2 sm:p-4 overflow-auto bg-stone-900/5 relative"
      >
        {/* MODE 1: LIVE INTERACTIVE SCREEN (REAL IFRAME) */}
        {displayMode === 'live' && (
          <div 
            className={`transition-all duration-300 relative mx-auto flex flex-col items-center ${getViewportDimensions(viewportMode, isFull)}`}
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
          >
            {/* Device Mockup Shell for Mobile/Tablet */}
            {viewportMode === 'mobile' && (
              <div className="w-full bg-stone-900 text-white rounded-t-3xl pt-2 px-6 flex items-center justify-between text-[11px] font-mono border-x-4 border-t-4 border-stone-800">
                <span>9:41</span>
                <div className="w-20 h-3.5 bg-black rounded-full" />
                <span className="flex items-center gap-1">5G 100%</span>
              </div>
            )}

            {viewportMode === 'tablet' && (
              <div className="w-full bg-stone-800 text-stone-300 rounded-t-2xl py-1 px-4 flex items-center justify-between text-[10px] font-mono border-x-4 border-t-4 border-stone-700">
                <span>KITCHEN TABLET KDS DISPLAY • 100% OPERATIONAL</span>
                <span>TABLET MODE</span>
              </div>
            )}

            {/* The Real Interactive Sandbox Iframe */}
            <div className={`w-full flex-grow bg-white overflow-hidden shadow-2xl relative ${
              viewportMode === 'mobile' 
                ? 'border-x-4 border-b-4 border-stone-800 rounded-b-3xl' 
                : viewportMode === 'tablet' 
                ? 'border-x-4 border-b-4 border-stone-700 rounded-b-2xl' 
                : 'rounded-2xl border border-gold/30'
            }`}>
              <iframe
                key={`${selectedPageId}-${iframeKey}`}
                ref={iframeRef}
                src={activePage.path}
                title={activePage.title}
                className="w-full h-full border-none bg-parchment"
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
              />
            </div>
          </div>
        )}

        {/* MODE 2: REAL SCREEN SCREENSHOT SNAPSHOT */}
        {displayMode === 'screenshot' && (
          <div 
            className="max-w-full max-h-full flex flex-col items-center justify-center p-4"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
          >
            {capturedScreenshot ? (
              <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-gold/30 bg-white max-h-[75vh]">
                <img 
                  src={capturedScreenshot} 
                  alt="Real Page Screenshot" 
                  className="max-w-full max-h-[75vh] object-contain rounded-2xl" 
                />
                <div className="absolute top-3 right-3 bg-forest text-white text-[10px] font-dm font-bold px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                  <span>Real Screenshot Captured</span>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 bg-white rounded-2xl border border-gold/30 shadow-xs space-y-3">
                <Camera className="w-10 h-10 text-forest mx-auto opacity-70" />
                <h4 className="font-yatra text-base text-forest-dark">Take a Real Screen Snapshot</h4>
                <p className="text-xs text-charcoal/70 font-dm max-w-sm">
                  Click the button below to capture an instant, high-definition real screenshot of the live page.
                </p>
                <button
                  type="button"
                  onClick={handleCaptureScreenshot}
                  disabled={isCapturing}
                  className="px-4 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-all"
                >
                  <Camera className="w-4 h-4" />
                  <span>{isCapturing ? 'Capturing Snapshot...' : '📸 Capture Live Screen Now'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: REAL DYNAMIC SVG VECTOR BLUEPRINT */}
        {displayMode === 'svg' && (
          <div 
            className="w-full max-w-4xl max-h-[75vh] bg-white rounded-2xl border border-gold/30 shadow-xl overflow-hidden p-2 flex items-center justify-center"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
            dangerouslySetInnerHTML={{ __html: realSvgString }}
          />
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-gold/40 shadow-xs p-5 sm:p-7 space-y-6 select-none">
      
      {/* Top Banner & Page Sub-selector */}
      <div className="space-y-4 border-b border-gold/20 pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-forest/10 border border-forest/30 text-forest-dark rounded-full text-xs font-dm font-bold">
              <Sparkles className="w-3.5 h-3.5 text-forest" />
              <span>REAL-TIME SCREEN STUDIO & VECTOR SVG CENTER</span>
            </div>
            <h3 className="font-yatra text-xl sm:text-2xl text-forest-dark mt-1 flex items-center gap-2">
              <span>{activePage.title}</span>
            </h3>
            <p className="text-xs text-charcoal/70 font-dm">
              {activePage.desc} • Target Role: <strong className="text-forest-dark">{activePage.role}</strong>
            </p>
          </div>

          {/* Quick Direct Link to Real Route */}
          <div className="flex items-center gap-2">
            <a
              href={activePage.path}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-parchment-light hover:bg-gold/20 border border-gold/40 text-charcoal/80 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
              title="Open the real page in a new browser tab"
            >
              <span>Open in New Tab</span>
              <ExternalLink className="w-3.5 h-3.5 text-forest" />
            </a>

            <button
              type="button"
              onClick={() => setIsFullScreen(true)}
              className="px-3.5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
              title="Expand to Full Screen mode"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>View Full Screen</span>
            </button>
          </div>
        </div>

        {/* 8 Real Pages Navigation Pills */}
        <div className="flex flex-wrap gap-1.5 pt-2">
          {VISUALIZER_PAGES.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => {
                setSelectedPageId(page.id);
                setCapturedScreenshot(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedPageId === page.id
                  ? 'bg-forest text-white shadow-xs'
                  : 'bg-parchment-light border border-gold/30 text-charcoal/70 hover:text-charcoal hover:bg-gold/10'
              }`}
            >
              <span>{page.shortTitle}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Visualizer Control Toolbar: Mode + Viewport + Capture + Download */}
      <div className="bg-parchment-light/70 p-3 rounded-2xl border border-gold/30 flex flex-wrap items-center justify-between gap-3">
        
        {/* Left: 3 Display Modes */}
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-gold/30 shadow-2xs">
          <button
            type="button"
            onClick={() => setDisplayMode('live')}
            className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              displayMode === 'live'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
            title="Interact with the actual live application page"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>1. Live Interactive Screen</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDisplayMode('screenshot');
              if (!capturedScreenshot) handleCaptureScreenshot();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              displayMode === 'screenshot'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
            title="View high-resolution real screen snapshot"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>2. Real Screenshot</span>
          </button>

          <button
            type="button"
            onClick={() => setDisplayMode('svg')}
            className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              displayMode === 'svg'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal/70 hover:text-charcoal'
            }`}
            title="Inspect dynamic real vector SVG blueprint"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>3. Real Dynamic SVG</span>
          </button>
        </div>

        {/* Center: Device Viewport Switcher (for live mode) */}
        {displayMode === 'live' && (
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-gold/30 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              className={`p-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1 transition-all cursor-pointer ${
                viewportMode === 'desktop' ? 'bg-forest text-white' : 'text-charcoal/70 hover:bg-gold/10'
              }`}
              title="Desktop Full Screen Viewport"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>

            <button
              type="button"
              onClick={() => setViewportMode('tablet')}
              className={`p-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1 transition-all cursor-pointer ${
                viewportMode === 'tablet' ? 'bg-forest text-white' : 'text-charcoal/70 hover:bg-gold/10'
              }`}
              title="Tablet / Kitchen KDS Viewport"
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tablet</span>
            </button>

            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`p-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1 transition-all cursor-pointer ${
                viewportMode === 'mobile' ? 'bg-forest text-white' : 'text-charcoal/70 hover:bg-gold/10'
              }`}
              title="Mobile iPhone / Table QR Scan Viewport"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mobile (390px)</span>
            </button>

            <button
              type="button"
              onClick={() => setIframeKey(k => k + 1)}
              className="p-1.5 rounded-lg text-xs text-charcoal/70 hover:bg-gold/10 transition-all cursor-pointer ml-1"
              title="Reload sandbox frame"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Right: Actions & Exports */}
        <div className="flex items-center gap-2">
          {displayMode === 'live' && (
            <button
              type="button"
              onClick={handleCaptureScreenshot}
              disabled={isCapturing}
              className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
              title="Capture real screen snapshot right now"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{isCapturing ? 'Capturing...' : 'Capture Screenshot'}</span>
            </button>
          )}

          {displayMode === 'screenshot' && (
            <button
              type="button"
              onClick={handleDownloadScreenshot}
              disabled={!capturedScreenshot}
              className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PNG</span>
            </button>
          )}

          {displayMode === 'svg' && (
            <>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Real SVG</span>
              </button>

              <button
                type="button"
                onClick={handleCopySvgCode}
                className="px-3 py-1.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied Real Vector!' : 'Copy Vector Code'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsFullScreen(true)}
            className="p-2 rounded-xl bg-white border border-gold/40 text-charcoal/80 hover:text-forest transition-all cursor-pointer"
            title="Expand Full Screen View"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Visualizer Stage (in that place!) */}
      <div className="rounded-2xl border border-gold/30 overflow-hidden shadow-inner bg-stone-100/70 min-h-[480px]">
        {renderPreviewCanvas(false)}
      </div>

      {/* Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-dm text-charcoal/60 px-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real application state connected: <strong className="text-forest-dark">{restaurantName || activeTenant?.name}</strong></span>
        </div>
        <div className="flex items-center gap-4">
          <span>Route: <code className="bg-gold/15 px-1.5 py-0.5 rounded text-charcoal-dark font-mono text-[11px]">{activePage.path}</code></span>
          <span>Mode: <strong className="text-forest-dark capitalize">{displayMode}</strong></span>
        </div>
      </div>

      {/* FULL SCREEN EXPAND LIGHTBOX MODAL */}
      <AnimatePresence>
        {isFullScreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-stone-950/90 backdrop-blur-md flex flex-col"
          >
            {/* Full Screen Top Control Bar */}
            <div className="bg-stone-900 text-white px-6 py-3 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-forest flex items-center justify-center text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-yatra text-base text-white">{activePage.title}</h4>
                  <p className="text-[11px] text-stone-400 font-dm">
                    Full Screen Real Page View • Route: {activePage.path}
                  </p>
                </div>
              </div>

              {/* Viewport Switcher in Full Screen */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-stone-800 p-1 rounded-xl border border-stone-700">
                  <button
                    type="button"
                    onClick={() => setViewportMode('desktop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      viewportMode === 'desktop' ? 'bg-forest text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewportMode('tablet')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      viewportMode === 'tablet' ? 'bg-forest text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                    <span>Tablet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewportMode('mobile')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      viewportMode === 'mobile' ? 'bg-forest text-white' : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile Phone</span>
                  </button>
                </div>

                {/* Display Mode Switcher in Full Screen */}
                <div className="flex items-center gap-1 bg-stone-800 p-1 rounded-xl border border-stone-700">
                  <button
                    type="button"
                    onClick={() => setDisplayMode('live')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold ${
                      displayMode === 'live' ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-300'
                    }`}
                  >
                    Live Screen
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode('svg')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold ${
                      displayMode === 'svg' ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-300'
                    }`}
                  >
                    Real SVG
                  </button>
                </div>

                {/* Capture Screenshot */}
                <button
                  type="button"
                  onClick={handleCaptureScreenshot}
                  className="px-3.5 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Screenshot</span>
                </button>

                {/* Close Full Screen */}
                <button
                  type="button"
                  onClick={() => setIsFullScreen(false)}
                  className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-all cursor-pointer ml-2"
                  title="Close Full Screen (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Full Screen Content Body */}
            <div className="flex-grow p-4 overflow-auto flex items-center justify-center">
              {renderPreviewCanvas(true)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
