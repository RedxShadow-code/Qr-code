import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getTenantDisplayName, getTenantGuestWifiSsid } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  QrCode, 
  Download, 
  Printer, 
  ExternalLink, 
  Copy, 
  Check, 
  Sparkles, 
  Plus, 
  Trash2, 
  Users, 
  Layers, 
  Smartphone, 
  Sliders, 
  RefreshCw, 
  Info, 
  Building2, 
  Eye, 
  Search, 
  Filter, 
  ArrowRight, 
  Wifi, 
  CheckCircle2, 
  Flame, 
  ShieldCheck,
  ChevronDown,
  X,
  FileCode,
  FileImage,
  CreditCard,
  Grid,
  List
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { 
  TABLE_QR_THEMES, 
  QrThemePreset, 
  buildTableMenuAccessUrl, 
  generateTableQrSvg, 
  downloadTableQrSvg, 
  downloadTableQrPng, 
  generateAndDownloadTableStandee 
} from '../../utils/tableQrUtility';
import { generateQrDataUrl } from '../../utils/qrUtils';

const LocalQrThumbnail: React.FC<{ url: string; alt: string; color?: string }> = ({
  url,
  alt,
  color = '#1E3D2F'
}) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrDataUrl(url, {
      color,
      bgColor: '#FFFFFF',
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M'
    })
      .then((dataUrl) => {
        if (active) setSrc(dataUrl);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [url, color]);

  if (!src) {
    return <span className="text-[9px] font-mono text-muted">QR</span>;
  }

  return <img src={src} alt={alt} className="w-full h-full object-contain" />;
};
import { resolveTenantPublicBaseUrl } from '../../utils/domainUtils';
import { BatchQrPrintModal } from './BatchQrPrintModal';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';

interface TableQrManagementUtilityProps {
  initialTable?: string;
  initialFloorId?: string;
  onTableSelected?: (tableNumber: string) => void;
}

