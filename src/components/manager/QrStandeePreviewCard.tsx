import React from 'react';
import { Check, Copy, Download, ExternalLink, Printer, Wifi } from 'lucide-react';
import { getTenantInitials } from '../../utils/batchQrDownloader';

interface QrStandeePreviewCardProps {
  displayRestaurantName: string;
  displayTagline: string;
  logoUrl?: string;
  activeTableNumber: string;
  activeFloorName: string;
  frameName: string;
  frameImageUrl?: string;
  qrColor: string;
  previewQrDataUrl: string;
  isGeneratingPreview: boolean;
  callToActionText: string;
  includeWifi: boolean;
  wifiSsid: string;
  wifiPassword: string;
  currentScanUrl: string;
  copiedLink: boolean;
  isPrintingSinglePdf: boolean;
  onCopyUrl: () => void;
  onPrintTablePdf: () => void;
  onDownloadPng: () => void;
}

export const QrStandeePreviewCard: React.FC<QrStandeePreviewCardProps> = ({
  displayRestaurantName,
  displayTagline,
  logoUrl,
  activeTableNumber,
  activeFloorName,
  frameName,
  frameImageUrl,
  qrColor,
  previewQrDataUrl,
  isGeneratingPreview,
  callToActionText,
  includeWifi,
  wifiSsid,
  wifiPassword,
  currentScanUrl,
  copiedLink,
  isPrintingSinglePdf,
  onCopyUrl,
  onPrintTablePdf,
  onDownloadPng
}) => {
  return (
    <div className="bg-white p-6 rounded-3xl border border-gold/30 shadow-md flex flex-col items-center text-center">
      <div
        data-testid="manager-qr-standee-frame"
        className={`relative w-full max-w-[310px] rounded-2xl shadow-lg overflow-hidden ${
          frameImageUrl
            ? 'p-8 sm:p-9 bg-[#FFFDF9]'
            : 'p-6 bg-[#FFFDF9] border-4 border-gold/40'
        }`}
      >
        {frameImageUrl && (
          <img
            src={frameImageUrl}
            alt={`${frameName} decorative QR frame`}
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
          />
        )}

        <div className="relative z-10 bg-white/95 rounded-xl px-4 py-4 space-y-3 shadow-2xs border border-gold/20">
          <div>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${displayRestaurantName} logo`}
                className="w-9 h-9 mx-auto mb-1 rounded-full object-cover border border-gold/40 shadow-xs"
              />
            ) : (
              <div className="w-9 h-9 mx-auto mb-1 rounded-full bg-forest text-amber-300 flex items-center justify-center font-serif font-bold text-xs shadow-xs">
                {getTenantInitials(displayRestaurantName)}
              </div>
            )}
            <h4 className="font-yatra text-base text-forest-dark leading-none">
              {displayRestaurantName}
            </h4>
            <p className="text-[10px] text-muted italic font-dm mt-0.5">
              {displayTagline}
            </p>
          </div>

          <div
            className="inline-block px-3 py-1 rounded-full text-white font-dm font-bold text-xs tracking-wider shadow-xs uppercase"
            style={{ backgroundColor: qrColor }}
          >
            TABLE {activeTableNumber} • {activeFloorName}
          </div>

          <div className="bg-white p-3 rounded-xl border border-gold/20 flex items-center justify-center min-h-[164px] shadow-2xs">
            {isGeneratingPreview ? (
              <div className="text-xs text-muted font-dm animate-pulse">Rendering Standee...</div>
            ) : previewQrDataUrl ? (
              <img
                src={previewQrDataUrl}
                alt={`Table ${activeTableNumber} QR Code`}
                className="w-40 h-40 object-contain mx-auto"
              />
            ) : null}
          </div>

          <p className="text-[10px] font-dm font-medium text-charcoal/80 leading-tight">
            {callToActionText}
          </p>

          {includeWifi && wifiSsid.trim() && (
            <div className="pt-2 border-t border-gold/20 text-[9px] font-dm text-muted flex items-center justify-center gap-1.5 flex-wrap">
              <Wifi className="w-2.5 h-2.5 text-forest" />
              <span>Wi-Fi: <strong>{wifiSsid.trim()}</strong></span>
              {wifiPassword.trim() && (
                <>
                  <span>•</span>
                  <span>PW: <strong>{wifiPassword.trim()}</strong></span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="w-full mt-5 pt-4 border-t border-gold/20 space-y-3">
        <div className="flex items-center justify-between text-xs font-dm">
          <span className="text-muted text-[10px] uppercase font-bold tracking-wider">Live URL:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onCopyUrl}
              className="p-1 rounded bg-parchment hover:bg-gold/20 text-charcoal text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3 h-3 text-amber-700" /> : <Copy className="w-3 h-3" />}
              <span>Copy</span>
            </button>

            <a
              href={currentScanUrl}
              target="_blank"
              rel="noreferrer"
              className="p-1 rounded bg-forest/10 hover:bg-forest/20 text-forest text-[11px] font-bold flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Test Scan</span>
            </a>
          </div>
        </div>

        <div className="text-[11px] font-mono text-charcoal/70 bg-parchment-light p-2 rounded-xl truncate text-left border border-gold/20">
          {currentScanUrl}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onPrintTablePdf}
            disabled={isPrintingSinglePdf}
            className="w-full py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-bold font-dm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Table PDF</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPng}
            className="w-full py-2.5 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-bold font-dm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
