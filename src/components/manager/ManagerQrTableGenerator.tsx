import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  QrCode, 
  Printer, 
  Download, 
  ExternalLink, 
  Copy, 
  Check, 
  Sparkles, 
  Layers, 
  Plus, 
  Trash2, 
  Table as TableIcon,
  Smartphone, 
  Sliders, 
  RefreshCw, 
  Building2, 
  Wifi, 
  FileText,
  Eye,
  CheckCircle2,
  FileCode,
  FileImage,
  CreditCard,
  Grid,
  Filter,
  Search,
  X,
  Archive,
  FileSpreadsheet,
  CheckSquare,
  Square,
  Loader2
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { 
  TABLE_QR_THEMES, 
  QrThemePreset, 
  buildTableMenuAccessUrl, 
  generateTableQrSvg, 
  downloadTableQrPng 
} from '../../utils/tableQrUtility';
import {
  BatchTableEntry,
  downloadBatchTableQrSequentialPngs,
  downloadBatchTableQrSheetHtml,
  downloadBatchTableQrZip,
  downloadTableQrCsv,
  escapeHtml,
  getTenantInitials
} from '../../utils/batchQrDownloader';
import { generateQrDataUrl } from '../../utils/qrUtils';
import { resolveTenantPublicBaseUrl } from '../../utils/domainUtils';
import { QR_FRAME_LIST, QR_FRAME_PRESETS, QrFramePresetId } from '../../utils/qrFramePresets';
import { BatchQrPrintModal } from '../admin/BatchQrPrintModal';
import { QrBatchDownloadToolbar } from './QrBatchDownloadToolbar';
import { QrStandeePreviewCard } from './QrStandeePreviewCard';

