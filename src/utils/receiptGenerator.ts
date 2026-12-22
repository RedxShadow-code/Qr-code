/**
 * Receipt Generator Utility
 * Formats restaurant orders into printable thermal POS slips and formal tax invoices.
 */

export interface ReceiptItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface ReceiptRestaurantBranding {
  name: string;
  tagline?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  gstin?: string;
  fssai?: string;
  logoUrl?: string;
  upiId?: string;
}

export interface ReceiptData {
  invoiceNumber: string;
  orderId: string;
  orderType: 'dine-in' | 'delivery' | 'pickup' | 'office-box' | string;
  tableOrAddress?: string;
  customerName: string;
  customerPhone?: string;
  cashierName?: string;
  createdAt: string;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Online' | string;
  paymentStatus: 'Paid' | 'Pending' | 'Settled';
  items: ReceiptItem[];
  subtotal: number;
  discountAmount: number;
  cgstAmount: number; // Central GST (e.g. 2.5%)
  sgstAmount: number; // State GST (e.g. 2.5%)
  gstPercentage: number; // e.g. 5%
  roundOff: number;
  grandTotal: number;
  branding: ReceiptRestaurantBranding;
  customFooterNote?: string;
}

/**
 * Intelligent parser to parse free-text itemsSummary into structured line items
 * Handles formats like:
 * - "2x Kadhai Paneer, 1x Butter Naan"
 * - "Dal Makhani x 2 (₹440), Garlic Naan x 3 (₹180)"
 * - Multi-line formatted order strings
 */
export function parseOrderItemsSummary(summaryText: string, totalAmount: number): ReceiptItem[] {
  if (!summaryText || !summaryText.trim()) {
    return [
      {
        id: 'item-1',
        name: 'General Food & Dining Service',
        quantity: 1,
        unitPrice: totalAmount > 0 ? totalAmount : 250,
        totalPrice: totalAmount > 0 ? totalAmount : 250
      }
    ];
  }

  // Split by comma or newline
  const lines = summaryText
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const parsedItems: ReceiptItem[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    
    // Pattern A: "2x Butter Naan" or "2 x Butter Naan"
    const matchQtyPrefix = line.match(/^(\d+)\s*[xX*]\s*(.+)$/);
    // Pattern B: "Butter Naan x 2" or "Butter Naan × 2"
    const matchQtySuffix = line.match(/^(.+?)\s*[xX*×]\s*(\d+)(.*)$/);
    
    let name = line;
    let qty = 1;
    let notes = '';

    if (matchQtyPrefix) {
      qty = parseInt(matchQtyPrefix[1], 10) || 1;
      name = matchQtyPrefix[2].trim();
    } else if (matchQtySuffix) {
      name = matchQtySuffix[1].trim();
      qty = parseInt(matchQtySuffix[2], 10) || 1;
      if (matchQtySuffix[3]) {
        notes = matchQtySuffix[3].replace(/[()]/g, '').trim();
      }
    }

    // Clean any price hints embedded in parentheses like "(₹140)"
    const priceMatch = name.match(/₹\s*(\d+(?:\.\d+)?)/);
    let extractedPrice: number | null = null;
    if (priceMatch) {
      extractedPrice = parseFloat(priceMatch[1]);
      name = name.replace(/\(?[₹\s\d.]+\)?/, '').trim();
    }

    parsedItems.push({
      id: `item-${idx + 1}`,
      name: name || `Menu Item ${idx + 1}`,
      quantity: Math.max(1, qty),
      unitPrice: extractedPrice || 0,
      totalPrice: (extractedPrice ? extractedPrice * qty : 0),
      notes: notes || undefined
    });
  }

  // If no prices were explicitly parsed, proportionally distribute totalAmount
  const totalItemCount = parsedItems.reduce((sum, item) => sum + item.quantity, 0);
  const hasZeroPrices = parsedItems.some(i => i.unitPrice === 0);

  if (hasZeroPrices && totalAmount > 0 && totalItemCount > 0) {
    const avgPrice = Math.round(totalAmount / totalItemCount);
    let runningSum = 0;
    parsedItems.forEach((item, i) => {
      if (item.unitPrice === 0) {
        if (i === parsedItems.length - 1) {
          // Last item absorbs rounding difference
          item.totalPrice = Math.max(0, totalAmount - runningSum);
          item.unitPrice = Math.round(item.totalPrice / item.quantity);
        } else {
          item.unitPrice = avgPrice;
          item.totalPrice = avgPrice * item.quantity;
          runningSum += item.totalPrice;
        }
      }
    });
  }

  return parsedItems.length > 0
    ? parsedItems
    : [
        {
          id: 'item-fallback',
          name: summaryText.slice(0, 50),
          quantity: 1,
          unitPrice: totalAmount,
          totalPrice: totalAmount
        }
      ];
}

/**
 * Calculates standard GST components (CGST 2.5% + SGST 2.5% = 5% for restaurant services)
 */
