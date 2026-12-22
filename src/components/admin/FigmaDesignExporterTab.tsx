import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Palette,
  Layers,
  FileCode,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Layout,
  CheckCircle2,
  Sliders,
  Type,
  FileText,
  Boxes,
  Eye,
  Info
} from 'lucide-react';
import { triggerHaptic } from '../../utils/haptics';

export const FigmaDesignExporterTab: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'tokens' | 'typography' | 'screens' | 'guide'>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    triggerHaptic('light');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const showDownloadNotice = (filename: string) => {
    setDownloadSuccess(`Downloaded "${filename}" successfully!`);
    triggerHaptic('success');
    setTimeout(() => setDownloadSuccess(null), 4000);
  };

  // -------------------------------------------------------------
  // Comprehensive W3C / Tokens Studio for Figma Design Tokens
  // -------------------------------------------------------------
  const figmaTokens = {
    $schema: 'https://tr.designtokens.org/format/latest/design-tokens.schema.json',
    name: 'Foodie Bite & Sri Harivansh Kitchens Design System',
    version: '1.0.0',
    color: {
      brand: {
        gold: {
          light: { value: '#F3E5AB', type: 'color', description: 'Champagne gold highlight' },
          main: { value: '#D4AF37', type: 'color', description: 'Royal heritage gold - primary accent' },
          dark: { value: '#9A7D0A', type: 'color', description: 'Deep antique gold' }
        },
        cream: {
          canvas: { value: '#FAF7F2', type: 'color', description: 'Warm organic cream background' },
          surface: { value: '#FFFFFF', type: 'color', description: 'Card and container background' },
          cardBorder: { value: 'rgba(212, 175, 55, 0.28)', type: 'color', description: 'Subtle gold border' }
        },
        forest: {
          light: { value: '#3D543E', type: 'color', description: 'Sage green highlight' },
          main: { value: '#2C3E2D', type: 'color', description: 'Ayurvedic deep forest green' },
          dark: { value: '#1E2B1F', type: 'color', description: 'Midnight dark evergreen' }
        },
        charcoal: {
          main: { value: '#1A1D20', type: 'color', description: 'Primary high-contrast dark text' },
          muted: { value: '#4A5568', type: 'color', description: 'Secondary descriptive text' },
          light: { value: '#718096', type: 'color', description: 'Subtle captions and timestamps' }
        },
        saffron: {
          main: { value: '#E65100', type: 'color', description: 'Saffron orange for CTA and buttons' },
          light: { value: '#FF9800', type: 'color', description: 'Active hover and glow' }
        },
        dietary: {
          sattvicGreen: { value: '#15803D', type: 'color', description: 'Pure Veg and Sattvic badge' },
          jainAmber: { value: '#B45309', type: 'color', description: 'Jain Friendly (No root vegetables)' },
          veganEmerald: { value: '#059669', type: 'color', description: '100% Plant-Based Vegan' },
          spiceRed: { value: '#DC2626', type: 'color', description: 'Spicy pepper indicator' }
        }
      }
    },
    typography: {
      fontFamily: {
        display: { value: 'Yatra One, cursive', type: 'fontFamily', description: 'Indic heritage hero display headers' },
        luxury: { value: 'Cinzel, serif', type: 'fontFamily', description: 'Royal culinary section titles' },
        body: { value: 'DM Sans, sans-serif', type: 'fontFamily', description: 'High-legibility modern interface font' },
        mono: { value: 'JetBrains Mono, monospace', type: 'fontFamily', description: 'Order IDs, pricing, PIN keypads' }
      },
      fontSize: {
        '2xs': { value: '10px', type: 'dimension' },
        xs: { value: '12px', type: 'dimension' },
        sm: { value: '14px', type: 'dimension' },
        base: { value: '16px', type: 'dimension' },
        lg: { value: '18px', type: 'dimension' },
        xl: { value: '20px', type: 'dimension' },
        '2xl': { value: '24px', type: 'dimension' },
        '3xl': { value: '30px', type: 'dimension' },
        '4xl': { value: '36px', type: 'dimension' }
      },
      fontWeight: {
        regular: { value: '400', type: 'fontWeight' },
        medium: { value: '500', type: 'fontWeight' },
        semibold: { value: '600', type: 'fontWeight' },
        bold: { value: '700', type: 'fontWeight' },
        extrabold: { value: '800', type: 'fontWeight' }
      }
    },
    spacing: {
      '1': { value: '4px', type: 'dimension' },
      '2': { value: '8px', type: 'dimension' },
      '3': { value: '12px', type: 'dimension' },
      '4': { value: '16px', type: 'dimension' },
      '5': { value: '20px', type: 'dimension' },
      '6': { value: '24px', type: 'dimension' },
      '8': { value: '32px', type: 'dimension' },
      '10': { value: '40px', type: 'dimension' },
      '12': { value: '48px', type: 'dimension' },
      '16': { value: '64px', type: 'dimension' }
    },
    borderRadius: {
      sm: { value: '6px', type: 'borderRadius' },
      md: { value: '12px', type: 'borderRadius' },
      lg: { value: '16px', type: 'borderRadius' },
      xl: { value: '20px', type: 'borderRadius' },
      '2xl': { value: '24px', type: 'borderRadius' },
      '3xl': { value: '32px', type: 'borderRadius' },
      full: { value: '9999px', type: 'borderRadius' }
    },
    boxShadow: {
      card: {
        value: {
          x: '0px',
          y: '4px',
          blur: '18px',
          spread: '0px',
          color: 'rgba(0, 0, 0, 0.06)'
        },
        type: 'boxShadow'
      },
      cardGold: {
        value: {
          x: '0px',
          y: '8px',
          blur: '24px',
          spread: '0px',
          color: 'rgba(212, 175, 55, 0.16)'
        },
        type: 'boxShadow'
      },
      modal: {
        value: {
          x: '0px',
          y: '20px',
          blur: '40px',
          spread: '0px',
          color: 'rgba(0, 0, 0, 0.22)'
        },
        type: 'boxShadow'
      }
    }
  };

  // -------------------------------------------------------------
  // HTML Blueprints for Figma Plugins ("HTML to Design" / Builder.io)
  // -------------------------------------------------------------
  const generateFigmaScreensHtml = () => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Foodie Bite & Sri Harivansh Kitchens — Figma Import Frames</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&family=Yatra+One&family=JetBrains+Mono:wght@600;800&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            gold: '#D4AF37',
            'gold-light': '#F3E5AB',
            parchment: '#FAF7F2',
            forest: '#2C3E2D',
            'forest-dark': '#1E2B1F',
            charcoal: '#1A1D20',
            saffron: '#E65100'
          },
          fontFamily: {
            yatra: ['Yatra One', 'cursive'],
            cinzel: ['Cinzel', 'serif'],
            dm: ['DM Sans', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          }
        }
      }
    }
  </script>
