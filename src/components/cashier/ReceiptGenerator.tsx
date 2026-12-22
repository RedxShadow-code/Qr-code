import React, { useState, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Printer, 
  Receipt, 
  Copy, 
  Check, 
  Download, 
  Store, 
  RefreshCw, 
  Plus, 
  Trash2, 
  Sliders, 
  Share2, 
  CheckCircle2, 
  CreditCard,
  FileText,
  Building,
  Phone,
  Calendar,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { 
  ReceiptData, 
  ReceiptItem, 
  parseOrderItemsSummary, 
  calculateReceiptTaxes, 
  formatThermalReceiptText,
  triggerReceiptPrint
} from '../../utils/receiptGenerator';

interface ReceiptGeneratorProps {
  initialOrder?: DispatchOrder | null;
  onClose?: () => void;
}

export const ReceiptGenerator: React.FC<ReceiptGeneratorProps> = ({ initialOrder, onClose }) => {
  const { activeTenant, dispatchOrders, currencySymbol, restaurantName } = useMenu();
  const { success: toastSuccess, info: toastInfo } = useToast();

  const printRef = useRef<HTMLDivElement>(null);

  // Available orders to pick from
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrder?.id || (dispatchOrders.length > 0 ? dispatchOrders[0].id : 'manual')
  );

  // Active Order Data
  const currentOrder = useMemo(() => {
    if (initialOrder && initialOrder.id === selectedOrderId) return initialOrder;
    return dispatchOrders.find(o => o.id === selectedOrderId) || null;
  }, [initialOrder, selectedOrderId, dispatchOrders]);

  // View style
  const [viewMode, setViewMode] = useState<'thermal' | 'detailed'>('thermal');

  // Restaurant Branding Config (defaults from active tenant or brand)
  const [branding, setBranding] = useState({
    name: activeTenant?.name || restaurantName || 'Sri Harivansh Kitchens',
    tagline: activeTenant?.tagline || 'Pure Satvik Heritage & Vedic Feasts',
    address: 'Shop 12-14, Heritage Plaza, Mathura Road, Vrindavan',
    phone: '+91 98765 43210',
    email: 'billing@sriharivansh.com',
    gstin: '07AAAAA0000A1Z5',
    fssai: '10019011000543',
    upiId: 'harivansh.dine@upi'
  });

  // Invoice & Payment Details
  const [invoiceNumber, setInvoiceNumber] = useState<string>(() => 
    `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Card' | 'Online'>('UPI');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Settled' | 'Pending'>('Paid');
  const [cashierName, setCashierName] = useState<string>('Front Desk Cashier');
  const [applyGst, setApplyGst] = useState<boolean>(true);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Line items state
  const [items, setItems] = useState<ReceiptItem[]>(() => {
    if (currentOrder) {
      return parseOrderItemsSummary(currentOrder.itemsSummary, currentOrder.totalAmount);
    }
    return [
      { id: '1', name: 'Shahi Thali Deluxe', quantity: 2, unitPrice: 380, totalPrice: 760 },
      { id: '2', name: 'Kesari Rasmalai', quantity: 2, unitPrice: 120, totalPrice: 240 },
      { id: '3', name: 'Tandoori Roti (Butter)', quantity: 4, unitPrice: 35, totalPrice: 140 }
    ];
  });

  // When selected order changes, auto-populate line items
  const handleOrderSelect = (orderId: string) => {
    setSelectedOrderId(orderId);
    if (orderId === 'manual') {
      setItems([
        { id: '1', name: 'Dine-In Feast Platter', quantity: 1, unitPrice: 450, totalPrice: 450 }
      ]);
      return;
    }
    const order = dispatchOrders.find(o => o.id === orderId);
    if (order) {
      setInvoiceNumber(`INV-${order.id.slice(-6).toUpperCase()}`);
      setItems(parseOrderItemsSummary(order.itemsSummary, order.totalAmount));
      if (order.orderType === 'dine-in') setPaymentMethod('Cash');
      else setPaymentMethod('UPI');
    }
  };

  // Financial Calculations
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.totalPrice || item.quantity * item.unitPrice), 0);
  }, [items]);

  const taxDetails = useMemo(() => {
    const gstRate = applyGst ? 5 : 0;
    return calculateReceiptTaxes(subtotal, gstRate, discountAmount);
  }, [subtotal, applyGst, discountAmount]);

  // Construct full ReceiptData
  const receiptData: ReceiptData = useMemo(() => {
    return {
      invoiceNumber,
      orderId: currentOrder?.id || `ORD-${Date.now().toString().slice(-6)}`,
      orderType: currentOrder?.orderType || 'dine-in',
      tableOrAddress: currentOrder?.address || (currentOrder?.orderType === 'dine-in' ? 'Table 04' : 'Walk-in Counter'),
      customerName: currentOrder?.customerName || 'Walk-In Guest',
      customerPhone: currentOrder?.phone || '+91 99999 00000',
      cashierName,
      createdAt: currentOrder?.createdAt || new Date().toISOString(),
      paymentMethod,
      paymentStatus,
      items,
      subtotal,
      discountAmount,
      cgstAmount: taxDetails.cgstAmount,
      sgstAmount: taxDetails.sgstAmount,
      gstPercentage: applyGst ? 5 : 0,
      roundOff: taxDetails.roundOff,
      grandTotal: taxDetails.grandTotal,
      branding,
      customFooterNote: 'Thank you for dining with us! Savor the blessings.'
    };
  }, [
    invoiceNumber, currentOrder, cashierName, paymentMethod, paymentStatus, 
    items, subtotal, discountAmount, taxDetails, applyGst, branding
  ]);

  // Copy plain text receipt
  const [copiedText, setCopiedText] = useState(false);
  const handleCopyReceiptText = () => {
    const rawText = formatThermalReceiptText(receiptData);
    navigator.clipboard.writeText(rawText);
    setCopiedText(true);
    toastSuccess('Formatted receipt text copied to clipboard!');
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Download raw receipt file
  const handleDownloadTxt = () => {
    const rawText = formatThermalReceiptText(receiptData);
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt_${receiptData.invoiceNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toastSuccess('Receipt downloaded as .txt');
  };

  // Item adjustments
  const handleItemChange = (index: number, field: 'name' | 'quantity' | 'unitPrice', val: any) => {
    setItems(prev => {
      const copy = [...prev];
      const target = { ...copy[index] };
      if (field === 'name') target.name = String(val);
      if (field === 'quantity') {
        target.quantity = Math.max(1, parseInt(val, 10) || 1);
        target.totalPrice = target.quantity * target.unitPrice;
      }
      if (field === 'unitPrice') {
        target.unitPrice = Math.max(0, parseFloat(val) || 0);
        target.totalPrice = target.quantity * target.unitPrice;
      }
      copy[index] = target;
      return copy;
    });
  };

  const handleAddItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: 'Extra Dish / Beverage',
        quantity: 1,
        unitPrice: 120,
        totalPrice: 120
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div id="receipt-generator-root" className="space-y-6">
      
      {/* Print-specific style block to format clean paper output without page chrome */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt-card, #printable-receipt-card * {
            visibility: visible;
          }
          #printable-receipt-card {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            max-width: 80mm;
            margin: 0 auto;
            padding: 4mm;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Top Banner & Control Bar */}
      <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-cyan-100 border border-cyan-300 flex items-center justify-center text-cyan-800 shrink-0">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-yatra text-lg text-charcoal">POS Receipt Generator</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-50 text-cyan-800 border border-cyan-200">
                GST Ready
              </span>
            </div>
            <p className="text-xs font-dm text-muted">
              Format, brand, and print customer tax invoices or 80mm thermal counter slips.
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Format Toggle */}
          <div className="flex rounded-xl bg-parchment p-1 border border-gold/30 text-xs font-dm">
            <button
              type="button"
              onClick={() => setViewMode('thermal')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                viewMode === 'thermal'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal hover:text-forest'
              }`}
            >
              80mm Thermal Slip
            </button>
            <button
              type="button"
              onClick={() => setViewMode('detailed')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                viewMode === 'detailed'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal hover:text-forest'
              }`}
            >
              A4 Tax Invoice
            </button>
          </div>

          <button
            type="button"
            onClick={triggerReceiptPrint}
            className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            title="Send print command to thermal or standard printer"
          >
            <Printer className="w-4 h-4 text-parchment-light" />
            <span>Print Bill</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReceiptText}
            className="px-3 py-2 bg-parchment hover:bg-gold/15 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
            title="Copy plain-text receipt for WhatsApp / SMS"
          >
            {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Copy Text</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-3 py-2 bg-parchment hover:bg-gold/15 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
            title="Download receipt text file"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout: Controls on Left, Live Printable Receipt on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Order Selector, Line Items & Branding Settings (Hidden during print) */}
        <div className="lg:col-span-6 space-y-5 no-print">
          
          {/* Order Selector Card */}
          <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-charcoal font-dm uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-forest" />
                <span>1. Select Order or Custom Bill</span>
              </span>
              <span className="text-[11px] font-mono text-muted">
                {dispatchOrders.length} live orders available
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-charcoal">Source Order:</label>
              <select
                value={selectedOrderId}
                onChange={(e) => handleOrderSelect(e.target.value)}
                className="w-full p-2.5 bg-parchment/60 border border-gold/40 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:ring-2 focus:ring-forest"
              >
                <option value="manual">Manual / Walk-In Custom Counter Bill</option>
                {dispatchOrders.map(order => (
                  <option key={order.id} value={order.id}>
                    #{order.id.slice(-6)} • {order.customerName} ({order.orderType}) — {currencySymbol}{order.totalAmount}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Bill Metadata Fields */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">Invoice Number</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-mono text-charcoal"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">Cashier Operator</label>
                <input
                  type="text"
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                >
                  <option value="UPI">UPI QR Scan</option>
                  <option value="Cash">Counter Cash</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Online">Online Gateway</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-dm text-charcoal"
                >
                  <option value="Paid">Paid (Confirmed)</option>
                  <option value="Settled">Settled (Shift Closed)</option>
                  <option value="Pending">Pending Payment</option>
                </select>
              </div>
            </div>
          </div>

          {/* Line Items Editor */}
          <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-charcoal font-dm uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-forest" />
                <span>2. Bill Line Items ({items.length})</span>
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="px-2.5 py-1 bg-forest/10 hover:bg-forest/20 text-forest font-bold rounded-lg text-xs flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div 
                  key={item.id || idx}
                  className="p-2.5 rounded-xl bg-parchment/40 border border-gold/20 flex items-center gap-2 text-xs"
                >
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
                      className="w-full bg-white p-1.5 border border-gold/30 rounded-lg text-xs font-dm text-charcoal font-medium"
                      placeholder="Item name"
                    />
                  </div>
                  <div className="w-16 shrink-0">
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                      className="w-full bg-white p-1.5 border border-gold/30 rounded-lg text-xs font-mono text-center text-charcoal font-bold"
                      placeholder="Qty"
                    />
                  </div>
                  <div className="w-20 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                      className="w-full bg-white p-1.5 border border-gold/30 rounded-lg text-xs font-mono text-right text-charcoal"
                      placeholder="Rate"
                    />
                  </div>
                  <div className="w-16 text-right font-mono font-bold text-forest shrink-0">
                    {currencySymbol}{item.totalPrice}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer shrink-0"
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Tax & Discount Toggles */}
            <div className="pt-2 border-t border-gold/20 flex flex-wrap items-center justify-between gap-3 text-xs font-dm">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyGst}
                  onChange={(e) => setApplyGst(e.target.checked)}
                  className="rounded text-forest focus:ring-forest w-4 h-4"
                />
                <span className="font-semibold text-charcoal">Apply 5% GST (2.5% CGST + 2.5% SGST)</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-muted text-[11px]">Discount:</span>
                <input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-20 p-1 bg-parchment/40 border border-gold/30 rounded-lg text-xs font-mono text-right"
                  placeholder="₹0"
                />
              </div>
            </div>
          </div>

          {/* Restaurant Branding Customizer Collapsible */}
          <div className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs space-y-3">
            <span className="text-xs font-bold text-charcoal font-dm uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-4 h-4 text-forest" />
              <span>3. Restaurant Branding & Legal Data</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-dm">
              <div>
                <label className="block text-[11px] text-muted mb-0.5">Outlet / Business Name</label>
                <input
                  type="text"
                  value={branding.name}
                  onChange={(e) => setBranding({ ...branding, name: e.target.value })}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-0.5">Tagline / Philosophy</label>
                <input
                  type="text"
                  value={branding.tagline}
                  onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-0.5">GSTIN Registration Number</label>
                <input
                  type="text"
                  value={branding.gstin}
                  onChange={(e) => setBranding({ ...branding, gstin: e.target.value })}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted mb-0.5">FSSAI Food Safety Lic. No</label>
                <input
                  type="text"
                  value={branding.fssai}
                  onChange={(e) => setBranding({ ...branding, fssai: e.target.value })}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-muted mb-0.5">Physical Address & Contact</label>
                <input
                  type="text"
                  value={branding.address}
                  onChange={(e) => setBranding({ ...branding, address: e.target.value })}
                  className="w-full p-2 bg-parchment/40 border border-gold/30 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Live Printable Receipt Preview (Target of @media print) */}
        <div className="lg:col-span-6 flex flex-col items-center">
          
          <div className="w-full flex items-center justify-between mb-2 text-xs font-dm text-muted px-2 no-print">
            <span className="font-bold text-charcoal flex items-center gap-1">
              <Printer className="w-3.5 h-3.5 text-forest" />
              <span>Preview ({viewMode === 'thermal' ? '80mm Thermal Receipt' : 'A4 Tax Invoice'})</span>
            </span>
            <span className="text-[11px]">Click 'Print Bill' or press Ctrl+P</span>
          </div>

          {/* Printable Container Card */}
          <div 
            ref={printRef}
            id="printable-receipt-card" 
            className={`w-full bg-white rounded-2xl border border-gold/40 shadow-xl p-6 transition-all ${
              viewMode === 'thermal' 
                ? 'max-w-md font-mono text-[11px] leading-relaxed tracking-tight' 
                : 'max-w-xl font-dm text-xs'
            }`}
          >
            {/* Header Branding */}
            <div className="text-center pb-3 border-b-2 border-dashed border-charcoal/20 space-y-1">
              <h3 className={`font-bold text-charcoal uppercase ${viewMode === 'thermal' ? 'text-base font-mono' : 'text-xl font-yatra text-forest-dark'}`}>
                {receiptData.branding.name}
              </h3>
              {receiptData.branding.tagline && (
                <p className="text-[10px] text-charcoal/70 italic">{receiptData.branding.tagline}</p>
              )}
              {receiptData.branding.address && (
                <p className="text-[10px] text-charcoal/80">{receiptData.branding.address}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-x-3 text-[10px] text-charcoal/80 pt-0.5">
                {receiptData.branding.phone && <span>Ph: {receiptData.branding.phone}</span>}
                {receiptData.branding.gstin && <span>GSTIN: {receiptData.branding.gstin}</span>}
              </div>
              {receiptData.branding.fssai && (
                <p className="text-[9px] text-charcoal/70 font-mono">FSSAI Lic: {receiptData.branding.fssai}</p>
              )}
            </div>

            {/* Bill Metadata */}
            <div className="py-2.5 border-b border-dashed border-charcoal/20 grid grid-cols-2 gap-1 text-[10px]">
              <div>
                <span className="text-charcoal/60">INVOICE: </span>
                <span className="font-bold text-charcoal">{receiptData.invoiceNumber}</span>
              </div>
              <div className="text-right">
                <span className="text-charcoal/60">DATE: </span>
                <span className="font-bold text-charcoal">{new Date(receiptData.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              <div>
                <span className="text-charcoal/60">TIME: </span>
                <span className="font-bold text-charcoal">
                  {new Date(receiptData.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="text-right">
                <span className="text-charcoal/60">MODE: </span>
                <span className="font-bold text-charcoal uppercase">{receiptData.orderType}</span>
              </div>
              <div>
                <span className="text-charcoal/60">GUEST: </span>
                <span className="font-bold text-charcoal">{receiptData.customerName}</span>
              </div>
              <div className="text-right">
                <span className="text-charcoal/60">SEAT/REF: </span>
                <span className="font-bold text-charcoal">{receiptData.tableOrAddress}</span>
              </div>
              <div>
                <span className="text-charcoal/60">CASHIER: </span>
                <span className="font-bold text-charcoal">{receiptData.cashierName}</span>
              </div>
              <div className="text-right">
                <span className="text-charcoal/60">STATUS: </span>
                <span className="font-bold text-emerald-800">PAID & VERIFIED</span>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="py-2.5 border-b border-dashed border-charcoal/20">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-charcoal/30 text-[10px] text-charcoal/70 uppercase">
                    <th className="py-1">Item Description</th>
                    <th className="py-1 text-center w-10">Qty</th>
                    <th className="py-1 text-right w-14">Rate</th>
                    <th className="py-1 text-right w-16">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/10">
                  {receiptData.items.map((item, i) => (
                    <tr key={i} className="align-top">
                      <td className="py-1 pr-1">
                        <div className="font-bold text-charcoal leading-tight">{item.name}</div>
                        {item.notes && <div className="text-[9px] text-charcoal/60 italic pl-1">↳ {item.notes}</div>}
                      </td>
                      <td className="py-1 text-center text-charcoal">{item.quantity}</td>
                      <td className="py-1 text-right text-charcoal font-mono">
                        {item.unitPrice.toFixed(2)}
                      </td>
                      <td className="py-1 text-right font-bold text-charcoal font-mono">
                        {item.totalPrice.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="py-2.5 border-b-2 border-dashed border-charcoal/20 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-charcoal/70">Subtotal</span>
                <span className="font-mono text-charcoal">₹{receiptData.subtotal.toFixed(2)}</span>
              </div>

              {receiptData.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Special Discount</span>
                  <span className="font-mono">-₹{receiptData.discountAmount.toFixed(2)}</span>
                </div>
              )}

              {receiptData.gstPercentage > 0 && (
                <>
                  <div className="flex justify-between text-charcoal/70">
                    <span>Central GST (CGST 2.5%)</span>
                    <span className="font-mono">₹{receiptData.cgstAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-charcoal/70">
                    <span>State GST (SGST 2.5%)</span>
                    <span className="font-mono">₹{receiptData.sgstAmount.toFixed(2)}</span>
                  </div>
                </>
              )}

              {receiptData.roundOff !== 0 && (
                <div className="flex justify-between text-charcoal/60 text-[10px]">
                  <span>Round Off</span>
                  <span className="font-mono">
                    {receiptData.roundOff > 0 ? `+${receiptData.roundOff.toFixed(2)}` : receiptData.roundOff.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center text-sm font-bold border-t border-charcoal/30 pt-1.5 text-charcoal">
                <span>NET PAYABLE</span>
                <span className="text-base font-bold font-mono">
                  ₹{receiptData.grandTotal.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-charcoal/70 pt-0.5">
                <span>Payment Mode: {receiptData.paymentMethod}</span>
                <span className="font-bold text-emerald-800">PAID</span>
              </div>
            </div>

            {/* Footer Blessing & QR Verification */}
            <div className="pt-3 text-center space-y-1">
              <p className="text-[10px] font-bold text-charcoal">
                {receiptData.customFooterNote || 'Thank you for dining with us!'}
              </p>
              <p className="text-[9px] text-charcoal/70">
                100% Satvik Heritage Cuisine • No Onion, No Garlic
              </p>
              <div className="pt-2 flex flex-col items-center justify-center gap-1 text-[9px] font-mono text-charcoal/50">
                <span>UPI ID: {receiptData.branding.upiId}</span>
                <span>Powered by Sri Harivansh Cloud POS Engine</span>
              </div>
            </div>
          </div>

          {/* Quick Print CTA directly below preview */}
          <div className="mt-4 flex items-center gap-3 no-print">
            <button
              type="button"
              onClick={triggerReceiptPrint}
              className="px-6 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-parchment-light" />
              <span>Print This Receipt (80mm)</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-parchment border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-semibold hover:bg-gold/20 transition-all cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
