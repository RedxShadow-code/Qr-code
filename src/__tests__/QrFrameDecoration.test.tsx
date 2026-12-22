import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QR_FRAME_LIST, QR_FRAME_PRESETS } from '../utils/qrFramePresets';
import { ManagerQrTableGenerator } from '../components/manager/ManagerQrTableGenerator';

vi.mock('../utils/qrUtils', async () => {
  const actual = await vi.importActual<typeof import('../utils/qrUtils')>('../utils/qrUtils');
  return {
    ...actual,
    generateQrDataUrl: vi.fn().mockResolvedValue('data:image/png;base64,MOCKQRDATA')
  };
});

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    restaurantName: 'Sri Harivansh Kitchens',
    restaurantTagline: 'Sattvic Food. Pure Soul.',
    logoUrl: '/logo.png',
    activeTenant: {
      id: 'sri-harivansh',
      slug: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens'
    },
    floors: [
      {
        id: 'floor-main',
        name: 'Main Dining Hall',
        tables: ['01', '02']
      }
    ],
    addTableToFloor: vi.fn(),
    removeTableFromFloor: vi.fn(),
    generateTablesForFloor: vi.fn(),
    currencySymbol: '₹'
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

vi.mock('../context/ConfirmDialogContext', () => ({
  useConfirmDialog: () => ({ confirm: vi.fn().mockResolvedValue(true) })
}));

describe('Generated Decorative QR Standee Frames', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('provides branded generated frame artwork assets in QR_FRAME_PRESETS', () => {
    expect(QR_FRAME_PRESETS['imperial-forest'].imageUrl).toBe(
      '/images/qr-frames/imperial-forest-frame.jpg'
    );
    expect(QR_FRAME_PRESETS['royal-saffron'].imageUrl).toBe(
      '/images/qr-frames/royal-saffron-frame.jpg'
    );
    expect(QR_FRAME_PRESETS['sandalwood-brass'].imageUrl).toBe(
      '/images/qr-frames/sandalwood-brass-frame.jpg'
    );
    expect(QR_FRAME_LIST).toHaveLength(4);
  });

  it('renders decorative QR frame backdrop by default and switches presets on click', async () => {
    render(<ManagerQrTableGenerator />);

    const frameImg = await waitFor(() =>
      screen.getByAltText('Imperial Forest Lotus decorative QR frame')
    );
    expect(frameImg).toHaveAttribute('src', '/images/qr-frames/imperial-forest-frame.jpg');

    const qrImg = await waitFor(() => screen.getByAltText('Table 01 QR Code'));
    expect(qrImg).toHaveAttribute('src', 'data:image/png;base64,MOCKQRDATA');

    // Switch to Royal Saffron Mandala decorative frame
    fireEvent.click(screen.getByRole('button', { name: /Royal Saffron Mandala/i }));
    const saffronFrameImg = await waitFor(() =>
      screen.getByAltText('Royal Saffron Mandala decorative QR frame')
    );
    expect(saffronFrameImg).toHaveAttribute('src', '/images/qr-frames/royal-saffron-frame.jpg');

    // Switch to Sandalwood Brass Jali frame
    fireEvent.click(screen.getByRole('button', { name: /Sandalwood Brass Jali/i }));
    const brassFrameImg = await waitFor(() =>
      screen.getByAltText('Sandalwood Brass Jali decorative QR frame')
    );
    expect(brassFrameImg).toHaveAttribute('src', '/images/qr-frames/sandalwood-brass-frame.jpg');

    // Switch to Classic Ivory Card (no decorative image backdrop)
    fireEvent.click(screen.getByRole('button', { name: /Classic Ivory Card/i }));
    expect(screen.queryByAltText(/decorative QR frame/i)).not.toBeInTheDocument();
  });
});