export const TableQrManagementUtility: React.FC<TableQrManagementUtilityProps> = ({
  initialTable,
  initialFloorId,
  onTableSelected
}) => {
  const { 
    restaurantName, 
    restaurantTagline, 
    logoUrl, 
    activeTenant, 
    floors, 
    addFloor, 
    deleteFloor, 
    addTableToFloor, 
    removeTableFromFloor, 
    generateTablesForFloor,
    currencySymbol
  } = useMenu();
  const toast = useToast();
  const { confirm } = useConfirmDialog();

  // Active Main Subtab: 'registry' | 'studio' | 'batch' | 'floors'
  const [activeSubtab, setActiveSubtab] = useState<'registry' | 'studio' | 'batch' | 'floors'>('registry');

  // Floor Selection & Filter
  const [selectedFloorFilter, setSelectedFloorFilter] = useState<string>('all');
  const [searchTableQuery, setSearchTableQuery] = useState<string>('');
  const [viewLayout, setViewLayout] = useState<'grid' | 'list'>('grid');

  // Active Table for Single Studio Editor
  const [activeTableNumber, setActiveTableNumber] = useState<string>(() => {
    if (initialTable) return initialTable;
    if (floors && floors[0]?.tables.length > 0) return floors[0].tables[0];
    return '01';
  });

  const [activeFloorName, setActiveFloorName] = useState<string>(() => {
    if (initialFloorId && floors) {
      const found = floors.find(f => f.id === initialFloorId);
      if (found) return found.name;
    }
    return floors && floors[0] ? floors[0].name : 'Main Dining Hall';
  });

  // QR Customization Parameters
  const [qrTheme, setQrTheme] = useState<QrThemePreset>('forest');
  const [targetRoute, setTargetRoute] = useState<'menu' | 'welcome' | 'reserve'>('menu');
  const [centerBadge, setCenterBadge] = useState<'none' | 'logo' | 'table-number'>('table-number');
  const [errorCorrectionLevel, setErrorCorrectionLevel] = useState<'L' | 'M' | 'Q' | 'H'>('H');
  const [qrResolution, setQrResolution] = useState<number>(1200);
  const [includeWifiOnStandee, setIncludeWifiOnStandee] = useState<boolean>(true);
  const [wifiSsid, setWifiSsid] = useState<string>(() => getTenantGuestWifiSsid(activeTenant, restaurantName));
  const [wifiPassword, setWifiPassword] = useState<string>('sattvic2026');

  // Host URL Environment (Branded Tenant Subdomain or Custom Domain)
  const [customHost, setCustomHost] = useState<string>('');
  const [hostMode, setHostMode] = useState<'current' | 'production'>('current');
  const brandedOrigin = resolveTenantPublicBaseUrl(activeTenant);
  const effectiveBaseUrl =
    hostMode === 'production' && customHost.trim()
      ? customHost.trim()
      : brandedOrigin;

  // Real-time Preview Data URLs
  const [previewQrDataUrl, setPreviewQrDataUrl] = useState<string>('');
  const [isGeneratingPreview, setIsGeneratingPreview] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Modals & Action States
  const [isBatchPrintModalOpen, setIsBatchPrintModalOpen] = useState<boolean>(false);
  const [showAddTableModal, setShowAddTableModal] = useState<boolean>(false);
  const [showAddFloorModal, setShowAddFloorModal] = useState<boolean>(false);
  const [showPhoneSimulator, setShowPhoneSimulator] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [batchDownloadProgress, setBatchDownloadProgress] = useState<{ current: number; total: number } | null>(null);

  // Add Table Form State
  const [newTableNumber, setNewTableNumber] = useState<string>('');
  const [newTableFloorId, setNewTableFloorId] = useState<string>(floors?.[0]?.id || '');
  const [newTableSeats, setNewTableSeats] = useState<number>(4);

  // Add Floor Form State
  const [newFloorName, setNewFloorName] = useState<string>('');
  const [newFloorLevel, setNewFloorLevel] = useState<string>('Ground Floor');
  const [newFloorPrefix, setNewFloorPrefix] = useState<string>('T-');
  const [newFloorCount, setNewFloorCount] = useState<number>(8);

  // Batch Generator Form State
  const [batchPrefix, setBatchPrefix] = useState<string>('T-');
  const [batchStart, setBatchStart] = useState<number>(1);
  const [batchCount, setBatchCount] = useState<number>(12);
  const [batchFloorId, setBatchFloorId] = useState<string>(floors?.[0]?.id || '');

  // Flattened Table Registry
  const allTablesList = useMemo(() => {
    const list: Array<{
      tableNumber: string;
      floorId: string;
      floorName: string;
      floorLevel?: string;
      seats: number;
    }> = [];

    if (floors && floors.length > 0) {
      floors.forEach(floor => {
        floor.tables.forEach((tbl, idx) => {
          list.push({
            tableNumber: tbl,
            floorId: floor.id,
            floorName: floor.name,
            floorLevel: floor.level || 'Ground Floor',
            seats: 4 // Standard baseline
          });
        });
      });
    }
    return list;
  }, [floors]);

  // Filtered Tables
  const filteredTables = useMemo(() => {
    return allTablesList.filter(item => {
      if (selectedFloorFilter !== 'all' && item.floorId !== selectedFloorFilter) {
        return false;
      }
      if (searchTableQuery.trim()) {
        const q = searchTableQuery.toLowerCase().trim();
        const matchTbl = item.tableNumber.toLowerCase().includes(q);
        const matchFloor = item.floorName.toLowerCase().includes(q);
        if (!matchTbl && !matchFloor) return false;
      }
      return true;
    });
  }, [allTablesList, selectedFloorFilter, searchTableQuery]);

  // Active Theme Config
  const currentTheme = TABLE_QR_THEMES[qrTheme];

  // Current Target Scan URL for Single Table Studio
  const currentScanUrl = useMemo(() => {
    return buildTableMenuAccessUrl({
      tableNumber: activeTableNumber,
      floorName: activeFloorName,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: effectiveBaseUrl
    });
  }, [activeTableNumber, activeFloorName, activeTenant, targetRoute, effectiveBaseUrl]);

  // Regenerate live preview data URL whenever parameters change
  useEffect(() => {
    let isMounted = true;
    setIsGeneratingPreview(true);

    generateQrDataUrl(currentScanUrl, {
      color: currentTheme.qrColor,
      bgColor: currentTheme.bgColor,
      width: 600,
      margin: 2,
      errorCorrectionLevel
    }).then(url => {
      if (isMounted) {
        setPreviewQrDataUrl(url);
        setIsGeneratingPreview(false);
      }
    }).catch(err => {
      console.error('Failed to generate preview QR:', err);
      if (isMounted) setIsGeneratingPreview(false);
    });

    return () => { isMounted = false; };
  }, [currentScanUrl, currentTheme, errorCorrectionLevel]);

  // Copy scan link helper
  const handleCopyScanUrl = () => {
    navigator.clipboard.writeText(currentScanUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Download Single PNG
  const handleDownloadPng = async (tableNum?: string, floorNm?: string) => {
    const targetNum = tableNum || activeTableNumber;
    const targetFloor = floorNm || activeFloorName;
    const url = buildTableMenuAccessUrl({
      tableNumber: targetNum,
      floorName: targetFloor,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: effectiveBaseUrl
    });

    const safeRest = (restaurantName || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');
    const safeTable = targetNum.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `${safeRest}_QR_Table_${safeTable}_${qrResolution}px.png`;

    setIsDownloading(true);
    try {
      await downloadTableQrPng(url, filename, {
        color: currentTheme.qrColor,
        bgColor: currentTheme.bgColor,
        width: qrResolution,
        errorCorrectionLevel,
        centerBadge,
        tableNumber: targetNum,
        logoUrl: logoUrl || '/logo.png'
      });
    } catch (err) {
      console.error('Download PNG failed:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Download Single SVG
  const handleDownloadSvg = async (tableNum?: string, floorNm?: string) => {
    const targetNum = tableNum || activeTableNumber;
    const targetFloor = floorNm || activeFloorName;
    const url = buildTableMenuAccessUrl({
      tableNumber: targetNum,
      floorName: targetFloor,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: effectiveBaseUrl
    });

    const safeRest = (restaurantName || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');
    const safeTable = targetNum.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `${safeRest}_Vector_Table_${safeTable}.svg`;

    try {
      await downloadTableQrSvg(url, filename, {
        color: currentTheme.qrColor,
        bgColor: currentTheme.bgColor,
        errorCorrectionLevel
      });
    } catch (err) {
      console.error('Download SVG failed:', err);
    }
  };

  // Download Printable Table Standee Card
  const handleDownloadStandee = async (tableNum?: string, floorNm?: string) => {
    const targetNum = tableNum || activeTableNumber;
    const targetFloor = floorNm || activeFloorName;
    const url = buildTableMenuAccessUrl({
      tableNumber: targetNum,
      floorName: targetFloor,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: effectiveBaseUrl
    });

    setIsDownloading(true);
    try {
      await generateAndDownloadTableStandee({
        restaurantName: getTenantDisplayName(activeTenant, restaurantName),
        restaurantTagline: restaurantTagline || 'Sattvic Food. Pure Soul.',
        logoUrl: logoUrl || '/logo.png',
        tableNumber: targetNum,
        floorName: targetFloor,
        targetUrl: url,
        theme: qrTheme,
        wifiSsid: includeWifiOnStandee ? wifiSsid : undefined,
        wifiPassword: includeWifiOnStandee ? wifiPassword : undefined
      });
    } catch (err) {
      console.error('Failed to generate standee:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Batch Download all filtered tables as sequential PNGs
  const handleBatchDownloadAll = async () => {
    if (filteredTables.length === 0) return;
    setIsDownloading(true);
    setBatchDownloadProgress({ current: 0, total: filteredTables.length });

    for (let i = 0; i < filteredTables.length; i++) {
      const item = filteredTables[i];
      setBatchDownloadProgress({ current: i + 1, total: filteredTables.length });

      const url = buildTableMenuAccessUrl({
        tableNumber: item.tableNumber,
        floorName: item.floorName,
        tenantSlug: activeTenant?.slug || activeTenant?.id,
        customDomain: activeTenant?.customDomain,
        subdomain: activeTenant?.subdomain,
        route: targetRoute,
        baseUrl: effectiveBaseUrl
      });

      const safeRest = (restaurantName || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');
      const safeTable = item.tableNumber.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `${safeRest}_QR_${item.floorName.replace(/\s+/g, '_')}_Table_${safeTable}.png`;

      await downloadTableQrPng(url, filename, {
        color: currentTheme.qrColor,
        bgColor: currentTheme.bgColor,
        width: 1000,
        errorCorrectionLevel: 'H',
        centerBadge: 'table-number',
        tableNumber: item.tableNumber
      });

      // Small pause between browser download events
      await new Promise(r => setTimeout(r, 250));
    }

    setIsDownloading(false);
    setBatchDownloadProgress(null);
  };

  // Add individual table
  const handleCreateSingleTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim() || !newTableFloorId) return;

    const cleanNum = newTableNumber.trim().toUpperCase();
    const res = addTableToFloor(newTableFloorId, cleanNum);
    if (res && !res.success) {
      toast.error(res.reason || 'Table limit reached for your current plan.');
      return;
    }
    setActiveTableNumber(cleanNum);
    const fl = floors.find(f => f.id === newTableFloorId);
    if (fl) setActiveFloorName(fl.name);

    setNewTableNumber('');
    setShowAddTableModal(false);
  };

  // Create Floor
  const handleCreateFloor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFloorName.trim()) return;

    const genTables: string[] = [];
    const prefix = newFloorPrefix.trim() || 'T-';
    for (let i = 1; i <= Math.min(newFloorCount, 40); i++) {
      genTables.push(`${prefix}${String(i).padStart(2, '0')}`);
    }

    const res = addFloor({
      name: newFloorName.trim(),
      level: newFloorLevel.trim() || 'Ground Floor',
      tables: genTables,
      capacity: newFloorCount * 4,
      description: `Dining section for ${newFloorName}`,
      isActive: true
    });
    if (res && !res.success) {
      toast.error(res.reason || 'Table limit reached for your current plan.');
      return;
    }

    setNewFloorName('');
    setShowAddFloorModal(false);
  };

  // Batch generate tables for existing floor
  const handleBatchGenerateTables = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchFloorId) return;

    for (let i = 0; i < batchCount; i++) {
      const num = `${batchPrefix}${String(batchStart + i).padStart(2, '0')}`;
      const res = addTableToFloor(batchFloorId, num);
      if (res && !res.success) {
        toast.error(res.reason || 'Table limit reached for your current plan.');
        break;
      }
    }
    setActiveSubtab('registry');
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Fast Summary */}
      <div className="bg-gradient-to-r from-forest via-forest to-forest-dark text-parchment-light p-6 rounded-3xl border border-gold/40 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/20 text-gold-light border border-gold/30 text-xs font-mono font-bold">
              <QrCode className="w-3.5 h-3.5" />
              <span>TABLE MANAGEMENT & QR GENERATION UTILITY</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-yatra text-parchment tracking-wide">
              Dine-in Table Digital Menu QR Studio
            </h2>
            <p className="text-xs sm:text-sm font-dm text-parchment/80 max-w-2xl leading-relaxed">
              Generate unique, print-ready QR codes for every dining table. Customers scan with their smartphone camera to instantly access your live Sattvic digital menu, call for service, and track orders.
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-white/15 text-center min-w-[90px]">
              <div className="text-xs text-parchment/70 font-dm">Total Tables</div>
              <div className="text-xl font-yatra text-gold-light">{allTablesList.length}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-white/15 text-center min-w-[90px]">
              <div className="text-xs text-parchment/70 font-dm">Floors / Areas</div>
              <div className="text-xl font-yatra text-gold-light">{floors?.length || 0}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-white/15 text-center min-w-[90px]">
              <div className="text-xs text-parchment/70 font-dm">Est. Seats</div>
              <div className="text-xl font-yatra text-gold-light">
                {floors?.reduce((sum, f) => sum + (f.capacity || f.tables.length * 4), 0) || allTablesList.length * 4}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveSubtab('registry')}
            className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeSubtab === 'registry'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Table Registry ({allTablesList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubtab('studio')}
            className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeSubtab === 'studio'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>QR Studio & Standee Customizer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubtab('batch')}
            className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeSubtab === 'batch'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Batch Generator & Mass Export</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubtab('floors')}
            className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeSubtab === 'floors'
                ? 'bg-forest text-white shadow-xs'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Floors & Dining Sections ({floors?.length || 0})</span>
          </button>
        </div>

        {/* Quick Modal Triggers */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddTableModal(true)}
            className="px-3 py-1.5 rounded-xl bg-forest/10 hover:bg-forest/20 text-forest font-dm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Table</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBatchPrintModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-saffron/15 hover:bg-saffron/25 text-saffron-dark font-dm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer border border-saffron/30"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Standee Sheets</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: TABLE REGISTRY & OVERVIEW GRID                                */}
      {/* ========================================================================= */}
      {activeSubtab === 'registry' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search table number or floor..."
                  value={searchTableQuery}
                  onChange={(e) => setSearchTableQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
                />
              </div>

              {/* Floor Filter Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedFloorFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm font-medium transition-all cursor-pointer ${
                    selectedFloorFilter === 'all'
                      ? 'bg-forest/15 text-forest font-bold border border-forest/30'
                      : 'text-charcoal/70 hover:bg-parchment border border-transparent'
                  }`}
                >
                  All Floors ({allTablesList.length})
                </button>
                {floors?.map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFloorFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-dm font-medium transition-all cursor-pointer whitespace-nowrap ${
                      selectedFloorFilter === f.id
                        ? 'bg-forest/15 text-forest font-bold border border-forest/30'
                        : 'text-charcoal/70 hover:bg-parchment border border-transparent'
                    }`}
                  >
                    {f.name} ({f.tables.length})
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Toggle & Mass Download Button */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-parchment/70 p-1 rounded-xl border border-gold/20">
                <button
                  type="button"
                  onClick={() => setViewLayout('grid')}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewLayout === 'grid' ? 'bg-white text-forest shadow-2xs' : 'text-charcoal/60'
                  }`}
                  title="Grid Layout"
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('list')}
                  className={`p-1.5 rounded-lg transition-all ${
                    viewLayout === 'list' ? 'bg-white text-forest shadow-2xs' : 'text-charcoal/60'
                  }`}
                  title="List Layout"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleBatchDownloadAll}
                disabled={isDownloading || filteredTables.length === 0}
                className="px-3.5 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isDownloading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {batchDownloadProgress 
                        ? `Saving ${batchDownloadProgress.current}/${batchDownloadProgress.total}...` 
                        : 'Exporting...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download All QRs ({filteredTables.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Table Cards Grid */}
          {viewLayout === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredTables.map((item) => {
                const isCurrentActive = activeTableNumber === item.tableNumber && activeFloorName === item.floorName;
                const targetUrl = buildTableMenuAccessUrl({
                  tableNumber: item.tableNumber,
                  floorName: item.floorName,
                  tenantSlug: activeTenant?.slug || activeTenant?.id,
                  customDomain: activeTenant?.customDomain,
                  subdomain: activeTenant?.subdomain,
                  route: targetRoute,
                  baseUrl: effectiveBaseUrl
                });

                return (
                  <motion.div
                    key={`${item.floorId}-${item.tableNumber}`}
                    layout
                    className={`bg-white rounded-2xl border p-4.5 flex flex-col justify-between transition-all hover:shadow-md ${
                      isCurrentActive ? 'border-forest ring-2 ring-forest/30 shadow-xs' : 'border-gold/30'
                    }`}
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-charcoal bg-parchment px-2.5 py-0.5 rounded-lg border border-gold/30">
                              {item.tableNumber}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-dm text-muted font-medium bg-stone-100 px-2 py-0.5 rounded-full">
                              <Users className="w-3 h-3 text-forest" />
                              <span>{item.seats} Seats</span>
                            </span>
                          </div>
                          <p className="text-[11px] font-dm text-charcoal/70 mt-1.5 font-medium truncate max-w-[180px]">
                            {item.floorName}
                          </p>
                        </div>

                        {/* Quick Delete Table */}
                        <button
                          type="button"
                          onClick={async () => {
                            const confirmed = await confirm({
                              title: `Remove Table ${item.tableNumber}?`,
                              message: `Remove Table ${item.tableNumber} from ${item.floorName}?`,
                              confirmLabel: 'Remove Table',
                              tone: 'danger'
                            });
                            if (confirmed) {
                              removeTableFromFloor(item.floorId, item.tableNumber);
                            }
                          }}
                          className="p-1 text-stone-400 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                          title="Remove Table"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Small Live Scannable Preview Card */}
                      <div className="my-3.5 bg-parchment/40 rounded-xl p-3 border border-gold/20 flex items-center gap-3">
                        <div className="w-16 h-16 bg-white rounded-lg p-1 border border-gold/30 flex items-center justify-center shrink-0 shadow-2xs">
                          <LocalQrThumbnail
                            url={targetUrl}
                            alt={`QR for Table ${item.tableNumber}`}
                          />
                        </div>
                        <div className="overflow-hidden">
                          <span className="text-[10px] font-mono text-forest font-bold block truncate">
                            /{targetRoute}?table={item.tableNumber}
                          </span>
                          <span className="text-[10px] text-muted block mt-0.5">
                            Camera ready • High error resilience
                          </span>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <a
                              href={targetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-forest hover:underline font-dm font-bold flex items-center gap-0.5"
                            >
                              <span>Test Scan</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            <span className="text-stone-300">•</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(targetUrl);
                                toast?.success(`Copied scan link for Table ${item.tableNumber}`);
                              }}
                              className="text-[10px] text-stone-600 hover:text-forest font-dm font-medium flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>Copy</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Footer Buttons */}
                    <div className="pt-2 border-t border-gold/20 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTableNumber(item.tableNumber);
                          setActiveFloorName(item.floorName);
                          setActiveSubtab('studio');
                          if (onTableSelected) onTableSelected(item.tableNumber);
                        }}
                        className="flex-1 py-1.5 px-2 bg-parchment hover:bg-gold/20 text-charcoal rounded-xl text-[11px] font-dm font-bold transition-all flex items-center justify-center gap-1 cursor-pointer border border-gold/30"
                      >
                        <Sliders className="w-3 h-3 text-forest" />
                        <span>Customize</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadPng(item.tableNumber, item.floorName)}
                        className="p-1.5 bg-forest/10 hover:bg-forest/20 text-forest rounded-xl transition-all cursor-pointer border border-forest/20"
                        title="Download PNG QR (High-Res)"
                      >
                        <FileImage className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadSvg(item.tableNumber, item.floorName)}
                        className="p-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 rounded-xl transition-all cursor-pointer border border-amber-500/20"
                        title="Download Vector SVG"
                      >
                        <FileCode className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadStandee(item.tableNumber, item.floorName)}
                        className="p-1.5 bg-saffron/10 hover:bg-saffron/20 text-saffron-dark rounded-xl transition-all cursor-pointer border border-saffron/30"
                        title="Download Printable Standee Card (A6)"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            /* List Layout */
            <div className="bg-white rounded-2xl border border-gold/30 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-parchment/60 border-b border-gold/30 text-[11px] font-mono text-muted uppercase">
                      <th className="p-3.5 font-bold">Table No.</th>
                      <th className="p-3.5 font-bold">Floor / Section</th>
                      <th className="p-3.5 font-bold">Capacity</th>
                      <th className="p-3.5 font-bold">Menu Target URL</th>
                      <th className="p-3.5 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/15 text-xs font-dm">
                    {filteredTables.map((item) => {
                      const targetUrl = buildTableMenuAccessUrl({
                        tableNumber: item.tableNumber,
                        floorName: item.floorName,
                        tenantSlug: activeTenant?.slug || activeTenant?.id,
                        customDomain: activeTenant?.customDomain,
                        subdomain: activeTenant?.subdomain,
                        route: targetRoute,
                        baseUrl: effectiveBaseUrl
                      });

                      return (
                        <tr key={`${item.floorId}-${item.tableNumber}`} className="hover:bg-parchment/30 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-charcoal">
                            <span className="bg-parchment px-2 py-0.5 rounded-md border border-gold/30">
                              {item.tableNumber}
                            </span>
                          </td>
                          <td className="p-3.5 font-medium text-charcoal">
                            {item.floorName}
                          </td>
                          <td className="p-3.5 text-muted">
                            {item.seats} Guests
                          </td>
                          <td className="p-3.5 font-mono text-[11px] text-forest max-w-xs truncate">
                            {targetUrl}
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableNumber(item.tableNumber);
                                  setActiveFloorName(item.floorName);
                                  setActiveSubtab('studio');
                                }}
                                className="px-2.5 py-1 bg-parchment hover:bg-gold/20 text-charcoal rounded-lg text-xs font-bold transition-all cursor-pointer border border-gold/30"
                              >
                                Customize
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPng(item.tableNumber, item.floorName)}
                                className="p-1.5 text-forest hover:bg-forest/10 rounded-lg transition-all cursor-pointer"
                                title="Download PNG"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadStandee(item.tableNumber, item.floorName)}
                                className="p-1.5 text-saffron-dark hover:bg-saffron/10 rounded-lg transition-all cursor-pointer"
                                title="Download Standee"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {filteredTables.length === 0 && (
            <div className="p-12 text-center bg-white rounded-2xl border border-gold/30">
              <QrCode className="w-10 h-10 text-muted mx-auto mb-3" />
              <h3 className="font-yatra text-lg text-charcoal">No Tables Found</h3>
              <p className="text-xs font-dm text-muted max-w-md mx-auto mt-1">
                No dining tables match your search or selected floor filter. Create tables using the button above or switch filters.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: INTERACTIVE SINGLE TABLE QR STUDIO                             */}
      {/* ========================================================================= */}
      {activeSubtab === 'studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Controls & Styling Engine (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Table Selection & Route Destination */}
            <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-2xs space-y-4">
              <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
                <Sliders className="w-4 h-4 text-forest" />
                <span>1. Target Destination & Table Assignment</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Table Identifier / Number
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={activeTableNumber}
                      onChange={(e) => setActiveTableNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. T-01 or 04"
                      className="w-full px-3.5 py-2.5 bg-parchment/60 border border-gold/30 rounded-xl text-sm font-mono font-bold text-charcoal focus:outline-hidden focus:border-forest"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Floor Section
                  </label>
                  <select
                    value={activeFloorName}
                    onChange={(e) => setActiveFloorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest cursor-pointer"
                  >
                    {floors?.map(f => (
                      <option key={f.id} value={f.name}>
                        {f.name} ({f.level || 'Ground Floor'})
                      </option>
                    ))}
                    <option value="Main Dining Hall">Main Dining Hall (Default)</option>
                    <option value="Garden Terrace">Garden Terrace</option>
                    <option value="Royal AC Banquet">Royal AC Banquet</option>
                  </select>
                </div>
              </div>

              {/* Customer Access Destination */}
              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1.5">
                  When Customer Scans, Open:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetRoute('menu')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      targetRoute === 'menu'
                        ? 'bg-forest/10 border-forest text-forest shadow-2xs ring-1 ring-forest/30'
                        : 'border-gold/30 hover:bg-parchment text-charcoal'
                    }`}
                  >
                    <span className="block text-xs font-dm font-bold">Direct Live Menu</span>
                    <span className="block text-[10px] text-muted mt-0.5">
                      Straight to food catalog (/menu)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetRoute('welcome')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      targetRoute === 'welcome'
                        ? 'bg-forest/10 border-forest text-forest shadow-2xs ring-1 ring-forest/30'
                        : 'border-gold/30 hover:bg-parchment text-charcoal'
                    }`}
                  >
                    <span className="block text-xs font-dm font-bold">Table Welcome Page</span>
                    <span className="block text-[10px] text-muted mt-0.5">
                      Sattvic intro & greeting (/welcome)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetRoute('reserve')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      targetRoute === 'reserve'
                        ? 'bg-forest/10 border-forest text-forest shadow-2xs ring-1 ring-forest/30'
                        : 'border-gold/30 hover:bg-parchment text-charcoal'
                    }`}
                  >
                    <span className="block text-xs font-dm font-bold">Table Concierge</span>
                    <span className="block text-[10px] text-muted mt-0.5">
                      Pre-seat reserve & booking
                    </span>
                  </button>
                </div>
              </div>

              {/* Base Host Domain Switcher */}
              <div className="pt-2 border-t border-gold/20 space-y-2 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-muted font-dm">Host Base URL:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHostMode('current')}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] cursor-pointer transition-all ${
                        hostMode === 'current'
                          ? 'bg-forest text-white font-bold'
                          : 'bg-parchment text-charcoal hover:bg-gold/20'
                      }`}
                    >
                      Branded Domain
                    </button>
                    <button
                      type="button"
                      onClick={() => setHostMode('production')}
                      className={`px-2.5 py-1 rounded-lg font-mono text-[11px] cursor-pointer transition-all ${
                        hostMode === 'production'
                          ? 'bg-forest text-white font-bold'
                          : 'bg-parchment text-charcoal hover:bg-gold/20'
                      }`}
                    >
                      Custom Host
                    </button>
                  </div>
                </div>
                {hostMode === 'production' && (
                  <input
                    type="text"
                    value={customHost}
                    onChange={e => setCustomHost(e.target.value)}
                    placeholder="e.g. https://menu.myrestaurant.com"
                    className="w-full px-3 py-1.5 rounded-lg border border-gold/40 bg-parchment-light/50 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
                  />
                )}
              </div>
            </div>

            {/* QR Styling & Theme Selection */}
            <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-2xs space-y-4">
              <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-forest" />
                <span>2. QR Code Aesthetic & Brand Customization</span>
              </h3>

              {/* Theme Palette Cards */}
              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-2">
                  Color Palette Theme:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(TABLE_QR_THEMES) as QrThemePreset[]).map(key => {
                    const themeObj = TABLE_QR_THEMES[key];
                    const isSelected = qrTheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQrTheme(key)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-forest ring-2 ring-forest/30 bg-parchment/40 shadow-xs'
                            : 'border-gold/30 hover:bg-parchment/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <span 
                              className="w-4 h-4 rounded-full border border-black/10 shadow-2xs inline-block" 
                              style={{ backgroundColor: themeObj.qrColor }}
                            />
                            <span 
                              className="w-3 h-3 rounded-full border border-black/10 inline-block" 
                              style={{ backgroundColor: themeObj.accentColor }}
                            />
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-forest" />}
                        </div>
                        <div>
                          <span className="block text-xs font-dm font-bold text-charcoal">{themeObj.name}</span>
                          <span className="block text-[10px] text-muted leading-tight mt-0.5 truncate">
                            {themeObj.description}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Center Badge & Logo Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gold/20">
                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Center Emblem Badge:
                  </label>
                  <select
                    value={centerBadge}
                    onChange={(e) => setCenterBadge(e.target.value as any)}
                    className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest cursor-pointer"
                  >
                    <option value="table-number">Table Identifier (e.g. "{activeTableNumber}")</option>
                    <option value="logo">Restaurant Logo Emblem</option>
                    <option value="none">Clean QR (No Center Badge)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Error Correction Level:
                  </label>
                  <select
                    value={errorCorrectionLevel}
                    onChange={(e) => setErrorCorrectionLevel(e.target.value as any)}
                    className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest cursor-pointer"
                  >
                    <option value="H">High 30% (Recommended for Physical Standees)</option>
                    <option value="Q">Quarter 25% (High Reliability)</option>
                    <option value="M">Medium 15% (Standard)</option>
                    <option value="L">Low 7% (Fastest)</option>
                  </select>
                </div>
              </div>

              {/* Wi-Fi Details for Printable Standee */}
              <div className="pt-2 border-t border-gold/20 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeWifiOnStandee}
                      onChange={(e) => setIncludeWifiOnStandee(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-forest border-gold/40 focus:ring-forest cursor-pointer"
                    />
                    <Wifi className="w-3.5 h-3.5 text-forest" />
                    <span>Include Guest Wi-Fi on Printable Standee Card</span>
                  </label>
                </div>

                {includeWifiOnStandee && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-5">
                    <div>
                      <span className="text-[11px] font-dm text-muted block mb-1">Wi-Fi Network SSID:</span>
                      <input
                        type="text"
                        value={wifiSsid}
                        onChange={(e) => setWifiSsid(e.target.value)}
                        placeholder={`e.g. ${getTenantGuestWifiSsid(activeTenant, restaurantName)}`}
                        className="w-full px-3 py-1.5 bg-parchment/60 border border-gold/30 rounded-lg text-xs font-dm text-charcoal"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] font-dm text-muted block mb-1">Wi-Fi Password:</span>
                      <input
                        type="text"
                        value={wifiPassword}
                        onChange={(e) => setWifiPassword(e.target.value)}
                        placeholder="e.g. sattvic2026"
                        className="w-full px-3 py-1.5 bg-parchment/60 border border-gold/30 rounded-lg text-xs font-dm text-charcoal"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Export & Resolution Settings */}
            <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-2xs space-y-4">
              <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
                <Download className="w-4 h-4 text-forest" />
                <span>3. High-Resolution Output & Downloads</span>
              </h3>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[200px]">
                  <span className="text-xs font-dm text-muted block mb-1">PNG Image Export Resolution:</span>
                  <div className="flex items-center gap-1.5">
                    {[600, 1200, 2400].map(res => (
                      <button
                        key={res}
                        type="button"
                        onClick={() => setQrResolution(res)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-all ${
                          qrResolution === res
                            ? 'bg-forest text-white font-bold'
                            : 'bg-parchment text-charcoal hover:bg-gold/20'
                        }`}
                      >
                        {res}px {res === 1200 && '(300 DPI)'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Three Main Download Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPng()}
                  disabled={isDownloading}
                  className="py-3 px-4 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <FileImage className="w-4 h-4" />
                  <span>Download PNG ({qrResolution}px)</span>
                  <span className="text-[10px] text-white/70 font-normal">Standard / Digital menu</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadSvg()}
                  className="py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <FileCode className="w-4 h-4" />
                  <span>Download Vector SVG</span>
                  <span className="text-[10px] text-white/70 font-normal">Lossless for laser/acrylic</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadStandee()}
                  disabled={isDownloading}
                  className="py-3 px-4 bg-saffron hover:bg-saffron-dark text-charcoal rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-charcoal" />
                  <span>Download Standee (A6)</span>
                  <span className="text-[10px] text-charcoal/70 font-normal">Ready-to-print card</span>
                </button>
              </div>
            </div>

          </div>

          {/* Right Column: Real-time Live Scannable Preview & Standee View (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Real-time Standee Preview Card */}
            <div className="bg-white rounded-3xl border-2 border-gold/40 p-6 shadow-md relative overflow-hidden text-center space-y-4">
              
              {/* Top Royal Header */}
              <div className="space-y-1">
                <div className="w-16 h-16 mx-auto rounded-full bg-parchment p-1 border-2 border-gold flex items-center justify-center shadow-xs">
                  <img
                    src={logoUrl || '/logo.png'}
                    alt="Logo"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
                <h3 className="font-yatra text-lg text-charcoal tracking-wide mt-2">
                  {getTenantDisplayName(activeTenant, restaurantName)}
                </h3>
                <p className="text-[11px] font-dm text-muted italic">
                  {restaurantTagline || 'Sattvic Food. Pure Soul.'}
                </p>
              </div>

              {/* Table Number Badge */}
              <div 
                className="py-2 px-4 rounded-xl text-white shadow-xs inline-block min-w-[200px]"
                style={{ backgroundColor: currentTheme.qrColor }}
              >
                <div className="text-[10px] font-mono tracking-widest text-gold-light uppercase">
                  {activeFloorName}
                </div>
                <div className="text-xl font-bold font-mono tracking-wider">
                  TABLE {activeTableNumber}
                </div>
              </div>

              {/* High-Resolution QR Container with Center Badge Overlay */}
              <div className="relative mx-auto w-64 h-64 bg-white p-3 rounded-2xl border border-stone-200 shadow-inner flex items-center justify-center">
                {isGeneratingPreview ? (
                  <RefreshCw className="w-8 h-8 text-forest animate-spin" />
                ) : previewQrDataUrl ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img
                      src={previewQrDataUrl}
                      alt={`Table ${activeTableNumber} QR Code`}
                      className="w-full h-full object-contain"
                    />

                    {/* Live Center Badge Preview */}
                    {centerBadge === 'table-number' && (
                      <div 
                        className="absolute w-14 h-14 rounded-full bg-white border-2 flex items-center justify-center shadow-md"
                        style={{ borderColor: currentTheme.qrColor }}
                      >
                        <span 
                          className="font-mono font-bold text-sm"
                          style={{ color: currentTheme.qrColor }}
                        >
                          {activeTableNumber}
                        </span>
                      </div>
                    )}

                    {centerBadge === 'logo' && (
                      <div 
                        className="absolute w-14 h-14 rounded-full bg-white border-2 flex items-center justify-center shadow-md p-1 overflow-hidden"
                        style={{ borderColor: currentTheme.qrColor }}
                      >
                        <img
                          src={logoUrl || '/logo.png'}
                          alt="Center Logo"
                          className="w-full h-full object-contain rounded-full"
                        />
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Instruction Text */}
              <div className="space-y-1">
                <div 
                  className="font-dm font-bold text-xs tracking-wide"
                  style={{ color: currentTheme.qrColor }}
                >
                  SCAN WITH PHONE CAMERA TO ORDER
                </div>
                <p className="text-[11px] font-dm text-stone-500">
                  Instant live menu access • 100% Pure Sattvic
                </p>
              </div>

              {/* Guest Wi-Fi Preview */}
              {includeWifiOnStandee && (
                <div className="bg-parchment/80 rounded-xl p-2.5 border border-gold/30 text-[11px] font-dm text-charcoal">
                  <span className="font-semibold">Guest Wi-Fi:</span> {wifiSsid} &nbsp;|&nbsp; <span className="font-semibold">Pass:</span> {wifiPassword}
                </div>
              )}

              {/* Live Scannable Link Display & Copy */}
              <div className="pt-3 border-t border-gold/20 flex items-center justify-between gap-2 text-left">
                <div className="overflow-hidden">
                  <span className="text-[10px] text-muted block">Direct Scanned URL:</span>
                  <span className="text-[11px] font-mono text-forest truncate block max-w-[220px]">
                    {currentScanUrl}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyScanUrl}
                    className="p-2 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-dm font-bold transition-all cursor-pointer"
                    title="Copy direct scan URL"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <a
                    href={currentScanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all cursor-pointer shadow-2xs"
                    title="Test scan in customer view"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: BATCH GENERATOR & MASS EXPORT                                   */}
      {/* ========================================================================= */}
      {activeSubtab === 'batch' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Batch Table Creator Box */}
            <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-forest/10 text-forest flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-dm font-bold text-sm text-charcoal">
                    Batch Table Identifier Generator
                  </h3>
                  <p className="text-[11px] font-dm text-muted">
                    Quickly populate consecutive dining table numbers into a selected floor.
                  </p>
                </div>
              </div>

              <form onSubmit={handleBatchGenerateTables} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Assign to Floor / Dining Section:
                  </label>
                  <select
                    value={batchFloorId}
                    onChange={(e) => setBatchFloorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                  >
                    {floors?.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.tables.length} existing tables)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                      Prefix:
                    </label>
                    <input
                      type="text"
                      value={batchPrefix}
                      onChange={(e) => setBatchPrefix(e.target.value.toUpperCase())}
                      placeholder="e.g. T-"
                      className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                      Start Number:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={batchStart}
                      onChange={(e) => setBatchStart(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                      Quantity:
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={batchCount}
                      onChange={(e) => setBatchCount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="bg-parchment/60 p-3 rounded-xl border border-gold/20 text-xs font-dm">
                  <span className="text-muted block mb-1">Preview Generated Table Range:</span>
                  <span className="font-mono font-bold text-forest">
                    {batchPrefix}{String(batchStart).padStart(2, '0')} &nbsp;→&nbsp; {batchPrefix}{String(batchStart + batchCount - 1).padStart(2, '0')} ({batchCount} tables)
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Generate & Add Tables</span>
                </button>
              </form>
            </div>

            {/* Mass Printing & Standee Sheets */}
            <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-2xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-saffron/20 text-saffron-dark flex items-center justify-center">
                    <Printer className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-dm font-bold text-sm text-charcoal">
                      Multi-Up Standee Printing Sheets
                    </h3>
                    <p className="text-[11px] font-dm text-muted">
                      Print 4-up acrylic cards or 2-up foldable table tents on A4 paper with cutting guides.
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs font-dm text-stone-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>Formatted for standard desk & standee acrylic sleeves</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>Includes scissor crop cut marks and fold lines</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-forest" />
                    <span>Automatic pagination across all dining floors</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gold/20 space-y-2">
                <button
                  type="button"
                  onClick={() => setIsBatchPrintModalOpen(true)}
                  className="w-full py-3 bg-saffron hover:bg-saffron-dark text-charcoal rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Launch Printable Standee Sheet Wizard</span>
                </button>

                <button
                  type="button"
                  onClick={handleBatchDownloadAll}
                  disabled={isDownloading || allTablesList.length === 0}
                  className="w-full py-2.5 bg-parchment hover:bg-gold/20 text-charcoal rounded-xl text-xs font-dm font-bold transition-all border border-gold/30 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-forest" />
                  <span>Download All Table QRs as PNGs ({allTablesList.length})</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: FLOORS & DINING SECTION ARCHITECT                                */}
      {/* ========================================================================= */}
      {activeSubtab === 'floors' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-dm font-bold text-sm text-charcoal">
                Restaurant Floor Sections
              </h3>
              <p className="text-[11px] font-dm text-muted">
                Define distinct guest dining spaces (AC Family Hall, Open Terrace, Banquet).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddFloorModal(true)}
              className="px-3.5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Floor</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {floors?.map(floor => (
              <div
                key={floor.id}
                className="bg-white rounded-2xl border border-gold/30 p-5 shadow-2xs space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-forest font-bold bg-forest/10 px-2 py-0.5 rounded-full">
                        {floor.level || 'Ground Floor'}
                      </span>
                      <h4 className="font-yatra text-base text-charcoal mt-1">
                        {floor.name}
                      </h4>
                      <p className="text-[11px] font-dm text-muted mt-0.5">
                        {floor.description || 'Guest seating hall'}
                      </p>
                    </div>

                    {floors.length > 1 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmed = await confirm({
                            title: `Delete "${floor.name}"?`,
                            message: `Delete floor section "${floor.name}" and its table QRs?`,
                            confirmLabel: 'Delete Floor',
                            tone: 'danger'
                          });
                          if (confirmed) {
                            deleteFloor(floor.id);
                          }
                        }}
                        className="p-1 text-stone-400 hover:text-rose-600 rounded-lg transition-all cursor-pointer"
                        title="Delete Floor"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="my-3 py-2 border-y border-gold/15 flex items-center justify-between text-xs font-dm">
                    <span className="text-muted">Total Tables:</span>
                    <span className="font-mono font-bold text-charcoal">{floor.tables.length}</span>
                  </div>

                  {/* Table Tag Pills */}
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                    {floor.tables.map(tbl => (
                      <span
                        key={tbl}
                        className="text-[10px] font-mono font-semibold bg-parchment text-charcoal px-2 py-0.5 rounded-md border border-gold/20"
                      >
                        {tbl}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-gold/20 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFloorFilter(floor.id);
                      setActiveSubtab('registry');
                    }}
                    className="flex-1 py-1.5 bg-parchment hover:bg-gold/20 text-charcoal rounded-xl text-xs font-dm font-bold transition-all text-center border border-gold/30 cursor-pointer"
                  >
                    View Tables ({floor.tables.length})
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ADD SINGLE TABLE                                                 */}
      {/* ========================================================================= */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl border-2 border-gold/40 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gold/20">
              <h3 className="font-yatra text-lg text-charcoal">Add New Dining Table</h3>
              <button
                type="button"
                onClick={() => setShowAddTableModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-charcoal cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSingleTable} className="space-y-3.5">
              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                  Assign to Floor:
                </label>
                <select
                  value={newTableFloorId}
                  onChange={(e) => setNewTableFloorId(e.target.value)}
                  className="w-full px-3.5 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                >
                  {floors?.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                  Table Number / Identifier:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. T-15, Booth-02"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 bg-parchment/60 border border-gold/30 rounded-xl text-sm font-mono font-bold text-charcoal focus:outline-hidden focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                  Seating Capacity (Guests):
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={newTableSeats}
                  onChange={(e) => setNewTableSeats(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTableModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-dm font-bold text-charcoal hover:bg-parchment cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-xs cursor-pointer"
                >
                  Save & Generate QR
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD NEW FLOOR                                                    */}
      {/* ========================================================================= */}
      {showAddFloorModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl border-2 border-gold/40 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gold/20">
              <h3 className="font-yatra text-lg text-charcoal">Create New Dining Floor</h3>
              <button
                type="button"
                onClick={() => setShowAddFloorModal(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-charcoal cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFloor} className="space-y-3.5">
              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                  Floor / Area Name:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Garden Courtyard, VIP Lounge"
                  value={newFloorName}
                  onChange={(e) => setNewFloorName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Floor Level:
                  </label>
                  <input
                    type="text"
                    value={newFloorLevel}
                    onChange={(e) => setNewFloorLevel(e.target.value)}
                    placeholder="e.g. 1st Floor, Terrace"
                    className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                    Table Prefix:
                  </label>
                  <input
                    type="text"
                    value={newFloorPrefix}
                    onChange={(e) => setNewFloorPrefix(e.target.value.toUpperCase())}
                    placeholder="e.g. GC-"
                    className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-dm font-semibold text-charcoal mb-1">
                  Initial Tables to Auto-Generate:
                </label>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={newFloorCount}
                  onChange={(e) => setNewFloorCount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-parchment/60 border border-gold/30 rounded-xl text-xs font-mono font-bold"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddFloorModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-dm font-bold text-charcoal hover:bg-parchment cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-xs cursor-pointer"
                >
                  Create Floor & Tables
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* BATCH PRINT STANDEE MODAL INTEGRATION                                     */}
      {/* ========================================================================= */}
      {isBatchPrintModalOpen && (
        <BatchQrPrintModal
          isOpen={isBatchPrintModalOpen}
          onClose={() => setIsBatchPrintModalOpen(false)}
        />
      )}

    </div>
  );
};

export default TableQrManagementUtility;