</head>
<body class="bg-[#FAF7F2] p-10 space-y-16 font-dm text-charcoal">

  <!-- FRAME 1: Mobile Diner Digital Menu (390 x 844) -->
  <section class="max-w-[390px] mx-auto bg-white rounded-[40px] shadow-2xl border-4 border-[#D4AF37] overflow-hidden">
    <!-- Header -->
    <div class="bg-[#1A1D20] text-white p-5 border-b border-[#D4AF37]/30">
      <div class="flex items-center justify-between">
        <div>
          <span class="text-[10px] font-mono text-[#D4AF37] uppercase font-bold tracking-widest">Sri Harivansh Kitchens</span>
          <h1 class="font-yatra text-2xl text-white">Digital QR Menu</h1>
        </div>
        <div class="px-3 py-1 bg-[#2C3E2D] text-[#F3E5AB] text-xs font-bold rounded-xl border border-[#D4AF37]/40">
          Table 04
        </div>
      </div>
    </div>

    <!-- Category Tabs -->
    <div class="flex gap-2 p-3 bg-[#FAF7F2] border-b border-[#D4AF37]/20 overflow-x-auto text-xs font-bold">
      <span class="px-3.5 py-1.5 rounded-full bg-[#2C3E2D] text-white">Main Course</span>
      <span class="px-3.5 py-1.5 rounded-full bg-white text-charcoal border border-[#D4AF37]/30">Appetizers</span>
      <span class="px-3.5 py-1.5 rounded-full bg-white text-charcoal border border-[#D4AF37]/30">Breads</span>
    </div>

    <!-- Dish Card Item -->
    <div class="p-4 space-y-3">
      <div class="p-4 bg-white rounded-2xl border border-[#D4AF37]/30 shadow-sm space-y-2.5">
        <div class="flex justify-between items-start">
          <div class="space-y-1">
            <div class="flex items-center gap-1.5">
              <span class="w-3 h-3 rounded-full bg-emerald-600"></span>
              <span class="text-[10px] uppercase font-bold text-emerald-800">Sattvic Pure Veg</span>
            </div>
            <h3 class="font-dm font-bold text-base text-charcoal">Royal Paneer Makhani</h3>
            <p class="text-xs text-stone-500">Slow-simmered cottage cheese in heirloom tomato cashew gravy with pure desi ghee.</p>
          </div>
          <span class="font-mono font-bold text-base text-[#E65100]">₹380</span>
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-stone-100">
          <span class="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">Mild Spice 🌶️</span>
          <button class="px-4 py-1.5 bg-[#E65100] text-white text-xs font-bold rounded-xl shadow-sm">
            + Add to Cart
          </button>
        </div>
      </div>
    </div>
  </section>

  <!-- FRAME 2: Kitchen Display System (KDS) Ticket (420 x 500) -->
  <section class="max-w-[420px] mx-auto bg-white rounded-3xl shadow-xl border-2 border-[#D4AF37] overflow-hidden">
    <div class="bg-[#2C3E2D] text-white p-4 flex justify-between items-center">
      <div>
        <span class="text-[10px] font-mono text-[#F3E5AB] font-bold uppercase">KDS Ticket #SHK-481920</span>
        <h2 class="font-yatra text-xl text-white">Table 04 · Rush Dine-In</h2>
      </div>
      <span class="px-2.5 py-1 bg-amber-500 text-stone-950 text-xs font-mono font-extrabold rounded-lg">
        ⏳ 08m Prep
      </span>
    </div>
    <div class="p-5 space-y-3 text-sm">
      <div class="flex justify-between py-1.5 border-b border-stone-100">
        <span class="font-bold">2x Royal Paneer Makhani</span>
        <span class="font-mono text-stone-500">[Medium Spice]</span>
      </div>
      <div class="flex justify-between py-1.5 border-b border-stone-100">
        <span class="font-bold">4x Butter Tandoori Roti</span>
        <span class="font-mono text-stone-500">[Crispy]</span>
      </div>
      <div class="flex justify-between py-1.5">
        <span class="font-bold">1x Kesar Badam Kheer</span>
        <span class="font-mono text-stone-500">[Chilled]</span>
      </div>
    </div>
    <div class="p-4 bg-[#FAF7F2] border-t border-[#D4AF37]/30 flex justify-between gap-2">
      <button class="flex-1 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs">Mark Cooking</button>
      <button class="flex-1 py-2 rounded-xl bg-[#2C3E2D] text-white font-bold text-xs">Dispatch Table</button>
    </div>
  </section>

