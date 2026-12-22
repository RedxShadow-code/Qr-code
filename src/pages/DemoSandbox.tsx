import React, { Suspense, lazy, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';

const WelcomeLanding = lazy(() =>
  import('./WelcomeLanding').then((m) => ({ default: m.WelcomeLanding }))
);
const Home = lazy(() => import('./Home').then((m) => ({ default: m.Home })));
const Menu = lazy(() => import('./Menu').then((m) => ({ default: m.Menu })));
const OfficeBoxService = lazy(() =>
  import('./OfficeBoxService').then((m) => ({ default: m.OfficeBoxService }))
);
const Reserve = lazy(() => import('./Reserve').then((m) => ({ default: m.Reserve })));
const DemoOrderSimulator = lazy(() =>
  import('../components/demo/DemoOrderSimulator').then((m) => ({ default: m.DemoOrderSimulator }))
);

const DemoViewFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-parchment-light">
    <div className="flex flex-col items-center gap-3 text-charcoal/70 font-dm text-sm">
      <div className="w-8 h-8 border-2 border-saffron border-t-transparent rounded-full animate-spin" />
      <span>Loading demo view…</span>
    </div>
  </div>
);

/**
 * Interactive Multi-Restaurant Full-Site Demo Sandbox (/demo)
 * Showcases every guest-facing capability in one unified sandbox:
 * - Welcome (?view=welcome, default)
 * - Restaurant Home (?view=home)
 * - Digital Menu (?view=menu)
 * - Lunch Box & Corporate Catering (?view=lunch-box)
 * - Table Reservations & Tracker (?view=reserve)
 * - Interactive Checkout & Kitchen KOT Simulator (?view=order)
 */
export const DemoSandbox: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeTenant, switchTenant, activeTableNumber, setActiveTableNumber } = useMenu();

  const view = searchParams.get('view') || 'welcome';
  const tenantParam =
    searchParams.get('tenant') ||
    searchParams.get('r') ||
    searchParams.get('restaurant');
  const tableParam = searchParams.get('table') || searchParams.get('t');

  useEffect(() => {
    if (
      tenantParam &&
      activeTenant &&
      tenantParam !== activeTenant.slug &&
      tenantParam !== activeTenant.id
    ) {
      switchTenant(tenantParam);
    }
  }, [tenantParam, activeTenant, switchTenant]);

  useEffect(() => {
    if (tableParam && tableParam !== activeTableNumber) {
      setActiveTableNumber(tableParam);
    }
  }, [tableParam, activeTableNumber, setActiveTableNumber]);

  const goToMenuView = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('view', 'menu');
    if (activeTenant?.slug) nextParams.set('tenant', activeTenant.slug);
    setSearchParams(nextParams, { replace: true });
  };

  let content: React.ReactNode;
  if (view === 'home') {
    content = <Home isDemoMode={true} />;
  } else if (view === 'menu') {
    content = <Menu isDemoMode={true} />;
  } else if (view === 'lunch-box') {
    content = <OfficeBoxService isDemoMode={true} />;
  } else if (view === 'reserve') {
    content = <Reserve isDemoMode={true} />;
  } else if (view === 'order') {
    content = <DemoOrderSimulator onNavigateToMenu={goToMenuView} />;
  } else {
    content = <WelcomeLanding isDemoMode={true} />;
  }

  return <Suspense fallback={<DemoViewFallback />}>{content}</Suspense>;
};
