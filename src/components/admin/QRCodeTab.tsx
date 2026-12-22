import React, { useState, useEffect, useRef } from 'react';
import { getTenantDisplayName } from '../../utils/tenantDisplay';
import { 
  QrCode, 
  Download, 
  Printer, 
  Layers, 
  ExternalLink, 
  Copy, 
  Check, 
  Sparkles, 
  RefreshCw, 
  Smartphone,
  Sliders,
  UtensilsCrossed,
  FileSpreadsheet,
  CheckCircle2,
  Table as TableIcon,
  Camera,
  ShieldCheck,
  Building2,
  Plus,
  Trash2,
  Users,
  Grid,
  MapPin,
  ChevronRight,
  Store,
  Info,
  Globe
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { buildQrTargetUrl, generateQrDataUrl, downloadQrCodePng } from '../../utils/qrUtils';
import { resolveTenantPublicBaseUrl } from '../../utils/domainUtils';
import { QR_FRAME_LIST, QR_FRAME_PRESETS, QrFramePresetId } from '../../utils/qrFramePresets';
import { QRScannerModal } from '../QRScannerModal';
import { BatchQrPrintModal } from './BatchQrPrintModal';
import { TableQrManagementUtility } from './TableQrManagementUtility';
import { QrCodeGeneratorUtility } from './QrCodeGeneratorUtility';
import { FloorSection } from '../../data/tenantPresets';

export const QRCodeTab: React.FC = () => {
  const { 
    logoUrl, 
    whatsappNumber, 
    contactPhone, 
    allowTableReservation, 
    setAllowTableReservation, 
    restaurantName, 
    restaurantTagline,
    activeTenant,
    floors,
    activeFloor,
    setActiveFloor,
    addFloor,
    updateFloor,
    deleteFloor,
    addTableToFloor,
    removeTableFromFloor,
    generateTablesForFloor
  } = useMenu();
  const { confirm } = useConfirmDialog();

  // Active View Tab: 'generator' vs 'table-utility' vs 'qr-generator' vs 'floor-architect'
  const [activeTab, setActiveTab] = useState<'generator' | 'table-utility' | 'qr-generator' | 'floor-architect'>('generator');

  // QR Destination Configuration
  const [targetRoute, setTargetRoute] = useState<'welcome' | 'menu' | 'office-box' | 'reserve' | 'home'>('welcome');
  
  // Floor & Table Selection
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');
  const [tableNumber, setTableNumber] = useState('01');
  
  // Standee Branding & Typography
  const [standeeTitle, setStandeeTitle] = useState(getTenantDisplayName(activeTenant, restaurantName));
  const [standeeTagline, setStandeeTagline] = useState(restaurantTagline || 'Sattvic Food. Pure Soul.');
  const [standeeCTA, setStandeeCTA] = useState('Scan with phone camera to explore live menu & place dine-in order');
  const [includeFloorBadge, setIncludeFloorBadge] = useState(true);
  const [qrColor, setQrColor] = useState('#1E3D2F'); // Forest Green
  const [framePreset, setFramePreset] = useState<QrFramePresetId>('imperial-forest');
  const [copied, setCopied] = useState(false);
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  const activeFrame = QR_FRAME_PRESETS[framePreset];

  // Bulk Generator State
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkFloorScope, setBulkFloorScope] = useState<'selected' | 'all'>('selected');
  const [bulkStart, setBulkStart] = useState(1);
  const [bulkEnd, setBulkEnd] = useState(10);

  // Scanner & Batch Print Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isBatchPrintModalOpen, setIsBatchPrintModalOpen] = useState(false);

  // New Floor Form Modal State
  const [showAddFloorModal, setShowAddFloorModal] = useState(false);
  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorLevel, setNewFloorLevel] = useState('Ground Floor');
  const [newFloorPrefix, setNewFloorPrefix] = useState('T-');
  const [newFloorTableCount, setNewFloorTableCount] = useState(8);
  const [newFloorCapacity, setNewFloorCapacity] = useState(32);
  const [newFloorDesc, setNewFloorDesc] = useState('');

  // Individual Table Input per floor
  const [tableInputPerFloor, setTableInputPerFloor] = useState<Record<string, string>>({});

  // High-Resolution Local QR Data URLs
  const [singleQrDataUrl, setSingleQrDataUrl] = useState<string>('');
  const [bulkQrDataUrls, setBulkQrDataUrls] = useState<Record<string, string>>({});

  // QR Domain & Host Configuration (Always defaults to clean branded tenant domain)
  const brandedOrigin = resolveTenantPublicBaseUrl(activeTenant);
  const [domainMode, setDomainMode] = useState<'current' | 'custom'>('current');
  const [customDomainInput, setCustomDomainInput] = useState('');

  const activeBaseUrl = domainMode === 'custom' && customDomainInput.trim()
    ? customDomainInput.trim()
    : brandedOrigin;

  const printRef = useRef<HTMLDivElement>(null);

  // Sync standee title & tagline with context when activeTenant changes
  useEffect(() => {
    if (restaurantName) setStandeeTitle(restaurantName);
    if (restaurantTagline) setStandeeTagline(restaurantTagline);
  }, [restaurantName, restaurantTagline]);

  // Set default selected floor when floors array changes
  useEffect(() => {
    if (floors && floors.length > 0 && selectedFloorId === 'all') {
      setSelectedFloorId(floors[0].id);
      if (floors[0].tables.length > 0) {
        setTableNumber(floors[0].tables[0]);
      }
    }
  }, [floors]);

  // Current active floor section object
  const currentFloor = floors?.find(f => f.id === selectedFloorId);

  // When selected floor changes, update default table if necessary
  const handleSelectFloor = (floorId: string) => {
    setSelectedFloorId(floorId);
    if (floorId !== 'all') {
      const fl = floors?.find(f => f.id === floorId);
      if (fl && fl.tables.length > 0) {
        setTableNumber(fl.tables[0]);
      }
    }
  };

  // Build target URL for customer scan
  const currentQrUrl = buildQrTargetUrl({
    route: targetRoute,
    tableNumber: tableNumber,
    floor: currentFloor ? currentFloor.name : undefined,
    tenant: activeTenant?.slug || activeTenant?.id,
    customDomain: domainMode === 'custom' ? customDomainInput.trim() : activeTenant?.customDomain,
    subdomain: activeTenant?.subdomain,
    source: 'qr_standee',
    baseUrl: activeBaseUrl
  });

  // Generate single high-resolution QR data URL
  useEffect(() => {
    let isMounted = true;
    generateQrDataUrl(currentQrUrl, {
      color: qrColor,
      bgColor: '#FFFFFF',
      width: 600,
      margin: 2,
      errorCorrectionLevel: 'H'
    }).then((dataUrl) => {
      if (isMounted) setSingleQrDataUrl(dataUrl);
    }).catch((err) => {
      console.error('Error generating single QR:', err);
    });

    return () => { isMounted = false; };
  }, [currentQrUrl, qrColor, activeBaseUrl]);

  // Generate bulk QR data URLs when in bulk mode
  useEffect(() => {
    if (!bulkMode) return;
    let isMounted = true;

    // Determine tables list to generate
    let tablesToGenerate: Array<{ table: string; floorName?: string }> = [];

    if (bulkFloorScope === 'selected' && currentFloor) {
      tablesToGenerate = currentFloor.tables.map(t => ({
        table: t,
        floorName: currentFloor.name
      }));
    } else if (bulkFloorScope === 'all' && floors && floors.length > 0) {
      floors.forEach(f => {
        f.tables.forEach(t => {
          tablesToGenerate.push({ table: t, floorName: f.name });
        });
      });
    } else {
      const count = Math.min(30, Math.max(1, bulkEnd - bulkStart + 1));
      tablesToGenerate = Array.from({ length: count }).map((_, idx) => ({
        table: String(bulkStart + idx).padStart(2, '0'),
        floorName: currentFloor?.name
      }));
    }

    // Limit to max 40 for preview performance
    const cappedTables = tablesToGenerate.slice(0, 40);

    const promises = cappedTables.map(async ({ table, floorName }) => {
      const tblUrl = buildQrTargetUrl({
        route: targetRoute,
        tableNumber: table,
        floor: floorName,
        tenant: activeTenant?.slug || activeTenant?.id,
        customDomain: domainMode === 'custom' ? customDomainInput.trim() : activeTenant?.customDomain,
        subdomain: activeTenant?.subdomain,
        source: 'qr_standee',
        baseUrl: activeBaseUrl
      });
      const dataUrl = await generateQrDataUrl(tblUrl, {
        color: qrColor,
        bgColor: '#FFFFFF',
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'H'
      });
      return { key: `${floorName || 'General'}-${table}`, dataUrl };
    });

    Promise.all(promises).then((results) => {
      if (isMounted) {
        const map: Record<string, string> = {};
        results.forEach(r => { map[r.key] = r.dataUrl; });
        setBulkQrDataUrls(map);
      }
    });

    return () => { isMounted = false; };
  }, [bulkMode, bulkFloorScope, currentFloor, floors, bulkStart, bulkEnd, targetRoute, qrColor, activeTenant, activeBaseUrl]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentQrUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQrPng = async (tableLabel: string, floorLabel?: string) => {
    const url = buildQrTargetUrl({
      route: targetRoute,
      tableNumber: tableLabel,
      floor: floorLabel || currentFloor?.name,
      tenant: activeTenant?.slug || activeTenant?.id,
      customDomain: domainMode === 'custom' ? customDomainInput.trim() : activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      source: 'qr_standee',
      baseUrl: activeBaseUrl
    });
    const restaurantSafe = (activeTenant?.name || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');
    const floorSafe = (floorLabel || currentFloor?.name || 'Main').replace(/[^a-zA-Z0-9]/g, '_');
    const tableSafe = (tableLabel || '01').replace(/[^a-zA-Z0-9]/g, '_');
    
    await downloadQrCodePng(url, `${restaurantSafe}_${floorSafe}_Table_${tableSafe}.png`, {
      color: qrColor,
      bgColor: '#FFFFFF',
      width: 1200,
      margin: 3
    });
  };

  // Quick Action: Add new floor
  const handleCreateFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFloorName.trim()) return;

    // Generate table identifiers
    const generatedTables: string[] = [];
    const prefix = newFloorPrefix.trim() || 'T-';
    for (let i = 1; i <= Math.min(newFloorTableCount, 50); i++) {
      generatedTables.push(`${prefix}${String(i).padStart(2, '0')}`);
    }

    const res = addFloor({
      name: newFloorName.trim(),
      level: newFloorLevel.trim() || 'Ground Floor',
      tables: generatedTables,
      capacity: newFloorCapacity || newFloorTableCount * 4,
      description: newFloorDesc.trim() || `Seating section for ${newFloorName}`,
      isActive: true
    });
    if (res && !res.success) {
      setPlanNotice(res.reason || 'Plan table limit reached.');
      setTimeout(() => setPlanNotice(null), 4000);
      return;
    }

    // Reset & close
    setNewFloorName('');
    setNewFloorDesc('');
    setShowAddFloorModal(false);
  };

  // Quick Action: Add single table to a floor
  const handleAddCustomTable = (floorId: string) => {
    const val = tableInputPerFloor[floorId]?.trim();
    if (!val) return;
    const res = addTableToFloor(floorId, val);
    if (res && !res.success) {
      setPlanNotice(res.reason || 'Plan table limit reached.');
      setTimeout(() => setPlanNotice(null), 4000);
      return;
    }
    setTableInputPerFloor({ ...tableInputPerFloor, [floorId]: '' });
  };

  // Quick Presets: Load predefined floor sections for instant onboarding
  const handleLoadPresetLayout = (type: 'cafe' | 'dining' | 'rooftop') => {
    let res: { success: boolean; reason?: string } | void;
    if (type === 'rooftop') {
      res = addFloor({
        name: 'Rooftop Sky Terrace',
        level: 'Rooftop',
        tables: ['RT-01', 'RT-02', 'RT-03', 'RT-04', 'RT-05', 'RT-06'],
        capacity: 24,
        description: 'Open-air panoramic terrace with ambient evening lighting',
        isActive: true
      });
    } else if (type === 'cafe') {
      res = addFloor({
        name: 'Patio & Garden Lawn',
        level: 'Outdoor',
        tables: ['P-01', 'P-02', 'P-03', 'P-04', 'LAWN-1', 'LAWN-2'],
        capacity: 20,
        description: 'Breezy outdoor seating with natural garden greenery',
        isActive: true
      });
    } else if (type === 'dining') {
      res = addFloor({
        name: 'VIP Private Dining Suite',
        level: 'Mezzanine',
        tables: ['VIP-01', 'VIP-02', 'VIP-03'],
        capacity: 18,
        description: 'Sound-dampened exclusive family and corporate dining cabins',
        isActive: true
      });
    }
    if (res && !res.success) {
      setPlanNotice(res.reason || 'Plan table limit reached.');
      setTimeout(() => setPlanNotice(null), 4000);
    }
  };

  return (
    <div className="space-y-8 select-none">
      
      {/* Header Banner with Restaurant Context & Navigation Tabs */}
      <div className="bg-white/95 p-6 rounded-3xl border border-gold/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-bold border border-saffron/20 shadow-xs">
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Code & Floor Management Suite</span>
            </span>

            {activeTenant && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-light/60 text-forest-dark border border-forest/20 text-[11px] font-dm font-semibold">
                <Store className="w-3 h-3" />
                <span>{activeTenant.name}</span>
                <code className="text-[10px] opacity-75 font-mono">({activeTenant.slug})</code>
              </span>
            )}
          </div>

          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            Dining Floors, Tables & Live QR Standees
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/80 max-w-2xl">
            Design your restaurant's floor sections, customize table layouts, and generate ISO-compliant QR codes linked directly to your <strong>Welcome Landing Page</strong> or <strong>Live Menu</strong> with automatic table tracking.
          </p>
        </div>

        {/* Global Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Batch Print All Table Sheets Button */}
          <button
            type="button"
            onClick={() => setIsBatchPrintModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-amber-600 text-white text-xs font-dm font-bold hover:bg-amber-700 transition-all flex items-center gap-2 cursor-pointer shadow-xs"
            title="Open printable multi-table A4/Letter sheet generator"
          >
            <Printer className="w-4 h-4" />
            <span>Batch Print Standees (A4)</span>
          </button>

          {/* Live Scanner Button */}
          <button
            type="button"
            onClick={() => setIsScannerOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center gap-2 cursor-pointer shadow-xs"
            title="Scan physical QR code using camera"
          >
            <Camera className="w-4 h-4" />
            <span>Scan / Verify QR</span>
          </button>

          {/* Test Customer Scan Button (Opens Welcome Page in New Tab) */}
          <a
            href={currentQrUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-2xl bg-saffron text-white text-xs font-dm font-bold hover:bg-saffron-dark transition-all flex items-center gap-2 cursor-pointer shadow-xs"
            title="Simulate scanning this QR code by opening customer welcome portal in a new browser tab"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Test Customer Scan</span>
          </a>
        </div>
      </div>

      {planNotice && (
        <div role="alert" className="px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-dm font-semibold flex items-center justify-between gap-3">
          <span>{planNotice}</span>
          <button
            type="button"
            onClick={() => setPlanNotice(null)}
            className="text-amber-700 hover:text-amber-950 font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Suite Mode Switcher Tabs */}
      <div className="flex border-b border-gold/30 gap-3 px-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('generator')}
          className={`pb-3.5 px-4 font-dm text-sm font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap shrink-0 ${
            activeTab === 'generator'
              ? 'border-forest text-forest-dark'
              : 'border-transparent text-charcoal/60 hover:text-charcoal'
          }`}
        >
          <QrCode className="w-4 h-4 text-forest" />
          <span>QR Code Generator</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
            Tables &amp; Areas
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('table-utility')}
          className={`pb-3.5 px-4 font-dm text-sm font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap shrink-0 ${
            activeTab === 'table-utility'
              ? 'border-forest text-forest-dark'
              : 'border-transparent text-charcoal/60 hover:text-charcoal'
          }`}
        >
          <TableIcon className="w-4 h-4 text-forest" />
          <span>Table Registry &amp; Bulk Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('qr-generator')}
          className={`pb-3.5 px-4 font-dm text-sm font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap shrink-0 ${
            activeTab === 'qr-generator'
              ? 'border-forest text-forest-dark'
              : 'border-transparent text-charcoal/60 hover:text-charcoal'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Standalone Standee Designer</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('floor-architect')}
          className={`pb-3.5 px-4 font-dm text-sm font-bold transition-all flex items-center gap-2 cursor-pointer border-b-2 whitespace-nowrap shrink-0 ${
            activeTab === 'floor-architect'
              ? 'border-forest text-forest-dark'
              : 'border-transparent text-charcoal/60 hover:text-charcoal'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Dining Floors &amp; Seating Architect</span>
          <span className="px-2 py-0.5 rounded-full bg-forest/10 text-forest text-[11px] font-bold">
            {floors?.length || 0} Floors
          </span>
        </button>
      </div>

      {/* TAB: BRAND-STYLED QR CODE GENERATOR (TABLES & SERVICE AREAS) */}
      {activeTab === 'generator' && (
        <QrCodeGeneratorUtility />
      )}

      {/* TAB 0: TABLE MANAGEMENT & UNIQUE QR CODES UTILITY */}
      {activeTab === 'table-utility' && (
        <TableQrManagementUtility />
      )}

      {/* TAB 1: QR STANDEE GENERATOR & PRINT STUDIO */}
      {activeTab === 'qr-generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: QR Configuration Controls */}
          <div className="lg:col-span-5 space-y-6 bg-white p-6 rounded-3xl border border-gold/40 shadow-sm">
            
            <div className="border-b border-gold/20 pb-3 flex items-center justify-between">
              <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
                <Sliders className="w-4 h-4 text-saffron" />
                <span>Standee Customization</span>
              </h3>
              <span className="text-[11px] font-dm text-emerald-700 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Scan-Proof ISO 18004</span>
              </span>
            </div>

            {/* QR Target Domain & Deployment Host Selector */}
            <div className="p-4 bg-parchment-light rounded-2xl border border-gold/30 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-forest" />
                  <span>Target QR Host Domain</span>
                </label>
                <span className="text-[10px] font-dm font-bold text-forest bg-forest/10 px-2 py-0.5 rounded-full">
                  {domainMode === 'current' ? 'Branded Tenant Domain' : 'Override Domain'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDomainMode('current')}
                  className={`p-2.5 rounded-xl text-left border text-[11px] font-dm font-bold transition-all cursor-pointer ${
                    domainMode === 'current' 
                      ? 'bg-forest text-white border-forest shadow-2xs' 
                      : 'bg-white border-gold/30 text-charcoal hover:bg-gold/10'
                  }`}
                >
                  <span className="block text-xs">🌐 Branded Domain</span>
                  <span className="text-[10px] opacity-80 font-normal truncate block">{brandedOrigin}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDomainMode('custom')}
                  className={`p-2.5 rounded-xl text-left border text-[11px] font-dm font-bold transition-all cursor-pointer ${
                    domainMode === 'custom' 
                      ? 'bg-forest text-white border-forest shadow-2xs' 
                      : 'bg-white border-gold/30 text-charcoal hover:bg-gold/10'
                  }`}
                >
                  <span className="block text-xs">🔗 Custom Override URL</span>
                  <span className="text-[10px] opacity-80 font-normal">Point standees to a custom domain</span>
                </button>
              </div>

              {domainMode === 'custom' && (
                <div className="pt-1">
                  <input
                    type="url"
                    value={customDomainInput}
                    onChange={(e) => setCustomDomainInput(e.target.value)}
                    placeholder="https://menu.yourrestaurant.com"
                    className="w-full bg-white border border-gold/40 rounded-xl px-3 py-2 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
                  />
                  <span className="text-[10px] font-dm text-muted mt-1 block">
                    Enter your verified custom domain (also configurable in Restaurant Settings → Custom Domain).
                  </span>
                </div>
              )}

              {/* Informational Guidance on Branded QR Routing */}
              <div className="p-3 bg-white/80 rounded-xl border border-gold/20 text-[11px] font-dm text-charcoal/80 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-forest-dark">
                  <Info className="w-3.5 h-3.5 text-saffron shrink-0" />
                  <span>Clean Branded Domain Routing Active</span>
                </div>
                <p className="text-[10px] leading-relaxed text-charcoal/70">
                  Every table QR encodes your branded host (<strong className="font-mono">{brandedOrigin}</strong>) instead of temporary dev URLs. Bind a custom domain like <span className="font-mono">menu.yourkitchen.com</span> anytime in Settings.
                </p>
              </div>
            </div>

            {/* 1. Target Gateway Destination */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  1. QR Destination Mode
                </label>
                <span className="text-[10px] font-dm text-forest font-bold bg-forest/10 px-2 py-0.5 rounded-full">
                  Auto-Detects Table & Floor
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {/* Recommended: Welcome Page */}
                <button
                  type="button"
                  onClick={() => setTargetRoute('welcome')}
                  className={`p-3 rounded-2xl text-xs font-dm font-bold border transition-all text-center cursor-pointer relative ${
                    targetRoute === 'welcome'
                      ? 'bg-forest text-white border-forest shadow-xs'
                      : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                  }`}
                >
                  <span className="absolute -top-2 right-2 px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[8px] font-extrabold shadow-2xs">
                    DEFAULT
                  </span>
                  <span className="block text-base mb-1">🏛️</span>
                  <span>Welcome Portal</span>
                  <span className="block text-[9px] opacity-80 font-normal mt-0.5">(Website Landing)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetRoute('menu')}
                  className={`p-3 rounded-2xl text-xs font-dm font-bold border transition-all text-center cursor-pointer ${
                    targetRoute === 'menu'
                      ? 'bg-saffron text-white border-saffron shadow-xs'
                      : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                  }`}
                >
                  <span className="block text-base mb-1">📜</span>
                  <span>Direct Menu</span>
                  <span className="block text-[9px] opacity-80 font-normal mt-0.5">(Live Food Menu)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetRoute('office-box')}
                  className={`p-3 rounded-2xl text-xs font-dm font-bold border transition-all text-center cursor-pointer ${
                    targetRoute === 'office-box'
                      ? 'bg-amber-700 text-white border-amber-700 shadow-xs'
                      : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                  }`}
                >
                  <span className="block text-base mb-1">🍱</span>
                  <span>Office Box</span>
                  <span className="block text-[9px] opacity-80 font-normal mt-0.5">(Executive Thalis)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetRoute('reserve')}
                  className={`p-3 rounded-2xl text-xs font-dm font-bold border transition-all text-center cursor-pointer ${
                    targetRoute === 'reserve'
                      ? 'bg-purple-700 text-white border-purple-700 shadow-xs'
                      : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                  }`}
                >
                  <span className="block text-base mb-1">🪑</span>
                  <span>Reserve Table</span>
                  <span className="block text-[9px] opacity-80 font-normal mt-0.5">(Advance Booking)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetRoute('home')}
                  className={`p-3 rounded-2xl text-xs font-dm font-bold border transition-all text-center cursor-pointer col-span-2 sm:col-span-2 ${
                    targetRoute === 'home'
                      ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                      : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                  }`}
                >
                  <span className="block text-base mb-1">🕉️</span>
                  <span>Home & Story</span>
                  <span className="block text-[9px] opacity-80 font-normal mt-0.5">(Full Brand Showcase)</span>
                </button>
              </div>

              {/* Destination Explanation Note */}
              <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200/70 text-[11px] font-dm text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Welcome Portal is the recommended landing:</strong> When guests scan the QR code from their dining table, they land on your high-conversion welcome page with their table and section pre-connected. From there, they can browse the live menu, order food, or read your restaurant story.
                </span>
              </div>
            </div>

            {/* 2. Dining Floor & Table Assignment */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  2. Dining Floor & Table Selection
                </label>
                <button
                  type="button"
                  onClick={() => setActiveTab('floor-architect')}
                  className="text-[11px] font-dm font-bold text-forest hover:text-forest-dark flex items-center gap-1 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Manage Floors</span>
                </button>
              </div>

              {/* Floor Selector Dropdown / Chips */}
              {floors && floors.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {floors.map(floor => (
                      <button
                        key={floor.id}
                        type="button"
                        onClick={() => handleSelectFloor(floor.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                          selectedFloorId === floor.id
                            ? 'bg-forest text-white border-forest shadow-xs'
                            : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/20'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5 opacity-80" />
                        <span>{floor.name}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/10">
                          {floor.tables.length}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Table selector for currently selected floor */}
                  {currentFloor && currentFloor.tables.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] font-dm text-muted block">
                        Pick Table in <strong>{currentFloor.name}</strong> ({currentFloor.level}):
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1">
                        {currentFloor.tables.map(tbl => (
                          <button
                            key={tbl}
                            type="button"
                            onClick={() => setTableNumber(tbl)}
                            className={`py-1.5 px-3 rounded-lg text-xs font-dm font-bold border transition-all cursor-pointer ${
                              tableNumber === tbl
                                ? 'bg-saffron text-white border-saffron shadow-xs'
                                : 'bg-parchment text-charcoal border-gold/30 hover:bg-gold/20'
                            }`}
                          >
                            {tbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-parchment-light rounded-2xl border border-gold/30 text-center space-y-2">
                  <p className="text-xs font-dm text-charcoal/80">
                    No custom floors set yet for this restaurant.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('floor-architect')}
                    className="px-3.5 py-1.5 rounded-xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Restaurant Floors</span>
                  </button>
                </div>
              )}

              {/* Custom Table Input */}
              <div className="pt-1">
                <span className="text-[11px] font-dm text-muted block mb-1">
                  Active Table Identifier (or type custom):
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="e.g. 01, T-12, Rooftop 3"
                    className="flex-1 bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm font-bold focus:outline-none focus:border-saffron"
                  />
                  {currentFloor && (
                    <span className="px-3 py-2 bg-parchment rounded-xl border border-gold/30 text-xs font-dm text-forest font-bold">
                      {currentFloor.name}
                    </span>
                  )}
                </div>
              </div>

              {/* Toggle bulk mode */}
              <div className="pt-2 border-t border-gold/20 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-xs font-dm font-bold text-charcoal block">
                    Batch Print All Tables
                  </span>
                  <span className="text-[11px] font-dm text-muted block">
                    Generate printable standees for all tables in this section
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setBulkMode(!bulkMode)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all border cursor-pointer ${
                    bulkMode
                      ? 'bg-amber-800 text-white border-amber-800 shadow-xs'
                      : 'bg-parchment text-charcoal border-gold/40 hover:bg-gold/20'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 inline mr-1" />
                  {bulkMode ? 'Switch to Single' : 'Bulk Mode'}
                </button>
              </div>

              {/* Bulk mode scope options */}
              {bulkMode && (
                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                  <span className="text-xs font-dm font-bold text-amber-950 block">
                    Batch Generation Scope:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkFloorScope('selected')}
                      className={`p-2 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer ${
                        bulkFloorScope === 'selected'
                          ? 'bg-amber-800 text-white border-amber-800'
                          : 'bg-white text-charcoal border-amber-300'
                      }`}
                    >
                      Selected Floor ({currentFloor?.tables.length || 0} Tables)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkFloorScope('all')}
                      className={`p-2 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer ${
                        bulkFloorScope === 'all'
                          ? 'bg-amber-800 text-white border-amber-800'
                          : 'bg-white text-charcoal border-amber-300'
                      }`}
                    >
                      All Restaurant Floors
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Standee Title & Call to Action */}
            <div className="space-y-3 pt-1 border-t border-gold/20">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                  Restaurant Brand Name
                </label>
                <input
                  type="text"
                  value={standeeTitle}
                  onChange={(e) => setStandeeTitle(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                  Tagline
                </label>
                <input
                  type="text"
                  value={standeeTagline}
                  onChange={(e) => setStandeeTagline(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                  Instruction / Call-to-Action
                </label>
                <textarea
                  value={standeeCTA}
                  onChange={(e) => setStandeeCTA(e.target.value)}
                  rows={2}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl p-2.5 text-xs font-dm focus:outline-none focus:border-saffron leading-relaxed"
                />
              </div>

              {/* Show floor badge toggle */}
              <div className="flex items-center justify-between p-2.5 bg-parchment-light rounded-xl border border-gold/30">
                <span className="text-xs font-dm font-bold text-charcoal">
                  Print Section Name on Standee
                </span>
                <input
                  type="checkbox"
                  checked={includeFloorBadge}
                  onChange={(e) => setIncludeFloorBadge(e.target.checked)}
                  className="w-4 h-4 text-forest rounded cursor-pointer accent-forest"
                />
              </div>
            </div>

            {/* 4. Color Palette */}
            <div className="space-y-2">
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                QR Foreground Color
              </label>
              <div className="flex items-center gap-2.5 flex-wrap">
                {[
                  { label: 'Forest', hex: '#1E3D2F' },
                  { label: 'Saffron', hex: '#E06D14' },
                  { label: 'Charcoal', hex: '#2B231D' },
                  { label: 'Gold', hex: '#8C6D23' },
                  { label: 'Royal Blue', hex: '#1E3A8A' }
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setQrColor(c.hex)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-dm font-semibold cursor-pointer ${
                      qrColor === c.hex
                        ? 'border-charcoal ring-2 ring-forest/30 bg-parchment'
                        : 'border-gold/30 bg-white'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4b. Decorative Branded Frame Artwork */}
            <div className="space-y-2">
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                Decorative Frame Artwork
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QR_FRAME_LIST.map((preset) => {
                  const isSelected = framePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFramePreset(preset.id)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                        isSelected
                          ? 'border-forest bg-forest/5 ring-2 ring-forest/20 shadow-xs'
                          : 'border-gold/30 bg-white hover:bg-parchment'
                      }`}
                    >
                      <div className="w-full h-14 rounded-lg overflow-hidden border border-gold/25 bg-parchment-light flex items-center justify-center">
                        {preset.imageUrl ? (
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[9px] font-mono text-muted">Minimal</span>
                        )}
                      </div>
                      <span className="block text-[10px] font-dm font-bold text-charcoal truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Customer Scan Link Preview & Copy */}
            <div className="p-3 bg-parchment-light rounded-2xl border border-gold/30 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-dm font-bold text-muted">
                <span>Customer Scan Target URL:</span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="text-saffron hover:text-saffron-dark flex items-center gap-1 cursor-pointer font-bold"
                >
                  {copied ? <Check className="w-3 h-3 text-forest" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied URL!' : 'Copy Link'}</span>
                </button>
              </div>
              <p className="font-mono text-[10px] text-charcoal/80 break-all bg-white p-2 rounded-lg border border-gold/20 select-all">
                {currentQrUrl}
              </p>
            </div>

            {/* Actions: Download & Print */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleDownloadQrPng(tableNumber, currentFloor?.name)}
                className="py-3 px-4 rounded-2xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG (1200px)</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="py-3 px-4 rounded-2xl bg-saffron text-white text-xs font-dm font-bold hover:bg-saffron-dark transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Print Standee</span>
              </button>
            </div>

          </div>

          {/* Right Column: Realistic Print-Ready Table Standee Preview */}
          <div className="lg:col-span-7 space-y-4">
            
            <div className="flex items-center justify-between px-2">
              <span className="text-xs font-dm font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-forest" />
                <span>Live Dining Table Tent Card Preview (Print & Physical Use)</span>
              </span>
              <span className="text-[11px] font-dm text-muted">
                {bulkMode ? `Batch Preview` : `${currentFloor?.name || 'Main Hall'} • Table ${tableNumber}`}
              </span>
            </div>

            {/* Single Standee View */}
            {!bulkMode ? (
              <div 
                ref={printRef}
                id="printable-table-standee" 
                className={`rounded-3xl shadow-2xl max-w-md mx-auto relative overflow-hidden text-center print:shadow-none ${
                  activeFrame.imageUrl
                    ? 'p-8 sm:p-10 bg-[#FFFDF9]'
                    : 'bg-white border-4 border-gold/50 p-8 sm:p-10 print:border-2'
                }`}
              >
                {activeFrame.imageUrl && (
                  <img
                    src={activeFrame.imageUrl}
                    alt={`${activeFrame.name} decorative QR frame`}
                    className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                  />
                )}

                <div className="relative z-10 bg-white/95 rounded-2xl p-5 sm:p-6 space-y-5 border border-gold/25 shadow-xs">
                  {/* Standee Header */}
                  <div className="space-y-2">
                    <div className="w-16 h-16 rounded-full mx-auto border-2 border-gold/40 p-1 bg-parchment-light shadow-sm flex items-center justify-center">
                      <img 
                        src={logoUrl || '/logo.png'} 
                        alt="Logo" 
                        className="w-full h-full object-cover rounded-full"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/logo.png'; }}
                      />
                    </div>

                    <h3 className="font-yatra text-2xl sm:text-3xl text-forest-dark font-bold leading-tight">
                      {standeeTitle}
                    </h3>
                    <p className="font-cormorant italic text-sm text-saffron-dark font-semibold">
                      {standeeTagline}
                    </p>
                  </div>

                  {/* Table Number & Section Pill */}
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-forest text-white text-sm font-dm font-bold shadow-xs tracking-wide">
                      <TableIcon className="w-4 h-4" />
                      <span>TABLE {tableNumber}</span>
                    </div>

                    {includeFloorBadge && currentFloor && (
                      <div className="text-[11px] font-dm text-forest-dark font-bold flex items-center justify-center gap-1">
                        <MapPin className="w-3 h-3 text-saffron" />
                        <span>{currentFloor.name}</span>
                        <span className="text-charcoal/50">({currentFloor.level})</span>
                      </div>
                    )}
                  </div>

                  {/* High-Resolution QR Code Frame */}
                  <div className="bg-white p-5 rounded-3xl border-2 border-dashed border-gold/60 max-w-[240px] mx-auto shadow-inner relative group">
                    {singleQrDataUrl ? (
                      <img 
                        src={singleQrDataUrl} 
                        alt={`QR Code Table ${tableNumber}`}
                        className="w-full h-auto object-contain mx-auto rounded-xl shadow-xs"
                      />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-xs text-muted font-dm">
                        Generating scan-ready QR...
                      </div>
                    )}
                    <div className="mt-2 text-[10px] font-mono text-muted uppercase tracking-wider font-bold">
                      Scan with Phone Camera
                    </div>
                  </div>

                  {/* Destination Badge on Standee */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest/5 text-[10px] font-dm font-bold text-forest-dark border border-forest/15">
                    <span>✦ Directs to:</span>
                    <strong className="font-mono">
                      {targetRoute === 'welcome' ? 'Welcome Portal (/welcome)' : `/${targetRoute}`}
                    </strong>
                  </div>

                  {/* CTA and Instructions */}
                  <div className="space-y-1.5">
                    <p className="font-dm text-xs text-charcoal/90 font-bold max-w-xs mx-auto leading-relaxed">
                      {standeeCTA}
                    </p>
                    <div className="flex items-center justify-center gap-2 text-[10px] font-dm text-forest font-semibold pt-1">
                      <span>🌿 100% Ahimsa Pure Veg</span>
                      <span>•</span>
                      <span>🧄 Zero Onion & Garlic</span>
                      <span>•</span>
                      <span>🧈 Bilona A2 Ghee</span>
                    </div>
                  </div>

                  {/* Standee Footer */}
                  <div className="pt-4 border-t border-gold/30 text-[10px] font-dm text-muted flex items-center justify-between">
                    <span>Free Guest Wi-Fi</span>
                    <span>Contact: {contactPhone || whatsappNumber || '+91 98765 43210'}</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Bulk Standees Grid Preview */
              <div className="space-y-3">
                <div className="p-3 bg-white/90 rounded-2xl border border-gold/30 flex flex-wrap items-center justify-between gap-2 text-xs font-dm">
                  <span className="font-bold text-charcoal">
                    Batch Mode: Rendering standees for {bulkFloorScope === 'selected' ? currentFloor?.name : 'All Sections'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBatchPrintModalOpen(true)}
                      className="px-3 py-1.5 bg-forest text-white rounded-xl font-bold hover:bg-forest-dark transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>A4 / Letter Batch Sheet</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrint}
                      className="px-3 py-1.5 bg-saffron text-white rounded-xl font-bold hover:bg-saffron-dark transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Quick Print All ({Object.keys(bulkQrDataUrls).length})</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[700px] overflow-y-auto pr-1">
                  {Object.entries(bulkQrDataUrls).map(([key, qrImg]) => {
                    const parts = key.split('-');
                    const floorLabel = parts[0];
                    const tbl = parts.slice(1).join('-');
                    const bulkUrl = buildQrTargetUrl({
                      route: targetRoute,
                      tableNumber: tbl,
                      floor: floorLabel,
                      tenant: activeTenant?.slug || activeTenant?.id,
                      customDomain: domainMode === 'custom' ? customDomainInput.trim() : activeTenant?.customDomain,
                      subdomain: activeTenant?.subdomain,
                      source: 'qr_standee',
                      baseUrl: activeBaseUrl
                    });

                    return (
                      <div 
                        key={key}
                        className="bg-white rounded-2xl border-2 border-gold/40 p-5 text-center space-y-3 shadow-sm hover:shadow-md transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-yatra text-sm text-forest-dark font-bold truncate max-w-[120px]">
                            {standeeTitle}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-forest text-white text-[10px] font-dm font-bold">
                            Table {tbl}
                          </span>
                        </div>

                        {floorLabel && floorLabel !== 'General' && (
                          <div className="text-[10px] font-dm text-muted truncate">
                            {floorLabel}
                          </div>
                        )}

                        <div className="bg-parchment-light p-3 rounded-xl border border-gold/30 max-w-[150px] mx-auto">
                          {qrImg ? (
                            <img 
                              src={qrImg} 
                              alt={`QR Table ${tbl}`}
                              className="w-full h-auto object-contain rounded"
                            />
                          ) : (
                            <div className="w-32 h-32 flex items-center justify-center text-[10px] text-muted">
                              Rendering...
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={() => handleDownloadQrPng(tbl, floorLabel)}
                            className="text-[10px] font-dm font-bold text-forest hover:text-forest-dark flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download PNG</span>
                          </button>

                          <a
                            href={bulkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-dm font-bold text-saffron hover:text-saffron-dark flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Test Scan</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Explanatory Walkthrough Box */}
            <div className="p-4 bg-white/80 rounded-2xl border border-gold/30 text-xs font-dm text-charcoal/80 space-y-2">
              <span className="font-bold text-charcoal flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-saffron" />
                <span>How the QR and Main Website Connection Works:</span>
              </span>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-charcoal/70">
                <li>
                  Every QR code embeds your restaurant identifier (<code>tenant={activeTenant?.slug}</code>), selected <strong>table number</strong>, and <strong>floor section</strong>.
                </li>
                <li>
                  When guests scan the standee with their iOS or Android camera, they are routed to the <strong>Welcome Landing Page</strong> at <code>/welcome</code>.
                </li>
                <li>
                  The welcome page displays a verified badge: <code>Seated at Table {tableNumber} • {currentFloor?.name || 'Main Hall'}</code> and preserves their session when ordering or browsing.
                </li>
              </ul>
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: DINING FLOORS & SEATING ARCHITECT */}
      {activeTab === 'floor-architect' && (
        <div className="space-y-6">
          
          {/* Floor Architect Summary Card */}
          <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-yatra text-xl text-forest-dark flex items-center gap-2">
                <Building2 className="w-5 h-5 text-saffron" />
                <span>Floor Plan & Dining Capacity</span>
              </h3>
              <p className="font-dm text-xs sm:text-sm text-charcoal/75">
                Configure floor levels, dining sections, and table number conventions for <strong>{activeTenant?.name}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAddFloorModal(true)}
                className="px-4 py-2.5 rounded-2xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Dining Floor</span>
              </button>
            </div>
          </div>

          {/* Quick Preset Starters */}
          <div className="p-4 bg-parchment-light rounded-2xl border border-gold/30 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-saffron" />
                <span>Quick Floor Presets for New Restaurants</span>
              </span>
              <span className="text-[11px] font-dm text-muted">
                Instantly inject standard seating layouts with one click:
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleLoadPresetLayout('rooftop')}
                className="px-3 py-1.5 bg-white border border-gold/40 hover:border-forest/50 text-charcoal text-xs font-dm font-bold rounded-xl transition-all cursor-pointer shadow-2xs"
              >
                + Rooftop Sky Terrace (6 Tables)
              </button>
              <button
                type="button"
                onClick={() => handleLoadPresetLayout('cafe')}
                className="px-3 py-1.5 bg-white border border-gold/40 hover:border-forest/50 text-charcoal text-xs font-dm font-bold rounded-xl transition-all cursor-pointer shadow-2xs"
              >
                + Patio & Garden (6 Tables)
              </button>
              <button
                type="button"
                onClick={() => handleLoadPresetLayout('dining')}
                className="px-3 py-1.5 bg-white border border-gold/40 hover:border-forest/50 text-charcoal text-xs font-dm font-bold rounded-xl transition-all cursor-pointer shadow-2xs"
              >
                + VIP Dining Suite (3 Tables)
              </button>
            </div>
          </div>

          {/* Floors Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {floors && floors.map((floor) => (
              <div 
                key={floor.id}
                className="bg-white rounded-3xl border-2 border-gold/35 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-saffron" />
                        <h4 className="font-yatra text-lg text-forest-dark font-bold">
                          {floor.name}
                        </h4>
                      </div>
                      <span className="inline-block text-[11px] font-dm font-semibold text-charcoal/60 mt-0.5">
                        Level: <strong>{floor.level}</strong>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({
                          title: 'Delete Floor Section',
                          message: `Delete floor section "${floor.name}" and its tables?`,
                          confirmLabel: 'Delete Floor',
                          tone: 'danger',
                        });
                        if (ok) {
                          deleteFloor(floor.id);
                        }
                      }}
                      className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete Floor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {floor.description && (
                    <p className="text-xs font-dm text-charcoal/70 leading-relaxed">
                      {floor.description}
                    </p>
                  )}

                  {/* Floor Stats Pill */}
                  <div className="flex items-center gap-3 pt-1 text-xs font-dm text-charcoal/80">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-forest/10 text-forest font-bold">
                      <TableIcon className="w-3.5 h-3.5" />
                      <span>{floor.tables.length} Tables</span>
                    </span>
                    {floor.capacity && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold/15 text-charcoal font-semibold">
                        <Users className="w-3.5 h-3.5" />
                        <span>~{floor.capacity} Guests</span>
                      </span>
                    )}
                  </div>

                  {/* Tables Chip List */}
                  <div className="space-y-1.5 pt-2">
                    <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider block">
                      Active Seating Tables:
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 bg-parchment-light rounded-xl border border-gold/20">
                      {floor.tables.map((tbl) => (
                        <span 
                          key={tbl}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gold/30 text-xs font-mono font-bold text-charcoal shadow-2xs group"
                        >
                          <span>{tbl}</span>
                          <button
                            type="button"
                            onClick={() => removeTableFromFloor(floor.id, tbl)}
                            className="text-charcoal/30 hover:text-red-600 transition-colors cursor-pointer ml-0.5"
                            title={`Remove table ${tbl}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Add table input */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Add table ID (e.g. T-09)"
                      value={tableInputPerFloor[floor.id] || ''}
                      onChange={(e) => setTableInputPerFloor({ ...tableInputPerFloor, [floor.id]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTable(floor.id);
                        }
                      }}
                      className="flex-1 bg-parchment-light border border-gold/40 rounded-xl px-3 py-1.5 text-xs font-dm font-bold focus:outline-none focus:border-forest"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddCustomTable(floor.id)}
                      className="px-3 py-1.5 rounded-xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Card Action: Generate QR for this floor */}
                <div className="pt-3 border-t border-gold/20 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFloorId(floor.id);
                      if (floor.tables.length > 0) setTableNumber(floor.tables[0]);
                      setActiveTab('qr-generator');
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Generate QR Codes for {floor.name}</span>
                  </button>
                </div>

              </div>
            ))}
          </div>

        </div>
      )}

      {/* Add New Floor Modal */}
      {showAddFloorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border-2 border-gold max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-gold/20 pb-3">
              <h3 className="font-yatra text-xl text-forest-dark flex items-center gap-2">
                <Building2 className="w-5 h-5 text-saffron" />
                <span>Create New Dining Floor / Section</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddFloorModal(false)}
                className="text-charcoal/50 hover:text-charcoal text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateFloor} className="space-y-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Floor / Section Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rooftop Sky Lounge, AC Family Section, Banquet Hall"
                  value={newFloorName}
                  onChange={(e) => setNewFloorName(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm font-bold focus:outline-none focus:border-forest"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                    Floor Level
                  </label>
                  <select
                    value={newFloorLevel}
                    onChange={(e) => setNewFloorLevel(e.target.value)}
                    className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-bold focus:outline-none focus:border-forest"
                  >
                    <option value="Ground Floor">Ground Floor</option>
                    <option value="1st Floor">1st Floor</option>
                    <option value="2nd Floor">2nd Floor</option>
                    <option value="Rooftop">Rooftop</option>
                    <option value="Outdoor / Lawn">Outdoor / Lawn</option>
                    <option value="Mezzanine">Mezzanine</option>
                    <option value="Basement">Basement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                    Table ID Prefix
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. RT-, AC-, T-"
                    value={newFloorPrefix}
                    onChange={(e) => setNewFloorPrefix(e.target.value)}
                    className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-mono font-bold focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                    Number of Tables to Auto-Create
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={newFloorTableCount}
                    onChange={(e) => setNewFloorTableCount(Number(e.target.value))}
                    className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-bold focus:outline-none focus:border-forest"
                  />
                </div>

                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                    Total Estimated Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={newFloorCapacity}
                    onChange={(e) => setNewFloorCapacity(Number(e.target.value))}
                    className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-bold focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Description / Ambiance Note
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Cozy air-conditioned seating with traditional Rajasthani decor"
                  value={newFloorDesc}
                  onChange={(e) => setNewFloorDesc(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl p-2.5 text-xs font-dm focus:outline-none focus:border-forest"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-gold/20">
                <button
                  type="button"
                  onClick={() => setShowAddFloorModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-gold/40 text-charcoal text-xs font-dm font-bold hover:bg-gold/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Create Floor & Generate Tables
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Scanner & Verifier Modal */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
      />

      {/* Multi-Table Batch QR Sheet Generator Modal */}
      <BatchQrPrintModal
        isOpen={isBatchPrintModalOpen}
        onClose={() => setIsBatchPrintModalOpen(false)}
      />

    </div>
  );
};
