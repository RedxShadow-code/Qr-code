import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  Palette,
  Layers,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Code2,
  CheckCircle2,
  FileCode,
  FileText,
  Eye,
  ShieldCheck,
  Printer,
  Smartphone,
  Monitor,
  Activity,
  ChefHat,
  CreditCard,
  Building2,
  QrCode,
  Utensils,
  FolderTree,
  Folder,
  Key,
  Zap
} from 'lucide-react';
import { triggerHaptic } from '../../utils/haptics';
import {
  getSuperAdminAuditSvg,
  getSuperAdminCredsSvg,
  getSuperAdminModular3ColumnSvg,
  getDispatchStationSvg,
  getAnalyticsRevenueSvg,
  getSaasLandingSvg,
  getReserveDiningSvg,
  getStressTestSvg,
  getLegalPrivacySvg
} from './super-admin/designSvgLibrary';
import { downloadDesignTokensJson } from '../../design-system';

export type DesignCategory = 'super-admin' | 'client-admin' | 'saas-platform' | 'product-diner' | 'utility-legal';

export interface PageDesignBlueprint {
  id: string;
  name: string;
  category: DesignCategory;
  folderName: string;
  route: string;
  viewport: string;
  width: number;
  height: number;
  description: string;
  icon: React.ReactNode;
  generateSvg: () => string;
}

export const SuperAdminDesignStudio: React.FC = () => {
  const [selectedPageId, setSelectedPageId] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<'fit' | '100%'>('fit');

  const triggerToast = (msg: string) => {
    setDownloadToast(msg);
    triggerHaptic('success');
    setTimeout(() => setDownloadToast(null), 3500);
  };

  // -------------------------------------------------------------
  // Utility: Download text/XML content as a file
  // -------------------------------------------------------------
  const downloadTextFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast(`Downloaded "${filename}"`);
  };

  // -------------------------------------------------------------
  // Utility: Render SVG string onto Canvas and Download as PNG (2x scale)
  // -------------------------------------------------------------
  const downloadSvgAsPng = (filename: string, svgString: string, width: number, height: number, scale = 2) => {
    try {
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          triggerToast('Canvas context error, falling back to SVG');
          downloadTextFile(`${filename}.svg`, svgString, 'image/svg+xml');
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#FAF7F2';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${filename}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        triggerToast(`Downloaded high-res PNG: "${filename}.png" (${canvas.width}x${canvas.height})`);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        // Fallback to SVG download if canvas cannot render external fonts
        downloadTextFile(`${filename}.svg`, svgString, 'image/svg+xml');
      };

      img.src = url;
    } catch {
      downloadTextFile(`${filename}.svg`, svgString, 'image/svg+xml');
    }
  };

  // -------------------------------------------------------------
  // Utility: Copy raw SVG directly to clipboard for instant Figma paste
  // -------------------------------------------------------------
  const copySvgToClipboard = async (svgString: string, pageId: string) => {
    try {
      await navigator.clipboard.writeText(svgString);
      setCopiedId(pageId);
      triggerHaptic('light');
      triggerToast('SVG copied! Paste directly into Figma canvas (Cmd+V / Ctrl+V)');
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      triggerToast('Failed to copy. Please use Download button.');
    }
  };

  // =========================================================================
  // PAGE 1: Diner Mobile Menu (390 x 844)
  // =========================================================================
  const getDinerMenuSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1D20" flood-opacity="0.08"/>
    </filter>
    <linearGradient id="headerGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E2B1F"/>
      <stop offset="100%" stop-color="#2C3E2D"/>
    </linearGradient>
    <linearGradient id="goldAccent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#F3E5AB"/>
      <stop offset="50%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#9A7D0A"/>
    </linearGradient>
  </defs>

  <!-- Frame Background -->
  <rect width="390" height="844" rx="36" fill="#FAF7F2" stroke="#D4AF37" stroke-width="2"/>

  <!-- Status Bar -->
  <rect width="390" height="44" fill="#1E2B1F" rx="36 36 0 0"/>
  <text x="32" y="28" font-size="12" font-weight="700" fill="#FFFFFF">9:41</text>
  <circle cx="340" cy="24" r="3" fill="#FFFFFF"/>
  <circle cx="348" cy="24" r="3" fill="#FFFFFF"/>
  <rect x="356" y="20" width="16" height="8" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.5"/>
  <rect x="358" y="22" width="10" height="4" rx="1" fill="#FFFFFF"/>

  <!-- Top Hero Header -->
  <g transform="translate(0, 44)">
    <rect width="390" height="110" fill="url(#headerGrad)"/>
    <rect x="0" y="108" width="390" height="2" fill="url(#goldAccent)"/>
    
    <text x="20" y="32" font-size="10" font-weight="800" fill="#F3E5AB" letter-spacing="2">SRI HARIVANSH KITCHENS</text>
    <text x="20" y="60" font-size="22" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Digital QR Menu</text>
    <text x="20" y="82" font-size="11" fill="#E2E8F0">100% Sattvic · Pure Desi Ghee · Table 04</text>

    <!-- Table Badge -->
    <rect x="290" y="24" width="80" height="32" rx="12" fill="#FAF7F2" filter="url(#shadow)"/>
    <text x="330" y="44" font-size="11" font-weight="800" fill="#1E2B1F" text-anchor="middle">Table 04</text>
  </g>

  <!-- Category Scrollbar Tabs -->
  <g transform="translate(20, 172)">
    <rect x="0" y="0" width="76" height="32" rx="16" fill="#2C3E2D"/>
    <text x="38" y="20" font-size="11" font-weight="700" fill="#F3E5AB" text-anchor="middle">All (38)</text>

    <rect x="84" y="0" width="94" height="32" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="131" y="20" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="middle">Main Course</text>

    <rect x="186" y="0" width="84" height="32" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="228" y="20" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="middle">Starters</text>

    <rect x="278" y="0" width="72" height="32" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="314" y="20" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="middle">Desserts</text>
  </g>

  <!-- Dish Card 1: Royal Paneer Makhani -->
  <g transform="translate(20, 222)" filter="url(#shadow)">
    <rect width="350" height="152" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <!-- Sattvic Pure Veg Badge -->
    <rect x="16" y="16" width="14" height="14" rx="3" fill="#FFFFFF" stroke="#15803D" stroke-width="1.5"/>
    <circle cx="23" cy="23" r="3.5" fill="#15803D"/>
    <text x="36" y="27" font-size="10" font-weight="800" fill="#15803D">PURE SATTVIC</text>

    <text x="16" y="54" font-size="16" font-weight="800" fill="#1A1D20">Royal Paneer Makhani</text>
    <text x="16" y="74" font-size="11" fill="#4A5568" width="230">Slow-simmered cottage cheese in heirloom tomato cashew gravy with pure desi ghee.</text>
    
    <text x="16" y="104" font-size="10" font-weight="700" fill="#B45309">🌶️ Mild Spice · Chef Special</text>

    <!-- Price and Add Button -->
    <text x="16" y="132" font-size="17" font-weight="800" fill="#E65100">₹380</text>
    <rect x="246" y="108" width="90" height="32" rx="12" fill="#E65100"/>
    <text x="291" y="128" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">+ Add</text>
  </g>

  <!-- Dish Card 2: Dal Baati Churma -->
  <g transform="translate(20, 390)" filter="url(#shadow)">
    <rect width="350" height="152" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <!-- Sattvic Pure Veg Badge -->
    <rect x="16" y="16" width="14" height="14" rx="3" fill="#FFFFFF" stroke="#15803D" stroke-width="1.5"/>
    <circle cx="23" cy="23" r="3.5" fill="#15803D"/>
    <text x="36" y="27" font-size="10" font-weight="800" fill="#15803D">AYURVEDIC SPECIAL</text>

    <text x="16" y="54" font-size="16" font-weight="800" fill="#1A1D20">Rajasthani Dal Baati Churma</text>
    <text x="16" y="74" font-size="11" fill="#4A5568">Baked wheat balls soaked in golden cow ghee, Panchmel dal & sweet cardamom churma.</text>
    
    <text x="16" y="104" font-size="10" font-weight="700" fill="#15803D">Pure Cow Ghee · Authentic</text>

    <!-- Price and Add Button -->
    <text x="16" y="132" font-size="17" font-weight="800" fill="#E65100">₹420</text>
    <rect x="246" y="108" width="90" height="32" rx="12" fill="#E65100"/>
    <text x="291" y="128" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">+ Add</text>
  </g>

  <!-- Dish Card 3: Kesar Badam Kheer -->
  <g transform="translate(20, 558)" filter="url(#shadow)">
    <rect width="350" height="152" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <rect x="16" y="16" width="14" height="14" rx="3" fill="#FFFFFF" stroke="#15803D" stroke-width="1.5"/>
    <circle cx="23" cy="23" r="3.5" fill="#15803D"/>
    <text x="36" y="27" font-size="10" font-weight="800" fill="#15803D">DESSERT</text>

    <text x="16" y="54" font-size="16" font-weight="800" fill="#1A1D20">Kashmiri Kesar Badam Kheer</text>
    <text x="16" y="74" font-size="11" fill="#4A5568">Slow-condensed whole milk with Kashmiri saffron threads and sliced California almonds.</text>
    
    <text x="16" y="104" font-size="10" font-weight="700" fill="#B45309">Chilled · Naturally Sweetened</text>

    <text x="16" y="132" font-size="17" font-weight="800" fill="#E65100">₹220</text>
    <rect x="246" y="108" width="90" height="32" rx="12" fill="#E65100"/>
    <text x="291" y="128" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">+ Add</text>
  </g>

  <!-- Persistent Bottom Cart Bar -->
  <g transform="translate(16, 736)" filter="url(#shadow)">
    <rect width="358" height="64" rx="24" fill="#1E2B1F" stroke="#D4AF37" stroke-width="1.5"/>
    <circle cx="36" cy="32" r="16" fill="#D4AF37"/>
    <text x="36" y="37" font-size="12" font-weight="800" fill="#1E2B1F" text-anchor="middle">2</text>
    <text x="64" y="28" font-size="12" font-weight="800" fill="#FFFFFF">2 Items Added</text>
    <text x="64" y="44" font-size="10" fill="#F3E5AB">Table 04 · ₹800 Total</text>
    <rect x="236" y="16" width="108" height="32" rx="14" fill="#E65100"/>
    <text x="290" y="36" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">View Cart →</text>
  </g>

  <!-- Home Indicator -->
  <rect x="135" y="828" width="120" height="4" rx="2" fill="#1A1D20" opacity="0.3"/>
