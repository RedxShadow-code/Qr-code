import type { CartItem } from '../context/CartContext';

export type OrderDeliveryType = 'dine-in' | 'delivery' | 'pickup' | 'office-box' | string;

export interface FormatWhatsAppOrderInput {
  tenantName: string;
  trackId: string;
  cartItems: CartItem[];
  cartTotal: number;
  deliveryType: OrderDeliveryType;
  tableNumber?: string;
  deliveryAddress?: string;
  pickupTime?: string;
  customerName?: string;
  customerPhone?: string;
  orderNotes?: string;
  formatPrice: (amount: number) => string;
}

export function formatOrderLineItems(
  cartItems: CartItem[],
  formatPrice: (amount: number) => string
): string {
  return cartItems
    .map((item) => {
      const portionText = item.portionSize ? `\n  - Portion: ${item.portionSize}` : '';
      const excludedText =
        item.excludedSides && item.excludedSides.length > 0
          ? `\n  - Removed Sides: No ${item.excludedSides.join(', No ')}`
          : '';
      const spiceText = item.spiceLevel ? `\n  - Spice: ${item.spiceLevel}` : '';
      const sweetText = item.sweetnessLevel ? `\n  - Sweetness: ${item.sweetnessLevel}` : '';

      const adjustmentsText = item.components
        .filter((c) => c.countAdjustment > 0)
        .map((c) => `+${c.countAdjustment} Extra ${c.name}`)
        .join(', ');
      const adjText = adjustmentsText ? `\n  - Customisation: ${adjustmentsText}` : '';
      const reqText = item.specialRequest ? `\n  - Special request: ${item.specialRequest}` : '';

      return `\n*${item.name}* × ${item.quantity}${portionText}${excludedText}${spiceText}${sweetText}${adjText}${reqText}\n  - Item total: ${formatPrice(item.itemTotal)}\n`;
    })
    .join('');
}

export function formatFulfillmentDetails(input: {
  deliveryType: OrderDeliveryType;
  tableNumber?: string;
  deliveryAddress?: string;
  pickupTime?: string;
  customerName?: string;
  customerPhone?: string;
}): string {
  const { deliveryType, tableNumber, deliveryAddress, pickupTime, customerName, customerPhone } =
    input;
  const phoneLine = customerPhone ? `\n📞 *Phone:* ${customerPhone}` : '';

  if (deliveryType === 'dine-in') {
    return `\n🍽️ *Fulfillment:* Dine-In at Table ${tableNumber || '01'}${customerName ? ` (${customerName})` : ''}`;
  }
  if (deliveryType === 'delivery') {
    return `\n🛵 *Fulfillment:* Home Delivery\n📍 *Address:* ${deliveryAddress || 'Address to be shared'}${phoneLine}`;
  }
  if (deliveryType === 'pickup') {
    return `\n🛍️ *Fulfillment:* Self-Pickup / Takeaway\n⏰ *Pickup Time:* ${pickupTime || 'ASAP'}\n👤 *Customer:* ${customerName || 'Takeaway Guest'}${customerPhone ? ` (${customerPhone})` : ''}`;
  }
  return `\n🍱 *Fulfillment:* Office Box Subscription\n🏢 *Office Details:* ${deliveryAddress || 'Office Address'}${phoneLine}`;
}

export function buildWhatsAppOrderMessage(input: FormatWhatsAppOrderInput): string {
  const orderDetails = formatOrderLineItems(input.cartItems, input.formatPrice);
  const fulfillmentDetails = formatFulfillmentDetails({
    deliveryType: input.deliveryType,
    tableNumber: input.tableNumber,
    deliveryAddress: input.deliveryAddress,
    pickupTime: input.pickupTime,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
  });
  const trimmedNotes = input.orderNotes?.trim();
  const notesSection = trimmedNotes ? `\n📝 *Order Notes:* ${trimmedNotes}` : '';
  const restaurantLabel = input.tenantName.trim() || 'Your Restaurant';

  return `Hello ${restaurantLabel}! 🙏\n\nI would like to place an order:\n${orderDetails}${fulfillmentDetails}${notesSection}\n\n*Grand total: ${input.formatPrice(input.cartTotal)}*\n*WhatsApp Track ID: #${input.trackId}*\n\nPlease confirm my order. I have noted my Track ID (#${input.trackId}) to track my live order status on your website. Thank you!`;
}

export function buildWhatsAppOrderUrl(whatsappNumber: string, message: string): string {
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
