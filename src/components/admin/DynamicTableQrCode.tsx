import React, { useState, useRef } from 'react';
import { NEUTRAL_TENANT_NAME, NEUTRAL_TENANT_SLUG } from '../../utils/tenantDisplay';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { useLocation } from 'react-router-dom';
import { 
  Download, 
  Copy, 
  Check, 
  Printer, 
  ExternalLink, 
  Sparkles, 
  ShieldAlert, 
  QrCode as QrIcon,
  Palette,
  Maximize2
} from 'lucide-react';
import { buildQrTargetUrl } from '../../utils/qrUtils';

export interface DynamicTableQrCodeProps {
  tableNumber: string | number;
  tenantSlug?: string;
  tenantName?: string;
  customDomain?: string;
  subdomain?: string;
  floorZone?: string;
  targetRoute?: 'welcome' | 'menu' | 'reserve' | 'office-box';
  size?: number;
  showStandeeCard?: boolean;
  onDownloaded?: (format: 'svg' | 'png') => void;
}

const QR_PALETTES = [
  { id: 'forest', name: 'Forest Green (Sattvic)', fg: '#1E3D2F', bg: '#FFFFFF', border: '#D4AF37' },
  { id: 'saffron', name: 'Vedic Saffron', fg: '#C25E00', bg: '#FFFDF9', border: '#F59E0B' },
  { id: 'slate', name: 'Executive Slate', fg: '#0F172A', bg: '#FFFFFF', border: '#475569' },
  { id: 'charcoal', name: 'Midnight Charcoal', fg: '#18181B', bg: '#FFFFFF', border: '#71717A' }
];

/**
 * DynamicTableQrCode
 * Enterprise-grade dynamic table QR code generator powered by `qrcode.react`.
 * 
 * STRICT SECURITY INVARIANT:
 * This component is strictly authorized ONLY within administrative and staff operational consoles.
 * If ever mounted inside customer-facing diner or landing routes, it immediately aborts rendering.
 */