</svg>`;
  };

  // =========================================================================
  // PAGE 2: Real-Time Order Status Tracker (390 x 844)
  // =========================================================================
  const getOrderStatusSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1D20" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="390" height="844" rx="36" fill="#FAF7F2" stroke="#D4AF37" stroke-width="2"/>

  <!-- Top Navigation Bar -->
  <rect width="390" height="88" fill="#FFFFFF" rx="36 36 0 0" stroke="#D4AF37" stroke-width="1"/>
  <text x="32" y="54" font-size="13" font-weight="700" fill="#E65100">← Back to Menu</text>
  <text x="330" y="54" font-size="11" font-weight="700" fill="#15803D">LIVE</text>
  <circle cx="360" cy="50" r="4" fill="#15803D"/>

  <!-- Main Hero Tracker Card -->
  <g transform="translate(20, 108)" filter="url(#shadow)">
    <rect width="350" height="230" rx="24" fill="#1E2B1F" stroke="#D4AF37" stroke-width="1.5"/>
    <text x="24" y="36" font-size="11" font-weight="800" fill="#F3E5AB" letter-spacing="1">ORDER STATUS TRACKER</text>
    <text x="24" y="66" font-size="24" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Cooking in Kitchen</text>
    <text x="24" y="90" font-size="12" fill="#E2E8F0">Order #SHK-9482 · Table 04</text>

    <!-- ETA Badge -->
    <rect x="24" y="112" width="130" height="34" rx="12" fill="#E65100"/>
    <text x="89" y="133" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">ETA: ~12 Mins</text>

    <!-- 4-Stage Progress Stepper -->
    <g transform="translate(24, 172)">
      <!-- Step 1: Received -->
      <circle cx="16" cy="16" r="14" fill="#15803D"/>
      <text x="16" y="21" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">✓</text>
      <text x="16" y="44" font-size="9" font-weight="700" fill="#F3E5AB" text-anchor="middle">Received</text>

      <!-- Connecting line 1 -->
      <line x1="30" y1="16" x2="86" y2="16" stroke="#15803D" stroke-width="3"/>

      <!-- Step 2: Preparing (Active) -->
      <circle cx="100" cy="16" r="14" fill="#D4AF37"/>
      <circle cx="100" cy="16" r="8" fill="#1E2B1F"/>
      <text x="100" y="44" font-size="9" font-weight="800" fill="#D4AF37" text-anchor="middle">Cooking</text>

      <!-- Connecting line 2 -->
      <line x1="114" y1="16" x2="170" y2="16" stroke="#4A5568" stroke-width="3"/>

      <!-- Step 3: Plated -->
      <circle cx="184" cy="16" r="14" fill="#334155"/>
      <text x="184" y="21" font-size="10" font-weight="800" fill="#94A3B8" text-anchor="middle">3</text>
      <text x="184" y="44" font-size="9" font-weight="700" fill="#94A3B8" text-anchor="middle">Plated</text>

      <!-- Connecting line 3 -->
      <line x1="198" y1="16" x2="254" y2="16" stroke="#4A5568" stroke-width="3"/>

      <!-- Step 4: Served -->
      <circle cx="268" cy="16" r="14" fill="#334155"/>
      <text x="268" y="21" font-size="10" font-weight="800" fill="#94A3B8" text-anchor="middle">4</text>
      <text x="268" y="44" font-size="9" font-weight="700" fill="#94A3B8" text-anchor="middle">Served</text>
    </g>
  </g>

  <!-- Real-Time Sync Indicator -->
  <g transform="translate(20, 356)" filter="url(#shadow)">
    <rect width="350" height="52" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <circle cx="32" cy="26" r="6" fill="#15803D"/>
    <text x="48" y="24" font-size="11" font-weight="800" fill="#1A1D20">Offline-Resilient Real-Time Sync</text>
    <text x="48" y="38" font-size="10" fill="#4A5568">Auto-reconnects and syncs queue if Wi-Fi drops</text>
  </g>

  <!-- Order Items Summary Card -->
  <g transform="translate(20, 426)" filter="url(#shadow)">
    <rect width="350" height="280" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="20" y="32" font-size="14" font-weight="800" fill="#1A1D20">Ordered Dishes</text>
    <line x1="20" y1="46" x2="330" y2="46" stroke="#E2E8F0" stroke-width="1"/>

    <!-- Item 1 -->
    <text x="20" y="74" font-size="13" font-weight="700" fill="#1A1D20">1x Royal Paneer Makhani</text>
    <text x="20" y="90" font-size="10" fill="#718096">Medium Spice · Pure Desi Ghee</text>
    <text x="330" y="80" font-size="13" font-weight="800" fill="#E65100" text-anchor="end">₹380</text>

    <!-- Item 2 -->
    <text x="20" y="124" font-size="13" font-weight="700" fill="#1A1D20">1x Dal Baati Churma</text>
    <text x="20" y="140" font-size="10" fill="#718096">Traditional Ayurvedic Preparation</text>
    <text x="330" y="130" font-size="13" font-weight="800" fill="#E65100" text-anchor="end">₹420</text>

    <!-- Subtotal & Taxes -->
    <line x1="20" y1="164" x2="330" y2="164" stroke="#E2E8F0" stroke-width="1"/>
    <text x="20" y="188" font-size="11" fill="#4A5568">Subtotal</text>
    <text x="330" y="188" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="end">₹800.00</text>
    <text x="20" y="210" font-size="11" fill="#4A5568">GST (5%)</text>
    <text x="330" y="210" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="end">₹40.00</text>

    <line x1="20" y1="228" x2="330" y2="228" stroke="#D4AF37" stroke-width="1"/>
    <text x="20" y="254" font-size="15" font-weight="800" fill="#1A1D20">Total Bill</text>
    <text x="330" y="254" font-size="17" font-weight="800" fill="#E65100" text-anchor="end">₹840.00</text>
  </g>

  <!-- Need Assistance Button -->
  <g transform="translate(20, 726)">
    <rect width="350" height="48" rx="16" fill="#2C3E2D"/>
    <text x="175" y="29" font-size="12" font-weight="800" fill="#F3E5AB" text-anchor="middle">🛎️ Call Floor Waiter to Table 04</text>
  </g>

  <!-- Home Indicator -->
  <rect x="135" y="828" width="120" height="4" rx="2" fill="#1A1D20" opacity="0.3"/>
</svg>`;
  };

  // =========================================================================
  // PAGE 3: Kitchen Display System (KDS) (800 x 600)
  // =========================================================================
  const getKdsSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#0F172A; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="kdsShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#000000" flood-opacity="0.3"/>
    </filter>
  </defs>

  <!-- Dark Mode Canvas -->
  <rect width="800" height="600" fill="#0F172A"/>

  <!-- KDS Top App Bar -->
  <rect width="800" height="64" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <text x="24" y="38" font-size="18" font-weight="800" fill="#F8FAFC" font-family="'Yatra One', serif">Kitchen Operations Display (KDS)</text>
  <text x="420" y="38" font-size="11" font-weight="700" fill="#94A3B8">Live Order Pipeline · 3 Active Tickets</text>

  <!-- Sound and Filter Controls -->
  <rect x="660" y="16" width="116" height="32" rx="10" fill="#334155"/>
  <text x="718" y="36" font-size="11" font-weight="700" fill="#E2E8F0" text-anchor="middle">🔊 Sound Alert: ON</text>

  <!-- TICKET 1: Rush Dine-In (Table 04) -->
  <g transform="translate(24, 88)" filter="url(#kdsShadow)">
    <rect width="232" height="480" rx="16" fill="#1E293B" stroke="#F59E0B" stroke-width="2"/>
    
    <!-- Ticket Header -->
    <rect width="232" height="68" rx="16 16 0 0" fill="#B45309"/>
    <text x="16" y="28" font-size="10" font-weight="800" fill="#FEF3C7" letter-spacing="1">DINE-IN · RUSH</text>
    <text x="16" y="52" font-size="18" font-weight="800" fill="#FFFFFF">Table 04</text>
    <rect x="156" y="18" width="60" height="28" rx="8" fill="#78350F"/>
    <text x="186" y="36" font-size="12" font-weight="800" fill="#FDE68A" text-anchor="middle">⏳ 08m</text>

    <!-- Ticket Items -->
    <g transform="translate(16, 88)">
      <text x="0" y="18" font-size="14" font-weight="800" fill="#F8FAFC">2x Royal Paneer Makhani</text>
      <text x="0" y="34" font-size="11" font-weight="700" fill="#F59E0B">🌶️ Medium Spice · No Onion/Garlic</text>

      <line x1="0" y1="52" x2="200" y2="52" stroke="#334155" stroke-width="1"/>

      <text x="0" y="74" font-size="14" font-weight="800" fill="#F8FAFC">4x Butter Tandoori Roti</text>
      <text x="0" y="90" font-size="11" fill="#94A3B8">Crispy · Extra Cow Ghee</text>

      <line x1="0" y1="108" x2="200" y2="108" stroke="#334155" stroke-width="1"/>

      <text x="0" y="130" font-size="14" font-weight="800" fill="#F8FAFC">1x Dal Baati Churma</text>
      <text x="0" y="146" font-size="11" fill="#94A3B8">Standard Ayurvedic Recipe</text>
    </g>

    <!-- Actions -->
    <g transform="translate(16, 412)">
      <rect width="96" height="42" rx="10" fill="#334155"/>
      <text x="48" y="26" font-size="11" font-weight="700" fill="#E2E8F0" text-anchor="middle">Bump Step</text>

      <rect x="104" y="0" width="96" height="42" rx="10" fill="#15803D"/>
      <text x="152" y="26" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">Ready ✓</text>
    </g>
  </g>

  <!-- TICKET 2: Standard Order (Table 12) -->
  <g transform="translate(284, 88)" filter="url(#kdsShadow)">
    <rect width="232" height="480" rx="16" fill="#1E293B" stroke="#3B82F6" stroke-width="1.5"/>
    
    <rect width="232" height="68" rx="16 16 0 0" fill="#1D4ED8"/>
    <text x="16" y="28" font-size="10" font-weight="800" fill="#DBEAFE" letter-spacing="1">DINE-IN</text>
    <text x="16" y="52" font-size="18" font-weight="800" fill="#FFFFFF">Table 12</text>
    <rect x="156" y="18" width="60" height="28" rx="8" fill="#1E3A8A"/>
    <text x="186" y="36" font-size="12" font-weight="800" fill="#BFDBFE" text-anchor="middle">⏳ 04m</text>

    <g transform="translate(16, 88)">
      <text x="0" y="18" font-size="14" font-weight="800" fill="#F8FAFC">1x Kashmiri Kheer</text>
      <text x="0" y="34" font-size="11" fill="#94A3B8">Chilled · Saffron Pistachio</text>

      <line x1="0" y1="52" x2="200" y2="52" stroke="#334155" stroke-width="1"/>

      <text x="0" y="74" font-size="14" font-weight="800" fill="#F8FAFC">2x Masala Chaas</text>
      <text x="0" y="90" font-size="11" fill="#94A3B8">Roasted Jeera & Mint</text>
    </g>

    <g transform="translate(16, 412)">
      <rect width="96" height="42" rx="10" fill="#334155"/>
      <text x="48" y="26" font-size="11" font-weight="700" fill="#E2E8F0" text-anchor="middle">Bump Step</text>

      <rect x="104" y="0" width="96" height="42" rx="10" fill="#15803D"/>
      <text x="152" y="26" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">Ready ✓</text>
    </g>
  </g>

  <!-- TICKET 3: Completed Ready Ticket (Table 02) -->
  <g transform="translate(544, 88)" filter="url(#kdsShadow)">
    <rect width="232" height="480" rx="16" fill="#1E293B" stroke="#10B981" stroke-width="1.5"/>
    
    <rect width="232" height="68" rx="16 16 0 0" fill="#047857"/>
    <text x="16" y="28" font-size="10" font-weight="800" fill="#D1FAE5" letter-spacing="1">READY FOR DISPATCH</text>
    <text x="16" y="52" font-size="18" font-weight="800" fill="#FFFFFF">Table 02</text>
    <rect x="156" y="18" width="60" height="28" rx="8" fill="#065F46"/>
    <text x="186" y="36" font-size="12" font-weight="800" fill="#A7F3D0" text-anchor="middle">PLATED</text>

    <g transform="translate(16, 88)">
      <text x="0" y="18" font-size="14" font-weight="800" fill="#F8FAFC">3x Special Shahi Thali</text>
      <text x="0" y="34" font-size="11" fill="#10B981">✓ All items plated & verified</text>
    </g>

    <g transform="translate(16, 412)">
      <rect width="200" height="42" rx="10" fill="#047857"/>
      <text x="100" y="26" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">Dispatch to Waiter →</text>
    </g>
  </g>
