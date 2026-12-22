import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import { 
  QrCode, 
  Camera, 
  X, 
  Flashlight, 
  RotateCcw, 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ArrowRight,
  Utensils,
  Layers,
  HelpCircle
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useCart } from '../context/CartContext';
import { parseQrScannedPayload, buildQrTargetUrl } from '../utils/qrUtils';
import { soundEffects } from '../utils/soundEffects';
import { triggerHaptic } from '../utils/haptics';

export const FloatingQrScanner: React.FC = () => {
  const navigate = useNavigate();
  const { 
    activeTenant, 
    tenants, 
    switchTenant, 
    setActiveTableNumber, 
    activeTableNumber 
  } = useMenu();
  const { setTableNumber } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'test-presets'>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorchCapability, setHasTorchCapability] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    tenant?: string;
    table?: string;
    targetUrl: string;
    rawPayload: string;
    restaurantName?: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Stop camera stream safely
  const stopCamera = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    setIsScanning(false);
    setIsTorchOn(false);
    setHasTorchCapability(false);
  }, []);

  // Frame scanning engine using jsQR
  const scanVideoFrame = useCallback(() => {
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
        handleDetectedPayload(code.data);
        return; // stop scanning once detected
      }
    }

    animFrameRef.current = requestAnimationFrame(scanVideoFrame);
  }, []);

  // Start Camera
  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;

      // Check for torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities: any = typeof videoTrack.getCapabilities === 'function' ? videoTrack.getCapabilities() : {};
        if (capabilities.torch) {
          setHasTorchCapability(true);
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsScanning(true);
        animFrameRef.current = requestAnimationFrame(scanVideoFrame);
      }
    } catch (err: any) {
      console.warn('[QRScanner] Camera error:', err);
      let errorMsg = 'Could not access device camera. Please check camera permissions in browser settings or use image upload.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg = 'Camera permission was denied. Please allow camera access in your browser or use the image upload option.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMsg = 'No camera hardware found on this device.';
      }
      setCameraError(errorMsg);
      setIsScanning(false);
    }
  }, [facingMode, scanVideoFrame, stopCamera]);

  // Torch toggle
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track) {
      try {
        const nextState = !isTorchOn;
        await (track as any).applyConstraints({
          advanced: [{ torch: nextState }]
        });
        setIsTorchOn(nextState);
      } catch (e) {
        console.warn('Torch toggle failed:', e);
      }
    }
  };

  // Flip Camera (only restarts stream automatically if camera is already active)
  const toggleCameraFacing = () => {
    setFacingMode(prev => {
      const next = prev === 'environment' ? 'user' : 'environment';
      return next;
    });
  };

  // Successful payload detection & redirection
  const handleDetectedPayload = (payload: string) => {
    stopCamera();
    soundEffects.playQrScanBeep();
    triggerHaptic('success');

    const parsed = parseQrScannedPayload(payload);
    
    // Resolve tenant
    let targetTenantId = parsed.tenant || activeTenant?.slug || activeTenant?.id || 'sri-harivansh';
    const foundTenant = tenants.find(t => t.id === targetTenantId || t.slug === targetTenantId);
    if (foundTenant) {
      targetTenantId = foundTenant.slug || foundTenant.id;
    }

    const table = parsed.table || '01';

    setScanResult({
      tenant: targetTenantId,
      table: table,
      targetUrl: parsed.targetUrl || payload,
      rawPayload: payload,
      restaurantName: foundTenant?.name || activeTenant?.name || 'Restaurant Partner'
    });

    // Apply dining context
    if (targetTenantId) {
      switchTenant(targetTenantId);
    }
    if (table) {
      setActiveTableNumber(table);
      setTableNumber(table);
      try {
        sessionStorage.setItem('active_dining_table', table);
        sessionStorage.setItem('active_dining_tenant', targetTenantId);
      } catch {
        // ignore
      }
    }

    // Auto redirect to /menu after 1.2s of visual confirmation
    setTimeout(() => {
      setIsOpen(false);
      const navParams = new URLSearchParams();
      if (targetTenantId) navParams.set('tenant', targetTenantId);
      if (table) navParams.set('table', table);
      if (parsed.floor) navParams.set('floor', parsed.floor);
      navParams.set('source', 'qr_camera_scan');
      navigate(`/menu?${navParams.toString()}`);
    }, 1200);
  };

  // Handle uploaded image file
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
            handleDetectedPayload(code.data);
          } else {
            setCameraError('No valid QR code could be found in this image. Please try another photo.');
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Lifecycle
  useEffect(() => {
    const handleOpenScanner = () => {
      setIsOpen(true);
      setScanResult(null);
      setCameraError(null);
      setActiveTab('camera');
    };
    window.addEventListener('open-qr-scanner', handleOpenScanner);
    return () => {
      window.removeEventListener('open-qr-scanner', handleOpenScanner);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || activeTab !== 'camera') {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab, stopCamera]);

  return (
    <>
      {/* 2. Interactive Camera Scanner Modal (Opened via event or navigation) */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-55 flex items-center justify-center p-4">
            {/* Backdrop click */}
            <div className="absolute inset-0" onClick={() => setIsOpen(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-md w-full overflow-hidden z-10 flex flex-col max-h-[92vh]"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-forest via-forest-dark to-charcoal p-4 text-white flex items-center justify-between border-b border-gold/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-white/10 flex items-center justify-center border border-gold/30 text-gold-light">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-yatra text-base tracking-wide">Table QR Scanner</h3>
                    <p className="text-[11px] font-dm text-parchment-light/80">
                      Scan any dining table QR standee
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Tabs (Camera / Photo Upload / Test Presets) */}
              <div className="flex border-b border-gold/20 bg-parchment-light text-xs font-dm font-semibold">
                <button
                  onClick={() => setActiveTab('camera')}
                  className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'camera'
                      ? 'border-b-2 border-forest text-forest font-bold bg-white'
                      : 'text-charcoal/70 hover:bg-gold/10'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Live Camera</span>
                </button>
                <button
                  onClick={() => setActiveTab('upload')}
                  className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'upload'
                      ? 'border-b-2 border-forest text-forest font-bold bg-white'
                      : 'text-charcoal/70 hover:bg-gold/10'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                </button>
                <button
                  onClick={() => setActiveTab('test-presets')}
                  className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'test-presets'
                      ? 'border-b-2 border-forest text-forest font-bold bg-white'
                      : 'text-charcoal/70 hover:bg-gold/10'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Test</span>
                </button>
              </div>

              {/* Body */}
              <div className="p-5 flex-grow overflow-y-auto space-y-4">
                
                {/* A. Live Camera Tab */}
                {activeTab === 'camera' && (
                  <div className="space-y-4">
                    <div className="relative aspect-square max-h-[300px] w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center shadow-inner border-2 border-gold/40">
                      
                      {/* Video element */}
                      <video
                        ref={videoRef}
                        className="w-full h-full object-cover"
                        playsInline
                        muted
                      />

                      {/* Hidden canvas for jsQR analysis */}
                      <canvas ref={canvasRef} className="hidden" />

                      {/* High-Tech Framing Brackets Overlay */}
                      <div className="absolute inset-8 pointer-events-none border-2 border-dashed border-gold/70 rounded-2xl flex flex-col justify-between p-2">
                        <div className="flex justify-between">
                          <span className="w-5 h-5 border-t-4 border-l-4 border-gold rounded-tl-lg" />
                          <span className="w-5 h-5 border-t-4 border-r-4 border-gold rounded-tr-lg" />
                        </div>
                        
                        {/* Animated Laser Scan Line */}
                        {isScanning && !scanResult && (
                          <motion.div
                            animate={{ y: [0, 160, 0] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                            className="w-full h-0.5 bg-gradient-to-r from-transparent via-gold-light to-transparent shadow-[0_0_8px_#D4AF37]"
                          />
                        )}

                        <div className="flex justify-between">
                          <span className="w-5 h-5 border-b-4 border-l-4 border-gold rounded-bl-lg" />
                          <span className="w-5 h-5 border-b-4 border-r-4 border-gold rounded-br-lg" />
                        </div>
                      </div>

                      {/* Standby overlay requiring explicit user opt-in before requesting camera */}
                      {!isScanning && !scanResult && !cameraError && (
                        <div className="absolute inset-0 bg-charcoal/85 flex flex-col items-center justify-center text-center p-5 space-y-3 z-10">
                          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-gold/40 flex items-center justify-center text-gold-light">
                            <Camera className="w-6 h-6" />
                          </div>
                          <div className="space-y-1 max-w-xs">
                            <h4 className="font-yatra text-base text-white">Camera Ready on Demand</h4>
                            <p className="text-[11px] font-dm text-white/75 leading-relaxed">
                              We only request browser camera permission when you start scanning a table QR code.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={startCamera}
                            className="px-4 py-2 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Enable Camera</span>
                          </button>
                        </div>
                      )}

                      {/* Detected feedback banner */}
                      {scanResult && (
                        <div className="absolute inset-0 bg-forest/90 backdrop-blur-xs flex flex-col items-center justify-center text-white p-4 text-center space-y-2 z-20">
                          <CheckCircle2 className="w-12 h-12 text-gold animate-bounce" />
                          <h4 className="font-yatra text-lg">QR Code Verified!</h4>
                          <p className="text-xs font-dm">
                            {scanResult.restaurantName} · Table #{scanResult.table}
                          </p>
                          <span className="text-[11px] font-mono text-gold-light bg-black/30 px-3 py-1 rounded-full">
                            Redirecting to digital menu...
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Camera Controls Bar */}
                    <div className="flex items-center justify-center gap-3 flex-wrap">
                      {!isScanning ? (
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-3.5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Start Camera Scan</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="px-3 py-2 bg-parchment-light border border-gold/30 hover:bg-gold/10 text-charcoal rounded-xl text-xs font-dm font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Pause Camera</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={toggleCameraFacing}
                        className="px-3 py-2 bg-parchment-light border border-gold/30 hover:bg-gold/10 text-charcoal rounded-xl text-xs font-dm font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Lens ({facingMode === 'environment' ? 'Back' : 'Front'})</span>
                      </button>

                      {hasTorchCapability && (
                        <button
                          type="button"
                          onClick={toggleTorch}
                          className={`px-3 py-2 border rounded-xl text-xs font-dm font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isTorchOn 
                              ? 'bg-gold text-forest-dark border-gold font-bold' 
                              : 'bg-parchment-light border-gold/30 text-charcoal'
                          }`}
                        >
                          <Flashlight className="w-3.5 h-3.5" />
                          <span>Flashlight {isTorchOn ? 'ON' : 'OFF'}</span>
                        </button>
                      )}
                    </div>

                    <p className="text-center text-xs font-dm text-muted">
                      Align the table QR standee within the frame, or upload a screenshot anytime.
                    </p>
                  </div>
                )}

                {/* B. Upload Image Tab */}
                {activeTab === 'upload' && (
                  <div className="space-y-4 text-center py-4">
                    <label className="border-2 border-dashed border-gold/50 rounded-3xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-gold/5 transition-all group">
                      <div className="w-14 h-14 rounded-2xl bg-saffron-light flex items-center justify-center text-saffron-dark group-hover:scale-110 transition-transform mb-3">
                        <Upload className="w-6 h-6" />
                      </div>
                      <span className="font-dm font-bold text-sm text-charcoal">
                        Choose QR Code Image or Screenshot
                      </span>
                      <span className="text-xs font-dm text-muted mt-1">
                        Supports PNG, JPG, WEBP photos from device
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {/* C. Quick Test / Preset Simulator Tab */}
                {activeTab === 'test-presets' && (
                  <div className="space-y-3">
                    <p className="text-xs font-dm text-muted">
                      Simulate scanning any restaurant table QR code directly:
                    </p>
                    <div className="space-y-2">
                      {tenants.map(tenant => (
                        <div key={tenant.id} className="p-3 rounded-2xl bg-parchment-light border border-gold/30 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-yatra text-sm text-charcoal">{tenant.name}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-forest/10 text-forest font-bold">
                              {tenant.slug}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {['01', '04', '08', '12', '15'].map(tableNum => (
                              <button
                                key={tableNum}
                                onClick={() => {
                                  handleDetectedPayload(`/menu?tenant=${tenant.id}&table=${tableNum}`);
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-forest hover:text-white border border-gold/30 rounded-lg text-xs font-dm font-semibold transition-all cursor-pointer"
                              >
                                Table {tableNum}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Error Notice */}
                {cameraError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-dm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p>{cameraError}</p>
                      <button
                        onClick={() => {
                          setCameraError(null);
                          startCamera();
                        }}
                        className="mt-1 text-xs font-bold text-rose-700 underline cursor-pointer"
                      >
                        Retry Camera
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-3 bg-parchment-dark/70 border-t border-gold/20 flex items-center justify-between text-[11px] font-dm text-muted">
                <div className="flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-forest" />
                  <span>Current: Table #{activeTableNumber || 'None'}</span>
                </div>
                <span>Auto-parses tenant & table</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