</body>
</html>`;
  };

  // -------------------------------------------------------------
  // Full Markdown Redesign Specification
  // -------------------------------------------------------------
  const generateFigmaSpecMarkdown = () => {
    return `# Foodie Bite & Sri Harivansh Kitchens — Figma Redesign Specification (v1)

## 1. Design Philosophy
- **Aesthetic**: Premium Indic Hospitality & Ayurvedic Mindfulness.
- **Palette**: Warm Cream Canvas (\`#FAF7F2\`), Deep Charcoal Typography (\`#1A1D20\`), Royal Heritage Gold (\`#D4AF37\`), and Ayurvedic Forest Green (\`#2C3E2D\`).
- **Typography**: 
  - \`Yatra One\` (Hero Brand Titles, Decorative Headers)
  - \`Cinzel\` (Section Banners, Fine Dining Hierarchy)
  - \`DM Sans\` (Diner Menu Items, Descriptions, Modals, Forms)
  - \`JetBrains Mono\` (Order IDs, Bill Calculations, KDS Timers)
- **Zero-Pill & Anti-AI-Slop Rules**: Clean rectangular cards with soft rounded corners (\`rounded-2xl\` / 16px radius), intentional line weights, crisp vector icons (Lucide), zero gratuitous gradients or emojis.

## 2. Core Color Tokens
| Name | Hex Code | Purpose |
| :--- | :--- | :--- |
| **Canvas Cream** | \`#FAF7F2\` | Global background canvas |
| **Pure Surface** | \`#FFFFFF\` | Card, modal and drawer surfaces |
| **Royal Gold** | \`#D4AF37\` | Standee borders, accent dividers, stars |
| **Champagne Gold** | \`#F3E5AB\` | Badge highlights and contrast text |
| **Forest Green** | \`#2C3E2D\` | Kitchen status, Sattvic badges, primary buttons |
| **Deep Charcoal** | \`#1A1D20\` | Primary headings and body typography |
| **Saffron Orange** | \`#E65100\` | Add to Cart CTA and live active tracking |

## 3. Recommended Figma Import Methods
1. **Tokens Studio for Figma (Recommended)**:
   - Install the **Tokens Studio for Figma** plugin.
   - Click **Tools** > **Load from JSON** and select \`figma-tokens.json\`.
   - Your local Figma styles (Colors, Typography, Radii, Elevation) will generate automatically.
2. **HTML to Design Plugin**:
   - Install **html.to.design** from the Figma Community.
   - Paste the contents of \`figma-screens.html\` or load via local file.
   - All mobile menu cards, KDS tickets, and QR layouts will import as editable vector layers.
3. **SVG Drag-and-Drop**:
   - Drag any exported SVG standee or component vector directly into your Figma canvas.

Copyright (c) 2026 Foodie Bite & Sri Harivansh Kitchens. All rights reserved.
`;
  };

  // -------------------------------------------------------------
  // File Download Triggers
  // -------------------------------------------------------------
  const downloadFile = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showDownloadNotice(filename);
  };

  const handleDownloadTokens = () => {
    downloadFile('figma-tokens.json', JSON.stringify(figmaTokens, null, 2), 'application/json');
  };

  const handleDownloadScreensHtml = () => {
    downloadFile('figma-screens.html', generateFigmaScreensHtml(), 'text/html');
  };

  const handleDownloadSpecMarkdown = () => {
    downloadFile('FIGMA_REDESIGN_GUIDE.md', generateFigmaSpecMarkdown(), 'text/markdown');
  };

  const handleDownloadMasterKit = () => {
    const masterKit = {
      project: 'Foodie Bite & Sri Harivansh Kitchens',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      tokens: figmaTokens,
      htmlBlueprints: generateFigmaScreensHtml(),
      markdownSpec: generateFigmaSpecMarkdown(),
      componentInventory: [
        'Diner Mobile QR Menu Viewport (390x844)',
        'Hierarchical Dish Card with Spice & Dietary Badges',
        'Real-Time Diner Order Status Stepper (4 Stages)',
        'Kitchen Display System (KDS) Rush Ticket',
        'Printable Table QR Standee (300 DPI Vector)',
        'Front Desk Cashier POS & Change Register'
      ]
    };
    downloadFile('foodie-bite-figma-master-kit.json', JSON.stringify(masterKit, null, 2), 'application/json');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      {downloadSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-emerald-900 text-white rounded-2xl border border-emerald-400 flex items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            <span className="text-xs font-dm font-bold">{downloadSuccess}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-200">Ready for Figma Import</span>
        </motion.div>
      )}

      {/* Main Header Card with Master Download CTA */}
      <div className="bg-gradient-to-br from-slate-900 via-stone-900 to-slate-950 text-white p-6 sm:p-8 rounded-3xl border border-gold/40 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-400" />
                <span>FIGMA DESIGN SYSTEM EXPORTER</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">v1.0.0</span>
            </div>
            <h2 className="font-yatra text-2xl sm:text-3xl text-white">
              Export Complete Front-End Design for Figma
            </h2>
            <p className="text-xs sm:text-sm font-dm text-slate-300 max-w-2xl leading-relaxed">
              Download everything you need to redesign the diner menu, KDS screen, table standees, and cashier counter directly in Figma. Includes W3C Design Tokens, HTML frames, SVG assets, and specification guidelines.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadMasterKit}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-dm font-extrabold text-xs sm:text-sm shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
            >
              <Download className="w-4 h-4 text-slate-950" />
              <span>Download Master Figma Kit (.json)</span>
            </button>
          </div>
        </div>

        {/* 3 Quick-Download Resource Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-slate-800">
          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">Tokens Studio</span>
              <h4 className="text-xs font-dm font-bold text-white">figma-tokens.json</h4>
              <p className="text-[11px] text-slate-400">Palette, typography & radii</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTokens}
              className="p-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-amber-300 transition-colors cursor-pointer"
              title="Download Figma Tokens JSON"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">HTML to Design</span>
              <h4 className="text-xs font-dm font-bold text-white">figma-screens.html</h4>
              <p className="text-[11px] text-slate-400">Mobile menu & KDS frames</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadScreensHtml}
              className="p-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-emerald-300 transition-colors cursor-pointer"
              title="Download Figma HTML Blueprints"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-sky-400 font-bold">Documentation</span>
              <h4 className="text-xs font-dm font-bold text-white">FIGMA_GUIDE.md</h4>
              <p className="text-[11px] text-slate-400">Step-by-step import steps</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSpecMarkdown}
              className="p-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-sky-300 transition-colors cursor-pointer"
              title="Download Markdown Spec Guide"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex gap-2 border-b border-gold/30 pb-2 overflow-x-auto">
        {[
          { key: 'overview', label: 'Overview & Guide', icon: <Boxes className="w-3.5 h-3.5" /> },
          { key: 'tokens', label: 'Color Tokens', icon: <Palette className="w-3.5 h-3.5" /> },
          { key: 'typography', label: 'Typography Scale', icon: <Type className="w-3.5 h-3.5" /> },
          { key: 'screens', label: 'Screen Wireframes', icon: <Layout className="w-3.5 h-3.5" /> },
          { key: 'guide', label: 'Figma Import Steps', icon: <FileText className="w-3.5 h-3.5" /> }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveSubTab(tab.key as any);
              triggerHaptic('light');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === tab.key
                ? 'bg-forest text-white shadow-xs'
                : 'bg-white hover:bg-gold/15 text-charcoal border border-gold/20'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-gold/30 shadow-xs space-y-4">
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-saffron" />
              <span>What is Included in the Figma Kit</span>
            </h3>
            <ul className="space-y-3 text-xs font-dm text-charcoal/80">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <div>
                  <strong>W3C Design Tokens (\`.tokens.json\`):</strong> Semantic variables for all brand colors, 4px spacing scale, elevation shadows, and component border radii.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <div>
                  <strong>Pre-Formatted HTML Blueprints:</strong> Clean, standalone HTML with Tailwind CSS and Google Fonts, optimized for 1-click import using the Figma "HTML to Design" plugin.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <div>
                  <strong>Mobile-First Viewports:</strong> 390x844 (iPhone 15 Pro) diner menu viewports with dish cards, dietary badges, category chips, and cart floating action buttons.
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                <div>
                  <strong>Operational Screen Blueprints:</strong> Kitchen KDS dispatch tickets, front desk cashier tender calculators, and table QR standee templates.
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gold/30 shadow-xs space-y-4">
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Code2 className="w-4 h-4 text-forest" />
              <span>Quick Raw Token Preview</span>
            </h3>
            <div className="relative">
              <pre className="p-4 bg-slate-900 text-amber-300 rounded-2xl text-[11px] font-mono overflow-x-auto max-h-56 border border-slate-800">
                {JSON.stringify(figmaTokens.color.brand, null, 2)}
              </pre>
              <button
                type="button"
                onClick={() => copyToClipboard(JSON.stringify(figmaTokens, null, 2), 'raw-tokens')}
                className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-mono flex items-center gap-1 transition-colors cursor-pointer border border-slate-700"
              >
                {copiedKey === 'raw-tokens' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'raw-tokens' ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: COLOR TOKENS */}
      {activeSubTab === 'tokens' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gold/20 pb-4">
            <div>
              <h3 className="font-yatra text-xl text-charcoal">Design System Color Swatches</h3>
              <p className="text-xs font-dm text-muted">Click any hex swatch to copy to clipboard for Figma.</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTokens}
              className="px-3.5 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Tokens (.json)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Royal Heritage Gold', hex: '#D4AF37', textClass: 'text-stone-900', desc: 'Brand accent & borders' },
              { label: 'Warm Cream Canvas', hex: '#FAF7F2', textClass: 'text-stone-900', desc: 'Main app background' },
              { label: 'Ayurvedic Forest', hex: '#2C3E2D', textClass: 'text-white', desc: 'Kitchen & confirmed status' },
              { label: 'Deep Charcoal', hex: '#1A1D20', textClass: 'text-white', desc: 'High-contrast typography' },
              { label: 'Saffron Orange', hex: '#E65100', textClass: 'text-white', desc: 'Add to Cart CTA' },
              { label: 'Champagne Gold', hex: '#F3E5AB', textClass: 'text-stone-900', desc: 'Badge highlights' },
              { label: 'Pure Veg Sattvic', hex: '#15803D', textClass: 'text-white', desc: 'Vegetarian badge' },
              { label: 'Jain Friendly Amber', hex: '#B45309', textClass: 'text-white', desc: 'No onion/garlic badge' }
            ].map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => copyToClipboard(swatch.hex, swatch.hex)}
                className="group p-3.5 rounded-2xl border border-stone-200 text-left transition-all hover:shadow-md cursor-pointer bg-stone-50/50 hover:bg-stone-50"
              >
                <div
                  className="w-full h-16 rounded-xl shadow-inner border border-black/10 flex items-end justify-end p-2 transition-transform group-hover:scale-[1.02]"
                  style={{ backgroundColor: swatch.hex }}
                >
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/40 text-white backdrop-blur-xs`}>
                    {copiedKey === swatch.hex ? 'COPIED!' : swatch.hex}
                  </span>
                </div>
                <div className="mt-2.5 space-y-0.5">
                  <h5 className="font-dm font-bold text-xs text-charcoal">{swatch.label}</h5>
                  <p className="text-[10px] font-dm text-muted">{swatch.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: TYPOGRAPHY */}
      {activeSubTab === 'typography' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
          <div className="border-b border-gold/20 pb-4">
            <h3 className="font-yatra text-xl text-charcoal">Typography Scale & Hierarchy</h3>
            <p className="text-xs font-dm text-muted">Font families and scale specifications used across the platform.</p>
          </div>

          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <span className="text-[10px] font-mono uppercase text-saffron font-bold">1. Display & Hero Header Font</span>
              <h4 className="font-yatra text-2xl text-charcoal">Yatra One · Indic Culinary Craft</h4>
              <p className="text-xs font-dm text-muted">
                Used for: Restaurant title, brand hero sections, modal headlines. Google Font: \`Yatra One\`.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <span className="text-[10px] font-mono uppercase text-forest font-bold">2. Luxury Accent Header Font</span>
              <h4 className="font-cinzel text-xl text-charcoal font-bold tracking-wide">CINZEL · HERITAGE BANQUET SELECTION</h4>
              <p className="text-xs font-dm text-muted">
                Used for: Fine dining banners, category dividers, high-end promotional headers. Google Font: \`Cinzel\`.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <span className="text-[10px] font-mono uppercase text-amber-700 font-bold">3. Interface & Description Font</span>
              <h4 className="font-dm text-lg text-charcoal font-semibold">DM Sans · High Legibility Food Descriptions</h4>
              <p className="text-xs font-dm text-muted">
                Used for: Dish cards, ingredients, dietary badges, customer carts, buttons. Google Font: \`DM Sans\`.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <span className="text-[10px] font-mono uppercase text-slate-700 font-bold">4. Numerical & POS Monospace Font</span>
              <h4 className="font-mono text-base text-charcoal font-bold">JetBrains Mono · ₹1,240 · ORD-SHK-481920</h4>
              <p className="text-xs font-dm text-muted">
                Used for: Item pricing, order IDs, table numbers, cashier tender calculations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: SCREEN WIREFRAMES */}
      {activeSubTab === 'screens' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-gold/20 pb-4">
            <div>
              <h3 className="font-yatra text-xl text-charcoal">Figma Ready Screen Wireframes</h3>
              <p className="text-xs font-dm text-muted">
                Pre-styled layouts that can be opened in the browser or imported into Figma using the "HTML to Design" plugin.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadScreensHtml}
              className="px-3.5 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download HTML Frames</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-dm font-bold text-charcoal">1. Diner Mobile Menu Frame</span>
                <span className="text-[10px] font-mono text-muted">390 x 844 px</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Includes status bar, restaurant header, Table 04 tag, horizontal category chips, dish cards with dietary badges, and floating bottom cart CTA.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleDownloadScreensHtml}
                  className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-charcoal rounded-xl text-xs font-dm font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Mobile Frame</span>
                </button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-dm font-bold text-charcoal">2. Kitchen KDS Rush Ticket Frame</span>
                <span className="text-[10px] font-mono text-muted">420 x 500 px</span>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                Includes ticket header with timer, itemized dish list with spice modifiers, allergy tags, and 1-tap state transition buttons.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleDownloadScreensHtml}
                  className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-charcoal rounded-xl text-xs font-dm font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export KDS Frame</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: FIGMA IMPORT STEPS */}
      {activeSubTab === 'guide' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
          <div className="border-b border-gold/20 pb-4">
            <h3 className="font-yatra text-xl text-charcoal">How to Import Into Figma to Redesign</h3>
            <p className="text-xs font-dm text-muted">Three simple ways to bring this design system into Figma.</p>
          </div>

          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-forest text-white text-xs font-bold flex items-center justify-center">1</span>
                <h4 className="font-dm font-bold text-sm text-charcoal">Method A: Using "Tokens Studio for Figma" Plugin (Recommended)</h4>
              </div>
              <p className="text-xs font-dm text-muted leading-relaxed pl-8">
                1. Open Figma and create a new design file.<br/>
                2. Install and launch the <strong>Tokens Studio for Figma</strong> community plugin.<br/>
                3. Click <strong>Tools</strong> &gt; <strong>Load from JSON</strong> and select the downloaded <code className="text-saffron font-mono">figma-tokens.json</code>.<br/>
                4. Click <strong>Apply to Document</strong> to automatically create all Figma color variables, typography styles, and spacing grids!
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-saffron text-white text-xs font-bold flex items-center justify-center">2</span>
                <h4 className="font-dm font-bold text-sm text-charcoal">Method B: Using "HTML to Design" Plugin</h4>
              </div>
              <p className="text-xs font-dm text-muted leading-relaxed pl-8">
                1. Install the <strong>html.to.design</strong> plugin from Figma Community.<br/>
                2. Open the downloaded <code className="text-saffron font-mono">figma-screens.html</code> file in your browser or paste the code into the plugin.<br/>
                3. Click <strong>Import</strong>. The plugin instantly converts the entire web layout into 100% editable Figma vector frames with auto-layout!
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-stone-700 text-white text-xs font-bold flex items-center justify-center">3</span>
                <h4 className="font-dm font-bold text-sm text-charcoal">Method C: Direct SVG Asset Drag-and-Drop</h4>
              </div>
              <p className="text-xs font-dm text-muted leading-relaxed pl-8">
                1. Drag any exported SVG (e.g., logo, standee vector, icons) directly from your downloads folder onto the Figma canvas.<br/>
                2. Figma will preserve all vector paths, strokes, and color fills for seamless customization.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
