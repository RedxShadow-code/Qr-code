import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Printer, 
  X, 
  Download, 
  Layers, 
  Check, 
  Sparkles, 
  Building2, 
  Sliders, 
  FileSpreadsheet, 
  Info, 
  Copy, 
  ExternalLink,
  Table as TableIcon,
  ShieldCheck,
  Scissors,
  Archive,
  FileCode
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { buildQrTargetUrl, generateQrDataUrl, downloadQrCodePng } from '../../utils/qrUtils';
import {
  BatchTableEntry,
  downloadBatchTableQrSheetHtml,
  downloadBatchTableQrZip,
  downloadTableQrCsv
} from '../../utils/batchQrDownloader';
import { QR_FRAME_LIST, QR_FRAME_PRESETS, QrFramePresetId } from '../../utils/qrFramePresets';

interface BatchQrPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface TableQrPrintItem {
  id: string;
  tableNumber: string;
  floorName: string;
  floorLevel?: string;
  url: string;
  qrDataUrl: string;
}

export const BatchQrPrintModal: React.FC<BatchQrPrintModalProps> = ({
  isOpen,
  onClose
}) => {
  const { 
    restaurantName, 
    restaurantTagline, 
    logoUrl, 
    activeTenant, 
    floors, 
    dishes,
    contactPhone, 
    whatsappNumber 
  } = useMenu();
  const toast = useToast();

  // Print Layout Mode: 4-up (2x2 grid table cards/stickers) vs 2-up (1x2 foldable tent cards)
  const [layoutMode, setLayoutMode] = useState<'4-up' | '2-up'>('4-up');

  // Paper Size: A4 vs US Letter
  const [paperSize, setPaperSize] = useState<'a4' | 'letter'>('a4');

  // Scope: 'all' floors, specific floorId, or 'custom' range
  const [scopeType, setScopeType] = useState<string>('all');
  const [customStart, setCustomStart] = useState(1);
  const [customEnd, setCustomEnd] = useState(12);
  const [customPrefix, setCustomPrefix] = useState('T-');

  // Target Destination
  const [targetRoute, setTargetRoute] = useState<'welcome' | 'menu'>('menu');

  // Branding Customization (tenant-synced defaults)
  const [standeeTitle, setStandeeTitle] = useState(restaurantName || activeTenant?.name || 'Digital Menu');
  const [standeeTagline, setStandeeTagline] = useState(restaurantTagline || 'Digital Table Menu');
  const [customFooterNote, setCustomFooterNote] = useState('');
  const [qrColor, setQrColor] = useState('#1E3D2F');
  const [framePreset, setFramePreset] = useState<QrFramePresetId>('imperial-forest');
  const [showSectionBadge, setShowSectionBadge] = useState(true);
  const [showDietaryBadges, setShowDietaryBadges] = useState(true);
  const [showCutLines, setShowCutLines] = useState(true);

  useEffect(() => {
    setStandeeTitle(restaurantName || activeTenant?.name || 'Digital Menu');
    setStandeeTagline(restaurantTagline || 'Digital Table Menu');
  }, [restaurantName, restaurantTagline, activeTenant?.name]);

  // Dynamically derive dietary highlights strictly from this tenant's actual catalog
  const dynamicDietaryBadges = useMemo(() => {
    if (!dishes || dishes.length === 0) return [];
    const badges: string[] = [];
    const allVeg = dishes.every((d) => {
      const tags = (d.tags || []).map((t) => String(t).toLowerCase());
      return !tags.some((t) => t.includes('non-veg') || t.includes('chicken') || t.includes('meat') || t.includes('seafood') || t.includes('fish') || t.includes('egg'));
    });
    const hasSattvic = dishes.some((d) => (d.tags || []).some((t) => String(t).toLowerCase().includes('sattvic')));
    const hasJain = dishes.some((d) => (d.tags || []).some((t) => String(t).toLowerCase().includes('jain')));
    const hasVegan = dishes.some((d) => (d.tags || []).some((t) => String(t).toLowerCase().includes('vegan')));
    const hasGlutenFree = dishes.some((d) => (d.tags || []).some((t) => String(t).toLowerCase().includes('gluten')));

    if (allVeg) badges.push('100% Vegetarian');
    if (hasSattvic) badges.push('Sattvic Options');
    if (hasJain) badges.push('Jain Friendly');
    if (hasVegan) badges.push('Vegan Options');
    if (hasGlutenFree) badges.push('Gluten-Free Options');
    return badges.slice(0, 3);
  }, [dishes]);

  const activeFrame = QR_FRAME_PRESETS[framePreset];

  // Generated Items State
  const [qrItems, setQrItems] = useState<TableQrPrintItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [exportStatusLabel, setExportStatusLabel] = useState('');

  // Compute table list to generate based on selection
  const targetTables = useMemo(() => {
    const list: { tableNumber: string; floorName: string; floorLevel?: string }[] = [];

    if (scopeType === 'all') {
      if (floors && floors.length > 0) {
        floors.forEach(floor => {
          floor.tables.forEach(tbl => {
            list.push({ tableNumber: tbl, floorName: floor.name, floorLevel: floor.level });
          });
        });
      } else {
        // Fallback default 10 tables
        for (let i = 1; i <= 10; i++) {
          list.push({ tableNumber: String(i).padStart(2, '0'), floorName: 'Main Dining Hall' });
        }
      }
    } else if (scopeType === 'custom') {
      const start = Math.max(1, customStart);
      const end = Math.max(start, Math.min(customEnd, 100));
      for (let i = start; i <= end; i++) {
        list.push({
          tableNumber: `${customPrefix}${String(i).padStart(2, '0')}`,
          floorName: 'Custom Floor'
        });
      }
    } else {
      // Specific floor
      const targetFloor = floors?.find(f => f.id === scopeType);
      if (targetFloor) {
        targetFloor.tables.forEach(tbl => {
          list.push({ tableNumber: tbl, floorName: targetFloor.name, floorLevel: targetFloor.level });
        });
      }
    }

    return list;
  }, [scopeType, customStart, customEnd, customPrefix, floors]);

  // Generate QR Data URLs asynchronously
  useEffect(() => {
    if (!isOpen || targetTables.length === 0) return;

    let isSubscribed = true;
    setIsGenerating(true);

    const generateAll = async () => {
      try {
        const results: TableQrPrintItem[] = [];

        for (const item of targetTables) {
          if (!isSubscribed) break;
          const url = buildQrTargetUrl({
            route: targetRoute,
            tableNumber: item.tableNumber,
            floor: item.floorName,
            tenant: activeTenant?.slug || activeTenant?.id,
            customDomain: activeTenant?.customDomain,
            subdomain: activeTenant?.subdomain,
            source: 'qr_standee_batch'
          });

          const qrDataUrl = await generateQrDataUrl(url, {
            color: qrColor,
            bgColor: '#FFFFFF',
            width: 500,
            margin: 2,
            errorCorrectionLevel: 'H'
          });

          results.push({
            id: `${item.floorName}-${item.tableNumber}`,
            tableNumber: item.tableNumber,
            floorName: item.floorName,
            floorLevel: item.floorLevel,
            url,
            qrDataUrl
          });
        }

        if (isSubscribed) {
          setQrItems(results);
        }
      } catch (err) {
        console.error('Error generating batch QR codes:', err);
      } finally {
        if (isSubscribed) {
          setIsGenerating(false);
        }
      }
    };

    generateAll();

    return () => {
      isSubscribed = false;
    };
  }, [isOpen, targetTables, targetRoute, qrColor, activeTenant]);

  // Print handler with targeted CSS print
  const handlePrintSheet = () => {
    window.print();
  };

  const batchEntries: BatchTableEntry[] = useMemo(
    () =>
      qrItems.map((item) => ({
        tableNumber: item.tableNumber,
        floorId: item.floorName,
        floorName: item.floorName
      })),
    [qrItems]
  );

  const buildExportOptions = () => ({
    restaurantName: standeeTitle,
    restaurantTagline: standeeTagline,
    logoUrl: logoUrl || undefined,
    tenantSlug: activeTenant?.slug || activeTenant?.id || 'restaurant',
    customDomain: activeTenant?.customDomain,
    subdomain: activeTenant?.subdomain,
    route: targetRoute,
    theme: 'forest' as const,
    callToActionText: customFooterNote.trim() || 'Scan with phone camera to view live menu',
    onProgress: (done: number, total: number, label: string) => {
      setDownloadProgress(total > 0 ? Math.round((done / total) * 100) : 0);
      setExportStatusLabel(label);
    }
  });

  // Download all QRs packed into a single ZIP archive (+ CSV manifest)
  const handleDownloadZip = async () => {
    if (batchEntries.length === 0) return;
    setIsDownloadingAll(true);
    setDownloadProgress(0);
    setExportStatusLabel('Packaging ZIP...');
    try {
      const res = await downloadBatchTableQrZip(batchEntries, buildExportOptions());
      if (!res.aborted) {
        toast?.success(`Downloaded ZIP archive with ${res.exportedCount} table standees`);
      }
    } catch (err) {
      console.error('Batch ZIP failed:', err);
      toast?.error('Failed to build ZIP archive');
    } finally {
      setIsDownloadingAll(false);
      setExportStatusLabel('');
    }
  };

  // Download standalone printable A4 HTML sheet with vector SVGs
  const handleDownloadHtmlSheet = async () => {
    if (batchEntries.length === 0) return;
    setIsDownloadingAll(true);
    setDownloadProgress(0);
    setExportStatusLabel('Building printable sheet...');
    try {
      const res = await downloadBatchTableQrSheetHtml(batchEntries, buildExportOptions());
      if (!res.aborted) {
        toast?.success(`Downloaded printable A4 sheet for ${res.exportedCount} tables`);
      }
    } catch (err) {
      console.error('Printable HTML sheet failed:', err);
      toast?.error('Failed to build printable sheet');
    } finally {
      setIsDownloadingAll(false);
      setExportStatusLabel('');
    }
  };

  // Download CSV manifest of table URLs
  const handleDownloadCsv = () => {
    if (batchEntries.length === 0) return;
    downloadTableQrCsv(batchEntries, buildExportOptions());
    toast?.success(`Downloaded CSV URL manifest (${batchEntries.length} tables)`);
  };

  // Download all QRs as individual PNGs sequentially
  const handleDownloadAllPngs = async () => {
    if (qrItems.length === 0) return;
    setIsDownloadingAll(true);
    setDownloadProgress(0);

    const safeTenant = (activeTenant?.name || 'Restaurant').replace(/[^a-zA-Z0-9]/g, '_');

    for (let i = 0; i < qrItems.length; i++) {
      const item = qrItems[i];
      const safeFloor = item.floorName.replace(/[^a-zA-Z0-9]/g, '_');
      const safeTable = item.tableNumber.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `${safeTenant}_${safeFloor}_Table_${safeTable}.png`;

      await downloadQrCodePng(item.url, filename, {
        color: qrColor,
        bgColor: '#FFFFFF',
        width: 1200,
        margin: 3,
        errorCorrectionLevel: 'H'
      });

      setDownloadProgress(Math.round(((i + 1) / qrItems.length) * 100));
      await new Promise(res => setTimeout(res, 200));
    }

    setIsDownloadingAll(false);
  };

  if (!isOpen) return null;

  // Chunk items into pages based on layoutMode
  const itemsPerPage = layoutMode === '4-up' ? 4 : 2;
  const pages: TableQrPrintItem[][] = [];
  for (let i = 0; i < qrItems.length; i += itemsPerPage) {
    pages.push(qrItems.slice(i, i + itemsPerPage));
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      
      {/* Container with screen styles and print-specific CSS */}
      <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-gold/40">
        
        {/* MODAL HEADER (Hidden during printing) */}
        <div className="p-4 sm:p-6 bg-parchment-light border-b border-gold/30 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-forest text-white flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-yatra text-lg sm:text-xl text-forest-dark flex items-center gap-2">
                <span>Multi-Table Batch QR Sheet Generator</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-saffron/10 text-saffron-dark font-dm font-bold">
                  A4 / Letter Ready
                </span>
              </h3>
              <p className="text-xs font-dm text-charcoal/70">
                Print ready-to-cut dining table standees & stickers for all your tables in a single batch.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintSheet}
              disabled={isGenerating || qrItems.length === 0}
              className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>Print All Sheets ({pages.length} Pages)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white border border-gold/40 text-charcoal flex items-center justify-center hover:bg-parchment cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* CONFIGURATION TOOLBAR (Hidden during printing) */}
        <div className="p-4 bg-white border-b border-gold/20 flex flex-wrap items-center justify-between gap-4 shrink-0 print:hidden">
          
          {/* Layout & Paper */}
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                Sheet Layout Format
              </label>
              <div className="flex items-center gap-1 bg-parchment-light p-1 rounded-xl border border-gold/30">
                <button
                  type="button"
                  onClick={() => setLayoutMode('4-up')}
                  className={`px-3 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    layoutMode === '4-up'
                      ? 'bg-forest text-white shadow-xs'
                      : 'text-charcoal hover:bg-gold/20'
                  }`}
                >
                  4-Up (Stickers / Tent Cards)
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('2-up')}
                  className={`px-3 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    layoutMode === '2-up'
                      ? 'bg-forest text-white shadow-xs'
                      : 'text-charcoal hover:bg-gold/20'
                  }`}
                >
                  2-Up (Foldable Table Tents)
                </button>
              </div>
            </div>

            {/* Scope selection */}
            <div>
              <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                Floor / Table Scope
              </label>
              <select
                value={scopeType}
                onChange={(e) => setScopeType(e.target.value)}
                className="px-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-forest cursor-pointer"
              >
                <option value="all">🏢 All Restaurant Floors ({targetTables.length} Tables)</option>
                {floors?.map(floor => (
                  <option key={floor.id} value={floor.id}>
                    {floor.name} ({floor.tables.length} tables)
                  </option>
                ))}
                <option value="custom">⚡ Custom Table Range (T-01 to T-12)</option>
              </select>
            </div>

            {/* Decorative Frame Artwork Selector */}
            <div>
              <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                Standee Frame
              </label>
              <select
                value={framePreset}
                onChange={(e) => setFramePreset(e.target.value as QrFramePresetId)}
                className="px-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-forest cursor-pointer"
              >
                {QR_FRAME_LIST.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>

            {/* If custom range */}
            {scopeType === 'custom' && (
              <div className="flex items-center gap-2">
                <div>
                  <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                    Prefix
                  </label>
                  <input
                    type="text"
                    value={customPrefix}
                    onChange={(e) => setCustomPrefix(e.target.value)}
                    className="w-14 px-2 py-1 bg-parchment-light border border-gold/40 rounded-lg text-xs font-dm text-center font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                    From
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={customStart}
                    onChange={(e) => setCustomStart(parseInt(e.target.value) || 1)}
                    className="w-14 px-2 py-1 bg-parchment-light border border-gold/40 rounded-lg text-xs font-dm text-center font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-dm font-bold uppercase text-charcoal/70 tracking-wider mb-1">
                    To
                  </label>
                  <input
                    type="number"
                    min={customStart}
                    max={100}
                    value={customEnd}
                    onChange={(e) => setCustomEnd(parseInt(e.target.value) || customStart)}
                    className="w-14 px-2 py-1 bg-parchment-light border border-gold/40 rounded-lg text-xs font-dm text-center font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Toggle Options */}
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-1.5 text-xs font-dm text-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={showCutLines}
                onChange={(e) => setShowCutLines(e.target.checked)}
                className="w-3.5 h-3.5 text-forest rounded accent-forest"
              />
              <span>Cut Guides</span>
            </label>

            <label className="flex items-center gap-1.5 text-xs font-dm text-charcoal cursor-pointer">
              <input
                type="checkbox"
                checked={showDietaryBadges}
                onChange={(e) => setShowDietaryBadges(e.target.checked)}
                className="w-3.5 h-3.5 text-forest rounded accent-forest"
              />
              <span>Dietary Badges</span>
            </label>

            <input
              type="text"
              value={customFooterNote}
              onChange={(e) => setCustomFooterNote(e.target.value)}
              placeholder="Optional custom standee footer..."
              aria-label="Custom standee footer text"
              className="px-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm text-charcoal focus:outline-none focus:border-forest w-48"
            />

            <button
              type="button"
              data-testid="batch-modal-zip-btn"
              onClick={handleDownloadZip}
              disabled={isDownloadingAll || isGenerating || qrItems.length === 0}
              className="px-3 py-1.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{isDownloadingAll ? `${downloadProgress}%` : `ZIP (${qrItems.length})`}</span>
            </button>

            <button
              type="button"
              data-testid="batch-modal-html-btn"
              onClick={handleDownloadHtmlSheet}
              disabled={isDownloadingAll || isGenerating || qrItems.length === 0}
              className="px-3 py-1.5 bg-parchment-light hover:bg-gold/20 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>A4 Sheet</span>
            </button>

            <button
              type="button"
              data-testid="batch-modal-csv-btn"
              onClick={handleDownloadCsv}
              disabled={isDownloadingAll || isGenerating || qrItems.length === 0}
              className="px-3 py-1.5 bg-parchment-light hover:bg-gold/20 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadAllPngs}
              disabled={isDownloadingAll || isGenerating || qrItems.length === 0}
              className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title={exportStatusLabel || 'Download individual PNG files'}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingAll ? `Saving (${downloadProgress}%)` : `PNGs (${qrItems.length})`}</span>
            </button>
          </div>
        </div>

        {/* PRINTABLE SHEETS CONTAINER */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-neutral-100 space-y-8" id="batch-qr-print-sheet">
          
          {isGenerating ? (
            <div className="py-24 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-forest border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="font-dm text-xs text-charcoal/70">
                Rendering ISO-compliant QR codes for {targetTables.length} tables...
              </p>
            </div>
          ) : pages.length === 0 ? (
            <div className="py-20 text-center text-charcoal/60 font-dm text-xs">
              No tables found in this scope. Add floors and tables in the Seating Architect.
            </div>
          ) : (
            pages.map((pageItems, pageIndex) => (
              <div
                key={pageIndex}
                className="bg-white mx-auto shadow-lg border border-neutral-300 relative print:shadow-none print:border-0 print:m-0 print:p-0 page-break-always"
                style={{
                  width: paperSize === 'a4' ? '210mm' : '8.5in',
                  minHeight: paperSize === 'a4' ? '297mm' : '11in',
                  padding: '12mm',
                  boxSizing: 'border-box'
                }}
              >
                {/* Page Indicator (Screen Only) */}
                <div className="text-[10px] font-mono text-charcoal/40 uppercase tracking-wider mb-2 flex items-center justify-between border-b border-dashed border-neutral-300 pb-1 print:hidden select-none">
                  <span>Sheet {pageIndex + 1} of {pages.length} — {layoutMode === '4-up' ? '4-Up Table Cards' : '2-Up Foldable Tents'}</span>
                  <span>{standeeTitle}</span>
                </div>

                {/* Grid Layout on Sheet */}
                <div 
                  className={`grid gap-4 h-full ${
                    layoutMode === '4-up'
                      ? 'grid-cols-2 grid-rows-2'
                      : 'grid-cols-1 grid-rows-2'
                  }`}
                  style={{ minHeight: 'calc(100% - 20px)' }}
                >
                  {pageItems.map((item) => (
                    <div
                      key={item.id}
                      className={`relative flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 border-dashed ${
                        showCutLines ? 'border-neutral-400' : 'border-transparent'
                      } bg-white text-center`}
                    >
                      {/* Cut guide scissors */}
                      {showCutLines && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white px-1 text-[9px] text-neutral-400 font-mono flex items-center gap-1 select-none">
                          <Scissors className="w-2.5 h-2.5" />
                          <span>Cut line</span>
                        </div>
                      )}

                      {/* Standee Inner Card */}
                      <div
                        className={`relative overflow-hidden rounded-xl flex flex-col items-center justify-between h-full ${
                          activeFrame.imageUrl
                            ? 'p-5 bg-[#FFFDF9]'
                            : 'p-4 border-2 border-gold/50 bg-parchment-light/30'
                        }`}
                      >
                        {activeFrame.imageUrl && (
                          <img
                            src={activeFrame.imageUrl}
                            alt={`${activeFrame.name} decorative frame`}
                            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                          />
                        )}

                        <div className="relative z-10 bg-white/95 rounded-lg p-3 w-full h-full flex flex-col items-center justify-between space-y-2 border border-gold/20">
                          {/* Header: Logo & Restaurant Name */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-center gap-2">
                              {logoUrl && (
                                <img
                                  src={logoUrl}
                                  alt="Logo"
                                  className="w-7 h-7 rounded-full object-cover border border-gold/40"
                                />
                              )}
                              <h4 className="font-yatra text-base text-forest-dark font-bold leading-tight truncate max-w-[200px]">
                                {standeeTitle}
                              </h4>
                            </div>
                            <p className="font-cormorant italic text-[11px] text-saffron-dark font-semibold">
                              {standeeTagline}
                            </p>
                          </div>

                          {/* Table Number & Section Badge */}
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-forest text-white text-xs font-dm font-bold shadow-2xs">
                              <TableIcon className="w-3.5 h-3.5" />
                              <span>TABLE {item.tableNumber}</span>
                            </div>

                            {showSectionBadge && item.floorName && (
                              <div className="text-[10px] font-dm text-charcoal/70 font-semibold block">
                                📍 {item.floorName} {item.floorLevel ? `(${item.floorLevel})` : ''}
                              </div>
                            )}
                          </div>

                          {/* QR Code Container */}
                          <div className="bg-white p-3 rounded-2xl border-2 border-gold/40 shadow-xs max-w-[160px] mx-auto">
                            {item.qrDataUrl ? (
                              <img
                                src={item.qrDataUrl}
                                alt={`QR Table ${item.tableNumber}`}
                                className="w-full h-auto object-contain rounded"
                              />
                            ) : (
                              <div className="w-28 h-28 flex items-center justify-center text-[10px] text-muted">
                                Generating...
                              </div>
                            )}
                            <div className="mt-1 text-[8px] font-mono text-charcoal/60 uppercase font-bold tracking-wider">
                              Scan to Order & Browse
                            </div>
                          </div>

                          {/* 2-Up Fold Guideline */}
                          {layoutMode === '2-up' && (
                            <div className="w-full border-t border-dashed border-gold/40 my-2 pt-1 text-[9px] font-mono text-muted flex items-center justify-center gap-1 select-none">
                              <span>--- Fold In Half To Stand Freely on Table ---</span>
                            </div>
                          )}

                          {/* Dietary & Trust Footer (Tenant-Dynamic) */}
                          <div className="space-y-1 w-full pt-1 border-t border-gold/20">
                            {customFooterNote.trim() ? (
                              <div className="text-[9px] font-dm text-forest font-semibold truncate px-2">
                                {customFooterNote.trim()}
                              </div>
                            ) : showDietaryBadges && dynamicDietaryBadges.length > 0 ? (
                              <div className="flex items-center justify-center gap-1.5 text-[9px] font-dm text-forest font-semibold flex-wrap">
                                {dynamicDietaryBadges.map((badge, idx) => (
                                  <React.Fragment key={badge}>
                                    {idx > 0 && <span>•</span>}
                                    <span>{badge}</span>
                                  </React.Fragment>
                                ))}
                              </div>
                            ) : null}
                            <div className="text-[8px] font-dm text-charcoal/60 flex items-center justify-between px-2">
                              <span>Digital Table Menu</span>
                              {(contactPhone || whatsappNumber) && (
                                <span>Contact: {contactPhone || whatsappNumber}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 bg-white border-t border-gold/30 flex items-center justify-between text-xs font-dm print:hidden">
          <span className="text-charcoal/70">
            Total <strong>{qrItems.length} Table Standees</strong> ready across <strong>{pages.length} Printable Sheets</strong>.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-parchment-light border border-gold/40 text-charcoal rounded-xl font-bold hover:bg-gold/20 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrintSheet}
              className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print All Sheets</span>
            </button>
          </div>
        </div>

      </div>

      {/* Global CSS for printing standee sheets */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #batch-qr-print-sheet, #batch-qr-print-sheet * {
            visibility: visible;
          }
          #batch-qr-print-sheet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            background: white !important;
          }
          .page-break-always {
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            margin: 0 !important;
            border: none !important;
          }
        }
      `}</style>

    </div>
  );
};