export const DynamicTableQrCode: React.FC<DynamicTableQrCodeProps> = ({
  tableNumber,
  tenantSlug = NEUTRAL_TENANT_SLUG,
  tenantName = NEUTRAL_TENANT_NAME,
  customDomain,
  subdomain,
  floorZone = 'Ground Floor',
  targetRoute = 'welcome',
  size = 220,
  showStandeeCard = true,
  onDownloaded
}) => {
  const location = useLocation();
  const [selectedPalette, setSelectedPalette] = useState(QR_PALETTES[0]);
  const [copied, setCopied] = useState(false);
  const [includeCenterLogo, setIncludeCenterLogo] = useState(true);
  const hiddenCanvasRef = useRef<HTMLDivElement>(null);

  // -------------------------------------------------------------
  // STRICT ADMINISTRATIVE WORKSPACE GUARD
  // -------------------------------------------------------------
  const pathname = location.pathname.toLowerCase();
  const isAdminPath = 
    pathname.startsWith('/admin') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/owner') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/unified-dashboard') ||
    pathname.startsWith('/portal-dashboard') ||
    pathname.startsWith('/kitchen') ||
    pathname.startsWith('/dispatch') ||
    pathname.startsWith('/cashier') ||
    pathname.startsWith('/manager') ||
    pathname.startsWith('/scalability') ||
    pathname.startsWith('/credentials') ||
    pathname.startsWith('/test-');

  if (!isAdminPath) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[Security Guard] Unauthorized attempt to render <DynamicTableQrCode /> on customer-facing path "${pathname}". Component access was blocked.`
      );
    }
    return null;
  }

  // Generate canonical branded target URL (never leaks AI Studio preview URL)
  const formattedTable = String(tableNumber).padStart(2, '0');
  const targetUrl = buildQrTargetUrl({
    route: targetRoute,
    tenant: tenantSlug,
    customDomain,
    subdomain,
    tableNumber: formattedTable,
    floor: floorZone,
    source: 'qr_standee'
  });

  // Download high-resolution PNG
  const handleDownloadPng = () => {
    try {
      const canvas = hiddenCanvasRef.current?.querySelector('canvas');
      if (!canvas) return;
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Table-${formattedTable}-${tenantSlug}-QR.png`;
      link.href = pngUrl;
      link.click();
      onDownloaded?.('png');
    } catch (err) {
      console.error('[DynamicTableQrCode] Failed to export PNG:', err);
    }
  };

  // Download high-resolution SVG
  const handleDownloadSvg = () => {
    try {
      const svgElement = document.getElementById(`dynamic-qr-svg-${formattedTable}`);
      if (!svgElement) return;
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const link = document.createElement('a');
      link.download = `Table-${formattedTable}-${tenantSlug}-Vector-QR.svg`;
      link.href = svgUrl;
      link.click();
      URL.revokeObjectURL(svgUrl);
      onDownloaded?.('svg');
    } catch (err) {
      console.error('[DynamicTableQrCode] Failed to export SVG:', err);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="dynamic-table-qr-container w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 text-white shadow-xl space-y-4">
      {/* Hidden 1200px Canvas for ultra-sharp 300 DPI print export */}
      <div ref={hiddenCanvasRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas
          value={targetUrl}
          size={1200}
          level="H"
          fgColor={selectedPalette.fg}
          bgColor={selectedPalette.bg}
          marginSize={2}
          imageSettings={includeCenterLogo ? {
            src: '/favicon.ico',
            height: 180,
            width: 180,
            excavate: true
          } : undefined}
        />
      </div>

      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
            <QrIcon className="w-4 h-4" />
          </div>
          <div>
            <span className="font-dm font-bold text-xs text-white">Table {formattedTable} QR Standee</span>
            <p className="text-[10px] text-slate-400 font-mono">{floorZone} · {tenantSlug}</p>
          </div>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          qrcode.react
        </span>
      </div>

      {/* Visual QR Standee Presentation */}
      {showStandeeCard ? (
        <div 
          className="relative rounded-2xl p-4 text-center border shadow-inner flex flex-col items-center justify-center transition-all"
          style={{ 
            backgroundColor: selectedPalette.bg, 
            borderColor: selectedPalette.border,
            color: selectedPalette.fg 
          }}
        >
          {/* Restaurant Header */}
          <div className="mb-2">
            <span className="text-[11px] font-yatra uppercase tracking-wider block font-bold" style={{ color: selectedPalette.fg }}>
              {tenantName}
            </span>
            <span className="text-[9px] font-mono opacity-80 block">
              {floorZone} • Dining Table #{formattedTable}
            </span>
          </div>

          {/* Real-time QRCodeSVG Render */}
          <div className="p-2.5 bg-white rounded-xl shadow-xs border border-slate-200">
            <QRCodeSVG
              id={`dynamic-qr-svg-${formattedTable}`}
              value={targetUrl}
              size={size}
              level="H"
              fgColor={selectedPalette.fg}
              bgColor="#FFFFFF"
              marginSize={1}
              imageSettings={includeCenterLogo ? {
                src: '/favicon.ico',
                height: 38,
                width: 38,
                excavate: true
              } : undefined}
            />
          </div>

          {/* Diner Scan Instruction */}
          <div className="mt-3 text-center">
            <p className="text-[10px] font-bold tracking-tight font-dm" style={{ color: selectedPalette.fg }}>
              Scan phone camera to view live menu & order
            </p>
            <p className="text-[8px] font-mono opacity-60 mt-0.5">
              Zero App Download Required · Table #{formattedTable}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex justify-center p-3 bg-white rounded-2xl">
          <QRCodeSVG
            id={`dynamic-qr-svg-${formattedTable}`}
            value={targetUrl}
            size={size}
            level="H"
            fgColor={selectedPalette.fg}
            bgColor="#FFFFFF"
            marginSize={1}
          />
        </div>
      )}

      {/* Theme & Palette Switcher */}
      <div className="flex items-center justify-between text-xs pt-1">
        <span className="text-[11px] text-slate-400 font-dm flex items-center gap-1">
          <Palette className="w-3.5 h-3.5 text-amber-400" />
          Color Theme:
        </span>
        <div className="flex items-center gap-1.5">
          {QR_PALETTES.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPalette(p)}
              className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                selectedPalette.id === p.id ? 'scale-110 border-amber-400' : 'border-slate-700 opacity-60 hover:opacity-100'
              }`}
              style={{ backgroundColor: p.fg }}
              title={p.name}
            />
          ))}
        </div>
      </div>

      {/* Direct Export & Copy Controls */}
      <div className="space-y-2 pt-1">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex-1 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-amber-300 font-dm font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            title="Download pure scalable vector SVG"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Vector SVG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex-1 py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-dm font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            title="Download high-resolution 1200px PNG"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PNG</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyUrl}
          className="w-full py-2 px-3 bg-slate-800/60 hover:bg-slate-800 text-slate-300 font-mono text-[11px] rounded-xl border border-slate-800 transition-all flex items-center justify-between cursor-pointer"
        >
          <span className="truncate max-w-[240px] text-left">{targetUrl}</span>
          <span className="shrink-0 flex items-center gap-1 text-amber-400 font-bold ml-2">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </span>
        </button>
      </div>
    </div>
  );
};
