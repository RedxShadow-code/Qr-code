import React, { useEffect, useMemo, useState } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import {
  QrCode,
  Download,
  Copy,
  Check,
  RefreshCw,
  Palette,
  Layers,
  MapPin,
  Search,
  CheckCircle2,
  Ban,
  FileCode2,
  Sparkles,
  Image as ImageIcon,
  ExternalLink,
  Printer,
  Eye
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { resolveTenantPublicBaseUrl } from '../../utils/domainUtils';
import {
  buildQrTargetUrl,
  generateQrDataUrl,
  generateQrSvg,
  downloadQrCodePng
} from '../../utils/qrUtils';
import {
  QR_FRAME_LIST,
  QR_FRAME_PRESETS,
  QrFramePresetId
} from '../../utils/qrFramePresets';

export type QrAssignmentMode = 'table' | 'service_area';
export type QrBadgeMode = 'code' | 'logo' | 'minimal';

export interface ServiceAreaPreset {
  id: string;
  label: string;
  code: string;
  defaultRoute: 'welcome' | 'menu' | 'office-box' | 'reserve';
  description: string;
}

export const SERVICE_AREA_PRESETS: ServiceAreaPreset[] = [
  {
    id: 'main-counter',
    label: 'Main Dining Counter',
    code: 'CTR-01',
    defaultRoute: 'menu',
    description: 'Walk-up billing counter and express menu check-in.'
  },
  {
    id: 'rooftop-terrace',
    label: 'Rooftop Sky Terrace',
    code: 'ROOF-01',
    defaultRoute: 'welcome',
    description: 'Open-air terrace lounge & sunset seating zone.'
  },
  {
    id: 'patio-lounge',
    label: 'Patio Lounge',
    code: 'PATIO-01',
    defaultRoute: 'menu',
    description: 'Garden courtyard & outdoor patio seating area.'
  },
  {
    id: 'takeaway-pickup',
    label: 'Takeaway & Express Pickup',
    code: 'PICKUP-01',
    defaultRoute: 'menu',
    description: 'Dedicated takeaway parcel & self-pickup counter.'
  },
  {
    id: 'reception-desk',
    label: 'Reception & Concierge',
    code: 'RECEP-01',
    defaultRoute: 'reserve',
    description: 'Host stand QR for waitlist reservations and menu previews.'
  },
  {
    id: 'vip-banquet',
    label: 'VIP Banquet Entrance',
    code: 'VIP-HALL',
    defaultRoute: 'welcome',
    description: 'Private banquet hall, group thali feasts & corporate events.'
  }
];

function createUniqueQrToken(): string {
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `QR-${stamp}-${random}`;
}

export const QrCodeGeneratorUtility: React.FC = () => {
  const {
    activeTenant,
    floors,
    logoUrl,
    restaurantName,
    isTableBlockedForOrders
  } = useMenu();
  const toast = useToast();

  const tenantSlug = getTenantSlug(activeTenant);
  const brandDisplayName = getTenantDisplayName(activeTenant, restaurantName);
  const brandedOrigin = resolveTenantPublicBaseUrl(activeTenant);

  // Assignment Mode: Specific Table vs Service Area
  const [mode, setMode] = useState<QrAssignmentMode>('table');

  // Table Mode State
  const resolvedFloors = useMemo(() => {
    if (floors && floors.length > 0) return floors;
    return [
      {
        id: 'floor-main',
        name: 'Main Dining Hall',
        level: 'Ground',
        tables: ['01', '02', '03', '04', '05', '06'],
        capacity: 24
      }
    ];
  }, [floors]);

  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    resolvedFloors[0]?.id || 'floor-main'
  );
  const currentFloor = useMemo(
    () => resolvedFloors.find((f) => f.id === selectedFloorId) || resolvedFloors[0],
    [resolvedFloors, selectedFloorId]
  );
  const [selectedTableNumber, setSelectedTableNumber] = useState<string>(
    resolvedFloors[0]?.tables[0] || '01'
  );

  // Service Area Mode State
  const [selectedAreaId, setSelectedAreaId] = useState<string>(SERVICE_AREA_PRESETS[0].id);
  const [customAreaName, setCustomAreaName] = useState<string>('');
  const [customAreaCode, setCustomAreaCode] = useState<string>('');

  const activeServiceArea = useMemo(() => {
    if (selectedAreaId === 'custom') {
      return {
        id: 'custom',
        label: customAreaName.trim() || 'Custom Service Area',
        code: (customAreaCode.trim() || 'AREA-01').toUpperCase(),
        defaultRoute: 'menu' as const,
        description: 'Custom hospitality service point.'
      };
    }
    return SERVICE_AREA_PRESETS.find((a) => a.id === selectedAreaId) || SERVICE_AREA_PRESETS[0];
  }, [selectedAreaId, customAreaName, customAreaCode]);

  // Target Route & Unique QR Token
  const [targetRoute, setTargetRoute] = useState<'welcome' | 'menu' | 'reserve' | 'office-box'>('menu');
  const [uniqueToken, setUniqueToken] = useState<string>(() => createUniqueQrToken());

  const tenantPrimaryColor = activeTenant?.websiteConfig?.primaryColor || '#1E3D2F';
  const tenantSecondaryColor = activeTenant?.websiteConfig?.secondaryColor || '#E06D14';

  // Brand Styling Controls
  const brandSwatches = useMemo(() => {
    const swatches = [
      {
        label: 'Brand Primary',
        hex: tenantPrimaryColor
      },
      {
        label: 'Brand Secondary',
        hex: tenantSecondaryColor
      },
      { label: 'Charcoal Ink', hex: '#1F2937' },
      { label: 'Antique Gold', hex: '#8C6D23' },
      { label: 'Royal Indigo', hex: '#1E3A8A' }
    ];
    const seen = new Set<string>();
    return swatches.filter((s) => {
      const normalized = s.hex.toLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
  }, [tenantPrimaryColor, tenantSecondaryColor]);

  const [qrColor, setQrColor] = useState<string>(tenantPrimaryColor);
  const [framePreset, setFramePreset] = useState<QrFramePresetId>('imperial-forest');
  const [badgeMode, setBadgeMode] = useState<QrBadgeMode>('code');
  const [headerText, setHeaderText] = useState<string>(brandDisplayName);
  const [ctaText, setCtaText] = useState<string>('Scan to view menu & order directly');

  useEffect(() => {
    if (brandDisplayName) setHeaderText(brandDisplayName);
  }, [brandDisplayName]);

  const activeFrame = QR_FRAME_PRESETS[framePreset] || QR_FRAME_PRESETS['imperial-forest'];

  // Search filter for Quick Registry table
  const [registrySearch, setRegistrySearch] = useState<string>('');
  const [qrPreviewDataUrl, setQrPreviewDataUrl] = useState<string>('');
  const [thermalQrDataUrl, setThermalQrDataUrl] = useState<string>('');
  const [showThermalPreview, setShowThermalPreview] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isDownloadingStandee, setIsDownloadingStandee] = useState<boolean>(false);

  // Derived Assignment Labels
  const assignmentCode = mode === 'table' ? selectedTableNumber.trim() || '01' : activeServiceArea.code;
  const assignmentTitle =
    mode === 'table' ? `Table ${assignmentCode}` : activeServiceArea.label;
  const assignmentSection =
    mode === 'table' ? currentFloor?.name || 'Main Dining Hall' : `Service Zone (${activeServiceArea.code})`;

  // Real-time occupancy status for selected table (defensive against partial mocks)
  const selectedTableLock = useMemo(() => {
    if (mode !== 'table' || typeof isTableBlockedForOrders !== 'function') {
      return { blocked: false as const };
    }
    return isTableBlockedForOrders(assignmentCode);
  }, [mode, assignmentCode, isTableBlockedForOrders]);

  // Build Canonical Encoded URL with unique QR ref token
  const generatedQrUrl = useMemo(() => {
    const baseTarget = buildQrTargetUrl({
      route: targetRoute,
      tenant: tenantSlug,
      tableNumber: mode === 'table' ? assignmentCode : undefined,
      floor: assignmentSection,
      source: mode === 'table' ? 'table_qr' : `service_area_${activeServiceArea.id}`,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      baseUrl: brandedOrigin
    });

    try {
      const parsed = new URL(baseTarget);
      parsed.searchParams.set('qrRef', uniqueToken);
      if (mode === 'service_area') {
        parsed.searchParams.set('area', activeServiceArea.code);
      }
      return parsed.toString();
    } catch {
      const joiner = baseTarget.includes('?') ? '&' : '?';
      return `${baseTarget}${joiner}qrRef=${encodeURIComponent(uniqueToken)}`;
    }
  }, [
    targetRoute,
    tenantSlug,
    mode,
    assignmentCode,
    assignmentSection,
    activeServiceArea.id,
    activeServiceArea.code,
    activeTenant?.customDomain,
    activeTenant?.subdomain,
    brandedOrigin,
    uniqueToken
  ]);

  // Generate local high-res QR preview & high-contrast monochrome thermal QR data URLs
  useEffect(() => {
    let mounted = true;
    generateQrDataUrl(generatedQrUrl, {
      color: qrColor,
      bgColor: '#FFFFFF',
      width: 600,
      margin: 2,
      errorCorrectionLevel: 'H'
    })
      .then((url) => {
        if (mounted) setQrPreviewDataUrl(url);
      })
      .catch(() => {
        if (mounted) setQrPreviewDataUrl('');
      });

    generateQrDataUrl(generatedQrUrl, {
      color: '#000000',
      bgColor: '#FFFFFF',
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'H'
    })
      .then((url) => {
        if (mounted) setThermalQrDataUrl(url);
      })
      .catch(() => {
        if (mounted) setThermalQrDataUrl('');
      });

    return () => {
      mounted = false;
    };
  }, [generatedQrUrl, qrColor]);

  const buildSafeFilename = (ext: 'png' | 'svg', suffix = '') => {
    const cleanBrand = brandDisplayName.replace(/[^a-zA-Z0-9]+/g, '_');
    const cleanTarget = assignmentTitle.replace(/[^a-zA-Z0-9]+/g, '_');
    const cleanSuffix = suffix ? `_${suffix}` : '';
    return `${cleanBrand}_${cleanTarget}${cleanSuffix}_${uniqueToken}.${ext}`;
  };

  const handleRegenerateToken = () => {
    const nextToken = createUniqueQrToken();
    setUniqueToken(nextToken);
    toast?.success(`Generated new unique QR token (${nextToken}).`);
  };

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(generatedQrUrl);
    setCopiedLink(true);
    toast?.success('Copied unique QR destination link.');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadRawPng = async () => {
    const file = buildSafeFilename('png');
    await downloadQrCodePng(generatedQrUrl, file, {
      color: qrColor,
      bgColor: '#FFFFFF',
      width: 1200,
      margin: 3,
      errorCorrectionLevel: 'H'
    });
    toast?.success(`Downloaded ${file}`);
  };

  const handleDownloadSvg = async () => {
    try {
      const svgMarkup = await generateQrSvg(generatedQrUrl, {
        color: qrColor,
        bgColor: '#FFFFFF',
        margin: 3,
        errorCorrectionLevel: 'H'
      });
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const file = buildSafeFilename('svg');
      link.href = url;
      link.download = file;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast?.success(`Downloaded vector ${file}`);
    } catch {
      toast?.error('Unable to export SVG QR code.');
    }
  };

  const handlePrintThermal = () => {
    window.print();
    toast?.success(`Sent 80mm thermal label for ${assignmentTitle} to printer.`);
  };

  const handleDownloadBrandedCardPng = async () => {
    setIsDownloadingStandee(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1320;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        await handleDownloadRawPng();
        return;
      }

      // Background warm parchment card
      ctx.fillStyle = '#FAF6EE';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Outer border matching active frame or selected brand ink
      const accent = qrColor || activeFrame.accentColor || '#1E3D2F';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 22;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

      // Inner hairline gold frame
      ctx.strokeStyle = '#C99A3B';
      ctx.lineWidth = 4;
      ctx.strokeRect(52, 52, canvas.width - 104, canvas.height - 104);

      // Header Accent Strip
      ctx.fillStyle = accent;
      ctx.fillRect(52, 52, canvas.width - 104, 180);

      // Brand Header Text
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.fillText(headerText.slice(0, 32), canvas.width / 2, 138);

      ctx.fillStyle = '#F7E7C6';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText(assignmentSection.toUpperCase(), canvas.width / 2, 188);

      // Target Pill
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(270, 265, 460, 74, 37);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(assignmentTitle, canvas.width / 2, 314);

      // Draw QR image in center white container
      const qrData = await generateQrDataUrl(generatedQrUrl, {
        color: qrColor,
        bgColor: '#FFFFFF',
        width: 720,
        margin: 2,
        errorCorrectionLevel: 'H'
      });

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error('Image load failed'));
        qrImg.src = qrData;
      });

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(160, 375, 680, 680);
      ctx.strokeStyle = '#E5D5B5';
      ctx.lineWidth = 3;
      ctx.strokeRect(160, 375, 680, 680);
      ctx.drawImage(qrImg, 180, 395, 640, 640);

      // Center badge overlay (small H-resilient area <12%)
      if (badgeMode !== 'minimal') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(435, 675, 130, 80, 16);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.font = 'bold 26px monospace';
        ctx.fillText(assignmentCode.slice(0, 7), canvas.width / 2, 725);
      }

      // CTA Footer
      ctx.fillStyle = '#2B231D';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillText(ctaText.slice(0, 52), canvas.width / 2, 1130);

      ctx.fillStyle = '#6B5E53';
      ctx.font = '500 20px monospace';
      ctx.fillText(`Ref: ${uniqueToken} • ISO 18004 Level-H`, canvas.width / 2, 1190);

      const finalDataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const file = buildSafeFilename('png', 'Standee');
      link.href = finalDataUrl;
      link.download = file;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast?.success(`Downloaded branded standee ${file}`);
    } catch {
      await handleDownloadRawPng();
    } finally {
      setIsDownloadingStandee(false);
    }
  };

  // Unified searchable directory of Tables + Service Areas
  const quickRegistryItems = useMemo(() => {
    const items: Array<{
      id: string;
      mode: QrAssignmentMode;
      label: string;
      code: string;
      section: string;
      floorId?: string;
      areaId?: string;
      blocked: boolean;
      blockedLabel?: string;
    }> = [];

    resolvedFloors.forEach((floor) => {
      floor.tables.forEach((tbl) => {
        const lock =
          typeof isTableBlockedForOrders === 'function'
            ? isTableBlockedForOrders(tbl)
            : { blocked: false };
        items.push({
          id: `tbl-${floor.id}-${tbl}`,
          mode: 'table',
          label: `Table ${tbl}`,
          code: tbl,
          section: floor.name,
          floorId: floor.id,
          blocked: Boolean(lock?.blocked),
          blockedLabel: lock?.status === 'inactive' ? 'Inactive' : 'Closed'
        });
      });
    });

    SERVICE_AREA_PRESETS.forEach((area) => {
      items.push({
        id: `svc-${area.id}`,
        mode: 'service_area',
        label: area.label,
        code: area.code,
        section: 'Service Area',
        areaId: area.id,
        blocked: false
      });
    });

    const q = registrySearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.section.toLowerCase().includes(q)
    );
  }, [resolvedFloors, isTableBlockedForOrders, registrySearch]);

  const handleRowQuickDownload = async (item: (typeof quickRegistryItems)[number], format: 'png' | 'svg') => {
    const token = createUniqueQrToken();
    const rowUrl = buildQrTargetUrl({
      route: targetRoute,
      tenant: tenantSlug,
      tableNumber: item.mode === 'table' ? item.code : undefined,
      floor: item.section,
      source: item.mode === 'table' ? 'table_qr' : `service_area_${item.areaId || item.code}`,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      baseUrl: brandedOrigin
    });
    const finalUrl = `${rowUrl}${rowUrl.includes('?') ? '&' : '?'}qrRef=${encodeURIComponent(token)}`;
    const cleanBrand = brandDisplayName.replace(/[^a-zA-Z0-9]+/g, '_');
    const cleanLabel = item.label.replace(/[^a-zA-Z0-9]+/g, '_');

    if (format === 'png') {
      await downloadQrCodePng(finalUrl, `${cleanBrand}_${cleanLabel}_${token}.png`, {
        color: qrColor,
        bgColor: '#FFFFFF',
        width: 1200,
        margin: 3
      });
      toast?.success(`Downloaded PNG QR for ${item.label}`);
    } else {
      const svg = await generateQrSvg(finalUrl, { color: qrColor, bgColor: '#FFFFFF', margin: 3 });
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cleanBrand}_${cleanLabel}_${token}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast?.success(`Downloaded SVG QR for ${item.label}`);
    }
  };

  return (
    <div id="qr-code-generator-utility" className="space-y-6">
      {/* Main Configurator & Branded Card Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Generator Controls */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gold/35 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-dm font-bold text-base sm:text-lg text-charcoal">
                  QR Code Generator
                </h3>
                <p className="text-xs font-dm text-muted">
                  Create unique, brand-styled table &amp; service area QR codes in PNG or SVG format.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegenerateToken}
              className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/20 border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Generate a fresh unique QR reference ID"
            >
              <RefreshCw className="w-3.5 h-3.5 text-forest" />
              <span>Regenerate Unique ID</span>
            </button>
          </div>

          {/* 1. Assignment Target Mode Switch */}
          <div className="space-y-2.5">
            <span className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              1. Target Assignment Type
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('table')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  mode === 'table'
                    ? 'bg-forest text-white border-forest shadow-xs'
                    : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/10'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-dm font-bold">Specific Table</div>
                  <div className="text-[10px] opacity-80">Dining room tables &amp; booths</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('service_area')}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  mode === 'service_area'
                    ? 'bg-forest text-white border-forest shadow-xs'
                    : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/10'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-dm font-bold">Service Area</div>
                  <div className="text-[10px] opacity-80">Counters, rooftop, patio, takeaway</div>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Floor + Table OR Service Area Selector */}
          {mode === 'table' ? (
            <div className="p-4 rounded-2xl bg-parchment-light border border-gold/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  2. Floor &amp; Table Selector
                </label>
                {selectedTableLock.blocked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-dm font-bold">
                    <Ban className="w-3 h-3" />
                    <span>Table {assignmentCode} Currently {selectedTableLock.status === 'inactive' ? 'Inactive' : 'Closed'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-dm font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Active Table</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="qr-gen-floor-select"
                    className="block text-[11px] font-dm font-semibold text-muted mb-1"
                  >
                    Dining Floor
                  </label>
                  <select
                    id="qr-gen-floor-select"
                    value={currentFloor?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedFloorId(nextId);
                      const nextFloor = resolvedFloors.find((f) => f.id === nextId);
                      if (nextFloor && nextFloor.tables.length > 0) {
                        setSelectedTableNumber(nextFloor.tables[0]);
                      }
                    }}
                    className="w-full bg-white border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm font-semibold text-charcoal focus:outline-none focus:border-forest"
                  >
                    {resolvedFloors.map((fl) => (
                      <option key={fl.id} value={fl.id}>
                        {fl.name} ({fl.tables.length} tables)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qr-gen-table-input"
                    className="block text-[11px] font-dm font-semibold text-muted mb-1"
                  >
                    Table Number / ID
                  </label>
                  <input
                    id="qr-gen-table-input"
                    type="text"
                    value={selectedTableNumber}
                    onChange={(e) => setSelectedTableNumber(e.target.value)}
                    placeholder="e.g. 01, VIP-1"
                    className="w-full bg-white border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm font-bold text-charcoal focus:outline-none focus:border-forest tabular-nums"
                  />
                </div>
              </div>

              {currentFloor && currentFloor.tables.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {currentFloor.tables.map((tbl) => {
                    const lock =
                      typeof isTableBlockedForOrders === 'function'
                        ? isTableBlockedForOrders(tbl)
                        : { blocked: false };
                    const isSelected = selectedTableNumber === tbl;
                    return (
                      <button
                        key={tbl}
                        type="button"
                        onClick={() => setSelectedTableNumber(tbl)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-dm font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                          isSelected
                            ? 'bg-saffron text-white border-saffron shadow-2xs'
                            : lock.blocked
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-white text-charcoal border-gold/30 hover:bg-gold/15'
                        }`}
                      >
                        Table {tbl}
                        {lock.blocked ? ' (Off)' : ''}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-parchment-light border border-gold/25 space-y-3">
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                2. Service Area Selector
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SERVICE_AREA_PRESETS.map((area) => {
                  const isSelected = selectedAreaId === area.id;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        setSelectedAreaId(area.id);
                        setTargetRoute(area.defaultRoute);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-forest text-white border-forest shadow-2xs'
                          : 'bg-white text-charcoal border-gold/30 hover:bg-gold/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-dm font-bold">{area.label}</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-parchment text-muted'
                          }`}
                        >
                          {area.code}
                        </span>
                      </div>
                      <p className={`text-[10px] mt-0.5 ${isSelected ? 'text-white/80' : 'text-muted'}`}>
                        {area.description}
                      </p>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setSelectedAreaId('custom')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer sm:col-span-2 ${
                    selectedAreaId === 'custom'
                      ? 'bg-forest text-white border-forest shadow-2xs'
                      : 'bg-white text-charcoal border-dashed border-gold/50 hover:bg-gold/10'
                  }`}
                >
                  <div className="text-xs font-dm font-bold">+ Custom Service Area</div>
                  <div className={`text-[10px] ${selectedAreaId === 'custom' ? 'text-white/80' : 'text-muted'}`}>
                    Specify any custom hospitality counter, room, or poolside zone.
                  </div>
                </button>
              </div>

              {selectedAreaId === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label
                      htmlFor="qr-custom-area-name"
                      className="block text-[11px] font-dm font-semibold text-muted mb-1"
                    >
                      Service Area Name
                    </label>
                    <input
                      id="qr-custom-area-name"
                      type="text"
                      value={customAreaName}
                      onChange={(e) => setCustomAreaName(e.target.value)}
                      placeholder="e.g. Garden Pergola"
                      className="w-full bg-white border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm font-semibold text-charcoal"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="qr-custom-area-code"
                      className="block text-[11px] font-dm font-semibold text-muted mb-1"
                    >
                      Area Code
                    </label>
                    <input
                      id="qr-custom-area-code"
                      type="text"
                      value={customAreaCode}
                      onChange={(e) => setCustomAreaCode(e.target.value)}
                      placeholder="e.g. PERG-01"
                      className="w-full bg-white border border-gold/35 rounded-xl px-3 py-2 text-xs font-mono font-bold text-charcoal uppercase"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Destination & Brand Styling Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="qr-gen-route-select"
                className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5"
              >
                3. Destination Experience
              </label>
              <select
                id="qr-gen-route-select"
                value={targetRoute}
                onChange={(e) => setTargetRoute(e.target.value as any)}
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm font-semibold text-charcoal focus:outline-none focus:border-forest"
              >
                <option value="menu">Direct Digital Menu (/menu)</option>
                <option value="welcome">Branded Welcome Portal (/welcome)</option>
                <option value="reserve">Table Reservation Desk (/reserve)</option>
                <option value="office-box">Executive Office Box (/office-box)</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                Center Badge Style
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'code' as const, label: 'ID Badge' },
                  { id: 'logo' as const, label: 'Brand Logo' },
                  { id: 'minimal' as const, label: 'Minimal' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBadgeMode(opt.id)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-dm font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      badgeMode === opt.id
                        ? 'bg-forest text-white border-forest'
                        : 'bg-parchment-light text-charcoal border-gold/30 hover:bg-gold/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Brand Ink & Frame Artwork */}
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-saffron" />
                <span>4. Brand Ink Color</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {brandSwatches.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setQrColor(swatch.hex)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-dm font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      qrColor.toLowerCase() === swatch.hex.toLowerCase()
                        ? 'border-charcoal bg-parchment ring-2 ring-forest/25'
                        : 'border-gold/30 bg-white hover:bg-parchment-light'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                Decorative Frame Style
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {QR_FRAME_LIST.map((preset) => {
                  const selected = framePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFramePreset(preset.id)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-forest bg-forest/5 ring-2 ring-forest/20'
                          : 'border-gold/30 bg-white hover:bg-parchment-light'
                      }`}
                    >
                      <div className="w-full h-11 rounded-lg overflow-hidden border border-gold/20 bg-parchment-light flex items-center justify-center mb-1">
                        {preset.imageUrl ? (
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-mono text-muted">Minimal</span>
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
          </div>

          {/* Card Header & CTA Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-gold/15">
            <div>
              <label
                htmlFor="qr-gen-brand-title"
                className="block text-[11px] font-dm font-bold text-charcoal mb-1"
              >
                Card Header Title
              </label>
              <input
                id="qr-gen-brand-title"
                type="text"
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm font-semibold text-charcoal"
              />
            </div>

            <div>
              <label
                htmlFor="qr-gen-cta-text"
                className="block text-[11px] font-dm font-bold text-charcoal mb-1"
              >
                Scan Instruction CTA
              </label>
              <input
                id="qr-gen-cta-text"
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm text-charcoal"
              />
            </div>
          </div>

          {/* Encoded Unique URL + Copy */}
          <div className="p-3 rounded-2xl bg-parchment-light border border-gold/25 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-dm font-bold text-muted">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-saffron" />
                <span>Unique Encoded QR Payload ({uniqueToken})</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="text-forest hover:text-forest-dark font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
                <a
                  href={generatedQrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-saffron-dark hover:underline font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
            <p
              data-testid="qr-generated-url"
              className="font-mono text-[11px] text-charcoal bg-white px-2.5 py-2 rounded-lg border border-gold/20 break-all select-all"
            >
              {generatedQrUrl}
            </p>
          </div>
        </div>

        {/* Right: Live Brand-Styled QR Card Preview + Downloads */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-gold/35 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-dm font-bold uppercase tracking-wider text-muted">
              Live Branded QR Card
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-forest/10 text-forest border border-forest/20 text-[10px] font-mono font-bold">
              {uniqueToken}
            </span>
          </div>

          {/* Preview Frame */}
          <div
            data-testid="qr-generator-preview"
            className="rounded-3xl p-5 sm:p-6 relative overflow-hidden border-2 shadow-md text-center space-y-4 bg-parchment-light"
            style={{ borderColor: qrColor || activeFrame.accentColor }}
          >
            {activeFrame.imageUrl && (
              <img
                src={activeFrame.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
              />
            )}

            <div className="relative z-10 space-y-3">
              <div className="flex flex-col items-center gap-1">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={brandDisplayName}
                    className="w-10 h-10 rounded-xl object-cover border border-gold/40 bg-white shadow-2xs"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-yatra text-lg shadow-2xs"
                    style={{ backgroundColor: qrColor }}
                  >
                    {brandDisplayName.charAt(0)}
                  </div>
                )}

                <h4 className="font-yatra text-xl text-charcoal leading-tight pt-1">
                  {headerText || brandDisplayName}
                </h4>
                <span className="text-[11px] font-dm font-semibold text-muted uppercase tracking-wider">
                  {assignmentSection}
                </span>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white border border-gold/40 shadow-2xs">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: qrColor }}
                />
                <span className="text-xs font-dm font-bold text-charcoal tabular-nums">
                  {assignmentTitle}
                </span>
              </div>

              {/* QR Matrix Container */}
              <div className="mx-auto w-56 h-56 bg-white rounded-2xl p-3 border border-gold/35 shadow-sm relative flex items-center justify-center">
                {qrPreviewDataUrl ? (
                  <img
                    src={qrPreviewDataUrl}
                    alt={`Unique brand QR code for ${assignmentTitle}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-dm text-muted">Generating QR...</span>
                )}

                {badgeMode !== 'minimal' && (
                  <div
                    className="absolute px-2 py-1 rounded-lg bg-white border-2 shadow-xs flex items-center justify-center"
                    style={{ borderColor: qrColor }}
                  >
                    {badgeMode === 'logo' && logoUrl ? (
                      <img
                        src={logoUrl}
                        alt=""
                        className="w-5 h-5 rounded object-cover"
                      />
                    ) : (
                      <span
                        className="text-[10px] font-mono font-bold tabular-nums"
                        style={{ color: qrColor }}
                      >
                        {assignmentCode.slice(0, 6)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <p className="text-xs font-dm font-semibold text-charcoal/90 max-w-xs mx-auto">
                {ctaText}
              </p>
            </div>
          </div>

          {/* Primary Download Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadBrandedCardPng}
              disabled={isDownloadingStandee}
              className="w-full py-3 px-4 rounded-2xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center justify-center gap-2 shadow-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" />
              <span>
                {isDownloadingStandee
                  ? 'Rendering Branded Card...'
                  : 'Download Branded Card PNG'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadRawPng}
                className="py-2.5 px-3 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="py-2.5 px-3 rounded-xl bg-white hover:bg-parchment text-charcoal border border-gold/40 text-xs font-dm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileCode2 className="w-3.5 h-3.5 text-forest" />
                <span>Download SVG</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-gold/15">
              <button
                type="button"
                data-testid="qr-print-thermal-btn"
                onClick={handlePrintThermal}
                className="py-2.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-dm font-bold flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print to Thermal</span>
              </button>

              <button
                type="button"
                data-testid="qr-thermal-preview-toggle"
                aria-pressed={showThermalPreview}
                onClick={() => setShowThermalPreview((prev) => !prev)}
                className="py-2.5 px-3 rounded-xl bg-parchment-light hover:bg-gold/15 text-charcoal border border-gold/30 text-xs font-dm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-forest" />
                <span>{showThermalPreview ? 'Hide 80mm Preview' : 'Preview 80mm Label'}</span>
              </button>
            </div>

            {/* POS 80mm Thermal Roll Label Target (triggers thermal-print.css via window.print()) */}
            <div
              id="qr-thermal-print-label"
              data-testid="qr-thermal-print-label"
              className={`thermal-print-slip printable-receipt-target ${
                showThermalPreview ? 'thermal-preview-container mt-3' : 'hidden print:block'
              }`}
            >
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt={brandDisplayName}
                  className="thermal-logo"
                />
              )}

              <div className="text-center space-y-1">
                <span className="thermal-badge">
                  {mode === 'table' ? 'DINE-IN TABLE QR' : 'SERVICE ZONE QR'}
                </span>
                <div className="text-sm font-bold uppercase tracking-wide pt-1">
                  {headerText || brandDisplayName}
                </div>
                <div className="text-[10px] uppercase tracking-wider">
                  {assignmentSection}
                </div>
              </div>

              <div className="thermal-divider-double" />

              <div className="thermal-table-callout">{assignmentTitle}</div>

              <div className="text-center py-2">
                {(thermalQrDataUrl || qrPreviewDataUrl) && (
                  <img
                    src={thermalQrDataUrl || qrPreviewDataUrl}
                    alt={`Thermal QR label for ${assignmentTitle}`}
                    className="thermal-qr-img mx-auto w-44 h-44 object-contain"
                  />
                )}
              </div>

              <div className="thermal-divider-dashed" />

              <div className="text-center text-[10px] space-y-0.5">
                <div className="font-bold">{ctaText || 'Scan to view menu & order'}</div>
                <div className="uppercase">Route: /{targetRoute} · Ref: {uniqueToken}</div>
              </div>

              <div className="thermal-tear-feed" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Registry: Instant Selection & Download Across Tables & Service Areas */}
      <div className="bg-white rounded-3xl border border-gold/35 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-dm font-bold text-sm text-charcoal">
              Tables &amp; Service Areas Quick Export
            </h4>
            <p className="text-xs font-dm text-muted">
              Select any table or hospitality service zone to customize or download its unique QR file directly.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={registrySearch}
              onChange={(e) => setRegistrySearch(e.target.value)}
              placeholder="Filter table or service area..."
              aria-label="Filter tables and service areas"
              className="w-full pl-9 pr-3 py-2 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-gold/20 rounded-2xl">
          <table className="w-full text-left border-collapse text-xs font-dm">
            <thead className="bg-parchment-light text-[11px] uppercase tracking-wider text-muted border-b border-gold/20">
              <tr>
                <th className="py-2.5 px-4 font-bold">Target</th>
                <th className="py-2.5 px-4 font-bold">Section / Type</th>
                <th className="py-2.5 px-4 font-bold">Order Status</th>
                <th className="py-2.5 px-4 font-bold text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {quickRegistryItems.map((item) => (
                <tr key={item.id} className="hover:bg-parchment-light/50 transition-colors">
                  <td className="py-2.5 px-4 font-bold text-charcoal">
                    {item.label}{' '}
                    <span className="font-mono text-[10px] text-muted font-normal">
                      ({item.code})
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-muted">{item.section}</td>
                  <td className="py-2.5 px-4">
                    {item.blocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-bold">
                        <Ban className="w-3 h-3" />
                        <span>{item.blockedLabel || 'Closed'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Active</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMode(item.mode);
                          if (item.mode === 'table') {
                            if (item.floorId) setSelectedFloorId(item.floorId);
                            setSelectedTableNumber(item.code);
                          } else if (item.areaId) {
                            setSelectedAreaId(item.areaId);
                          }
                          setUniqueToken(createUniqueQrToken());
                        }}
                        className="px-2.5 py-1 rounded-lg bg-parchment hover:bg-gold/20 border border-gold/30 text-charcoal text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRowQuickDownload(item, 'png')}
                        className="px-2.5 py-1 rounded-lg bg-forest hover:bg-forest-dark text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRowQuickDownload(item, 'svg')}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-charcoal text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        SVG
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