</svg>`;
  };

  // =========================================================================
  // PAGE 4: Front Desk Cash Register & Tender Change (800 x 600)
  // =========================================================================
  const getCashRegisterSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="cashShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1D20" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="800" height="600" fill="#FAF7F2"/>

  <!-- Top App Header -->
  <rect width="800" height="64" fill="#2C3E2D"/>
  <text x="24" y="38" font-size="18" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Front Desk Cash Register & Tender POS</text>
  <text x="440" y="38" font-size="11" fill="#F3E5AB">Offline Cash Drawer Sync · Foodie Bite POS</text>

  <!-- Left Column: Bill Summary Card -->
  <g transform="translate(24, 88)" filter="url(#cashShadow)">
    <rect width="360" height="480" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <text x="24" y="36" font-size="14" font-weight="800" fill="#1A1D20">Active Bill Settlement</text>
    <text x="24" y="56" font-size="11" fill="#718096">Table 04 · Guest: Acharya Das</text>
    <line x1="24" y1="72" x2="336" y2="72" stroke="#E2E8F0" stroke-width="1"/>

    <text x="24" y="104" font-size="13" font-weight="700" fill="#1A1D20">Royal Paneer Makhani</text>
    <text x="336" y="104" font-size="13" font-weight="700" fill="#1A1D20" text-anchor="end">₹380.00</text>

    <text x="24" y="136" font-size="13" font-weight="700" fill="#1A1D20">Rajasthani Dal Baati Churma</text>
    <text x="336" y="136" font-size="13" font-weight="700" fill="#1A1D20" text-anchor="end">₹420.00</text>

    <text x="24" y="168" font-size="13" font-weight="700" fill="#1A1D20">GST (5%)</text>
    <text x="336" y="168" font-size="13" font-weight="700" fill="#1A1D20" text-anchor="end">₹40.00</text>

    <line x1="24" y1="192" x2="336" y2="192" stroke="#D4AF37" stroke-width="1.5"/>

    <!-- Total Bill Box -->
    <rect x="24" y="212" width="312" height="72" rx="14" fill="#FAF7F2" stroke="#D4AF37" stroke-width="1"/>
    <text x="40" y="238" font-size="11" font-weight="800" fill="#4A5568" letter-spacing="1">NET AMOUNT DUE</text>
    <text x="40" y="268" font-size="26" font-weight="800" fill="#E65100">₹840.00</text>

    <!-- Cash Tendered Box -->
    <rect x="24" y="300" width="312" height="64" rx="14" fill="#F0FDF4" stroke="#86EFAC" stroke-width="1"/>
    <text x="40" y="324" font-size="11" font-weight="800" fill="#166534">CASH TENDERED</text>
    <text x="40" y="350" font-size="22" font-weight="800" fill="#15803D">₹1,000.00</text>

    <!-- Return Change Box -->
    <rect x="24" y="380" width="312" height="76" rx="14" fill="#FEF3C7" stroke="#FCD34D" stroke-width="1.5"/>
    <text x="40" y="406" font-size="11" font-weight="800" fill="#92400E">RETURN CASH CHANGE</text>
    <text x="40" y="438" font-size="26" font-weight="800" fill="#B45309">₹160.00</text>
  </g>

  <!-- Right Column: Currency Denomination & Tender Keypad -->
  <g transform="translate(416, 88)" filter="url(#cashShadow)">
    <rect width="360" height="480" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <text x="24" y="36" font-size="14" font-weight="800" fill="#1A1D20">Denomination Tender Calculator</text>
    <text x="24" y="56" font-size="11" fill="#718096">Tap notes received to calculate change instantly</text>
    <line x1="24" y1="72" x2="336" y2="72" stroke="#E2E8F0" stroke-width="1"/>

    <!-- Denomination Buttons -->
    <g transform="translate(24, 96)">
      <!-- 500 Note -->
      <rect width="144" height="64" rx="12" fill="#E0F2FE" stroke="#38BDF8" stroke-width="1.5"/>
      <text x="72" y="32" font-size="16" font-weight="800" fill="#0369A1" text-anchor="middle">₹500</text>
      <text x="72" y="48" font-size="10" font-weight="700" fill="#0284C7" text-anchor="middle">2x Note (₹1,000)</text>

      <!-- 200 Note -->
      <rect x="168" y="0" width="144" height="64" rx="12" fill="#FEF9C3" stroke="#FACC15" stroke-width="1.5"/>
      <text x="240" y="32" font-size="16" font-weight="800" fill="#854D0E" text-anchor="middle">₹200</text>
      <text x="240" y="48" font-size="10" font-weight="700" fill="#A16207" text-anchor="middle">+ Add Note</text>

      <!-- 100 Note -->
      <rect x="0" y="80" width="144" height="64" rx="12" fill="#EDE9FE" stroke="#C084FC" stroke-width="1.5"/>
      <text x="72" y="112" font-size="16" font-weight="800" fill="#6B21A8" text-anchor="middle">₹100</text>
      <text x="72" y="128" font-size="10" font-weight="700" fill="#7E22CE" text-anchor="middle">+ Add Note</text>

      <!-- 50 Note -->
      <rect x="168" y="80" width="144" height="64" rx="12" fill="#CCFBF1" stroke="#2DD4BF" stroke-width="1.5"/>
      <text x="240" y="112" font-size="16" font-weight="800" fill="#0F766E" text-anchor="middle">₹50</text>
      <text x="240" y="128" font-size="10" font-weight="700" fill="#14B8A6" text-anchor="middle">+ Add Note</text>
    </g>

    <!-- Tender Actions -->
    <g transform="translate(24, 380)">
      <rect width="144" height="48" rx="14" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
      <text x="72" y="29" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">🖨️ Print Slip</text>

      <rect x="168" y="0" width="144" height="48" rx="14" fill="#15803D"/>
      <text x="240" y="29" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">Collect & Close ✓</text>
    </g>
  </g>
</svg>`;
  };

  // =========================================================================
  // PAGE 5: Restaurant Onboarding Wizard (800 x 600)
  // =========================================================================
  const getRegisterWizardSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="wizShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1D20" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="800" height="600" fill="#FAF7F2"/>

  <!-- Top Hero Bar -->
  <rect width="800" height="64" fill="#1E2B1F"/>
  <text x="24" y="38" font-size="18" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Foodie Bite Restaurant Onboarding</text>
  <text x="440" y="38" font-size="11" fill="#F3E5AB">Self-Serve Multi-Tenant Registration Flow</text>

  <!-- Step Progress Bar -->
  <g transform="translate(100, 88)">
    <circle cx="20" cy="20" r="16" fill="#15803D"/>
    <text x="20" y="25" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">1</text>
    <text x="20" y="48" font-size="10" font-weight="700" fill="#15803D" text-anchor="middle">Brand</text>

    <line x1="42" y1="20" x2="178" y2="20" stroke="#15803D" stroke-width="3"/>

    <circle cx="200" cy="20" r="16" fill="#D4AF37"/>
    <text x="200" y="25" font-size="12" font-weight="800" fill="#1E2B1F" text-anchor="middle">2</text>
    <text x="200" y="48" font-size="10" font-weight="800" fill="#D4AF37" text-anchor="middle">Menu Archetype</text>

    <line x1="222" y1="20" x2="358" y2="20" stroke="#CBD5E1" stroke-width="3"/>

    <circle cx="380" cy="20" r="16" fill="#94A3B8"/>
    <text x="380" y="25" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">3</text>
    <text x="380" y="48" font-size="10" font-weight="700" fill="#94A3B8" text-anchor="middle">Floor & QR</text>

    <line x1="402" y1="20" x2="538" y2="20" stroke="#CBD5E1" stroke-width="3"/>

    <circle cx="560" cy="20" r="16" fill="#94A3B8"/>
    <text x="560" y="25" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">4</text>
    <text x="560" y="48" font-size="10" font-weight="700" fill="#94A3B8" text-anchor="middle">Go Live</text>
  </g>

  <!-- Step Form Card -->
  <g transform="translate(100, 160)" filter="url(#wizShadow)">
    <rect width="600" height="380" rx="24" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <text x="32" y="40" font-size="18" font-weight="800" fill="#1A1D20">Step 2: Choose Your Culinary Archetype</text>
    <text x="32" y="60" font-size="12" fill="#718096">Preconfigures categories, dietary tags & icons suited to your kitchen.</text>

    <!-- Archetype 1: Sattvic Pure Veg (Selected) -->
    <rect x="32" y="90" width="256" height="180" rx="16" fill="#F0FDF4" stroke="#15803D" stroke-width="2"/>
    <circle cx="56" cy="116" r="10" fill="#15803D"/>
    <text x="56" y="120" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">✓</text>
    <text x="76" y="120" font-size="14" font-weight="800" fill="#166534">Sattvic & Pure Veg</text>
    <text x="56" y="152" font-size="11" fill="#15803D">Zero onion/garlic support, Ayurvedic dosha filters, pure desi ghee badges.</text>
    <rect x="56" y="220" width="80" height="24" rx="8" fill="#15803D"/>
    <text x="96" y="236" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Selected</text>

    <!-- Archetype 2: Multi-Cuisine Diner -->
    <rect x="312" y="90" width="256" height="180" rx="16" fill="#FAF7F2" stroke="#CBD5E1" stroke-width="1"/>
    <circle cx="336" cy="116" r="10" fill="#94A3B8"/>
    <text x="356" y="120" font-size="14" font-weight="800" fill="#1A1D20">Multi-Cuisine Bistro</text>
    <text x="336" y="152" font-size="11" fill="#4A5568">Non-veg & veg separation, spice meters, mocktails & beverage grids.</text>
    <rect x="336" y="220" width="80" height="24" rx="8" fill="#E2E8F0"/>
    <text x="376" y="236" font-size="10" font-weight="800" fill="#475569" text-anchor="middle">Select</text>

    <!-- Navigation Buttons -->
    <line x1="32" y1="300" x2="568" y2="300" stroke="#E2E8F0" stroke-width="1"/>
    <rect x="32" y="320" width="110" height="42" rx="12" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
    <text x="87" y="346" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">← Back</text>

    <rect x="458" y="320" width="110" height="42" rx="12" fill="#E65100"/>
    <text x="513" y="346" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">Continue →</text>
  </g>
