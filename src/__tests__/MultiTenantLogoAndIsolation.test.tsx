import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FoodBiteLogo } from '../components/common/FoodBiteLogo';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';
import { LOGO_PRESETS, BANNER_PRESETS } from '../components/registration/StepIdentity';
import { getStarterMenuPack } from '../data/starterMenuPresets';
import { REGIONAL_THALIS } from '../components/heritage/RegionalThaliMasonry';
import { generateSampleCsvTemplate } from '../utils/csvMenuParser';
import { StepSuccess } from '../components/registration/StepSuccess';
import { ProductLanding } from '../pages/ProductLanding';
import { Footer } from '../components/Footer';
import { Reserve } from '../pages/Reserve';
import { Contact } from '../pages/Contact';
import { DishCard } from '../components/DishCard';
import { SEED_TENANTS } from '../data/tenantPresets';

const mockUseMenu = vi.fn();

vi.mock('../context/MenuContext', () => ({
  useMenu: () => mockUseMenu(),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: vi.fn(),
    items: [],
    totalItems: 0,
    totalAmount: 0,
  }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: (key: string) => key,
  }),
}));

vi.mock('../components/landing/TableQrAndScalabilityShowcase', () => ({
  TableQrAndScalabilityShowcase: () => <div data-testid="qr-scalability-mock" />,
}));

const trattoriaTenant = SEED_TENANTS.find((t) => t.slug === 'trattoria-bella')!;

describe('Brand Logo Integration, Zero Unsplash & Multi-Tenant SaaS Isolation', () => {
  beforeEach(() => {
    mockUseMenu.mockReturnValue({
      activeTenant: trattoriaTenant,
      restaurantName: trattoriaTenant.name,
      restaurantTagline: trattoriaTenant.tagline,
      logoUrl: '/logo.png',
      brandHeroTitle: trattoriaTenant.websiteConfig.heroTitle,
      whatsappNumber: trattoriaTenant.whatsappNumber,
      contactPhone: trattoriaTenant.phone,
      websiteConfig: {
        ...trattoriaTenant.websiteConfig,
        restaurantAddress: 'Indiranagar 100ft Road, Bengaluru, Karnataka 560038',
        operatingHours: '12:00 PM – 11:30 PM',
        dietaryModel: 'veg-nonveg',
      },
      addTableBooking: vi.fn(),
    });
  });

  it('renders /logo.png with accessible alt text and object-contain framing in FoodBiteLogo & FoodieBiteLogo', () => {
    const { container } = render(
      <MemoryRouter>
        <FoodBiteLogo />
        <FoodieBiteLogo logoSrc="/logo.png" showTagline />
      </MemoryRouter>
    );

    const logoImgs = Array.from(container.querySelectorAll('img'));
    expect(logoImgs.length).toBeGreaterThanOrEqual(2);
    logoImgs.forEach((img) => {
      expect(img.getAttribute('src')).toBe('/logo.png');
      expect((img.getAttribute('alt') || '').trim().length).toBeGreaterThan(5);
      expect(img.className).toContain('object-contain');
    });
  });

  it('contains zero external images.unsplash.com URLs across registration presets, starter packs, masonry, and CSV templates', () => {
    const logoJson = JSON.stringify(LOGO_PRESETS);
    const bannerJson = JSON.stringify(BANNER_PRESETS);
    const masonryJson = JSON.stringify(REGIONAL_THALIS);
    const csvSample = generateSampleCsvTemplate();

    expect(logoJson).not.toContain('images.unsplash.com');
    expect(bannerJson).not.toContain('images.unsplash.com');
    expect(masonryJson).not.toContain('images.unsplash.com');
    expect(csvSample).not.toContain('images.unsplash.com');

    const formats = ['Cafe & Bistro', 'Thali Restaurant', 'Fine Dining', 'Casual Dining', 'Cloud Kitchen'] as const;
    formats.forEach((fmt) => {
      const pack = getStarterMenuPack(fmt, 'pure-veg', '₹');
      expect(JSON.stringify(pack)).not.toContain('images.unsplash.com');
    });
  });

  it('isolates non-Sattvic tenant branding in Footer, Reserve, and Contact without Sri Harivansh or Hyderabad leaks', () => {
    render(
      <MemoryRouter>
        <Reserve />
        <Contact />
        <Footer />
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Trattoria Bella Napoli/i).length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText(/Indiranagar 100ft Road, Bengaluru/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByText('Track Meal'));
    expect(screen.getByText(/Live Kitchen Order Tracker/i)).toBeInTheDocument();
    expect(screen.queryByText(/Sri Harivansh/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Gachibowli/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Vedic Portion Tracker/i)).not.toBeInTheDocument();
  });

  it('hides Add-to-Cart action in DishCard when tenant orderWorkflow is view_only (isOrderable=false)', () => {
    const sampleDish = trattoriaTenant.dishes[0];
    render(
      <MemoryRouter>
        <DishCard dish={sampleDish} index={0} isOrderable={false} />
      </MemoryRouter>
    );

    expect(screen.getByText(sampleDish.name)).toBeInTheDocument();
    expect(screen.queryByText(/Add to Cart/i)).not.toBeInTheDocument();
    expect(screen.queryByTitle(/Quick Add to Cart/i)).not.toBeInTheDocument();
  });

  it('renders complete white-label multi-page website links on StepSuccess and Live Outlet Directory on ProductLanding', () => {
    const mockTenant = {
      ...trattoriaTenant,
      slug: 'aurora-bistro',
      name: 'Aurora Bistro',
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <StepSuccess
          createdAccount={mockTenant}
          qrPreviewUrl=""
          copiedCustomerLink={false}
          copiedAdminLink={false}
          onCopyCustomerUrl={vi.fn()}
          onCopyAdminUrl={vi.fn()}
          onEnterDashboard={vi.fn()}
          onDownloadQrCode={vi.fn()}
        />
        <ProductLanding />
      </MemoryRouter>
    );

    expect(screen.getByText('Complete Multi-Page Website Provisioned')).toBeInTheDocument();
    const homeHref = screen.getByText('Brand Home').closest('a')?.getAttribute('href');
    const menuHref = screen.getByText('Interactive Menu').closest('a')?.getAttribute('href');
    expect(homeHref).toBe('/home?tenant=aurora-bistro');
    expect(menuHref).toBe('/menu?tenant=aurora-bistro');

    expect(screen.getByText('Explore Live Restaurants Powered by Food Bite')).toBeInTheDocument();
    expect(screen.getByText('Sri Harivansh Kitchens')).toBeInTheDocument();
    expect(screen.getByText('The Royal Biryani & Kebab Darbar')).toBeInTheDocument();
    expect(screen.getByText('Trattoria Bella Napoli')).toBeInTheDocument();
  });
});