export function calculateReceiptTaxes(
  subtotal: number, 
  gstPercent = 5, 
  discount = 0
): {
  netSubtotal: number;
  cgstAmount: number;
  sgstAmount: number;
  totalGst: number;
  grandTotal: number;
  roundOff: number;
} {
  const netSubtotal = Math.max(0, subtotal - discount);
  const halfRate = (gstPercent / 2) / 100;
  
  const cgstAmount = Number((netSubtotal * halfRate).toFixed(2));
  const sgstAmount = Number((netSubtotal * halfRate).toFixed(2));
  const totalGst = Number((cgstAmount + sgstAmount).toFixed(2));

  const rawTotal = netSubtotal + totalGst;
  const roundedGrandTotal = Math.round(rawTotal);
  const roundOff = Number((roundedGrandTotal - rawTotal).toFixed(2));

  return {
    netSubtotal,
    cgstAmount,
    sgstAmount,
    totalGst,
    grandTotal: roundedGrandTotal,
    roundOff
  };
}

/**
 * Generate formatted raw text for thermal receipt printers (40-column monospace)
 */
export function formatThermalReceiptText(receipt: ReceiptData): string {
  const lineWidth = 38;
  const center = (str: string) => {
    const pad = Math.max(0, Math.floor((lineWidth - str.length) / 2));
    return ' '.repeat(pad) + str;
  };
  const divider = '-'.repeat(lineWidth);
  const doubleDivider = '='.repeat(lineWidth);

  const lines: string[] = [];

  // Header Branding
  lines.push(doubleDivider);
  lines.push(center(receipt.branding.name.toUpperCase()));
  if (receipt.branding.tagline) {
    lines.push(center(receipt.branding.tagline));
  }
  if (receipt.branding.address) {
    lines.push(center(receipt.branding.address.slice(0, lineWidth)));
  }
  if (receipt.branding.phone) {
    lines.push(center(`Ph: ${receipt.branding.phone}`));
  }
  if (receipt.branding.gstin) {
    lines.push(center(`GSTIN: ${receipt.branding.gstin}`));
  }
  if (receipt.branding.fssai) {
    lines.push(center(`FSSAI: ${receipt.branding.fssai}`));
  }
  lines.push(divider);

  // Invoice Details
  lines.push(`INV NO: ${receipt.invoiceNumber}`.padEnd(20) + `DATE: ${new Date(receipt.createdAt).toLocaleDateString('en-IN')}`);
  lines.push(`TIME: ${new Date(receipt.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`.padEnd(20) + `MODE: ${receipt.orderType.toUpperCase()}`);
  if (receipt.tableOrAddress) {
    lines.push(`TABLE / REF: ${receipt.tableOrAddress}`);
  }
  lines.push(`GUEST: ${receipt.customerName}`);
  if (receipt.cashierName) {
    lines.push(`CASHIER: ${receipt.cashierName}`);
  }
  lines.push(divider);

  // Column Headers
  lines.push(`ITEM${' '.repeat(16)}QTY   RATE   AMOUNT`);
  lines.push(divider);

  // Line items
  receipt.items.forEach(item => {
    const itemName = item.name.length > 18 ? item.name.slice(0, 16) + '..' : item.name.padEnd(18);
    const qty = String(item.quantity).padStart(3);
    const rate = String(item.unitPrice).padStart(6);
    const amt = String(item.totalPrice).padStart(7);
    lines.push(`${itemName} ${qty} ${rate} ${amt}`);
    if (item.notes) {
      lines.push(`  * ${item.notes.slice(0, 30)}`);
    }
  });

  lines.push(divider);

  // Financials
  const subStr = `Subtotal:`.padEnd(26) + `Rs.${receipt.subtotal.toFixed(2)}`.padStart(12);
  lines.push(subStr);

  if (receipt.discountAmount > 0) {
    lines.push(`Discount:`.padEnd(26) + `-Rs.${receipt.discountAmount.toFixed(2)}`.padStart(12));
  }

  lines.push(`CGST (2.5%):`.padEnd(26) + `Rs.${receipt.cgstAmount.toFixed(2)}`.padStart(12));
  lines.push(`SGST (2.5%):`.padEnd(26) + `Rs.${receipt.sgstAmount.toFixed(2)}`.padStart(12));

  if (receipt.roundOff !== 0) {
    lines.push(`Round Off:`.padEnd(26) + `${receipt.roundOff > 0 ? '+' : ''}${receipt.roundOff.toFixed(2)}`.padStart(12));
  }

  lines.push(doubleDivider);
  lines.push(`GRAND TOTAL:`.padEnd(24) + `Rs.${receipt.grandTotal}`.padStart(14));
  lines.push(`PAYMENT: [${receipt.paymentMethod}] - ${receipt.paymentStatus.toUpperCase()}`);
  lines.push(doubleDivider);

  // Footer Note
  lines.push(center(receipt.customFooterNote || 'Thank you for dining with us!'));
  lines.push(center('Pure Satvik & Vedic Hospitality'));
  lines.push(center('Visit Again Soon!'));
  lines.push(doubleDivider);

  return lines.join('\n');
}

/**
 * Trigger clean browser print dialog focusing only on the receipt container
 */
export function triggerReceiptPrint(): void {
  if (typeof window === 'undefined') return;
  window.print();
}
