import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  QrCode, 
  X, 
  Download, 
  Printer, 
  Copy, 
  ExternalLink, 
  Sparkles, 
  Utensils, 
  Check, 
  SlidersHorizontal,
  Table as TableIcon,
  Camera
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { buildQrTargetUrl, generateQrDataUrl, downloadQrCodePng } from '../utils/qrUtils';
import { QRScannerModal } from './QRScannerModal';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTable?: string;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  initialTable = ''
}) => {
  const { logoUrl, restaurantName, restaurantTagline, isCameraAndQrLocked, activeTenant } = useMenu();
  const isLocked = isCameraAndQrLocked || activeTenant?.featureEntitlements?.qrScanner === false;
  const [selectedDestination, setSelectedDestination] = useState<'welcome' | 'menu' | 'office-box' | 'reserve' | 'home'>('welcome');
  const [selectedTable, setSelectedTable] = useState<string>(initialTable || '01');
  const [useTableNumber, setUseTableNumber] = useState<boolean>(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const printRef = useRef<HTMLDivElement>(null);

  const activeTenantSlug = activeTenant?.slug || activeTenant?.id || '';

  const fullTargetUrl = buildQrTargetUrl({
    route: selectedDestination,
    tenant: activeTenantSlug,
    customDomain: activeTenant?.customDomain,
    subdomain: activeTenant?.subdomain,
    tableNumber: useTableNumber ? selectedTable : '',
    source: 'qr_modal'
  });

  // Generate high-resolution QR Code on change
  useEffect(() => {
    if (!isOpen) return;

    generateQrDataUrl(fullTargetUrl, {
      width: 600,
      margin: 2,
      color: '#1E3D2F',
      bgColor: '#FFFFFF',
      errorCorrectionLevel: 'H'
    })
      .then((url) => {
        setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('Error generating QR code:', err);
      });
  }, [isOpen, fullTargetUrl]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullTargetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadPNG = async () => {
    const safeTenant = (activeTenantSlug || restaurantName || 'restaurant')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'restaurant';
    await downloadQrCodePng(
      fullTargetUrl,
      `${safeTenant}-qr-${useTableNumber ? selectedTable.toLowerCase().replace(/\s+/g, '-') : 'general'}.png`,
      { width: 1200, margin: 3 }
    );
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/70 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            className="relative bg-parchment border-2 border-gold rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-gold/30 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-saffron text-white shadow-xs">
                  <QrCode className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-yatra text-2xl text-charcoal leading-tight">
                    QR Digital Menu & Table Standee
                  </h2>
                  <p className="font-cormorant italic text-sm text-muted">
                    Generate scan-proof QR codes with instant table detection and seamless mobile redirection.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    className="p-2 rounded-xl bg-forest text-white hover:bg-forest-dark transition-colors cursor-pointer text-xs font-dm font-bold flex items-center gap-1.5"
                    title="Test Scanner"
                  >
                    <Camera className="w-4 h-4" />
                    <span className="hidden sm:inline">Verify Scanner</span>
                  </button>
                )}

                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-gold/20 text-charcoal transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Config Controls */}
            <div className="space-y-4 bg-white/70 p-4 rounded-2xl border border-gold/30">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Destination Selector */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    QR Scan Landing Destination:
                  </label>
                  <select
                    value={selectedDestination}
                    onChange={(e) => setSelectedDestination(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs font-dm font-semibold rounded-xl border border-gold/50 bg-parchment-light text-charcoal focus:outline-none focus:ring-2 focus:ring-saffron cursor-pointer"
                  >
                    <option value="welcome">Welcome Gateway (Landing Portal)</option>
                    <option value="menu">Direct Digital Food Menu (/menu)</option>
                    <option value="office-box">Direct Office Box Service (/office-box)</option>
                    <option value="reserve">Reserve a Dining Table (/reserve)</option>
                    <option value="home">Heritage Story & Home (/home)</option>
                  </select>
                </div>

                {/* Table Number Toggle */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-dm font-bold text-charcoal">
                      Attach Table / Station ID:
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-dm text-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useTableNumber}
                        onChange={(e) => setUseTableNumber(e.target.checked)}
                        className="accent-saffron rounded"
                      />
                      <span>Include Table #</span>
                    </label>
                  </div>

                  {useTableNumber ? (
                    <select
                      value={selectedTable}
                      onChange={(e) => setSelectedTable(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-dm font-semibold rounded-xl border border-gold/50 bg-parchment-light text-charcoal focus:outline-none focus:ring-2 focus:ring-saffron cursor-pointer"
                    >
                      {[...Array(30)].map((_, i) => {
                        const tbl = String(i + 1).padStart(2, '0');
                        return (
                          <option key={i} value={tbl}>
                            Dining Table {tbl}
                          </option>
                        );
                      })}
                      <option value="Courtyard 1">Courtyard Table 1</option>
                      <option value="Courtyard 2">Courtyard Table 2</option>
                      <option value="Terrace 1">Terrace Table 1</option>
                      <option value="Terrace 2">Terrace Table 2</option>
                      <option value="VIP 1">VIP Lounge 1</option>
                      <option value="Takeaway Counter">Takeaway Counter</option>
                    </select>
                  ) : (
                    <div className="px-3 py-2 text-xs font-dm text-muted bg-parchment/50 rounded-xl border border-gold/20 italic">
                      General Restaurant Portal QR (No Table ID)
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Printable Standee Preview Card */}
            <div 
              ref={printRef}
              className="print:border-none p-6 rounded-3xl bg-gradient-to-b from-parchment-light to-parchment border-2 border-gold/60 text-center space-y-4 shadow-sm relative overflow-hidden"
            >
              {/* Standee Branding Header */}
              <div className="flex flex-col items-center justify-center space-y-1.5">
                <img
                  src={logoUrl || '/logo.png'}
                  alt="Logo"
                  className="w-12 h-12 rounded-full border border-gold/40 object-cover bg-white shadow-xs"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/logo.png'; }}
                />
                <h3 className="font-yatra text-xl text-forest-dark font-bold">
                  {restaurantName || activeTenant?.name || 'Digital Menu'}
                </h3>
                <p className="font-dm text-[11px] text-saffron tracking-wider uppercase font-bold">
                  {restaurantTagline || 'Scan to View Live Menu'}
                </p>
                {useTableNumber && (
                  <div className="inline-block px-3 py-0.5 rounded-full bg-forest-light text-forest-dark border border-forest/30 text-xs font-dm font-bold mt-1">
                    Table {selectedTable}
                  </div>
                )}
              </div>

              {/* QR Code Container */}
              <div className="flex justify-center my-2">
                <div className="p-3 bg-white rounded-2xl border border-gold/50 shadow-md inline-block">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Code"
                      className="w-44 h-44 sm:w-48 sm:h-48 object-contain rounded-xl"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-xs text-muted font-dm">
                      Generating QR...
                    </div>
                  )}
                </div>
              </div>

              {/* Scan Guidance Text */}
              <div className="space-y-1">
                <p className="font-dm font-bold text-xs text-charcoal">
                  Scan with Phone Camera to Open:
                </p>
                <div className="flex items-center justify-center gap-2 text-[11px] font-dm text-muted font-medium">
                  <span>1. Home Story</span>
                  <span>•</span>
                  <span className="text-forest font-bold">2. Digital Menu</span>
                  <span>•</span>
                  <span>3. Office Box</span>
                </div>
                <p className="text-[10px] font-dm text-muted/80 pt-1">
                  100% Ahimsa Pure Veg • Zero Onion & Garlic • Pure Desi Cow Ghee
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <button
                onClick={handleDownloadPNG}
                className="px-3 py-2.5 rounded-xl bg-saffron hover:bg-saffron-dark text-white font-dm text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>

              <button
                onClick={handlePrint}
                className="px-3 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Standee</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="px-3 py-2.5 rounded-xl bg-white hover:bg-parchment-light border border-gold/40 text-charcoal font-dm text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-forest" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied Link!' : 'Copy Link'}</span>
              </button>

              <a
                href={fullTargetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2.5 rounded-xl bg-gold hover:bg-amber-700 text-white font-dm text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs text-center"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Test Gateway</span>
              </a>
            </div>

            {/* URL preview */}
            <div className="px-3 py-2 bg-parchment-light rounded-xl border border-gold/20 text-[11px] font-mono text-muted break-all">
              <span className="font-bold text-charcoal select-none">Target URL: </span>
              {fullTargetUrl}
            </div>
          </motion.div>
        </div>
      </AnimatePresence>

      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
      />
    </>
  );
};
