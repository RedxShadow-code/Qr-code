import React, { useRef, useState } from 'react';
import { getTenantSlug } from '../../utils/tenantDisplay';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { useLocation } from 'react-router-dom';
import { Download, Copy, Check, Printer, ShieldCheck, Sparkles, Sliders } from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { buildQrTargetUrl } from '../../utils/qrUtils';

export interface DynamicTableQrRendererProps {
  tableNumber?: string;
  floorName?: string;
  tenantId?: string;
  size?: number;
  includeMargin?: boolean;
  format?: 'svg' | 'canvas';
  showControls?: boolean;
  level?: 'L' | 'M' | 'Q' | 'H';
  fgColor?: string;
  bgColor?: string;
}

/**
 * DynamicTableQrRenderer
 * Powered by 'qrcode.react' for high-precision vector & canvas table QR codes.
 * STRICTLY RESTRICTED TO ADMIN / SUPER-ADMIN WORKSPACES.
 * If attempted to render on public diner or landing views, it fails closed to preserve separation of concerns.
 */
export const DynamicTableQrRenderer: React.FC<DynamicTableQrRendererProps> = ({
  tableNumber = '01',
  floorName = 'Main Dining Hall',
  tenantId,
  size = 220,
  includeMargin = true,
  format = 'svg',
  showControls = true,
  level = 'H',
  fgColor = '#12161C', // Charcoal
  bgColor = '#FFFFFF'  // Cream White
}) => {
  const location = useLocation();
  const { activeTenant, tenants, restaurantName, logoUrl } = useMenu();
  const [copied, setCopied] = useState(false);
  const [activeFormat, setActiveFormat] = useState<'svg' | 'canvas'>(format);
  const qrRef = useRef<HTMLDivElement>(null);

  // Security Guard: Assert that this component is strictly within administrative workspaces
  const pathname = location.pathname.toLowerCase();
  const isAdminPath = 
    pathname.startsWith('/admin') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/owner') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/unified-dashboard');

  if (!isAdminPath) {
    console.warn(`[SecurityWarning] DynamicTableQrRenderer attempted render on non-admin route: ${pathname}. Component execution blocked.`);
    return null;
  }

  const matchedTenant =
    (tenantId ? tenants.find(t => t.id === tenantId || t.slug === tenantId) : undefined) ||
    activeTenant;
  const effectiveTenantId = matchedTenant?.slug || tenantId || getTenantSlug(activeTenant);
  const effectiveTenantName = matchedTenant?.name || restaurantName || activeTenant?.name || 'Restaurant';

  // Build canonical branded destination URL for native phone cameras
  const targetScanUrl = buildQrTargetUrl({
    route: 'welcome',
    tenant: effectiveTenantId,
    customDomain: matchedTenant?.customDomain,
    subdomain: matchedTenant?.subdomain,
    tableNumber,
    floor: floorName,
    source: 'admin_dynamic_qr'
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(targetScanUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadPng = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `QR-${effectiveTenantId}-Table-${tableNumber}.png`;
      a.click();
    } else {
      // If SVG mode is active, switch temporarily or download SVG
      const svg = qrRef.current?.querySelector('svg');
      if (svg) {
        const svgData = new XMLSerializer().serializeToString(svg);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        const a = document.createElement('a');
        a.href = svgUrl;
        a.download = `QR-${effectiveTenantId}-Table-${tableNumber}.svg`;
        a.click();
        URL.revokeObjectURL(svgUrl);
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-[#FFFFFF] border border-[#DCE9F6] rounded-2xl p-5 shadow-xs flex flex-col items-center text-center space-y-4 max-w-sm w-full select-none">
      {/* Header Badge */}
      <div className="w-full flex items-center justify-between border-b border-[#EBF3FA] pb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#1E2229]">
          <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
          <span>Table {tableNumber}</span>
          <span className="text-[#64748B] text-[10px]">({floorName})</span>
        </div>
        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#EBF3FA] text-[#1E2229] border border-[#D0E1F0]">
          qrcode.react
        </span>
      </div>

      {/* QR Code Container */}
      <div 
        ref={qrRef} 
        className="p-4 bg-[#FBFBF9] rounded-xl border border-[#DCE9F6] shadow-inner flex items-center justify-center relative group"
      >
        {activeFormat === 'svg' ? (
          <QRCodeSVG
            value={targetScanUrl}
            size={size}
            level={level}
            fgColor={fgColor}
            bgColor={bgColor}
            includeMargin={includeMargin}
            imageSettings={logoUrl ? {
              src: logoUrl,
              height: 36,
              width: 36,
              excavate: true
            } : undefined}
          />
        ) : (
          <QRCodeCanvas
            value={targetScanUrl}
            size={size}
            level={level}
            fgColor={fgColor}
            bgColor={bgColor}
            includeMargin={includeMargin}
            imageSettings={logoUrl ? {
              src: logoUrl,
              height: 36,
              width: 36,
              excavate: true
            } : undefined}
          />
        )}
      </div>

      {/* Table Metadata */}
      <div className="space-y-1 w-full text-center">
        <div className="text-xs font-bold font-sans text-[#1E2229]">
          {effectiveTenantName}
        </div>
        <p className="text-[11px] font-mono text-[#64748B] truncate px-2" title={targetScanUrl}>
          {targetScanUrl}
        </p>
      </div>

      {/* Controls */}
      {showControls && (
        <div className="w-full space-y-2 pt-1 border-t border-[#EBF3FA]">
          <div className="grid grid-cols-2 gap-2 text-xs font-sans">
            <button
              type="button"
              onClick={handleCopyLink}
              className="py-2 px-3 rounded-xl bg-[#F8F9FA] hover:bg-[#EBF3FA] border border-[#DCE9F6] text-[#1E2229] font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#3B82F6]" />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="py-2 px-3 rounded-xl bg-[#1E2229] hover:bg-[#12161C] text-[#FBFBF9] font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>Download</span>
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] pt-1">
            <div className="flex items-center gap-2">
              <button 
                type="button" 
                onClick={() => setActiveFormat('svg')}
                className={`cursor-pointer ${activeFormat === 'svg' ? 'font-bold text-[#1E2229] underline' : 'hover:text-[#1E2229]'}`}
              >
                Vector SVG
              </button>
              <span>•</span>
              <button 
                type="button" 
                onClick={() => setActiveFormat('canvas')}
                className={`cursor-pointer ${activeFormat === 'canvas' ? 'font-bold text-[#1E2229] underline' : 'hover:text-[#1E2229]'}`}
              >
                Canvas PNG
              </button>
            </div>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">
              Admin Verified
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
