import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Printer, 
  X, 
  Copy, 
  Download, 
  ChefHat, 
  Receipt, 
  Check, 
  MapPin, 
  Phone, 
  Calendar, 
  Clock,
  FileText
} from 'lucide-react';
import { DispatchOrder, useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { 
  parseOrderItemsSummary, 
  calculateReceiptTaxes, 
  formatThermalReceiptText, 
  ReceiptData 
} from '../../utils/receiptGenerator';

interface OrderReceiptPrintModalProps {
  order: DispatchOrder | null;
  onClose: () => void;
  defaultMode?: 'receipt' | 'kitchen-kot';
}

export const OrderReceiptPrintModal: React.FC<OrderReceiptPrintModalProps> = ({
  order,
  onClose,
  defaultMode = 'receipt'
}) => {
  const { restaurantName, currencySymbol, whatsappNumber } = useMenu();
  const { success: toastSuccess } = useToast();

  const [mode, setMode] = useState<'receipt' | 'kitchen-kot'>(defaultMode);
  const [copied, setCopied] = useState<boolean>(false);

  // If no order selected, return null
  if (!order) return null;

  // Intelligently parse items
  const items = useMemo(() => {
    return parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount || 0);
  }, [order.itemsSummary, order.totalAmount]);

  // Tax calculations (5% composite GST standard for restaurant food in India)
  const taxes = useMemo(() => {
    const subtotal = items.reduce((acc, it) => acc + it.totalPrice, 0);
    return calculateReceiptTaxes(subtotal > 0 ? subtotal : order.totalAmount, 5, 0);
  }, [items, order.totalAmount]);

  // Structured receipt data
  const receiptData: ReceiptData = useMemo(() => {
    return {
      invoiceNumber: `INV-${order.id}`,
      orderId: order.id,
      orderType: order.orderType,
      tableOrAddress: order.address || (order.orderType === 'dine-in' ? 'Table Dining' : 'Takeaway Counter'),
      customerName: order.customerName || 'Valued Guest',
      customerPhone: order.phone || '',
      cashierName: 'Staff Station',
      createdAt: order.createdAt || new Date().toISOString(),
      paymentMethod: order.orderType === 'dine-in' ? 'Counter/UPI' : 'Online Prepaid',
      paymentStatus: order.status === 'delivered' ? 'Settled' : 'Paid',
      items,
      subtotal: taxes.netSubtotal,
      discountAmount: 0,
      cgstAmount: taxes.cgstAmount,
      sgstAmount: taxes.sgstAmount,
      gstPercentage: 5,
      roundOff: taxes.roundOff,
      grandTotal: taxes.grandTotal,
      branding: {
        name: restaurantName || 'Food Bite',
        tagline: 'Pure Satvik & Vedic Dining • No Onion No Garlic',
        address: 'Bhakti Marg, Raman Reti, Vrindavan, Mathura UP',
        phone: whatsappNumber || '+91 98765 43210',
        gstin: '09AAACH7409R1ZZ',
        fssai: '12724055000123'
      },
      customFooterNote: mode === 'kitchen-kot' 
        ? '*** KITCHEN ORDER TICKET - EXPEDITE SATTVA PREPARATION ***'
        : 'Thank you for dining with Food Bite! Visit again soon.'
    };
  }, [order, items, taxes, restaurantName, whatsappNumber, mode]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleCopyText = async () => {
    const rawText = formatThermalReceiptText(receiptData);
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      toastSuccess('Thermal text copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      toastSuccess('Receipt ready for print');
    }
  };

  const handleDownloadTxt = () => {
    const rawText = formatThermalReceiptText(receiptData);
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${mode === 'kitchen-kot' ? 'KOT' : 'Receipt'}_${order.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toastSuccess('Receipt text file downloaded!');
  };

  const formattedDate = new Date(order.createdAt).toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return (
    <AnimatePresence>
      <div 
        id="order-receipt-modal-backdrop" 
        className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto no-print"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-3xl border border-gold/40 max-w-2xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        >
          {/* Header Controls */}
          <div className="p-4 sm:p-6 bg-parchment-light border-b border-gold/30 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-2xl border ${
                mode === 'kitchen-kot' 
                  ? 'bg-amber-500/20 text-amber-700 border-amber-500/40' 
                  : 'bg-forest/15 text-forest-dark border-forest/30'
              }`}>
                {mode === 'kitchen-kot' ? <ChefHat className="w-6 h-6" /> : <Receipt className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-yatra text-forest-dark leading-tight">
                    {mode === 'kitchen-kot' ? 'Kitchen Order Ticket (KOT)' : 'Order Receipt & Invoice'}
                  </h3>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-saffron/15 text-saffron-dark font-bold border border-saffron/20">
                    #{order.id}
                  </span>
                </div>
                <p className="text-xs font-dm text-muted">
                  Printer-friendly layout configured with hidden CSS thermal print stylesheet
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white border border-gold/30 text-charcoal hover:bg-parchment transition-all cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher & Action Toolbar */}
          <div className="p-3 sm:px-6 bg-parchment/40 border-b border-gold/20 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            {/* Mode Switch Tabs */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-gold/30 shadow-2xs">
              <button
                type="button"
                onClick={() => setMode('receipt')}
                className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  mode === 'receipt'
                    ? 'bg-forest text-white shadow-2xs'
                    : 'text-charcoal hover:bg-parchment-light'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Customer Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('kitchen-kot')}
                className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  mode === 'kitchen-kot'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-charcoal hover:bg-parchment-light'
                }`}
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>Kitchen KOT Slip</span>
              </button>
            </div>

            {/* Print & Export Actions */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyText}
                className="px-3 py-1.5 rounded-xl border border-gold/40 bg-white hover:bg-parchment text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                title="Copy raw text for Bluetooth/USB thermal printer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy Text'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 rounded-xl border border-gold/40 bg-white hover:bg-parchment text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                title="Download receipt as .txt file"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-gold font-dm font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
                title="Trigger system print dialog"
              >
                <Printer className="w-4 h-4 text-gold" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>

          {/* Scrollable Receipt Preview Container */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-stone-100 flex flex-col items-center">
            
            {/* Paper Type Indicator Badge */}
            <div className="mb-3 text-[11px] font-dm text-stone-500 font-semibold uppercase tracking-wider flex items-center gap-1.5 no-print">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>80mm Thermal POS Paper Preview (Standard 576 dots / 72mm printable width)</span>
            </div>

            {/* The Actual Printable Receipt Paper Container (Target of @media print) */}
            <div 
              id="printable-order-receipt"
              className="printable-receipt-target thermal-preview-container bg-white border border-stone-300 rounded-sm p-4 shadow-sm w-[80mm] max-w-[80mm] font-mono text-xs text-black leading-relaxed"
            >
              {/* High-Contrast Thermal Monochrome Brand Logo */}
              <div className="text-center pb-2">
                <svg 
                  className="thermal-logo w-12 h-12 mx-auto mb-1 text-black" 
                  viewBox="0 0 100 100" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect x="5" y="5" width="90" height="90" rx="16" stroke="black" strokeWidth="6" />
                  <path d="M22 36 L22 24 L34 24" stroke="black" strokeWidth="6" strokeLinecap="round" />
                  <path d="M78 36 L78 24 L66 24" stroke="black" strokeWidth="6" strokeLinecap="round" />
                  <path d="M22 64 L22 76 L34 76" stroke="black" strokeWidth="6" strokeLinecap="round" />
                  <path d="M78 64 L78 76 L66 76" stroke="black" strokeWidth="6" strokeLinecap="round" />
                  <path d="M30 52 C30 38, 70 38, 70 52 Z" fill="black" />
                  <circle cx="50" cy="38" r="4" fill="black" />
                  <rect x="26" y="54" width="48" height="4" rx="2" fill="black" />
                </svg>

                <h2 className="text-sm font-bold uppercase tracking-wider font-sans leading-tight">
                  {restaurantName || 'Food Bite'}
                </h2>
                <p className="text-[9px] text-stone-700 font-sans font-medium">
                  {mode === 'kitchen-kot' ? 'KITCHEN EXPEDITE TICKET' : 'Pure Sattvic Dining • Zero Onion No Garlic'}
                </p>
                {mode === 'receipt' && (
                  <p className="text-[8.5px] text-stone-600">
                    GSTIN: 09AAACH7409R1ZZ • FSSAI: 12724055000123
                  </p>
                )}

                {/* Slip Type Thermal Inverted Badge */}
                <div className="pt-1.5">
                  <span className="thermal-badge">
                    {mode === 'kitchen-kot' ? '⚡ KITCHEN ORDER TICKET (KOT) ⚡' : '★ TAX INVOICE / GUEST BILL ★'}
                  </span>
                </div>
              </div>

              <div className="thermal-divider-double" />

              {/* Order Metadata / Table Callout */}
              {mode === 'kitchen-kot' ? (
                /* High-visibility Kitchen Table Banner */
                <div className="text-center my-2 space-y-1">
                  <div className="thermal-table-callout">
                    TABLE #{order.address?.replace(/[^0-9]/g, '') || (order.orderType === 'dine-in' ? '04' : 'TAKEAWAY')}
                    <span className="block text-[9pt] font-bold text-stone-700 uppercase">
                      [{order.orderType.toUpperCase()}]
                    </span>
                  </div>
                  <div className="flex justify-between text-[9pt] font-bold px-1">
                    <span>KOT #{order.id.slice(-6)}</span>
                    <span>TIME: {formattedDate}</span>
                  </div>
                  <div className="text-left text-[8.5pt] font-semibold text-stone-800 bg-stone-100 p-1 border border-stone-300">
                    STATION: LINE 1 (HOT VEG & THALI PASS)
                  </div>
                </div>
              ) : (
                /* Customer Invoice Metadata */
                <div className="py-1 space-y-1 text-[9.5pt]">
                  <div className="flex justify-between font-bold">
                    <span>INVOICE #{order.id}</span>
                    <span className="uppercase">[{order.orderType}]</span>
                  </div>
                  <div className="flex justify-between text-stone-800 text-[8.5pt]">
                    <span>Date: {formattedDate}</span>
                    <span>Table: {order.address || 'Dining'}</span>
                  </div>
                  <div className="flex justify-between text-stone-800 text-[8.5pt]">
                    <span>Guest: <strong>{order.customerName}</strong></span>
                    {order.phone && <span>Ph: {order.phone}</span>}
                  </div>
                </div>
              )}

              <div className="thermal-divider-dashed" />

              {/* Items Breakdown Table */}
              <div className="py-1">
                <div className="flex justify-between font-bold text-[8.5pt] uppercase border-b border-black pb-1 mb-1.5">
                  <span className="w-8">{mode === 'kitchen-kot' ? 'CHECK' : 'QTY'}</span>
                  <span className="flex-1">ITEM DESCRIPTION</span>
                  {mode === 'receipt' && <span className="w-16 text-right">AMOUNT</span>}
                </div>

                <div className="space-y-2">
                  {items.map((it, idx) => (
                    <div key={it.id || idx} className="space-y-0.5">
                      <div className="thermal-item-row">
                        <span className="thermal-item-qty font-bold">
                          {mode === 'kitchen-kot' ? `[ ] ${it.quantity}x` : `${it.quantity}x`}
                        </span>
                        <span className="thermal-item-name">
                          {it.name}
                        </span>
                        {mode === 'receipt' && (
                          <span className="thermal-item-price font-bold">
                            {currencySymbol || '₹'}{it.totalPrice}
                          </span>
                        )}
                      </div>
                      {it.notes && (
                        <div className="thermal-notes-box">
                          ⚠️ NOTE: {it.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {order.notes && order.notes.trim() && (
                  <div className="thermal-notes-box mt-2">
                    ORDER NOTES: {order.notes}
                  </div>
                )}
              </div>

              <div className="thermal-divider-dashed" />

              {/* Financial Breakdown (Detailed for Receipt, Speed Summary for KOT) */}
              {mode === 'receipt' ? (
                <div className="py-1 space-y-1 text-[9pt]">
                  <div className="flex justify-between text-stone-800">
                    <span>Subtotal:</span>
                    <span>{currencySymbol || '₹'}{taxes.netSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-stone-700 text-[8.5pt]">
                    <span>CGST (2.5%):</span>
                    <span>{currencySymbol || '₹'}{taxes.cgstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-stone-700 text-[8.5pt]">
                    <span>SGST (2.5%):</span>
                    <span>{currencySymbol || '₹'}{taxes.sgstAmount.toFixed(2)}</span>
                  </div>
                  {taxes.roundOff !== 0 && (
                    <div className="flex justify-between text-stone-700 text-[8.5pt]">
                      <span>Round Off:</span>
                      <span>{taxes.roundOff > 0 ? '+' : ''}{taxes.roundOff.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="thermal-divider-solid" />
                  <div className="flex justify-between font-bold text-[12pt] text-black">
                    <span>NET PAYABLE:</span>
                    <span>{currencySymbol || '₹'}{order.totalAmount || taxes.grandTotal}</span>
                  </div>
                  <div className="text-[8.5pt] text-stone-800 pt-0.5 font-semibold">
                    Payment Mode: [PREPAID UPI / COUNTER CASH]
                  </div>
                </div>
              ) : (
                <div className="py-1 text-center font-bold text-[10pt]">
                  TOTAL PREP COUNT: {items.reduce((acc, it) => acc + it.quantity, 0)} ITEMS
                </div>
              )}

              <div className="thermal-divider-dashed" />

              {/* Simulated Thermal Barcode for POS Scanners */}
              <div className="text-center py-1">
                <div className="font-mono text-[9pt] tracking-[4px] font-bold text-black select-none">
                  ||| | ||||| || |||| ||||| |||
                </div>
                <div className="text-[7.5pt] text-stone-700 tracking-widest font-mono">
                  *{order.id.toUpperCase()}*
                </div>
              </div>

              {/* Thermal Receipt Footer Note */}
              <div className="pt-2 text-center text-[8.5pt] text-stone-800 space-y-0.5">
                {mode === 'kitchen-kot' ? (
                  <p className="font-bold text-black uppercase tracking-wider">
                    *** VERIFY TEMPLE SATTVIC PRANA BEFORE DISPATCH ***
                  </p>
                ) : (
                  <>
                    <p className="font-bold text-black">Thank you for dining with Food Bite!</p>
                    <p className="italic text-[8pt]">100% Satvik • A2 Cow Ghee • Pure Soul</p>
                  </>
                )}
              </div>

              {/* Thermal Cutter Feed Margin (Ensures paper cutter never clips text) */}
              <div className="thermal-tear-feed h-4" />
            </div>
          </div>

          {/* Modal Footer Controls */}
          <div className="p-4 bg-white border-t border-gold/30 flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs font-dm text-muted">
              Pressing <kbd className="bg-stone-200 px-1.5 py-0.5 rounded text-[10px] font-mono">Print Receipt</kbd> triggers clean thermal slip printing directly to 80mm roll or standard printer.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-gold/40 text-charcoal hover:bg-parchment text-xs font-dm font-bold transition-all cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-5 py-2 rounded-xl bg-forest hover:bg-forest-dark text-gold font-dm font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
              >
                <Printer className="w-4 h-4 text-gold" />
                <span>Print Now</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