</svg>`;
  };

  // =========================================================================
  // PAGE 6: Super Admin Overview & Platform Health (900 x 600)
  // =========================================================================
  const getSuperAdminSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600" style="background:#0F172A; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="saShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000000" flood-opacity="0.3"/>
    </filter>
  </defs>

  <rect width="900" height="600" fill="#0F172A"/>

  <!-- Top Hero Header -->
  <rect width="900" height="64" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <text x="24" y="38" font-size="18" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Platform Super Admin Control Plane</text>
  <rect x="420" y="20" width="120" height="26" rx="8" fill="#15803D" opacity="0.3"/>
  <text x="480" y="37" font-size="10" font-weight="800" fill="#4ADE80" text-anchor="middle">● System 99.98% SLA</text>

  <!-- 4 Health & Metric KPI Cards -->
  <g transform="translate(24, 84)">
    <rect width="202" height="90" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="28" font-size="10" font-weight="800" fill="#94A3B8" letter-spacing="1">REGISTERED TENANTS</text>
    <text x="16" y="60" font-size="26" font-weight="800" fill="#FFFFFF">24</text>
    <text x="16" y="78" font-size="10" font-weight="700" fill="#4ADE80">22 Active · 2 Pending</text>

    <rect x="218" y="0" width="202" height="90" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="234" y="28" font-size="10" font-weight="800" fill="#94A3B8" letter-spacing="1">QR TABLE TRAFFIC</text>
    <text x="234" y="60" font-size="26" font-weight="800" fill="#F59E0B">14,820</text>
    <text x="234" y="78" font-size="10" fill="#94A3B8">Scans across 180 tables</text>

    <rect x="436" y="0" width="202" height="90" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="452" y="28" font-size="10" font-weight="800" fill="#94A3B8" letter-spacing="1">API / DB LATENCY</text>
    <text x="452" y="60" font-size="26" font-weight="800" fill="#38BDF8">24 ms</text>
    <text x="452" y="78" font-size="10" font-weight="700" fill="#4ADE80">Firestore Cloud Sync Healthy</text>

    <rect x="654" y="0" width="222" height="90" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="670" y="28" font-size="10" font-weight="800" fill="#94A3B8" letter-spacing="1">ONBOARDING VELOCITY</text>
    <text x="670" y="60" font-size="26" font-weight="800" fill="#C084FC">94.2%</text>
    <text x="670" y="78" font-size="10" fill="#94A3B8">Signup-to-first-order rate</text>
  </g>

  <!-- Tenant Management Table Card -->
  <g transform="translate(24, 194)" filter="url(#saShadow)">
    <rect width="852" height="380" rx="18" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    
    <!-- Table Header -->
    <rect width="852" height="44" rx="18 18 0 0" fill="#0F172A"/>
    <text x="24" y="27" font-size="11" font-weight="800" fill="#94A3B8">RESTAURANT TENANT</text>
    <text x="280" y="27" font-size="11" font-weight="800" fill="#94A3B8">OWNER / EMAIL</text>
    <text x="480" y="27" font-size="11" font-weight="800" fill="#94A3B8">STATUS</text>
    <text x="590" y="27" font-size="11" font-weight="800" fill="#94A3B8">CREATED</text>
    <text x="730" y="27" font-size="11" font-weight="800" fill="#94A3B8">QUICK ACTIONS</text>

    <!-- Row 1: Sri Harivansh Kitchens -->
    <g transform="translate(0, 44)">
      <text x="24" y="32" font-size="13" font-weight="800" fill="#FFFFFF">Sri Harivansh Kitchens</text>
      <text x="24" y="48" font-size="10" fill="#94A3B8">slug: /sri-harivansh · 16 tables</text>
      
      <text x="280" y="32" font-size="12" font-weight="700" fill="#F8FAFC">Acharya Sri Harivansh Das</text>
      <text x="280" y="48" font-size="10" fill="#94A3B8">owner@sriharivansh.com</text>

      <rect x="480" y="20" width="70" height="24" rx="8" fill="#065F46"/>
      <text x="515" y="36" font-size="10" font-weight="800" fill="#6EE7B7" text-anchor="middle">ACTIVE</text>

      <text x="590" y="36" font-size="11" font-weight="700" fill="#E2E8F0">Oct 24, 2025</text>

      <!-- Action Buttons -->
      <rect x="710" y="18" width="60" height="26" rx="8" fill="#0284C7"/>
      <text x="740" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Verify ✓</text>

      <rect x="778" y="18" width="60" height="26" rx="8" fill="#B91C1C"/>
      <text x="808" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Suspend</text>
    </g>

    <line x1="24" y1="114" x2="828" y2="114" stroke="#334155" stroke-width="1"/>

    <!-- Row 2: Vrindavan Govinda Bhojanalaya -->
    <g transform="translate(0, 114)">
      <text x="24" y="32" font-size="13" font-weight="800" fill="#FFFFFF">Govinda Sattvic Bhojanalaya</text>
      <text x="24" y="48" font-size="10" fill="#94A3B8">slug: /govinda · 24 tables</text>
      
      <text x="280" y="32" font-size="12" font-weight="700" fill="#F8FAFC">Radha Govind Ji</text>
      <text x="280" y="48" font-size="10" fill="#94A3B8">manager@govindabhoj.com</text>

      <rect x="480" y="20" width="70" height="24" rx="8" fill="#065F46"/>
      <text x="515" y="36" font-size="10" font-weight="800" fill="#6EE7B7" text-anchor="middle">ACTIVE</text>

      <text x="590" y="36" font-size="11" font-weight="700" fill="#E2E8F0">Nov 12, 2025</text>

      <rect x="710" y="18" width="60" height="26" rx="8" fill="#0284C7"/>
      <text x="740" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Verify ✓</text>

      <rect x="778" y="18" width="60" height="26" rx="8" fill="#B91C1C"/>
      <text x="808" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Suspend</text>
    </g>

    <line x1="24" y1="184" x2="828" y2="184" stroke="#334155" stroke-width="1"/>

    <!-- Row 3: Jaipur Heritage Thali (Pending Verification) -->
    <g transform="translate(0, 184)">
      <text x="24" y="32" font-size="13" font-weight="800" fill="#FFFFFF">Jaipur Heritage Thali</text>
      <text x="24" y="48" font-size="10" fill="#94A3B8">slug: /jaipur-thali · 12 tables</text>
      
      <text x="280" y="32" font-size="12" font-weight="700" fill="#F8FAFC">Vikram Singh Rathore</text>
      <text x="280" y="48" font-size="10" fill="#94A3B8">vikram@jaipurthali.in</text>

      <rect x="480" y="20" width="70" height="24" rx="8" fill="#78350F"/>
      <text x="515" y="36" font-size="10" font-weight="800" fill="#FDE68A" text-anchor="middle">PENDING</text>

      <text x="590" y="36" font-size="11" font-weight="700" fill="#E2E8F0">Dec 01, 2025</text>

      <rect x="710" y="18" width="60" height="26" rx="8" fill="#15803D"/>
      <text x="740" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Verify ✓</text>

      <rect x="778" y="18" width="60" height="26" rx="8" fill="#B91C1C"/>
      <text x="808" y="35" font-size="10" font-weight="800" fill="#FFFFFF" text-anchor="middle">Suspend</text>
    </g>
  </g>
</svg>`;
  };

  // =========================================================================
  // PAGE 7: Owner Menu Catalog Builder (800 x 600)
  // =========================================================================
  const getMenuBuilderSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="mbShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#1A1D20" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="800" height="600" fill="#FAF7F2"/>

  <!-- Top Header -->
  <rect width="800" height="64" fill="#2C3E2D"/>
  <text x="24" y="38" font-size="18" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Restaurant Menu & 86 Catalog Builder</text>
  <rect x="660" y="16" width="116" height="32" rx="10" fill="#E65100"/>
  <text x="718" y="36" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">+ Add New Dish</text>

  <!-- Left Column: Category Hierarchy Sidebar -->
  <g transform="translate(24, 88)" filter="url(#mbShadow)">
    <rect width="220" height="480" rx="18" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="20" y="34" font-size="12" font-weight="800" fill="#1A1D20" letter-spacing="1">MENU CATEGORIES</text>

    <!-- Cat 1 (Active) -->
    <rect x="12" y="52" width="196" height="40" rx="10" fill="#2C3E2D"/>
    <text x="28" y="76" font-size="12" font-weight="800" fill="#F3E5AB">Main Course (14)</text>

    <!-- Cat 2 -->
    <rect x="12" y="100" width="196" height="40" rx="10" fill="#FAF7F2"/>
    <text x="28" y="124" font-size="12" font-weight="700" fill="#4A5568">Appetizers (8)</text>

    <!-- Cat 3 -->
    <rect x="12" y="148" width="196" height="40" rx="10" fill="#FAF7F2"/>
    <text x="28" y="172" font-size="12" font-weight="700" fill="#4A5568">Tandoori Breads (6)</text>

    <!-- Cat 4 -->
    <rect x="12" y="196" width="196" height="40" rx="10" fill="#FAF7F2"/>
    <text x="28" y="220" font-size="12" font-weight="700" fill="#4A5568">Ayurvedic Desserts (5)</text>

    <rect x="12" y="420" width="196" height="38" rx="10" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1"/>
    <text x="110" y="444" font-size="11" font-weight="700" fill="#475569" text-anchor="middle">+ New Category</text>
  </g>

  <!-- Right Column: Dish Items with 86 Out-of-Stock Toggle Switches -->
  <g transform="translate(268, 88)" filter="url(#mbShadow)">
    <rect width="508" height="480" rx="18" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <text x="24" y="34" font-size="14" font-weight="800" fill="#1A1D20">Main Course Dishes (14 Items)</text>
    <text x="24" y="52" font-size="11" fill="#718096">Instant 86 toggle updates diner menu in 100ms</text>
    <line x1="24" y1="66" x2="484" y2="66" stroke="#E2E8F0" stroke-width="1"/>

    <!-- Dish 1 -->
    <g transform="translate(24, 82)">
      <text x="0" y="20" font-size="14" font-weight="800" fill="#1A1D20">Royal Paneer Makhani</text>
      <text x="0" y="36" font-size="11" fill="#718096">₹380.00 · Sattvic Pure Veg · Mild Spice</text>
      
      <!-- 86 Toggle (Active / In Stock) -->
      <rect x="360" y="6" width="50" height="26" rx="13" fill="#15803D"/>
      <circle cx="397" cy="19" r="10" fill="#FFFFFF"/>
      <text x="420" y="23" font-size="10" font-weight="800" fill="#15803D">LIVE</text>
    </g>

    <line x1="24" y1="140" x2="484" y2="140" stroke="#E2E8F0" stroke-width="1"/>

    <!-- Dish 2 -->
    <g transform="translate(24, 156)">
      <text x="0" y="20" font-size="14" font-weight="800" fill="#1A1D20">Rajasthani Dal Baati Churma</text>
      <text x="0" y="36" font-size="11" fill="#718096">₹420.00 · Pure Cow Ghee · Chef Special</text>
      
      <rect x="360" y="6" width="50" height="26" rx="13" fill="#15803D"/>
      <circle cx="397" cy="19" r="10" fill="#FFFFFF"/>
      <text x="420" y="23" font-size="10" font-weight="800" fill="#15803D">LIVE</text>
    </g>

    <line x1="24" y1="214" x2="484" y2="214" stroke="#E2E8F0" stroke-width="1"/>

    <!-- Dish 3: 86'd Out of Stock -->
    <g transform="translate(24, 230)">
      <text x="0" y="20" font-size="14" font-weight="800" fill="#64748B">Malai Kofta Deluxe (86'D)</text>
      <text x="0" y="36" font-size="11" fill="#94A3B8">₹390.00 · Cottage cheese dumplings</text>
      
      <!-- Toggle OFF -->
      <rect x="360" y="6" width="50" height="26" rx="13" fill="#94A3B8"/>
      <circle cx="373" cy="19" r="10" fill="#FFFFFF"/>
      <text x="420" y="23" font-size="10" font-weight="800" fill="#EF4444">86'D</text>
    </g>
  </g>
</svg>`;
  };

  // =========================================================================
  // PAGE 8: Table QR Standee Print Card (400 x 600)
  // =========================================================================
  const getQrStandeeSvg = (): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" style="background:#FAF7F2; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="qrShadow" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#1A1D20" flood-opacity="0.12"/>
    </filter>
    <linearGradient id="goldFiligree" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F3E5AB"/>
      <stop offset="50%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#9A7D0A"/>
    </linearGradient>
  </defs>

  <!-- Acrylic Standee Card Background -->
  <rect width="400" height="600" rx="32" fill="#FAF7F2" stroke="url(#goldFiligree)" stroke-width="4"/>

  <!-- Ornate Inner Frame -->
  <rect x="16" y="16" width="368" height="568" rx="24" fill="none" stroke="#D4AF37" stroke-width="1.5" stroke-dasharray="4 2"/>

  <!-- Brand Emblem Top -->
  <circle cx="200" cy="74" r="28" fill="#1E2B1F" stroke="#D4AF37" stroke-width="2"/>
  <text x="200" y="80" font-size="20" font-weight="800" fill="#F3E5AB" text-anchor="middle" font-family="'Yatra One', serif">SH</text>

  <text x="200" y="126" font-size="11" font-weight="800" fill="#9A7D0A" text-anchor="middle" letter-spacing="2">SRI HARIVANSH KITCHENS</text>
  <text x="200" y="152" font-size="22" font-weight="800" fill="#1E2B1F" text-anchor="middle" font-family="'Yatra One', serif">Scan for Digital Menu</text>
  <text x="200" y="172" font-size="11" fill="#4A5568" text-anchor="middle">Browse 100% Sattvic Dishes & Order Live</text>

  <!-- Central High-Contrast QR Code Standee Area -->
  <g transform="translate(75, 200)" filter="url(#qrShadow)">
    <rect width="250" height="250" rx="20" fill="#FFFFFF" stroke="#D4AF37" stroke-width="2"/>
    
    <!-- Stylized Functional High-Contrast QR Matrix -->
    <!-- Corner Finder Patterns -->
    <rect x="25" y="25" width="55" height="55" rx="8" fill="#1A1D20"/>
    <rect x="35" y="35" width="35" height="35" rx="4" fill="#FFFFFF"/>
    <rect x="43" y="43" width="19" height="19" rx="2" fill="#1A1D20"/>

    <rect x="170" y="25" width="55" height="55" rx="8" fill="#1A1D20"/>
    <rect x="180" y="35" width="35" height="35" rx="4" fill="#FFFFFF"/>
    <rect x="188" y="43" width="19" height="19" rx="2" fill="#1A1D20"/>

    <rect x="25" y="170" width="55" height="55" rx="8" fill="#1A1D20"/>
    <rect x="35" y="180" width="35" height="35" rx="4" fill="#FFFFFF"/>
    <rect x="43" y="188" width="19" height="19" rx="2" fill="#1A1D20"/>

    <!-- Data Blocks -->
    <rect x="95" y="30" width="14" height="14" fill="#1A1D20"/>
    <rect x="115" y="30" width="14" height="14" fill="#1A1D20"/>
    <rect x="135" y="30" width="14" height="14" fill="#1A1D20"/>
    <rect x="95" y="55" width="14" height="14" fill="#1A1D20"/>
    <rect x="125" y="55" width="14" height="14" fill="#1A1D20"/>
    <rect x="145" y="55" width="14" height="14" fill="#1A1D20"/>

    <rect x="30" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="60" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="90" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="120" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="150" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="180" y="95" width="14" height="14" fill="#1A1D20"/>
    <rect x="205" y="95" width="14" height="14" fill="#1A1D20"/>

    <!-- Center Foodie Bite / SH Emblem -->
    <rect x="95" y="95" width="60" height="60" rx="12" fill="#1E2B1F" stroke="#D4AF37" stroke-width="2"/>
    <text x="125" y="132" font-size="16" font-weight="800" fill="#F3E5AB" text-anchor="middle" font-family="'Yatra One', serif">SH</text>

    <rect x="30" y="125" width="14" height="14" fill="#1A1D20"/>
    <rect x="55" y="125" width="14" height="14" fill="#1A1D20"/>
    <rect x="175" y="125" width="14" height="14" fill="#1A1D20"/>
    <rect x="200" y="125" width="14" height="14" fill="#1A1D20"/>

    <rect x="95" y="170" width="14" height="14" fill="#1A1D20"/>
    <rect x="115" y="170" width="14" height="14" fill="#1A1D20"/>
    <rect x="145" y="170" width="14" height="14" fill="#1A1D20"/>
    <rect x="175" y="170" width="14" height="14" fill="#1A1D20"/>
    <rect x="205" y="170" width="14" height="14" fill="#1A1D20"/>

    <rect x="95" y="200" width="14" height="14" fill="#1A1D20"/>
    <rect x="125" y="200" width="14" height="14" fill="#1A1D20"/>
    <rect x="155" y="200" width="14" height="14" fill="#1A1D20"/>
    <rect x="185" y="200" width="14" height="14" fill="#1A1D20"/>
  </g>

  <!-- Table Number Plaque -->
  <g transform="translate(110, 474)">
    <rect width="180" height="42" rx="14" fill="#1E2B1F" stroke="#D4AF37" stroke-width="1.5"/>
    <text x="90" y="26" font-size="14" font-weight="800" fill="#F3E5AB" text-anchor="middle" font-family="'Yatra One', serif">DINING TABLE 04</text>
  </g>

  <!-- Wi-Fi & Footer Details -->
  <text x="200" y="544" font-size="10" font-weight="700" fill="#4A5568" text-anchor="middle">Complimentary Guest Wi-Fi: "Harivansh_Guest"</text>
  <text x="200" y="560" font-size="9" fill="#718096" text-anchor="middle">Powered by Foodie Bite Multi-Tenant QR Platform</text>
</svg>`;
  };

  // -------------------------------------------------------------
  // Master Registry of 16 Core Platform Page Blueprints Across 5 Folders
  // -------------------------------------------------------------
  const pages: PageDesignBlueprint[] = [
    // FOLDER 1: Super Admin Panel
    {
      id: 'super-admin-modular-grid',
      name: 'Super Admin 3-Column Executive Grid (Figma Artboard)',
      category: 'super-admin',
      folderName: 'Super Admin Panel',
      route: '/super-admin',
      viewport: '1440 x 960 (Desktop Executive Artboard)',
      width: 1440,
      height: 960,
      description: 'Sovereign 3-column dashboard grid with vital metric cards, live kitchen KDS queue alerts, and staff RBAC roster.',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      generateSvg: getSuperAdminModular3ColumnSvg
    },
    {
      id: 'super-admin-plane',
      name: 'Super Admin Health & Tenants Control Plane',
      category: 'super-admin',
      folderName: 'Super Admin Panel',
      route: '/admin?mode=super-admin',
      viewport: '900 x 600 (Desktop Plane)',
      width: 900,
      height: 600,
      description: 'Platform control plane with SLA health cards, tenant table, creation dates, and verify/suspend actions.',
      icon: <ShieldCheck className="w-4 h-4 text-sky-500" />,
      generateSvg: getSuperAdminSvg
    },
    {
      id: 'super-admin-audit',
      name: 'Platform Audit Trail & Security Logs',
      category: 'super-admin',
      folderName: 'Super Admin Panel',
      route: '/admin?mode=super-admin&tab=audit',
      viewport: '900 x 600 (Desktop Plane)',
      width: 900,
      height: 600,
      description: 'Tamper-evident system activity log with actor roles, tenant partitions, severity badges, and export.',
      icon: <FileText className="w-4 h-4 text-indigo-400" />,
      generateSvg: getSuperAdminAuditSvg
    },
    {
      id: 'super-admin-creds',
      name: 'Test Credentials & Roles Engine',
      category: 'super-admin',
      folderName: 'Super Admin Panel',
      route: '/credentials',
      viewport: '900 x 600 (Desktop Plane)',
      width: 900,
      height: 600,
      description: 'Super Admin credentials suite with Gmail-free auth, PINs, role switches, and 1-click account deactivation.',
      icon: <Key className="w-4 h-4 text-amber-400" />,
      generateSvg: getSuperAdminCredsSvg
    },

    // FOLDER 2: Client Admin Panel
    {
      id: 'menu-builder',
      name: 'Owner Menu & 86 Catalog Builder',
      category: 'client-admin',
      folderName: 'Client Admin Panel',
      route: '/admin',
      viewport: '800 x 600 (Dashboard)',
      width: 800,
      height: 600,
      description: 'Catalog builder with category taxonomy, instant 86 out-of-stock switches, pricing, and dietary flags.',
      icon: <Utensils className="w-4 h-4 text-purple-500" />,
      generateSvg: getMenuBuilderSvg
    },
    {
      id: 'kitchen-kds',
      name: 'Kitchen Display System (KDS Bump Station)',
      category: 'client-admin',
      folderName: 'Client Admin Panel',
      route: '/kitchen-kds',
      viewport: '800 x 600 (Tablet/KDS)',
      width: 800,
      height: 600,
      description: 'Kitchen bump screen with rush tickets, modifiers, elapsed prep timers, and dispatch triggers.',
      icon: <ChefHat className="w-4 h-4 text-orange-500" />,
      generateSvg: getKdsSvg
    },
    {
      id: 'cash-register',
      name: 'Cash Register & Tender POS',
      category: 'client-admin',
      folderName: 'Client Admin Panel',
      route: '/cash',
      viewport: '800 x 600 (POS Terminal)',
      width: 800,
      height: 600,
      description: 'Front-desk settlement with net due, currency notes keypad (₹500, ₹200, ₹100), change calculator & slips.',
      icon: <CreditCard className="w-4 h-4 text-emerald-600" />,
      generateSvg: getCashRegisterSvg
    },
    {
      id: 'dispatch-station',
      name: 'Order Dispatch & Runner Station',
      category: 'client-admin',
      folderName: 'Client Admin Panel',
      route: '/dispatch',
      viewport: '800 x 600 (Dispatch Screen)',
      width: 800,
      height: 600,
      description: 'Expediter floor hub with ready-to-serve orders, table assignments, and customer waiter bell response.',
      icon: <Layers className="w-4 h-4 text-blue-500" />,
      generateSvg: getDispatchStationSvg
    },
    {
      id: 'analytics-revenue',
      name: 'Sales & Revenue Command Analytics',
      category: 'client-admin',
      folderName: 'Client Admin Panel',
      route: '/analytics',
      viewport: '800 x 600 (Analytics Screen)',
      width: 800,
      height: 600,
      description: 'Daily gross revenue, average order value, hourly order velocity rush chart, and top grossing dishes.',
      icon: <Activity className="w-4 h-4 text-teal-500" />,
      generateSvg: getAnalyticsRevenueSvg
    },

    // FOLDER 3: SaaS Platform Website
    {
      id: 'saas-landing',
      name: 'SaaS Platform Hero & Conversion Landing',
      category: 'saas-platform',
      folderName: 'SaaS Platform Website',
      route: '/platform',
      viewport: '900 x 600 (Web Landing)',
      width: 900,
      height: 600,
      description: 'Modern B2B restaurant SaaS hero page, zero-commission value proposition, and interactive live preview.',
      icon: <Building2 className="w-4 h-4 text-amber-500" />,
      generateSvg: getSaasLandingSvg
    },
    {
      id: 'register-wizard',
      name: 'Restaurant Onboarding Wizard',
      category: 'saas-platform',
      folderName: 'SaaS Platform Website',
      route: '/register-restaurant',
      viewport: '800 x 600 (Portal Form)',
      width: 800,
      height: 600,
      description: 'Self-serve restaurant tenant onboarding wizard (archetypes, brand slug, FSSAI, floor builder).',
      icon: <Sparkles className="w-4 h-4 text-indigo-500" />,
      generateSvg: getRegisterWizardSvg
    },

    // FOLDER 4: Main Product (Diner-facing)
    {
      id: 'diner-menu',
      name: 'Diner Mobile QR Menu',
      category: 'product-diner',
      folderName: 'Main Product (Diner-facing)',
      route: '/menu',
      viewport: '390 x 844 (Mobile)',
      width: 390,
      height: 844,
      description: 'Customer digital menu with Sattvic & dietary filters, dish cards, spice meters, and bottom drawer.',
      icon: <Smartphone className="w-4 h-4 text-emerald-500" />,
      generateSvg: getDinerMenuSvg
    },
    {
      id: 'order-status',
      name: 'Real-Time Order Tracker',
      category: 'product-diner',
      folderName: 'Main Product (Diner-facing)',
      route: '/order-status',
      viewport: '390 x 844 (Mobile)',
      width: 390,
      height: 844,
      description: 'Live order pipeline with 4-stage cooking progress, ETA countdown, item breakdown, and waiter bell.',
      icon: <Activity className="w-4 h-4 text-amber-500" />,
      generateSvg: getOrderStatusSvg
    },
    {
      id: 'reserve-dining',
      name: 'Table Reservation & Dining Booking',
      category: 'product-diner',
      folderName: 'Main Product (Diner-facing)',
      route: '/reserve',
      viewport: '390 x 844 (Mobile)',
      width: 390,
      height: 844,
      description: 'Table reservation with guest count selector, lunch/dinner slots, and special dietary preferences.',
      icon: <Eye className="w-4 h-4 text-rose-500" />,
      generateSvg: getReserveDiningSvg
    },
    {
      id: 'qr-standee',
      name: 'Table QR Standee Print Card (300 DPI)',
      category: 'product-diner',
      folderName: 'Main Product (Diner-facing)',
      route: '/qr',
      viewport: '400 x 600 (Print Acrylic)',
      width: 400,
      height: 600,
      description: 'Gold filigree table standee with high-contrast QR code, table badge, and Wi-Fi login block.',
      icon: <QrCode className="w-4 h-4 text-amber-600" />,
      generateSvg: getQrStandeeSvg
    },

    // FOLDER 5: Utility, Demo & Legal
    {
      id: 'stress-test',
      name: 'Performance Stress Test & Concurrency Cockpit',
      category: 'utility-legal',
      folderName: 'Utility, Demo & Legal',
      route: '/stress-test',
      viewport: '800 x 600 (Test Cockpit)',
      width: 800,
      height: 600,
      description: 'Simulates 500 concurrent diner requests, checks p95 latency percentiles, and verifies zero system crash.',
      icon: <Zap className="w-4 h-4 text-yellow-500" />,
      generateSvg: getStressTestSvg
    },
    {
      id: 'legal-privacy',
      name: 'Terms of Service & Privacy Policy Layout',
      category: 'utility-legal',
      folderName: 'Utility, Demo & Legal',
      route: '/legal',
      viewport: '800 x 600 (Legal Document)',
      width: 800,
      height: 600,
      description: 'Complete multi-tenant privacy boundaries, data sovereignty, and compliance specifications.',
      icon: <FileCode className="w-4 h-4 text-slate-500" />,
      generateSvg: getLegalPrivacySvg
    }
  ];

  const FOLDERS: Array<{ id: string; label: string; count: number; description: string }> = [
    { id: 'all', label: 'All Designs (17 Pages)', count: 17, description: 'Complete platform vector suite' },
    { id: 'super-admin', label: 'Super Admin Panel', count: 4, description: 'Modular grid, control plane, audit trail, credentials' },
    { id: 'client-admin', label: 'Client Admin Panel', count: 5, description: 'Menu builder, KDS, POS, dispatch, analytics' },
    { id: 'saas-platform', label: 'SaaS Platform Website', count: 2, description: 'Product landing, onboarding wizard' },
    { id: 'product-diner', label: 'Main Product (Diner-facing)', count: 4, description: 'QR menu, order status, reserve, standee' },
    { id: 'utility-legal', label: 'Utility, Demo & Legal', count: 2, description: 'Stress test cockpit, terms & privacy' }
  ];

  // Batch download SVGs in current active filter
  const handleDownloadActiveFolderSvgs = async () => {
    const targetList = filteredPages;
    setIsExportingAll(true);
    triggerToast(`Starting batch download of ${targetList.length} SVGs...`);
    for (let i = 0; i < targetList.length; i++) {
      const page = targetList[i];
      await new Promise(resolve => setTimeout(resolve, 300));
      downloadTextFile(`foodie-bite-${page.id}.svg`, page.generateSvg(), 'image/svg+xml');
    }
    setIsExportingAll(false);
  };

  const handleDownloadAllSvgs = async () => {
    setIsExportingAll(true);
    triggerToast('Starting batch download of all 17 platform page SVGs...');
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      await new Promise(resolve => setTimeout(resolve, 250));
      downloadTextFile(`foodie-bite-${page.id}.svg`, page.generateSvg(), 'image/svg+xml');
    }
    setIsExportingAll(false);
  };

  const filteredPages = selectedPageId === 'all' 
    ? pages 
    : pages.filter(p => p.category === selectedPageId || p.id === selectedPageId);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {downloadToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-emerald-950 text-emerald-100 border border-emerald-400 rounded-2xl flex items-center justify-between shadow-xl"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
              <span className="text-xs font-dm font-bold">{downloadToast}</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">Super Admin Exclusive</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 rounded-3xl border border-purple-500/40 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/20 border border-purple-400/40 text-purple-300 rounded-full text-xs font-dm font-bold uppercase tracking-wider">
              <Palette className="w-3.5 h-3.5 text-purple-300" />
              <span>Super Admin Exclusive · Figma &amp; Graphic Asset Studio</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-yatra text-white">
              Every Platform Page Separately in PNG &amp; SVG (17 Blueprints)
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm font-dm max-w-2xl leading-relaxed">
              Organized into 5 dedicated folder domains: Super Admin Panel, Client Admin Panel, SaaS Website, Main Diner Product, and Demo/Legal. Download separate vector SVGs, high-res PNGs, or 1-click copy raw vectors directly into Figma.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => downloadDesignTokensJson()}
              className="px-4 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 text-xs font-dm font-extrabold shadow-lg flex items-center gap-2 transition-all cursor-pointer"
              title="Download W3C Design Tokens JSON configuration"
            >
              <FileCode className="w-4 h-4 text-emerald-400" />
              <span>tokens.json</span>
            </button>

            {selectedPageId !== 'all' && (
              <button
                type="button"
                onClick={handleDownloadActiveFolderSvgs}
                disabled={isExportingAll}
                className="px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-dm font-extrabold shadow-lg flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <Folder className="w-4 h-4 text-indigo-200" />
                <span>Download This Folder ({filteredPages.length} SVGs)</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadAllSvgs}
              disabled={isExportingAll}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-dm font-extrabold shadow-lg flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-slate-950" />
              <span>{isExportingAll ? 'Exporting All 17 Pages...' : 'Download Master Kit (All 17 SVGs)'}</span>
            </button>
          </div>
        </div>

        {/* Quick Highlights Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-purple-800/60 text-xs font-dm">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-purple-800/40">
            <span className="text-purple-300 font-bold block text-sm font-mono">17 Pages</span>
            <span className="text-slate-400 text-[11px]">Across 5 distinct folder domains</span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-purple-800/40">
            <span className="text-emerald-300 font-bold block text-sm font-mono">100% Vector</span>
            <span className="text-slate-400 text-[11px]">Direct Figma paste supported</span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-purple-800/40">
            <span className="text-amber-300 font-bold block text-sm font-mono">2x High-Res</span>
            <span className="text-slate-400 text-[11px]">Crisp canvas rasterized PNG</span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-purple-800/40">
            <span className="text-sky-300 font-bold block text-sm font-mono">Super Admin Only</span>
            <span className="text-slate-400 text-[11px]">Isolated from tenant workspace</span>
          </div>
        </div>
      </div>

      {/* 5 Architectural Folder Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-gold/30 shadow-xs">
        {FOLDERS.map((folder) => {
          const isActive = selectedPageId === folder.id;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => setSelectedPageId(folder.id)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-2 ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment-light'
              }`}
              title={folder.description}
            >
              <FolderTree className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>{folder.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                isActive ? 'bg-amber-400/20 text-amber-300' : 'bg-slate-100 text-slate-600'
              }`}>
                {folder.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Pages Grid: Each Page Separately with SVG & PNG Downloads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredPages.map((page) => {
          const rawSvg = page.generateSvg();
          const filenameBase = `foodie-bite-${page.id}`;
          const isCopied = copiedId === page.id;

          return (
            <div
              key={page.id}
              className="bg-white rounded-3xl border border-gold/40 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Card Top Header */}
              <div className="p-5 border-b border-gold/20 bg-parchment-light/60 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-white border border-gold/30">
                      {page.icon}
                    </span>
                    <h3 className="font-yatra text-lg text-charcoal">{page.name}</h3>
                  </div>
                  <p className="text-xs font-dm text-charcoal/70">{page.description}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-charcoal/50">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-[10px] font-mono">
                      📁 {page.folderName}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-gold/20 font-bold text-charcoal/70">
                      {page.viewport}
                    </span>
                    <span>•</span>
                    <span className="text-slate-500">Route: {page.route}</span>
                  </div>
                </div>

                <a
                  href={page.route}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-gold/30 text-charcoal/70 hover:text-forest transition-colors shrink-0 shadow-2xs"
                  title="Preview live interactive page in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              {/* Live Scaled Visual Preview Window */}
              <div className="p-4 bg-slate-900/5 border-y border-gold/15 flex items-center justify-center overflow-hidden min-h-[340px] max-h-[460px]">
                <div
                  className={`transition-all rounded-2xl shadow-md overflow-hidden bg-white ${
                    previewZoom === 'fit' ? 'max-w-full max-h-[420px]' : ''
                  }`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  dangerouslySetInnerHTML={{ __html: rawSvg }}
                />
              </div>

              {/* Card Actions Footer: Separate SVG, PNG, and Clipboard Triggers */}
              <div className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                <div className="text-[11px] font-mono text-charcoal/60">
                  <span>{page.width} x {page.height} px</span>
                  <span className="mx-1.5">•</span>
                  <span className="text-emerald-700 font-bold">Vector Editable</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Copy for Figma */}
                  <button
                    type="button"
                    onClick={() => copySvgToClipboard(rawSvg, page.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200'
                    }`}
                    title="Copy vector SVG to clipboard. You can paste directly into Figma canvas (Cmd+V)"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 text-purple-700" />}
                    <span>{isCopied ? 'Copied for Figma!' : 'Copy for Figma'}</span>
                  </button>

                  {/* Download SVG */}
                  <button
                    type="button"
                    onClick={() => downloadTextFile(`${filenameBase}.svg`, rawSvg, 'image/svg+xml')}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                    title={`Download standalone vector ${page.name} (.svg)`}
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Download SVG</span>
                  </button>

                  {/* Download PNG */}
                  <button
                    type="button"
                    onClick={() => downloadSvgAsPng(filenameBase, rawSvg, page.width, page.height, 2)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                    title={`Download crisp 2x rasterized image of ${page.name} (.png)`}
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Download PNG</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Helpful Figma Guide & Token Reference */}
      <div className="p-6 rounded-3xl bg-white border border-gold/30 shadow-xs space-y-4">
        <div className="flex items-center gap-2 text-forest-dark">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h3 className="font-yatra text-lg">How to Import into Figma in 5 Seconds</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-dm text-charcoal/80 leading-relaxed">
          <div className="p-4 rounded-2xl bg-parchment-light border border-gold/20 space-y-1.5">
            <span className="font-bold text-charcoal block">1. One-Click Copy & Paste</span>
            <p>Click <strong>"Copy for Figma"</strong> on any page above, switch to your Figma browser tab or desktop app, and press <strong>Cmd+V</strong> (or Ctrl+V). Figma pastes native vectors instantly.</p>
          </div>
          <div className="p-4 rounded-2xl bg-parchment-light border border-gold/20 space-y-1.5">
            <span className="font-bold text-charcoal block">2. Standalone SVG Drag & Drop</span>
            <p>Download the individual <strong>.svg</strong> file and drag it into Figma. All groups, layers, text elements, and hex codes (#D4AF37, #FAF7F2, #1E2B1F) are preserved.</p>
          </div>
          <div className="p-4 rounded-2xl bg-parchment-light border border-gold/20 space-y-1.5">
            <span className="font-bold text-charcoal block">3. High-Res PNG Inspection</span>
            <p>Download the <strong>.png</strong> file rendered at 2x resolution to embed in slide decks, share on WhatsApp with client stakeholders, or run image OCR trace.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
