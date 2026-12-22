import { DispatchOrder } from '../context/MenuContext';
import { parseOrderItemsSummary } from './receiptGenerator';

export interface OrderAccountingRow {
  orderId: string;
  orderDateIso: string;
  orderDateLocal: string;
  restaurantName: string;
  customerName: string;
  customerPhone: string;
  channel: string;
  tableOrAddress: string;
  itemCount: number;
  itemsBreakdown: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  taxableSubtotal: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  grandTotal: number;
  currency: string;
  accountingClassification: 'Recognized Revenue' | 'Void / Cancelled' | 'Pending Settlement';
}

export interface CsvExportOptions {
  restaurantName?: string;
  currencyCode?: string;
  filenamePrefix?: string;
}

/**
 * RFC-4180 compliant CSV cell escaping with formula-injection protection
 * for numeric-looking or user-supplied spreadsheet fields.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '0';
  }

  let str = String(value);
  // Prevent CSV formula injection (=, +, -, @, tab, CR) in spreadsheet software
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Converts a DispatchOrder into a balanced restaurant accounting record
 * where taxableSubtotal + cgst + sgst === grandTotal cleanly.
 */
export function computeOrderAccountingRow(
  order: DispatchOrder,
  options?: CsvExportOptions
): OrderAccountingRow {
  const grandTotal = Number((Number(order.totalAmount) || 0).toFixed(2));
  const fallbackRestaurant = options?.restaurantName || 'Sri Harivansh Kitchens';
  const currency = options?.currencyCode || 'INR';

  let cgst = 0;
  let sgst = 0;
  let totalGst = 0;
  let taxableSubtotal = grandTotal;

  if (grandTotal > 0) {
    if (typeof order.taxAmount === 'number' && Number.isFinite(order.taxAmount) && order.taxAmount > 0 && order.taxAmount < grandTotal) {
      totalGst = Number(order.taxAmount.toFixed(2));
      cgst = Number((totalGst / 2).toFixed(2));
      sgst = Number((totalGst - cgst).toFixed(2));
      taxableSubtotal = Number((grandTotal - totalGst).toFixed(2));
    } else if (typeof order.subtotal === 'number' && Number.isFinite(order.subtotal) && order.subtotal > 0 && order.subtotal < grandTotal) {
      taxableSubtotal = Number(order.subtotal.toFixed(2));
      totalGst = Number((grandTotal - taxableSubtotal).toFixed(2));
      cgst = Number((totalGst / 2).toFixed(2));
      sgst = Number((totalGst - cgst).toFixed(2));
    } else {
      // Standard 5% restaurant GST split (2.5% CGST + 2.5% SGST) matching thermal invoices
      cgst = Number((grandTotal * 0.025).toFixed(2));
      sgst = Number((grandTotal * 0.025).toFixed(2));
      totalGst = Number((cgst + sgst).toFixed(2));
      taxableSubtotal = Number((grandTotal - totalGst).toFixed(2));
    }
  }

  const parsedItems =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items.map((item) => ({
          name: item.name,
          quantity: Math.max(1, Number(item.quantity) || 1),
        }))
      : parseOrderItemsSummary(order.itemsSummary || '', grandTotal).map((item) => ({
          name: item.name,
          quantity: Math.max(1, item.quantity),
        }));

  const itemCount = parsedItems.reduce((sum, item) => sum + item.quantity, 0);
  const itemsBreakdown =
    parsedItems.length > 0
      ? parsedItems.map((it) => `${it.quantity}x ${it.name}`).join(' | ')
      : order.itemsSummary || 'Standard Order';

  const parsedDate = order.createdAt ? new Date(order.createdAt) : null;
  const isValidDate = parsedDate && Number.isFinite(parsedDate.getTime());
  const orderDateIso = isValidDate ? parsedDate.toISOString() : '';
  const orderDateLocal = isValidDate
    ? parsedDate.toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : order.createdAt || '';

  const accountingClassification: OrderAccountingRow['accountingClassification'] =
    order.status === 'cancelled'
      ? 'Void / Cancelled'
      : order.status === 'delivered'
        ? 'Recognized Revenue'
        : 'Pending Settlement';

  const tableOrAddress =
    order.address ||
    (order.tableNumber ? `Table ${order.tableNumber}` : order.orderType === 'pickup' ? 'Self Pickup' : 'Counter');

  return {
    orderId: order.id,
    orderDateIso,
    orderDateLocal,
    restaurantName: order.restaurantName || fallbackRestaurant,
    customerName: order.customerName || 'Guest Diner',
    customerPhone: order.phone || 'N/A',
    channel: order.orderType || 'dine-in',
    tableOrAddress,
    itemCount,
    itemsBreakdown,
    paymentMethod: order.paymentMethod || 'Counter / UPI',
    paymentStatus: order.paymentStatus || (order.status === 'delivered' ? 'paid' : 'pending'),
    orderStatus: order.status,
    taxableSubtotal,
    cgst,
    sgst,
    totalGst,
    grandTotal,
    currency,
    accountingClassification,
  };
}

export const ORDER_ACCOUNTING_CSV_HEADERS = [
  'Order ID',
  'Order Date (ISO)',
  'Order Date (Local)',
  'Restaurant / Tenant',
  'Customer Name',
  'Customer Phone',
  'Channel',
  'Table / Address',
  'Item Qty',
  'Items Breakdown',
  'Payment Method',
  'Payment Status',
  'Order Status',
  'Taxable Subtotal',
  'CGST (2.5%)',
  'SGST (2.5%)',
  'Total GST',
  'Grand Total',
  'Currency',
  'Accounting Classification',
] as const;

/**
 * Generates a UTF-8 BOM prefixed CSV string for the provided displayed orders.
 */
export function buildOrdersAccountingCsv(
  orders: DispatchOrder[],
  options?: CsvExportOptions
): string {
  const rows = orders.map((order) => computeOrderAccountingRow(order, options));
  const csvLines = [
    ORDER_ACCOUNTING_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((row) =>
      [
        row.orderId,
        row.orderDateIso,
        row.orderDateLocal,
        row.restaurantName,
        row.customerName,
        row.customerPhone,
        row.channel,
        row.tableOrAddress,
        row.itemCount,
        row.itemsBreakdown,
        row.paymentMethod,
        row.paymentStatus,
        row.orderStatus,
        row.taxableSubtotal.toFixed(2),
        row.cgst.toFixed(2),
        row.sgst.toFixed(2),
        row.totalGst.toFixed(2),
        row.grandTotal.toFixed(2),
        row.currency,
        row.accountingClassification,
      ]
        .map((cell) => escapeCsvCell(cell))
        .join(',')
    ),
  ];

  return `\uFEFF${csvLines.join('\r\n')}`;
}

/**
 * Triggers a browser file download of the accounting CSV for the currently displayed orders.
 */
export function downloadOrdersAccountingCsv(
  orders: DispatchOrder[],
  options?: CsvExportOptions
): { filename: string; rowCount: number; csvContent: string } {
  const csvContent = buildOrdersAccountingCsv(orders, options);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const prefix = (options?.filenamePrefix || 'order_history_accounting').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `${prefix}_${dateStamp}.csv`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return {
    filename,
    rowCount: orders.length,
    csvContent,
  };
}
