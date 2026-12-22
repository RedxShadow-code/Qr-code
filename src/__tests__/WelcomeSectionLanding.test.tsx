import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WelcomeRegionalSection } from '../components/landing/WelcomeRegionalSection';
import { ProductLanding } from '../pages/ProductLanding';

vi.mock('../components/common/FoodBiteLogo', () => ({
  FoodBiteLogo: () => <span>FoodBite Logo</span>,
}));

vi.mock('../components/landing/TableQrAndScalabilityShowcase', () => ({
  TableQrAndScalabilityShowcase: () => <div data-testid="qr-scalability-mock" />,
}));

describe('Welcome Section & Regional Thali Carousel', () => {
  it('renders Sattvic philosophy introduction, regional thali carousel, and View Today\'s Menu CTA', () => {
    render(
      <MemoryRouter initialEntries={['/?tenant=sri-harivansh&table=04']}>
        <WelcomeRegionalSection />
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome to Pure Sattvic Dining')).toBeInTheDocument();
    expect(screen.getByText(/Fresh Prana/i)).toBeInTheDocument();
    expect(screen.getByText(/Pure Ahimsa/i)).toBeInTheDocument();
    expect(screen.getByText(/strictly without onion, garlic/i)).toBeInTheDocument();

    const viewMenuCta = document.getElementById('welcome-view-menu-cta')!;
    expect(viewMenuCta).toBeInTheDocument();
    expect(viewMenuCta).toHaveTextContent("View Today's Menu");
    expect(viewMenuCta).toHaveAttribute('href', '/menu?tenant=sri-harivansh&table=04');

    // Initial slide: Rajasthan
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent(
      'Marwari Royal Bati Thali'
    );

    // Advance carousel with Next button
    const nextBtn = document.getElementById('welcome-carousel-next')!;
    fireEvent.click(nextBtn);
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent(
      'Kathiyawadi Sattvic Utsav Thali'
    );

    // Jump directly via tab 2 (Kerala)
    const keralaTab = document.getElementById('welcome-carousel-tab-2')!;
    fireEvent.click(keralaTab);
    expect(keralaTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent(
      'Dakshin Banana Leaf Sadya'
    );

    // Verify dynamic regional deep-link updates with active slide state
    const exploreRegionCta = document.getElementById('welcome-explore-region-cta')!;
    expect(exploreRegionCta).toHaveAttribute(
      'href',
      '/menu?tenant=sri-harivansh&table=04&region=Kerala'
    );
  });

  it('renders the multi-format SaaS product showcase in Welcome section on ProductLanding', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <ProductLanding />
      </MemoryRouter>
    );

    const welcomeSection = document.getElementById('welcome-section');
    expect(welcomeSection).toBeInTheDocument();
    expect(screen.getByText('One Digital Menu Platform — Built for Any Dining Concept')).toBeInTheDocument();
    expect(screen.getByText('Preview Diner Menu Demo')).toBeInTheDocument();
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent('Marwari Royal Bati Thali');
    expect(screen.queryByText('Welcome to Pure Sattvic Dining')).not.toBeInTheDocument();
  });
});
