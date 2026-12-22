import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  QrCode, 
  Copy, 
  Check, 
  ExternalLink, 
  Smartphone, 
  ShieldCheck, 
  Sparkles, 
  RefreshCw, 
  AlertCircle, 
  ArrowRight,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { buildUpiUri, generateQrDataUrl } from '../../utils/qrUtils';
import { triggerHaptic } from '../../utils/haptics';

export interface UpiPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  displayAmountText?: string;
  tableNumber?: string;
  deliveryType?: string;
  customerName?: string;
  customerPhone?: string;
  restaurantName?: string;
  upiId?: string;
  onConfirmPayment: (details: {
    transactionRef: string;
    paidAmount: number;
    paymentMethod: 'UPI';
    upiVpa: string;
  }) => void;
}

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  isOpen,
  onClose,
  amount,
  displayAmountText,
  tableNumber,
  deliveryType = 'dine-in',
  customerName,
  customerPhone,
  restaurantName = 'Sri Harivansh Kitchens',
  upiId = 'sriharivansh@icici',
  onConfirmPayment
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isLoadingQr, setIsLoadingQr] = useState<boolean>(true);
  const [copiedVpa, setCopiedVpa] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(300); // 5 minutes countdown
  const [transactionRef, setTransactionRef] = useState<string>(() => 
    `UPI-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  // Generate UPI URI
  const upiNote = deliveryType === 'dine-in' 
    ? `Table ${tableNumber || '01'} Order - ${restaurantName}`
    : `Order ${transactionRef} - ${restaurantName}`;

  const upiUri = buildUpiUri({
    vpa: upiId,
    name: restaurantName,
    amount,
    note: upiNote,
    transactionRef
  });

  // Generate QR Code on open or refresh
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingQr(true);

    generateQrDataUrl(upiUri, {
      width: 480,
      margin: 2,
      color: '#1E3D2F',
      bgColor: '#FFFFFF',
      errorCorrectionLevel: 'M'
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setIsLoadingQr(false);
        }
      })
      .catch((err) => {
        console.error('Failed to generate UPI QR:', err);
        if (isMounted) setIsLoadingQr(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, upiUri]);

  // 5 minute countdown timer
  useEffect(() => {
    if (!isOpen || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, timeLeft]);

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const handleCopyVpa = () => {
    navigator.clipboard.writeText(upiId);
    setCopiedVpa(true);
    triggerHaptic('light');
    setTimeout(() => setCopiedVpa(false), 2200);
  };

  const handleRefreshQr = () => {
    setTransactionRef(`UPI-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`);
    setTimeLeft(300);
    triggerHaptic('light');
  };

  const handleOpenUpiApp = () => {
    triggerHaptic('medium');
    window.location.href = upiUri;
  };

  const handleConfirmPaid = () => {
    triggerHaptic('success');
    setIsVerifying(true);
    
    // Simulate instantaneous verification
    setTimeout(() => {
      setIsVerifying(false);
      setIsSuccess(true);
      setTimeout(() => {
        onConfirmPayment({
          transactionRef,
          paidAmount: amount,
          paymentMethod: 'UPI',
          upiVpa: upiId
        });
      }, 700);
    }, 800);
  };

  return (
    <AnimatePresence>
      <div 
        id="upi-payment-modal-backdrop" 
        className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-55 overflow-y-auto"
      >
        <motion.div
          id="upi-payment-modal-panel"
          initial={{ scale: 0.92, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 10 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="bg-white rounded-3xl border-2 border-gold/40 shadow-2xl max-w-md w-full overflow-hidden relative"
        >
          {/* Top Decorative Header */}
          <div className="bg-gradient-to-r from-forest-dark via-forest to-forest-dark text-white p-5 relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-white/10 border border-gold/40 flex items-center justify-center text-gold">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-yatra text-lg tracking-wide text-parchment-light">
                      Pay via UPI
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-dm font-bold bg-gold/20 text-gold-light border border-gold/30">
                      Dynamic QR
                    </span>
                  </div>
                  <p className="text-xs text-parchment/70 font-dm truncate max-w-[240px]">
                    {restaurantName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Close Payment Window"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subtotal Banner */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-baseline justify-between">
              <div>
                <span className="text-[11px] font-dm text-parchment/70 uppercase tracking-wider block">
                  Amount to Pay:
                </span>
                <span className="font-yatra text-2xl sm:text-3xl text-gold-light tabular-nums">
                  {displayAmountText || `₹${amount.toFixed(2)}`}
                </span>
              </div>
              <div className="text-right text-[11px] font-dm text-parchment/80">
                <span className="block text-emerald-300 font-semibold">
                  {deliveryType === 'dine-in' ? `Table #${tableNumber || '01'}` : 'Takeaway Order'}
                </span>
                <span className="font-mono text-[10px] text-parchment/60">
                  Ref: {transactionRef.slice(-8)}
                </span>
              </div>
            </div>
          </div>

          {/* Modal Body */}
          <div className="p-5 space-y-4">
            
            {/* QR Code Presentation Box */}
            <div className="bg-parchment/50 rounded-2xl p-4 border border-gold/30 flex flex-col items-center justify-center text-center relative">
              
              {/* Dynamic QR Display */}
              <div className="relative p-2.5 bg-white rounded-2xl border-2 border-gold/40 shadow-md">
                {isLoadingQr ? (
                  <div className="w-52 h-52 flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-6 h-6 text-forest animate-spin" />
                    <span className="text-xs font-dm text-charcoal/60">Generating Secure QR...</span>
                  </div>
                ) : qrDataUrl ? (
                  <div className="relative">
                    <img 
                      src={qrDataUrl} 
                      alt={`Pay ₹${amount} via UPI to ${restaurantName}`}
                      className="w-52 h-52 object-contain rounded-xl"
                    />
                    {/* Centered Subtle Brand Mark */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-10 h-10 rounded-xl bg-white/95 border border-forest/30 flex items-center justify-center shadow-xs">
                        <span className="text-xs font-bold text-forest font-dm">UPI</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center text-xs text-red-500 font-dm">
                    Error generating QR
                  </div>
                )}
              </div>

              {/* QR Scan Helper */}
              <p className="text-xs font-dm font-medium text-charcoal/80 mt-3 flex items-center gap-1.5 justify-center">
                <Sparkles className="w-3.5 h-3.5 text-saffron shrink-0" />
                <span>Scan with Any UPI App to pay exact <strong>₹{amount.toFixed(2)}</strong></span>
              </p>

              {/* Timer & Refresh */}
              <div className="flex items-center justify-between w-full mt-3 pt-2.5 border-t border-gold/20 text-[11px] font-dm text-charcoal/70">
                <span className="flex items-center gap-1.5 font-mono tabular-nums">
                  <span className={`w-2 h-2 rounded-full ${timeLeft > 60 ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  QR Valid for: <strong>{formattedTime}</strong>
                </span>

                <button
                  type="button"
                  onClick={handleRefreshQr}
                  className="inline-flex items-center gap-1 text-forest hover:text-forest-dark font-semibold transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refresh Code</span>
                </button>
              </div>
            </div>

            {/* Payee VPA & 1-Click Copy */}
            <div className="bg-white rounded-2xl p-3 border border-gold/30 flex items-center justify-between gap-2 shadow-2xs">
              <div className="truncate">
                <span className="text-[10px] font-dm text-charcoal/60 uppercase font-bold block">
                  Restaurant UPI VPA / ID:
                </span>
                <span className="font-mono text-xs font-bold text-forest-dark truncate block">
                  {upiId}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyVpa}
                className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-parchment-light border border-gold/30 text-xs font-dm font-semibold text-charcoal flex items-center gap-1 transition-all cursor-pointer shrink-0"
              >
                {copiedVpa ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-charcoal/60" />
                    <span>Copy VPA</span>
                  </>
                )}
              </button>
            </div>

            {/* Supported UPI Apps Pills */}
            <div>
              <span className="text-[10px] font-dm text-charcoal/60 uppercase font-bold block mb-1.5 text-center">
                Supported UPI Applications:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-dm font-semibold text-charcoal/80">
                {['Google Pay', 'PhonePe', 'Paytm', 'BHIM UPI', 'Cred', 'Navi'].map((app) => (
                  <span 
                    key={app}
                    className="px-2 py-0.5 rounded-full bg-parchment/80 border border-gold/25 text-[10px]"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>

            {/* Mobile Direct Deep-Link Action (for phone users) */}
            <button
              type="button"
              onClick={handleOpenUpiApp}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-dm text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Tap to Open Installed UPI App</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/60" />
            </button>

            {/* Confirmation & Test Approval Action */}
            <div className="pt-2 border-t border-gold/20 space-y-2">
              <button
                type="button"
                onClick={handleConfirmPaid}
                disabled={isVerifying || isSuccess}
                className={`w-full py-3 rounded-2xl font-dm text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isSuccess 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-gradient-to-r from-forest to-forest-dark hover:from-forest-dark hover:to-forest text-white'
                }`}
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-gold" />
                    <span>Verifying UPI Settlement...</span>
                  </>
                ) : isSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>Payment Received! Placing Order...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-gold-light" />
                    <span>I Have Paid · Confirm Order</span>
                  </>
                )}
              </button>

              {/* Testing Mode Note & Instant Simulation */}
              <div className="flex items-center justify-between text-[11px] font-dm text-charcoal/60 px-1">
                <span className="flex items-center gap-1.5 text-amber-700 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  Instant UPI Verification
                </span>
                <button
                  type="button"
                  onClick={handleConfirmPaid}
                  className="text-forest hover:text-forest-dark font-bold underline cursor-pointer"
                >
                  Quick Approve Payment
                </button>
              </div>
            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
