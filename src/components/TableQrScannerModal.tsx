import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Camera, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Sparkles, 
  ArrowRight,
  HelpCircle,
  QrCode
} from 'lucide-react';
import jsQR from 'jsqr';

interface TableQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTableDetected: (table: string, floor?: string, tenant?: string) => void;
  restaurantName?: string;
}

export const TableQrScannerModal: React.FC<TableQrScannerModalProps> = ({
  isOpen,
  onClose,
  onTableDetected,
  restaurantName = 'Restaurant'
}) => {
  const [hasCameraAccess, setHasCameraAccess] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [detectedResult, setDetectedResult] = useState<{ table: string; floor?: string; tenant?: string } | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualInput, setManualInput] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Helper to parse QR content into table, floor, and tenant
  const parseQrContent = (rawText: string): { table: string; floor?: string; tenant?: string } | null => {
    if (!rawText) return null;
    const text = rawText.trim();

    // 1. Try URL parsing
    try {
      // Handles both absolute URLs (https://.../menu?table=4) and relative paths (/menu?table=4)
      const testUrl = text.startsWith('http') ? new URL(text) : new URL(`https://example.com/${text.replace(/^\//, '')}`);
      const tableParam = testUrl.searchParams.get('table') || testUrl.searchParams.get('t') || testUrl.searchParams.get('tableno');
      const floorParam = testUrl.searchParams.get('floor') || testUrl.searchParams.get('f');
      const tenantParam = testUrl.searchParams.get('tenant') || testUrl.searchParams.get('r') || testUrl.searchParams.get('restaurant');

      if (tableParam) {
        return {
          table: tableParam,
          floor: floorParam || undefined,
          tenant: tenantParam || undefined
        };
      }
    } catch {
      // Not a valid URL, continue to string matchers
    }

    // 2. Query string format like "table=12&floor=1"
    if (text.includes('table=')) {
      const match = text.match(/table=([^&]+)/i);
      if (match && match[1]) {
        const floorMatch = text.match(/floor=([^&]+)/i);
        const tenantMatch = text.match(/tenant=([^&]+)/i);
        return {
          table: decodeURIComponent(match[1]),
          floor: floorMatch ? decodeURIComponent(floorMatch[1]) : undefined,
          tenant: tenantMatch ? decodeURIComponent(tenantMatch[1]) : undefined
        };
      }
    }

    // 3. String patterns like "Table 04", "T-05", "Table-12"
    const tablePatternMatch = text.match(/(?:table|t)\s*[-:#]?\s*([0-9a-zA-Z_-]+)/i);
    if (tablePatternMatch && tablePatternMatch[1]) {
      return { table: tablePatternMatch[1] };
    }

    // 4. Pure digit or alphanumeric table code like "4", "04", "A1", "T4"
    if (/^[0-9a-zA-Z]{1,6}$/.test(text)) {
      return { table: text };
    }

    return null;
  };

  // Stop camera tracks cleanly
  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  // Start camera stream
  const startCamera = async () => {
    stopCamera();
    setErrorMessage(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHasCameraAccess(false);
      setErrorMessage('Camera access is not supported on this browser. You can upload a photo of the QR code or enter your table number.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setHasCameraAccess(true);
        setIsScanning(true);
        scanFrameLoop();
      }
    } catch (err: any) {
      console.warn('Camera stream error:', err);
      setHasCameraAccess(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Camera permission was denied. Please allow camera access in your browser or upload a photo of the table QR code.');
      } else {
        setErrorMessage('Unable to activate camera. You can upload a picture of the table QR standee below.');
      }
    }
  };

  // Scanning loop using jsQR
  const scanFrameLoop = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code && code.data) {
          const parsed = parseQrContent(code.data);
          if (parsed) {
            handleScanSuccess(parsed);
            return; // Stop scan loop
          }
        }
      }
    }

    if (isScanning) {
      animationFrameId.current = requestAnimationFrame(scanFrameLoop);
    }
  };

  const handleScanSuccess = (result: { table: string; floor?: string; tenant?: string }) => {
    setIsScanning(false);
    setDetectedResult(result);
    stopCamera();

    // Small delay to let user see the detection feedback, then redirect
    setTimeout(() => {
      onTableDetected(result.table, result.floor, result.tenant);
      onClose();
    }, 900);
  };

  // File upload scanner fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            const parsed = parseQrContent(code.data);
            if (parsed) {
              handleScanSuccess(parsed);
              return;
            }
          }
          setErrorMessage('Could not recognize a valid table QR code in this image. Please ensure the QR standee is clearly visible.');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = manualInput.trim();
    if (clean) {
      handleScanSuccess({ table: clean });
    }
  };

  useEffect(() => {
    if (isOpen) {
      setDetectedResult(null);
      setErrorMessage(null);
      setHasCameraAccess(null);
      setIsScanning(false);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      id="table-qr-scanner-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/80 backdrop-blur-md animate-fade-in select-none"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl border border-gold/40 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-parchment-light border-b border-gold/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-forest text-white flex items-center justify-center shadow-xs">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-yatra text-base text-forest-dark font-bold leading-tight">
                Scan Table QR Code
              </h3>
              <p className="text-[11px] font-dm text-charcoal/70">
                Point at your dining table standee to open the menu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white border border-gold/30 hover:bg-gold/10 text-charcoal flex items-center justify-center transition-all cursor-pointer"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Viewport / Detection Box */}
        <div className="relative bg-slate-950 aspect-square sm:aspect-4/3 w-full flex items-center justify-center overflow-hidden">
          {/* Success Overlay */}
          {detectedResult ? (
            <div className="absolute inset-0 z-30 bg-forest/95 text-white flex flex-col items-center justify-center p-6 text-center space-y-3 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-white/20 border-2 border-white flex items-center justify-center text-white scale-110 transition-transform">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-dm font-bold text-amber-300 uppercase tracking-widest block">
                  Table Detected!
                </span>
                <h4 className="font-yatra text-3xl font-bold">
                  Table {detectedResult.table}
                </h4>
                {detectedResult.floor && (
                  <p className="text-xs font-dm text-white/80">Floor: {detectedResult.floor}</p>
                )}
              </div>
              <p className="text-xs font-dm text-white/90 pt-1 flex items-center gap-1.5 justify-center">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Redirecting you to table menu...</span>
              </p>
            </div>
          ) : (
            <>
              {/* Hidden Canvas for Decoding */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Video Stream */}
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className={`w-full h-full object-cover ${hasCameraAccess ? 'block' : 'hidden'}`}
              />

              {/* Scanner Reticle Overlay */}
              {hasCameraAccess && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none p-8">
                  <div className="relative w-56 h-56 border-2 border-dashed border-amber-400/70 rounded-2xl flex items-center justify-center">
                    {/* Corner Accent Brackets */}
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-amber-400 rounded-tl-lg" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-amber-400 rounded-tr-lg" />
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-amber-400 rounded-bl-lg" />
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-amber-400 rounded-br-lg" />

                    {/* Laser Scan Line */}
                    <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_8px_#f59e0b]" />
                  </div>
                </div>
              )}

              {/* Camera Standby or Error Display (Requires Explicit Click to Enable Camera) */}
              {!hasCameraAccess && (
                <div className="p-6 text-center text-slate-300 space-y-3 max-w-xs">
                  <div className="w-12 h-12 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center mx-auto">
                    <Camera className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-dm font-bold text-white">Camera Ready on Demand</p>
                    <p className="text-[11px] font-dm text-slate-400 leading-normal">
                      {errorMessage || 'Tap Enable Camera to scan a table standee, or upload a QR photo / enter your table number below without camera access.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-dm font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Enable Camera</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Controls & Fallback Methods */}
        <div className="p-4 sm:p-5 bg-white space-y-4">
          {/* Action Row */}
          <div className="flex items-center justify-between gap-2">
            {!hasCameraAccess && (
              <button
                type="button"
                onClick={startCamera}
                className="py-2.5 px-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Start Camera</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-2.5 px-3 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-dm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
            >
              <Upload className="w-3.5 h-3.5 text-forest" />
              <span>Upload QR Photo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />

            {hasCameraAccess && (
              <button
                type="button"
                onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                className="py-2.5 px-3 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-dm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                title="Switch Camera (Front/Rear)"
              >
                <RefreshCw className="w-3.5 h-3.5 text-saffron" />
                <span className="hidden sm:inline">Flip Camera</span>
              </button>
            )}
          </div>

          {/* Manual Input Fallback */}
          <div className="pt-2 border-t border-gold/20 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="manual-table-input" className="text-[11px] font-dm font-bold text-charcoal/70 uppercase tracking-wider">
                Or Type Your Table Number
              </label>
              <span className="text-[10px] font-dm text-muted">e.g. 04 or T-12</span>
            </div>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                id="manual-table-input"
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Enter Table #"
                className="flex-1 px-3.5 py-2 rounded-xl bg-parchment-light border border-gold/40 text-xs font-dm font-bold text-charcoal focus:outline-hidden focus:border-forest"
              />
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <span>Go</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Helpful Instruction Tip */}
          <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200/60 flex items-start gap-2 text-[11px] font-dm text-amber-900">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Every dining table has an acrylic standee or sticker with a table-specific QR code. Scanning will automatically lock in your table for food orders.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
