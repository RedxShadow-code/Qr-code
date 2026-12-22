import { describe, it, expect, vi, beforeEach } from 'vitest';
import { openExternalSafely } from '../utils/safeExternalLink';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  formatFulfillmentDetails,
} from '../utils/whatsappOrderFormatter';
import type { CartItem } from '../context/CartContext';

const sampleCartItem: CartItem = {
  id: 'line-1',
  dishId: 'thali-1',
  name: 'Rajasthani Sattvic Thali',
  region: 'Rajasthan',
  basePrice: 320,
  quantity: 2,
  itemTotal: 640,
  portionSize: 'Standard Thali',
  spiceLevel: 'Medium',
  excludedSides: ['Pickle'],
  components: [
    { name: 'Phulka', countAdjustment: 2, extraPrice: 20 },
  ],
  specialRequest: 'Less ghee',
};

describe('openExternalSafely', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('clicks a detached anchor with rel=noopener noreferrer instead of calling window.open', async () => {
    const windowOpenSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const result = await openExternalSafely('https://wa.me/919999999999?text=Hello');
    expect(result.opened).toBe(true);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(windowOpenSpy).not.toHaveBeenCalled();
  });

  it('returns opened=false safely for empty URLs', async () => {
    const result = await openExternalSafely('');
    expect(result).toEqual({ opened: false, copied: false, url: '' });
  });
});

describe('whatsappOrderFormatter', () => {
  const formatPrice = (n: number) => `₹${n}`;

  it('formats dynamic tenant name, line customizations, notes, and track ID without hardcoded branding', () => {
    const message = buildWhatsAppOrderMessage({
      tenantName: 'Lotus Courtyard',
      trackId: 'SHK-1024',
      cartItems: [sampleCartItem],
      cartTotal: 640,
      deliveryType: 'dine-in',
      tableNumber: '07',
      customerName: 'Aarav',
      orderNotes: 'Serve hot',
      formatPrice,
    });

    expect(message).toContain('Hello Lotus Courtyard!');
    expect(message).not.toMatch(/harivansh/i);
    expect(message).toContain('Rajasthani Sattvic Thali');
    expect(message).toContain('Portion: Standard Thali');
    expect(message).toContain('No Pickle');
    expect(message).toContain('+2 Extra Phulka');
    expect(message).toContain('Dine-In at Table 07 (Aarav)');
    expect(message).toContain('Order Notes:* Serve hot');
    expect(message).toContain('#SHK-1024');
    expect(message).toContain('₹640');
  });

  it('handles delivery, pickup, and office-box fulfillment formats cleanly', () => {
    expect(
      formatFulfillmentDetails({
        deliveryType: 'delivery',
        deliveryAddress: '12 MG Road',
        customerPhone: '9876543210',
      })
    ).toContain('12 MG Road');

    expect(
      formatFulfillmentDetails({
        deliveryType: 'pickup',
        pickupTime: '7:30 PM',
        customerName: 'Meera',
      })
    ).toContain('7:30 PM');

    expect(
      formatFulfillmentDetails({
        deliveryType: 'office-box',
        deliveryAddress: 'Cyber Hub Tower B',
      })
    ).toContain('Cyber Hub Tower B');
  });

  it('strips non-digits and URL-encodes WhatsApp links', () => {
    const url = buildWhatsAppOrderUrl('+91 98765-43210', 'Hello World & Friends!');
    expect(url).toBe('https://wa.me/919876543210?text=Hello%20World%20%26%20Friends!');
  });
});