export const ManagerQrTableGenerator: React.FC = () => {
  const { 
    restaurantName, 
    restaurantTagline, 
    logoUrl, 
    activeTenant, 
    floors, 
    addTableToFloor, 
    removeTableFromFloor, 
    generateTablesForFloor,
    currencySymbol
  } = useMenu();

  const toast = useToast();
  const { confirm: confirmDialog } = useConfirmDialog();

  // Active Selected Floor Filter
  const [selectedFloorFilter, setSelectedFloorFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Multi-select table keys (`${floorId}::${tableNumber}`) for targeted batch downloads
  const [selectedTableKeys, setSelectedTableKeys] = useState<Set<string>>(new Set());

  // Selected Table for preview & single PDF generation
  const [activeTableNumber, setActiveTableNumber] = useState<string>(() => {
    if (floors && floors[0]?.tables.length > 0) return floors[0].tables[0];
    return '01';
  });

  const [activeFloorName, setActiveFloorName] = useState<string>(() => {
    return floors && floors[0] ? floors[0].name : 'Main Dining Hall';
  });

  // Customization Configuration
  const [qrTheme, setQrTheme] = useState<QrThemePreset>('forest');
  const [framePreset, setFramePreset] = useState<QrFramePresetId>('imperial-forest');
  const [targetRoute, setTargetRoute] = useState<'menu' | 'welcome' | 'reserve'>('menu');
  const [standeeSize, setStandeeSize] = useState<'acrylic-4x6' | 'tent-5x7' | 'sticker-3x3'>('acrylic-4x6');
  const [includeWifi, setIncludeWifi] = useState<boolean>(false);
  const [wifiSsid, setWifiSsid] = useState<string>('');
  const [wifiPassword, setWifiPassword] = useState<string>('');
  const [centerBadge, setCenterBadge] = useState<'none' | 'logo' | 'table-number'>('table-number');
  const [callToActionText, setCallToActionText] = useState<string>('Scan with phone camera to view live menu');

  // Batch Download Configuration & Progress
  const [exportMode, setExportMode] = useState<'standee' | 'qr-only'>('standee');
  const [isBatchDownloading, setIsBatchDownloading] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ completed: number; total: number; label: string }>({
    completed: 0,
    total: 0,
    label: ''
  });
  const batchAbortRef = useRef<AbortController | null>(null);

  // Preview & Action States
  const [previewQrDataUrl, setPreviewQrDataUrl] = useState<string>('');
  const [isGeneratingPreview, setIsGeneratingPreview] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isBatchPrintModalOpen, setIsBatchPrintModalOpen] = useState<boolean>(false);
  const [showAddTableModal, setShowAddTableModal] = useState<boolean>(false);
  const [newTableNumber, setNewTableNumber] = useState<string>('');
  const [newTableFloorId, setNewTableFloorId] = useState<string>(floors?.[0]?.id || '');
  const [isPrintingSinglePdf, setIsPrintingSinglePdf] = useState<boolean>(false);

  const brandedOrigin = resolveTenantPublicBaseUrl(activeTenant);
  const currentTheme = TABLE_QR_THEMES[qrTheme];
  const activeFrame = QR_FRAME_PRESETS[framePreset];
  const displayRestaurantName = restaurantName || activeTenant?.name || 'Digital Menu';
  const displayTagline = restaurantTagline || 'Digital Table Menu';

  // Active Canonical URL for current selected table
  const currentScanUrl = useMemo(() => {
    return buildTableMenuAccessUrl({
      tableNumber: activeTableNumber,
      floorName: activeFloorName,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: brandedOrigin
    });
  }, [activeTableNumber, activeFloorName, activeTenant, targetRoute, brandedOrigin]);

  // Regenerate live QR preview when parameters change
  useEffect(() => {
    let isMounted = true;
    setIsGeneratingPreview(true);

    generateQrDataUrl(currentScanUrl, {
      color: currentTheme.qrColor,
      bgColor: currentTheme.bgColor,
      width: 600,
      margin: 2,
      errorCorrectionLevel: 'H'
    }).then(url => {
      if (isMounted) {
        setPreviewQrDataUrl(url);
        setIsGeneratingPreview(false);
      }
    }).catch(err => {
      console.error('Error generating preview QR:', err);
      if (isMounted) setIsGeneratingPreview(false);
    });

    return () => { isMounted = false; };
  }, [currentScanUrl, currentTheme]);

  // Flattened Table Registry
  const allTables = useMemo(() => {
    const list: Array<{ tableNumber: string; floorId: string; floorName: string }> = [];
    if (floors && floors.length > 0) {
      floors.forEach(f => {
        f.tables.forEach(t => {
          list.push({ tableNumber: t, floorId: f.id, floorName: f.name });
        });
      });
    } else {
      for (let i = 1; i <= 10; i++) {
        list.push({ tableNumber: String(i).padStart(2, '0'), floorId: 'default', floorName: 'Main Dining Hall' });
      }
    }
    return list;
  }, [floors]);

  // Filtered tables by search and floor
  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTables.filter(t => {
      if (selectedFloorFilter !== 'all' && t.floorId !== selectedFloorFilter) return false;
      if (
        q &&
        !t.tableNumber.toLowerCase().includes(q) &&
        !t.floorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allTables, selectedFloorFilter, searchQuery]);

  const getTableKey = (t: BatchTableEntry) => `${t.floorId}::${t.tableNumber}`;

  // Tables targeted by batch download (selected subset if any, otherwise all dining tables)
  const batchTargetTables = useMemo<BatchTableEntry[]>(() => {
    if (selectedTableKeys.size === 0) return allTables;
    return allTables.filter((t) => selectedTableKeys.has(getTableKey(t)));
  }, [allTables, selectedTableKeys]);

  const toggleTableSelection = (entry: BatchTableEntry) => {
    const key = getTableKey(entry);
    setSelectedTableKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSelectFilteredTables = () => {
    setSelectedTableKeys(new Set(filteredTables.map(getTableKey)));
  };

  const handleSelectAllTables = () => {
    setSelectedTableKeys(new Set(allTables.map(getTableKey)));
  };

  const handleClearSelection = () => {
    setSelectedTableKeys(new Set());
  };

  const getBatchExportOptions = (signal?: AbortSignal) => ({
    restaurantName: displayRestaurantName,
    restaurantTagline: displayTagline,
    logoUrl: logoUrl || undefined,
    tenantSlug: activeTenant?.slug || activeTenant?.id,
    customDomain: activeTenant?.customDomain,
    subdomain: activeTenant?.subdomain,
    baseUrl: brandedOrigin,
    route: targetRoute,
    theme: qrTheme,
    centerBadge,
    includeWifi,
    wifiSsid,
    wifiPassword,
    callToActionText,
    exportMode,
    signal,
    onProgress: (completed: number, total: number, label: string) => {
      setBatchProgress({ completed, total, label });
    }
  });

  const handleCancelBatchDownload = () => {
    batchAbortRef.current?.abort();
  };

  const handleBatchDownloadZip = async () => {
    if (batchTargetTables.length === 0 || isBatchDownloading) return;
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setIsBatchDownloading(true);
    setBatchProgress({ completed: 0, total: batchTargetTables.length, label: 'Preparing QR archive...' });

    try {
      const res = await downloadBatchTableQrZip(batchTargetTables, getBatchExportOptions(controller.signal));
      if (res.aborted) {
        toast?.info(`Batch download cancelled (${res.exportedCount} of ${batchTargetTables.length} processed)`);
      } else {
        toast?.success(`Downloaded ${res.exportedCount} table QR ${exportMode === 'qr-only' ? 'codes' : 'standees'} as ZIP (+ CSV manifest)`);
      }
    } catch (err) {
      console.error('Batch ZIP download failed:', err);
      toast?.error('Failed to generate batch QR ZIP archive');
    } finally {
      setIsBatchDownloading(false);
      batchAbortRef.current = null;
    }
  };

  const handleBatchDownloadSequential = async () => {
    if (batchTargetTables.length === 0 || isBatchDownloading) return;
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setIsBatchDownloading(true);
    setBatchProgress({ completed: 0, total: batchTargetTables.length, label: 'Starting PNG downloads...' });

    try {
      const res = await downloadBatchTableQrSequentialPngs(batchTargetTables, getBatchExportOptions(controller.signal));
      if (res.aborted) {
        toast?.info(`Stopped after saving ${res.exportedCount} PNG files`);
      } else {
        toast?.success(`Saved ${res.exportedCount} individual table PNG files`);
      }
    } catch (err) {
      console.error('Sequential PNG batch download failed:', err);
      toast?.error('Failed while downloading table PNG files');
    } finally {
      setIsBatchDownloading(false);
      batchAbortRef.current = null;
    }
  };

  const handleBatchDownloadHtmlSheet = async () => {
    if (batchTargetTables.length === 0 || isBatchDownloading) return;
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setIsBatchDownloading(true);
    setBatchProgress({ completed: 0, total: batchTargetTables.length, label: 'Building printable A4 sheet...' });

    try {
      const res = await downloadBatchTableQrSheetHtml(batchTargetTables, getBatchExportOptions(controller.signal));
      if (res.aborted) {
        toast?.info('Printable sheet download cancelled');
      } else {
        toast?.success(`Downloaded printable A4 sheet for ${res.exportedCount} tables`);
      }
    } catch (err) {
      console.error('HTML sheet download failed:', err);
      toast?.error('Failed to build printable A4 HTML sheet');
    } finally {
      setIsBatchDownloading(false);
      batchAbortRef.current = null;
    }
  };

  const handleDownloadCsvManifest = () => {
    if (batchTargetTables.length === 0) return;
    downloadTableQrCsv(batchTargetTables, getBatchExportOptions());
    toast?.success(`Exported CSV manifest for ${batchTargetTables.length} dining tables`);
  };

  const handleRemoveTable = async (entry: BatchTableEntry) => {
    if (entry.floorId === 'default') return;
    const confirmed = await confirmDialog({
      title: `Remove Table ${entry.tableNumber}?`,
      message: `This will remove Table ${entry.tableNumber} from ${entry.floorName}. You can re-add it anytime.`,
      confirmLabel: 'Remove Table',
      tone: 'danger'
    });
    if (!confirmed) return;

    removeTableFromFloor(entry.floorId, entry.tableNumber);
    setSelectedTableKeys((prev) => {
      const next = new Set(prev);
      next.delete(getTableKey(entry));
      return next;
    });
    toast?.success(`Removed Table ${entry.tableNumber} from ${entry.floorName}`);
  };

  // Helper to copy scan URL
  const handleCopyScanUrl = () => {
    navigator.clipboard.writeText(currentScanUrl);
    setCopiedLink(true);
    toast?.success(`Copied live menu link for Table ${activeTableNumber}`);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Add individual table
  const handleAddTableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim()) return;

    const floorId = newTableFloorId || floors?.[0]?.id;
    if (floorId) {
      const added = newTableNumber.trim();
      const targetFloor = floors?.find((f) => f.id === floorId);
      addTableToFloor(floorId, added);
      setActiveTableNumber(added);
      if (targetFloor) setActiveFloorName(targetFloor.name);
      toast?.success(`Table ${added} added successfully`);
    }
    setNewTableNumber('');
    setShowAddTableModal(false);
  };

  // Dedicated Unique Table PDF Print Generator
  const handlePrintUniqueTablePdf = (tableNum?: string, floorNm?: string) => {
    const targetNum = tableNum || activeTableNumber;
    const targetFloor = floorNm || activeFloorName;
    const targetUrl = buildTableMenuAccessUrl({
      tableNumber: targetNum,
      floorName: targetFloor,
      tenantSlug: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      route: targetRoute,
      baseUrl: brandedOrigin
    });

    setIsPrintingSinglePdf(true);

    // Create an invisible printable iframe to trigger clean vector PDF generation
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);

    generateTableQrSvg(targetUrl, {
      color: currentTheme.qrColor,
      bgColor: '#FFFFFF',
      errorCorrectionLevel: 'H'
    }).then(svgString => {
      const frameDoc = printFrame.contentWindow?.document;
      if (!frameDoc) {
        setIsPrintingSinglePdf(false);
        return;
      }

      const dimensionsCss = standeeSize === 'acrylic-4x6'
        ? 'width: 100mm; min-height: 150mm;'
        : standeeSize === 'tent-5x7'
        ? 'width: 125mm; min-height: 175mm;'
        : 'width: 80mm; min-height: 80mm;';

      const frameBackgroundUrl = activeFrame.imageUrl
        ? `${window.location.origin}${activeFrame.imageUrl}`
        : '';

      frameDoc.open();
      frameDoc.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Table_${escapeHtml(targetNum)}_QR_Standee_${escapeHtml(activeTenant?.slug || 'menu')}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              margin: 0;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              background-color: #ffffff;
            }
            .standee-card {
              ${dimensionsCss}
              box-sizing: border-box;
              border: ${frameBackgroundUrl ? 'none' : `3px solid ${currentTheme.qrColor}`};
              border-radius: 16px;
              padding: ${frameBackgroundUrl ? '32px' : '24px'};
              text-align: center;
              background: ${frameBackgroundUrl ? `url('${escapeHtml(frameBackgroundUrl)}') center/cover no-repeat` : '#ffffff'};
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: space-between;
              box-shadow: 0 4px 12px rgba(0,0,0,0.06);
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .restaurant-title {
              font-size: 20px;
              font-weight: 800;
              color: ${currentTheme.qrColor};
              margin: 0 0 4px 0;
              letter-spacing: -0.3px;
            }
            .tagline {
              font-size: 11px;
              color: #64748B;
              margin: 0 0 16px 0;
              font-style: italic;
            }
            .table-badge {
              display: inline-block;
              background: ${currentTheme.qrColor};
              color: #FFFDF9;
              font-size: 14px;
              font-weight: 800;
              padding: 6px 18px;
              border-radius: 9999px;
              letter-spacing: 1.5px;
              margin-bottom: 18px;
              text-transform: uppercase;
            }
            .qr-wrapper {
              background: #FAFBF9;
              padding: 12px;
              border-radius: 12px;
              border: 1px solid #E2E8F0;
              display: flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 14px;
            }
            .qr-wrapper svg {
              width: 180px;
              height: 180px;
              display: block;
            }
            .instructions {
              font-size: 11px;
              font-weight: 600;
              color: #334155;
              line-height: 1.4;
              margin: 0 0 12px 0;
              max-width: 220px;
            }
            .wifi-box {
              border-top: 1px dashed #CBD5E1;
              padding-top: 10px;
              width: 100%;
              font-size: 9px;
              color: #64748B;
              display: flex;
              justify-content: center;
              gap: 12px;
            }
          </style>
        </head>
        <body>
          <div class="standee-card">
            <div>
              <div class="restaurant-title">${escapeHtml(displayRestaurantName)}</div>
              <div class="tagline">${escapeHtml(displayTagline)}</div>
              <div class="table-badge">TABLE ${escapeHtml(targetNum)} &bull; ${escapeHtml(targetFloor)}</div>
            </div>

            <div class="qr-wrapper">
              ${svgString}
            </div>

            <div>
              <div class="instructions">${escapeHtml(callToActionText)}</div>
              ${includeWifi && wifiSsid.trim() ? `
                <div class="wifi-box">
                  <span>Wi-Fi: <strong>${escapeHtml(wifiSsid.trim())}</strong></span>
                  ${wifiPassword.trim() ? `<span>PW: <strong>${escapeHtml(wifiPassword.trim())}</strong></span>` : ''}
                </div>
              ` : ''}
            </div>
          </div>
        </body>
        </html>
      `);
      frameDoc.close();

      setTimeout(() => {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(printFrame);
          setIsPrintingSinglePdf(false);
          toast?.success(`Print PDF generated for Table ${targetNum}`);
        }, 1000);
      }, 500);
    }).catch(err => {
      console.error('Print PDF failed:', err);
      setIsPrintingSinglePdf(false);
      toast?.error('Failed to generate PDF');
    });
  };

  // Download high-resolution PNG
  const handleDownloadPng = async () => {
    try {
      await downloadTableQrPng(currentScanUrl, `${activeTenant?.slug || 'restaurant'}_Table_${activeTableNumber}.png`, {
        color: currentTheme.qrColor,
        bgColor: currentTheme.bgColor,
        width: 1200,
        centerBadge,
        tableNumber: activeTableNumber,
        logoUrl: logoUrl || '/logo.png'
      });
      toast?.success(`Downloaded Table ${activeTableNumber} PNG Standee (1200 DPI)`);
    } catch (err) {
      toast?.error('Download failed');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Header */}
      <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-forest/10 text-forest flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold font-dm text-charcoal">
                Manager QR Table Generator &amp; PDF Suite
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-forest/10 text-forest">
                PDF Ready
              </span>
            </div>
            <p className="text-xs text-muted font-dm">
              Generate unique, print-ready PDF QR standees and table tent cards for all dining rooms.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handlePrintUniqueTablePdf()}
            disabled={isPrintingSinglePdf}
            className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-bold font-dm transition-all flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>Print Unique Table PDF</span>
          </button>

          <button
            type="button"
            data-testid="manager-qr-batch-zip-btn"
            onClick={handleBatchDownloadZip}
            disabled={isBatchDownloading || batchTargetTables.length === 0}
            className="px-4 py-2 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-bold font-dm transition-all flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isBatchDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
            <span>
              {selectedTableKeys.size > 0
                ? `Download ZIP (${batchTargetTables.length} Selected)`
                : `Download All ZIP (${allTables.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsBatchPrintModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold font-dm transition-all flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>Batch Print All ({allTables.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddTableModal(true)}
            className="px-3 py-2 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-bold font-dm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </div>
      </div>

      <QrBatchDownloadToolbar
        totalTablesCount={allTables.length}
        selectedCount={selectedTableKeys.size}
        targetedCount={batchTargetTables.length}
        exportMode={exportMode}
        isBatchDownloading={isBatchDownloading}
        progress={batchProgress}
        onChangeExportMode={setExportMode}
        onDownloadSequentialPngs={handleBatchDownloadSequential}
        onDownloadHtmlSheet={handleBatchDownloadHtmlSheet}
        onDownloadCsv={handleDownloadCsvManifest}
        onCancel={handleCancelBatchDownload}
      />

      {/* Main Grid: Left Controls & Table Registry / Right Standee Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Table Selector & Customization (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Floor & Table Selector Card */}
          <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
                <TableIcon className="w-4 h-4 text-forest" />
                <span>Select Dining Table ({filteredTables.length} Active)</span>
              </h3>

              {/* Floor Filter Tabs */}
              <div className="flex items-center gap-1 bg-parchment-light p-1 rounded-xl border border-gold/20 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setSelectedFloorFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    selectedFloorFilter === 'all'
                      ? 'bg-forest text-white'
                      : 'text-charcoal hover:bg-gold/15'
                  }`}
                >
                  All Floors
                </button>
                {floors?.map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFloorFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selectedFloorFilter === f.id
                        ? 'bg-forest text-white'
                        : 'text-charcoal hover:bg-gold/15'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Batch Selection Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-testid="manager-qr-table-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by table number or floor..."
                  className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-parchment-light border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal cursor-pointer"
                    aria-label="Clear table search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-dm shrink-0">
                <button
                  type="button"
                  onClick={handleSelectFilteredTables}
                  className="px-2.5 py-1.5 rounded-lg bg-parchment-light hover:bg-gold/20 border border-gold/30 text-charcoal font-bold cursor-pointer"
                >
                  Select Visible
                </button>
                <button
                  type="button"
                  onClick={handleSelectAllTables}
                  className="px-2.5 py-1.5 rounded-lg bg-parchment-light hover:bg-gold/20 border border-gold/30 text-charcoal font-bold cursor-pointer"
                >
                  Select All
                </button>
                {selectedTableKeys.size > 0 && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                  >
                    Clear ({selectedTableKeys.size})
                  </button>
                )}
              </div>
            </div>

            {/* Table Number Badges Selector */}
            {filteredTables.length === 0 ? (
              <div className="py-8 text-center text-xs font-dm text-muted border border-dashed border-gold/30 rounded-xl">
                No dining tables match your search or floor filter.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
                {filteredTables.map(t => {
                  const key = getTableKey(t);
                  const isPreviewActive = activeTableNumber === t.tableNumber && activeFloorName === t.floorName;
                  const isChecked = selectedTableKeys.has(key);
                  return (
                    <div
                      key={key}
                      className={`relative rounded-xl border transition-all ${
                        isPreviewActive
                          ? 'bg-forest text-white border-forest shadow-xs'
                          : isChecked
                            ? 'bg-amber-50 border-saffron text-charcoal'
                            : 'bg-parchment-light/60 hover:bg-gold/15 border-gold/30 text-charcoal'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTableSelection(t)}
                        className={`absolute top-1 left-1 p-0.5 rounded cursor-pointer ${
                          isPreviewActive ? 'text-amber-200 hover:text-white' : 'text-muted hover:text-saffron'
                        }`}
                        aria-label={`Select Table ${t.tableNumber} for batch export`}
                        title="Include in batch download"
                      >
                        {isChecked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      </button>

                      {t.floorId !== 'default' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTable(t)}
                          className={`absolute top-1 right-1 p-0.5 rounded cursor-pointer opacity-70 hover:opacity-100 ${
                            isPreviewActive ? 'text-rose-200 hover:text-white' : 'text-muted hover:text-rose-700'
                          }`}
                          aria-label={`Remove Table ${t.tableNumber}`}
                          title="Remove table"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTableNumber(t.tableNumber);
                          setActiveFloorName(t.floorName);
                        }}
                        className="w-full pt-5 pb-2 px-1.5 text-center cursor-pointer"
                      >
                        <div className="text-[10px] opacity-75 truncate">{t.floorName.slice(0, 11)}</div>
                        <div className="text-sm font-bold">T-{t.tableNumber}</div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Standee Formatting & Styling Options */}
          <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
            <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
              <Sliders className="w-4 h-4 text-forest" />
              <span>Standee Design &amp; Print Customization</span>
            </h3>

            {/* Decorative Branded Frame Artwork Selector */}
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2">
                Decorative Standee Frame Artwork
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {QR_FRAME_LIST.map((preset) => {
                  const isSelected = framePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFramePreset(preset.id)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'border-forest bg-forest/5 ring-2 ring-forest/20 shadow-xs'
                          : 'border-gold/30 hover:bg-parchment'
                      }`}
                    >
                      <div className="w-full h-16 rounded-lg overflow-hidden border border-gold/25 bg-parchment-light flex items-center justify-center">
                        {preset.imageUrl ? (
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-12 rounded border-2 border-gold/50 bg-white flex items-center justify-center text-[9px] font-mono text-muted">
                            Clean
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] font-dm font-bold text-charcoal truncate">
                        {preset.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Palette */}
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2">
                Royal Color Preset
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(Object.keys(TABLE_QR_THEMES) as QrThemePreset[]).map(key => {
                  const theme = TABLE_QR_THEMES[key];
                  const isSelected = qrTheme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setQrTheme(key)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        isSelected 
                          ? 'border-forest bg-forest/5 shadow-2xs' 
                          : 'border-gold/30 hover:bg-parchment'
                      }`}
                    >
                      <div 
                        className="w-4 h-4 rounded-full shrink-0 shadow-xs" 
                        style={{ backgroundColor: theme.qrColor }}
                      />
                      <span className="text-xs font-dm font-semibold text-charcoal truncate">
                        {theme.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Standee Size & Wi-Fi Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                  Standee Physical Dimensions
                </label>
                <select
                  value={standeeSize}
                  onChange={(e) => setStandeeSize(e.target.value as any)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                >
                  <option value="acrylic-4x6">Standard Acrylic Stand (4" × 6")</option>
                  <option value="tent-5x7">Foldable Table Tent (5" × 7")</option>
                  <option value="sticker-3x3">Waterproof Vinyl Sticker (3" × 3")</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                  QR Center Badge
                </label>
                <select
                  value={centerBadge}
                  onChange={(e) => setCenterBadge(e.target.value as any)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                >
                  <option value="table-number">Table Number Badge (Recommended)</option>
                  <option value="logo">Restaurant Logo</option>
                  <option value="none">Pure High-Density QR</option>
                </select>
              </div>
            </div>

            {/* Wi-Fi Settings Toggle */}
            <div className="p-3.5 rounded-xl bg-parchment-light border border-gold/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-forest" />
                  <span>Display Guest Wi-Fi on Standee</span>
                </span>
                <input
                  type="checkbox"
                  checked={includeWifi}
                  onChange={(e) => setIncludeWifi(e.target.checked)}
                  className="accent-forest cursor-pointer"
                />
              </div>

              {includeWifi && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] font-dm text-muted mb-0.5">Network SSID</label>
                    <input
                      type="text"
                      value={wifiSsid}
                      placeholder="e.g. Guest Wi-Fi"
                      onChange={(e) => setWifiSsid(e.target.value)}
                      className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-dm text-muted mb-0.5">Password (optional)</label>
                    <input
                      type="text"
                      value={wifiPassword}
                      placeholder="Leave blank if open"
                      onChange={(e) => setWifiPassword(e.target.value)}
                      className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm"
                    />
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Right Column: Live Standee Visualizer & Action Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <QrStandeePreviewCard
            displayRestaurantName={displayRestaurantName}
            displayTagline={displayTagline}
            logoUrl={logoUrl || undefined}
            activeTableNumber={activeTableNumber}
            activeFloorName={activeFloorName}
            frameName={activeFrame.name}
            frameImageUrl={activeFrame.imageUrl}
            qrColor={currentTheme.qrColor}
            previewQrDataUrl={previewQrDataUrl}
            isGeneratingPreview={isGeneratingPreview}
            callToActionText={callToActionText}
            includeWifi={includeWifi}
            wifiSsid={wifiSsid}
            wifiPassword={wifiPassword}
            currentScanUrl={currentScanUrl}
            copiedLink={copiedLink}
            isPrintingSinglePdf={isPrintingSinglePdf}
            onCopyUrl={handleCopyScanUrl}
            onPrintTablePdf={() => handlePrintUniqueTablePdf()}
            onDownloadPng={handleDownloadPng}
          />
        </div>

      </div>

      {/* Add Table Modal */}
      {showAddTableModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-gold/40 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-dm font-bold text-base text-charcoal">Add New Dining Table</h3>
              <button 
                type="button" 
                onClick={() => setShowAddTableModal(false)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTableSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Table Identifier
                </label>
                <input
                  type="text"
                  placeholder="e.g. 21, VIP-02, Rooftop-4"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Select Floor / Dining Room
                </label>
                <select
                  value={newTableFloorId}
                  onChange={(e) => setNewTableFloorId(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                >
                  {floors?.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTableModal(false)}
                  className="px-3 py-2 rounded-xl text-xs font-dm font-bold text-charcoal hover:bg-parchment"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold shadow-xs cursor-pointer"
                >
                  Save Table &amp; Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Print Multi-Sheet Modal */}
      <BatchQrPrintModal
        isOpen={isBatchPrintModalOpen}
        onClose={() => setIsBatchPrintModalOpen(false)}
      />

    </div>
  );
};
