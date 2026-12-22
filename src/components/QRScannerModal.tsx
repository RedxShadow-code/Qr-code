import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import { 
  Camera, 
  X, 
  Upload, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Sparkles, 
  Sliders, 
  Smartphone,
  Zap,
  ArrowRight,
  Compass,
  RotateCcw,
  Lock,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import { parseQrScannedPayload, buildQrTargetUrl } from '../utils/qrUtils';
import {
  DEFAULT_PLATFORM_DOMAIN,
  getPlatformBaseDomain,
  normalizeHostname,
} from '../utils/domainUtils';
import { useMenu } from '../context/MenuContext';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess?: (result: { targetUrl: string; table?: string; route?: string }) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess
}) => {
  const navigate = useNavigate();
  const { 
    setActiveTableNumber, 
    restaurantName, 
    isCameraAndQrLocked, 
    activeTenant,
    tenants,
    setActiveFloor,
    switchTenant
  } = useMenu();

  const isLocked = isCameraAndQrLocked || activeTenant?.featureEntitlements?.qrScanner === false;

  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'simulate'>('camera');
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<{
    rawText: string;
    table?: string;
    floor?: string;
    tenant?: string;
    route?: string;
    targetUrl: string;
  } | null>(null);

  const [uploadError, setUploadError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestAnimationRef = useRef<number | null>(null);

  // Stop camera helper
  const stopCamera = useCallback(() => {
    if (requestAnimationRef.current) {
      cancelAnimationFrame(requestAnimationRef.current);
      requestAnimationRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  }, []);

  // Frame processing loop with jsQR
  const scanFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert'
      });

      if (code && code.data) {
        handleCodeDetected(code.data);
        return; // Stop scan loop once detected
      }
    }

    requestAnimationRef.current = requestAnimationFrame(scanFrame);
  }, []);

  // Start Camera
  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);

    if (isLocked) {
      console.warn('[Security Lock] Camera hardware stream blocked by Super Admin policy.');
      setCameraError('Camera and QR Scanner are 100% LOCKED by Super Admin security policy.');
      setIsScanning(false);
      return;
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true'); // Required for iOS Safari
        await videoRef.current.play();
        setIsScanning(true);
        requestAnimationRef.current = requestAnimationFrame(scanFrame);
      }
    } catch (err: any) {
      console.warn('Camera start error:', err);
      let errorMsg = 'Could not access camera. Please check camera permissions or try uploading an image.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg = 'Camera permission was denied. Please allow camera access in browser settings or use the file upload / simulator options.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMsg = 'No camera device was found on this system.';
      }
      setCameraError(errorMsg);
      setIsScanning(false);
    }
  }, [cameraFacing, scanFrame, stopCamera]);

  // Handle successful code detection
  const handleCodeDetected = (rawPayload: string) => {
    stopCamera();

    const parsed = parseQrScannedPayload(rawPayload);
    const result = {
      rawText: rawPayload,
      table: parsed.table,
      floor: parsed.floor,
      tenant: parsed.tenant,
      route: parsed.route,
      targetUrl: parsed.targetUrl || rawPayload
    };

    setScanResult(result);

    if (parsed.tenant) {
      switchTenant(parsed.tenant);
    }

    if (parsed.table) {
      setActiveTableNumber(parsed.table);
      try {
        sessionStorage.setItem('active_dining_table', parsed.table);
      } catch (e) {
        // ignore
      }
    }

    if (parsed.floor) {
      setActiveFloor(parsed.floor);
      try {
        sessionStorage.setItem('active_dining_floor', parsed.floor);
      } catch (e) {
        // ignore
      }
    }

    if (onScanSuccess) {
      onScanSuccess(result);
    }
  };

  // Decode from file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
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
        if (!ctx) {
          setUploadError('Failed to initialize image canvas.');
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
          handleCodeDetected(code.data);
        } else {
          setUploadError('No valid QR code was detected in the uploaded image. Please try another photo or crop closer to the QR code.');
        }
      };
      img.onerror = () => {
        setUploadError('Failed to load image file.');
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Stop camera automatically whenever modal closes, tab changes, or scanner is locked
  useEffect(() => {
    if (!isOpen || activeTab !== 'camera' || scanResult || isLocked) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, scanResult, stopCamera, isLocked]);

  // Reset scan state when reopened
  useEffect(() => {
    if (isOpen) {
      setScanResult(null);
      setUploadError(null);
      setCameraError(null);
    }
  }, [isOpen]);

  const handleRedirect = () => {
    if (!scanResult) return;
    onClose();

    const { targetUrl, table, route, tenant } = scanResult;

    if (table) {
      setActiveTableNumber(table);
    }

    if (targetUrl.includes('#/')) {
      const hashIndex = targetUrl.indexOf('#');
      const routeAndQuery = targetUrl.slice(hashIndex + 1);
      navigate(routeAndQuery);
      return;
    }

    if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
      try {
        const parsed = new URL(targetUrl);
        const host = normalizeHostname(parsed.hostname);
        const currentHost = typeof window !== 'undefined' ? normalizeHostname(window.location.hostname) : '';
        const platformRoot = getPlatformBaseDomain();
        const isKnownAppHost =
          host === currentHost ||
          host === platformRoot ||
          host === DEFAULT_PLATFORM_DOMAIN ||
          host.endsWith(`.${platformRoot}`) ||
          host.endsWith(`.${DEFAULT_PLATFORM_DOMAIN}`) ||
          tenants.some(
            t =>
              t.customDomain?.toLowerCase() === host ||
              t.subdomain?.toLowerCase() === host
          );

        if (isKnownAppHost) {
          const searchParams = new URLSearchParams(parsed.search);
          if (tenant && !searchParams.has('tenant')) {
            searchParams.set('tenant', tenant);
          }
          if (table && !searchParams.has('table')) {
            searchParams.set('table', table);
          }
          const qs = searchParams.toString();
          const path = parsed.pathname || '/welcome';
          navigate(`${path}${qs ? `?${qs}` : ''}`);
          return;
        }
      } catch {
        // fallback below
      }
    }

    if (route) {
      const cleanRoute = route.startsWith('/') ? route : `/${route}`;
      const params = new URLSearchParams();
      if (tenant) params.set('tenant', tenant);
      if (table) params.set('table', table);
      const qs = params.toString();
      navigate(`${cleanRoute}${qs ? (cleanRoute.includes('?') ? `&${qs}` : `?${qs}`) : ''}`);
    } else if (table) {
      navigate(`/welcome?table=${encodeURIComponent(table)}`);
    } else {
      window.location.href = targetUrl;
    }
  };

  const handleSimulate = (tableNum: string, dest: string = 'welcome') => {
    const simUrl = buildQrTargetUrl({
      route: dest as any,
      tenant: activeTenant?.slug || activeTenant?.id,
      customDomain: activeTenant?.customDomain,
      subdomain: activeTenant?.subdomain,
      tableNumber: tableNum
    });
    handleCodeDetected(simUrl);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-charcoal/75 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative bg-parchment border-2 border-gold rounded-3xl shadow-2xl max-w-lg w-full p-5 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gold/30 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-forest text-white shadow-xs">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-yatra text-lg sm:text-xl text-forest-dark font-bold leading-tight">
                  QR Code Scanner & Verifier
                </h3>
                <p className="font-dm text-[11px] text-muted">
                  Point camera at table standee or test scan instantly
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-gold/20 text-charcoal transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* SECURITY LOCKDOWN SCREEN IF 100% LOCKED */}
          {isLocked ? (
            <div className="p-6 bg-red-50/95 border-2 border-red-300 rounded-3xl text-center space-y-4 shadow-sm">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600 shadow-inner">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-200/90 text-red-950 rounded-full text-xs font-dm font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-700" />
                  Super Admin Security Lockdown
                </span>
                <h4 className="text-xl sm:text-2xl font-yatra text-red-950 font-bold">
                  Camera & QR Scanner 100% Locked
                </h4>
                <p className="text-xs sm:text-sm text-red-800 font-dm max-w-sm mx-auto leading-relaxed">
                  Direct camera hardware access and QR scanning are locked platform-wide by Super Admin security policy. Hardware camera streams and scanning loops are suppressed.
                </p>
              </div>

              <div className="p-3.5 bg-white/90 border border-red-200 rounded-2xl text-left text-xs font-dm text-red-900 space-y-1.5 max-w-sm mx-auto">
                <div className="flex items-center gap-1.5 font-bold text-red-950">
                  <ShieldCheck className="w-4 h-4 text-red-700 shrink-0" />
                  <span>Enforcement Details:</span>
                </div>
                <div className="text-[11px] text-red-800 space-y-1">
                  <div>• Camera hardware device initialization: <strong>100% BLOCKED</strong></div>
                  <div>• Main website QR scanner interface: <strong>LOCKED</strong></div>
                  <div>• Policy Authority: <strong>Super Admin Governance Console</strong></div>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/super-admin');
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-dm font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2 transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Open Super Admin Control Panel</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white border border-red-300 hover:bg-red-100 text-red-800 rounded-xl text-xs font-dm font-bold cursor-pointer transition-all"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode Switcher Tabs */}
          {!scanResult && (
            <div className="grid grid-cols-3 gap-1.5 bg-white/80 p-1 rounded-2xl border border-gold/30 shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveTab('camera')}
                className={`py-2 px-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'camera'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-muted hover:text-charcoal'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Live Camera</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`py-2 px-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-muted hover:text-charcoal'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload QR</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('simulate')}
                className={`py-2 px-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'simulate'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-muted hover:text-charcoal'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Test Simulator</span>
              </button>
            </div>
          )}

          {/* 1. CAMERA VIEW */}
          {activeTab === 'camera' && !scanResult && (
            <div className="space-y-3">
              <div className="relative aspect-square max-h-[300px] w-full rounded-2xl overflow-hidden bg-charcoal border-2 border-gold/40 shadow-inner flex items-center justify-center">
                
                {/* Hidden canvas for jsQR analysis */}
                <canvas ref={canvasRef} className="hidden" />

                {/* Video Stream Element */}
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  muted
                />

                {/* Viewfinder Target HUD */}
                {isScanning && !cameraError && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                    <div className="relative w-48 h-48 sm:w-56 sm:h-56 border-2 border-forest-light/60 rounded-2xl">
                      {/* Corner Accents */}
                      <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-saffron rounded-tl-lg" />
                      <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-saffron rounded-tr-lg" />
                      <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-saffron rounded-bl-lg" />
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-saffron rounded-br-lg" />

                      {/* Animated Laser Scanning Line */}
                      <motion.div
                        animate={{ y: [0, 190, 0] }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                        className="w-full h-0.5 bg-gradient-to-r from-transparent via-saffron to-transparent shadow-[0_0_8px_#E06D14]"
                      />
                    </div>
                  </div>
                )}

                {/* On-demand camera activation prompt (no prompt until user clicks) */}
                {!isScanning && !cameraError && (
                  <div className="absolute inset-0 bg-charcoal/90 flex flex-col items-center justify-center p-5 text-center space-y-3 z-10">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-gold/40 flex items-center justify-center text-saffron">
                      <Camera className="w-6 h-6" />
                    </div>
                    <div className="space-y-1 max-w-xs">
                      <p className="font-yatra text-base text-white">Enable Camera to Scan</p>
                      <p className="text-[11px] font-dm text-white/75 leading-relaxed">
                        Camera permission is requested only when you tap below. You can also upload a QR photo or use Test Simulator without camera access.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Enable Camera</span>
                    </button>
                  </div>
                )}

                {/* Camera Error Message */}
                {cameraError && (
                  <div className="p-4 text-center text-white space-y-2 bg-charcoal/90 max-w-xs rounded-xl border border-red-400/40 z-20">
                    <AlertCircle className="w-7 h-7 text-red-400 mx-auto" />
                    <p className="text-xs font-dm leading-relaxed text-red-100">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('simulate')}
                      className="mt-2 px-3 py-1.5 rounded-lg bg-saffron text-white text-xs font-dm font-bold cursor-pointer"
                    >
                      Use Test Simulator Instead
                    </button>
                  </div>
                )}

                {/* Scanning Status Label */}
                {isScanning && (
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-charcoal/85 text-white text-[10px] font-dm backdrop-blur-xs flex items-center gap-1.5">
                    <Camera className="w-3 h-3 text-emerald-400" />
                    <span>Point camera steadily at QR Code</span>
                  </div>
                )}
              </div>

              {/* Camera Switcher Controls */}
              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => setCameraFacing(cameraFacing === 'environment' ? 'user' : 'environment')}
                  className="text-xs font-dm font-bold text-forest hover:text-forest-dark flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Lens ({cameraFacing === 'environment' ? 'Rear' : 'Front'})</span>
                </button>

                {isScanning ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="text-xs font-dm font-bold text-charcoal hover:text-forest-dark flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Pause Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="text-xs font-dm font-bold text-saffron hover:text-saffron-dark flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Start Camera</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2. UPLOAD IMAGE TAB */}
          {activeTab === 'upload' && !scanResult && (
            <div className="space-y-4">
              <label className="border-2 border-dashed border-gold/60 rounded-3xl p-8 bg-white hover:bg-parchment-light transition-all flex flex-col items-center justify-center text-center cursor-pointer space-y-3">
                <div className="p-3.5 rounded-2xl bg-saffron-light text-saffron-dark shadow-xs">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="font-dm font-bold text-xs text-charcoal block">
                    Choose QR Code Image or Screenshot
                  </span>
                  <span className="font-dm text-[11px] text-muted block">
                    Supports PNG, JPG, WEBP photos from device gallery
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {uploadError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2 text-xs font-dm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>
          )}

          {/* 3. SIMULATE / TEST SCANS */}
          {activeTab === 'simulate' && !scanResult && (
            <div className="space-y-3 bg-white p-4 rounded-2xl border border-gold/30">
              <div className="space-y-1">
                <span className="font-dm font-bold text-xs text-charcoal block">
                  Quick Table Scan Simulator (Instant Verification)
                </span>
                <span className="font-dm text-[11px] text-muted block">
                  Test customer redirection and table detection with one click:
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {['01', '02', '03', '04', '05', 'VIP 1'].map((tbl) => (
                  <button
                    key={tbl}
                    type="button"
                    onClick={() => handleSimulate(tbl, 'welcome')}
                    className="p-2.5 rounded-xl border border-gold/40 bg-parchment-light hover:bg-forest hover:text-white text-charcoal text-xs font-dm font-bold transition-all text-left flex items-center justify-between cursor-pointer group shadow-2xs"
                  >
                    <span>Table {tbl}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-gold/20 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleSimulate('01', 'menu')}
                  className="text-xs font-dm font-bold text-saffron hover:text-saffron-dark cursor-pointer flex items-center gap-1"
                >
                  <span>Direct Menu (Table 01)</span>
                  <ExternalLink className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSimulate('Patio 3', 'office-box')}
                  className="text-xs font-dm font-bold text-forest hover:text-forest-dark cursor-pointer flex items-center gap-1"
                >
                  <span>Office Box (Patio 3)</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
          </>
        )}

          {/* SUCCESS RESULT CARD & INSTANT REDIRECT */}
          {scanResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 bg-emerald-50/80 border-2 border-emerald-500/40 p-5 rounded-3xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-dm font-bold text-emerald-800 uppercase tracking-wider block">
                  ✦ QR Code Successfully Scanned & Verified
                </span>
                <h4 className="font-yatra text-xl text-emerald-950 font-bold">
                  {scanResult.table ? (
                    <>
                      Seated At: Table {scanResult.table}
                      {scanResult.floor && (
                        <span className="text-emerald-700 text-sm block font-dm font-semibold mt-0.5">
                          Section: {scanResult.floor}
                        </span>
                      )}
                    </>
                  ) : (
                    'Welcome Landing Portal'
                  )}
                </h4>
                <p className="font-dm text-xs text-emerald-900/80 max-w-xs mx-auto">
                  Your table session is active. Ready to explore live digital menu or order customized meals.
                </p>
              </div>

              <div className="p-3 bg-white/90 rounded-2xl border border-emerald-200 text-left space-y-1">
                <div className="flex items-center justify-between text-[11px] font-dm font-bold text-muted">
                  <span>Destination Target:</span>
                  <span className="text-emerald-700 font-mono">
                    {scanResult.route ? `/${scanResult.route}` : '/welcome'}
                  </span>
                </div>
                <p className="font-mono text-[10px] text-charcoal/70 break-all bg-emerald-50 p-1.5 rounded-lg border border-emerald-100">
                  {scanResult.targetUrl}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setScanResult(null);
                    if (activeTab === 'camera') startCamera();
                  }}
                  className="py-2.5 px-3 rounded-2xl bg-white border border-emerald-300 text-emerald-900 text-xs font-dm font-bold hover:bg-emerald-100 transition-all cursor-pointer shadow-xs"
                >
                  Scan Another QR
                </button>

                <button
                  type="button"
                  onClick={handleRedirect}
                  className="py-2.5 px-3 rounded-2xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <span>Proceed to Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Footer Note */}
          <div className="text-center text-[11px] font-dm text-muted">
            <span>Powered by {restaurantName || 'Sri Harivansh Kitchens'} Digital QR Platform</span>
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
