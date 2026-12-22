import { BrowserRouter, Routes, Route, useLocation, Navigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState, lazy, Suspense } from 'react';
import { CartProvider } from './context/CartContext';
import { LanguageProvider } from './context/LanguageContext';
import { MenuProvider } from './context/MenuContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ConfirmDialogProvider } from './context/ConfirmDialogContext';
import { SecurityProvider } from './context/SecurityContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { CustomCursor } from './components/CustomCursor';
import { FloatingQrScanner } from './components/FloatingQrScanner';
import { OfflineSyncIndicator } from './components/OfflineSyncIndicator';
import { PageLoadingFallback } from './components/PageLoadingFallback';
import { motion, AnimatePresence } from 'framer-motion';
import { DynamicSeoHead } from './components/DynamicSeoHead';
import { RoleRouteGuard } from './components/auth/RoleRouteGuard';
import { ErrorBoundary, IsolatedErrorBoundary, lazyWithRetry } from './components/common/ErrorBoundary';
import { initializeThemePreference } from './utils/themePreferences';
import { VoiceOrderAssistant } from './components/voice/VoiceOrderAssistant';
import { AdminWorkspaceWrapper } from './components/layout/AdminWorkspaceWrapper';
import { useRouteLayoutAudit } from './hooks/useRouteLayoutAudit';

// Code-split core guest pages (Eliminates static/dynamic overlap with DemoSandbox and shrinks initial mobile bundle)
const WelcomeLanding = lazyWithRetry(() => import('./pages/WelcomeLanding').then(m => ({ default: m.WelcomeLanding })));
const Menu = lazyWithRetry(() => import('./pages/Menu').then(m => ({ default: m.Menu })));
const DemoSandbox = lazyWithRetry(() => import('./pages/DemoSandbox').then(m => ({ default: m.DemoSandbox })));

// Code-split pages (Loaded on-demand with automatic retry to prevent chunk load failures)
const Home = lazyWithRetry(() => import('./pages/Home').then(m => ({ default: m.Home })));
const OfficeBoxService = lazyWithRetry(() => import('./pages/OfficeBoxService').then(m => ({ default: m.OfficeBoxService })));
const Heritage = lazyWithRetry(() => import('./pages/Heritage').then(m => ({ default: m.Heritage })));
const Reserve = lazyWithRetry(() => import('./pages/Reserve').then(m => ({ default: m.Reserve })));
const Contact = lazyWithRetry(() => import('./pages/Contact').then(m => ({ default: m.Contact })));
const Admin = lazyWithRetry(() => import('./pages/Admin').then(m => ({ default: m.Admin })));
const LegalAndPrivacy = lazyWithRetry(() => import('./pages/LegalAndPrivacy').then(m => ({ default: m.LegalAndPrivacy })));
const UserManual = lazyWithRetry(() => import('./pages/UserManual').then(m => ({ default: m.UserManual })));
const FeatureListDoc = lazyWithRetry(() => import('./pages/FeatureListDoc').then(m => ({ default: m.FeatureListDoc })));
const AccessDenied = lazyWithRetry(() => import('./pages/AccessDenied').then(m => ({ default: m.AccessDenied })));
const KitchenKds = lazyWithRetry(() => import('./pages/KitchenKds').then(m => ({ default: m.KitchenKds })));
const ManagerPanel = lazyWithRetry(() => import('./pages/ManagerPanel').then(m => ({ default: m.ManagerPanel })));
const DispatchPanel = lazyWithRetry(() => import('./pages/DispatchPanel').then(m => ({ default: m.DispatchPanel })));
const CashierPanel = lazyWithRetry(() => import('./pages/CashierPanel').then(m => ({ default: m.CashierPanel })));
const RegisterRestaurant = lazyWithRetry(() => import('./pages/RegisterRestaurant').then(m => ({ default: m.RegisterRestaurant })));
const ProductLanding = lazyWithRetry(() => import('./pages/ProductLanding').then(m => ({ default: m.ProductLanding })));
const PreLaunchVerification = lazyWithRetry(() => import('./pages/PreLaunchVerification').then(m => ({ default: m.PreLaunchVerification })));
const TestCredentialsSuite = lazyWithRetry(() => import('./pages/TestCredentialsSuite').then(m => ({ default: m.TestCredentialsSuite })));
const AnalyticsPage = lazyWithRetry(() => import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const OrderHistoryPage = lazyWithRetry(() => import('./pages/OrderHistoryPage').then(m => ({ default: m.OrderHistoryPage })));
const SystemScalabilityReportPage = lazyWithRetry(() => import('./pages/SystemScalabilityReportPage').then(m => ({ default: m.SystemScalabilityReportPage })));
const NotFoundPage = lazyWithRetry(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const ReconnectingPage = lazyWithRetry(() => import('./pages/ReconnectingPage').then(m => ({ default: m.ReconnectingPage })));
const PerformanceStressTestPage = lazyWithRetry(() => import('./pages/PerformanceStressTestPage').then(m => ({ default: m.PerformanceStressTestPage })));
const OrderStatusPage = lazyWithRetry(() => import('./pages/OrderStatusPage').then(m => ({ default: m.OrderStatusPage })));
const SuperAdminDashboard = lazyWithRetry(() => import('./pages/admin/super-admin/SuperAdminDashboard').then(m => ({ default: m.SuperAdminDashboard })));
const ArchitectureExplorerPage = lazyWithRetry(() => import('./pages/ArchitectureExplorerPage').then(m => ({ default: m.ArchitectureExplorerPage })));
import { ReconnectingOverlay } from './components/common/ReconnectingOverlay';
import { ActiveOrderBanner } from './components/orders/ActiveOrderBanner';
import { ServiceWorkerHealthCheck } from './components/pwa/ServiceWorkerHealthCheck';

// Scroll to Top on route change
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

// Root path redirector: displays the SaaS product landing page (ProductLanding)
// unless a specific table/tenant QR was scanned, in which case it opens the diner WelcomeLanding.
function RootRedirect() {
  const [searchParams] = useSearchParams();
  const hasQrContext = searchParams.get('tenant') || searchParams.get('table') || searchParams.get('t') || searchParams.get('r');
  
  if (hasQrContext) {
    return <WelcomeLanding />;
  }

  return <ProductLanding />;
}

function AppContent() {
  const location = useLocation();
  const [isGlobalVoiceOrderOpen, setIsGlobalVoiceOrderOpen] = useState(false);

  // Global listener for voice assistant triggered anywhere in the app
  useEffect(() => {
    const handleVoice = () => setIsGlobalVoiceOrderOpen(true);
    window.addEventListener('open-voice-order', handleVoice);
    return () => window.removeEventListener('open-voice-order', handleVoice);
  }, []);

  const pathname = location.pathname.toLowerCase();
  const search = location.search.toLowerCase();

  // 1. Strict Whitelist for Admin & Staff Operational Panels:
  // Guaranteed: NO diner navbar, NO diner footer, NO cart drawer, NO floating scanner, NO whatsapp
  const isAdminOrStaffWorkspace = 
    pathname.startsWith('/admin') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/owner') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/unified-dashboard') ||
    pathname.startsWith('/portal-dashboard') ||
    pathname.startsWith('/kitchen') ||
    pathname.startsWith('/dispatch') ||
    pathname.startsWith('/captain') ||
    pathname.startsWith('/cashier') ||
    pathname.startsWith('/cash') ||
    pathname.startsWith('/billing') ||
    pathname.startsWith('/manager') ||
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/sales-analytics') ||
    pathname.startsWith('/scalability') ||
    pathname.startsWith('/stress-test') ||
    pathname.startsWith('/performance-test') ||
    pathname.startsWith('/concurrency-test') ||
    pathname.startsWith('/architecture') ||
    pathname.startsWith('/system-design') ||
    pathname.startsWith('/3d-architecture');

  // Check if user is arriving via a table or tenant QR context (aligned with RootRedirect)
  const routeSearchParams = new URLSearchParams(search);
  const hasDinerTableParam = Boolean(
    routeSearchParams.get('table') ||
    routeSearchParams.get('qr') ||
    routeSearchParams.get('t') ||
    routeSearchParams.get('tenant') ||
    routeSearchParams.get('r')
  );

  // 2. Strict Whitelist for Diner Customer-Facing Experience:
  // NEVER true for admin or staff workspaces under any circumstances.
  // NEVER true for SaaS product landings, legal docs, or system verification tools.
  // ONLY true on consumer digital menu, table orders, order tracking, or table QR arrivals.
  const isDinerCustomerFacing = 
    !isAdminOrStaffWorkspace && 
    (
      pathname.startsWith('/menu') ||
      pathname.startsWith('/m/') ||
      pathname === '/demo' ||
      pathname.startsWith('/orders') ||
      pathname.startsWith('/order-') ||
      pathname.startsWith('/my-orders') ||
      pathname.startsWith('/status') ||
      pathname.startsWith('/track') ||
      pathname === '/home' ||
      pathname === '/reserve' ||
      pathname === '/heritage' ||
      pathname === '/office-box' ||
      pathname === '/contact' ||
      ((pathname === '/' || pathname.startsWith('/welcome')) && hasDinerTableParam)
    );

  // Diagnostic layout boundary audit: logs path and booleans to console on every navigation
  useRouteLayoutAudit(pathname, search, isAdminOrStaffWorkspace, isDinerCustomerFacing);

  // Initialize theme preference from localStorage on application startup
  useEffect(() => {
    initializeThemePreference();
  }, []);

  return (
    <div id="app-root-shell" className="min-h-screen bg-parchment flex flex-col justify-between selection:bg-saffron selection:text-white">
      <ReconnectingOverlay />
      <ServiceWorkerHealthCheck variant="banner" onlyWhenDegraded={true} />
      {isDinerCustomerFacing && <OfflineSyncIndicator />}
      {isDinerCustomerFacing && <ActiveOrderBanner />}
      
      <IsolatedErrorBoundary variant="minimal" title="Header notice">
        <DynamicSeoHead />
      </IsolatedErrorBoundary>

      {isDinerCustomerFacing && (
        <IsolatedErrorBoundary variant="minimal" title="Navigation bar unavailable">
          <Navbar />
        </IsolatedErrorBoundary>
      )}
      
      <main className="flex-grow">
        <ErrorBoundary variant="page" fallbackTitle="Page temporarily unavailable" fallbackMessage="An issue occurred while loading this view. You can reload this page or visit the digital menu.">
          <Suspense fallback={<PageLoadingFallback />}>
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              >
                <Routes location={location}>
                  {/* Diner & Table Entry */}
                  <Route path="/" element={<RootRedirect />} />
                  <Route path="/welcome" element={<WelcomeLanding />} />
                  <Route path="/qr" element={<Navigate to="/welcome" replace />} />
                  <Route path="/qr/:slug" element={<WelcomeLanding />} />
                  <Route path="/portal" element={<Navigate to="/welcome" replace />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route path="/menu/:slug" element={<Menu />} />
                  <Route path="/m/:slug" element={<Menu />} />
                  <Route path="/demo" element={<DemoSandbox />} />
                  <Route path="/orders" element={<OrderHistoryPage />} />
                  <Route path="/order-history" element={<Navigate to="/orders" replace />} />
                  <Route path="/my-orders" element={<Navigate to="/orders" replace />} />

                  {/* Real-Time Diner Order Status Tracking (Single canonical + redirects) */}
                  <Route path="/order-status" element={<OrderStatusPage />} />
                  <Route path="/order-status/:orderId" element={<OrderStatusPage />} />
                  <Route path="/status" element={<Navigate to="/order-status" replace />} />
                  <Route path="/status/:orderId" element={<OrderStatusPage />} />
                  <Route path="/track" element={<Navigate to="/order-status" replace />} />
                  <Route path="/track/:orderId" element={<OrderStatusPage />} />

                  {/* Super Admin Test Credentials Suite (Single canonical + redirects) */}
                  <Route path="/credentials" element={
                    <RoleRouteGuard allowedRoles={['super-admin']}>
                      <TestCredentialsSuite />
                    </RoleRouteGuard>
                  } />
                  <Route path="/testing" element={<Navigate to="/credentials" replace />} />
                  <Route path="/testing-panel" element={<Navigate to="/credentials" replace />} />
                  <Route path="/test-credentials" element={<Navigate to="/credentials" replace />} />
                  <Route path="/test-accounts" element={<Navigate to="/credentials" replace />} />

                  {/* SaaS Product Showcase & Onboarding */}
                  <Route path="/product" element={<ProductLanding />} />
                  <Route path="/platform" element={<Navigate to="/" replace />} />
                  <Route path="/register-restaurant" element={<RegisterRestaurant />} />
                  <Route path="/register" element={<Navigate to="/register-restaurant" replace />} />
                  <Route path="/onboard" element={<Navigate to="/register-restaurant" replace />} />
                  <Route path="/signup-restaurant" element={<Navigate to="/register-restaurant" replace />} />

                  {/* Pre-Launch Verification Diagnostic Suite */}
                  <Route path="/verify" element={<PreLaunchVerification />} />
                  <Route path="/preload-check" element={<Navigate to="/verify" replace />} />
                  <Route path="/diagnostics" element={<Navigate to="/verify" replace />} />

                  {/* Operational Terminals (Guarded by RoleRouteGuard, v2-ready) */}
                  <Route path="/kitchen-kds" element={
                    <RoleRouteGuard allowedRoles={['kitchen', 'manager', 'owner', 'admin']}>
                      <KitchenKds />
                    </RoleRouteGuard>
                  } />
                  <Route path="/kitchen" element={<Navigate to="/kitchen-kds" replace />} />
                  <Route path="/manager" element={
                    <RoleRouteGuard allowedRoles={['manager', 'owner', 'admin']}>
                      <ManagerPanel />
                    </RoleRouteGuard>
                  } />
                  <Route path="/dispatch" element={
                    <RoleRouteGuard allowedRoles={['dispatch', 'owner', 'admin']}>
                      <DispatchPanel />
                    </RoleRouteGuard>
                  } />
                  <Route path="/captain" element={<Navigate to="/dispatch" replace />} />
                  <Route path="/cashier" element={
                    <RoleRouteGuard allowedRoles={['cashier', 'owner', 'admin']}>
                      <CashierPanel />
                    </RoleRouteGuard>
                  } />
                  <Route path="/cash" element={<Navigate to="/cashier" replace />} />
                  <Route path="/billing" element={<Navigate to="/cashier" replace />} />
                  <Route path="/analytics" element={
                    <RoleRouteGuard allowedRoles={['owner', 'manager', 'admin']}>
                      <AnalyticsPage />
                    </RoleRouteGuard>
                  } />
                  <Route path="/sales-analytics" element={<Navigate to="/analytics" replace />} />
                  <Route path="/scalability" element={<SystemScalabilityReportPage />} />
                  <Route path="/scalability-report" element={<Navigate to="/scalability" replace />} />
                  <Route path="/admin/scalability" element={<Navigate to="/scalability" replace />} />

                  {/* Performance Stress Testing & Concurrency Auditor */}
                  <Route path="/stress-test" element={<PerformanceStressTestPage />} />
                  <Route path="/performance-test" element={<Navigate to="/stress-test" replace />} />
                  <Route path="/concurrency-test" element={<Navigate to="/stress-test" replace />} />

                  {/* Network Reconnecting & Offline Diagnostics */}
                  <Route path="/offline" element={<ReconnectingPage />} />
                  <Route path="/reconnecting" element={<Navigate to="/offline" replace />} />

                  {/* Restaurant Experience & Brand */}
                  <Route path="/home" element={<Home />} />
                  <Route path="/office-box" element={<OfficeBoxService />} />
                  <Route path="/heritage" element={<Heritage />} />
                  <Route path="/reserve" element={<Reserve />} />
                  <Route path="/contact" element={<Contact />} />

                  {/* Administrative Consoles & Unified Dashboard */}
                  <Route path="/dashboard" element={
                    <RoleRouteGuard allowedRoles={['owner', 'manager', 'dispatch', 'cashier', 'kitchen', 'admin', 'super-admin']}>
                      <AdminWorkspaceWrapper title="Unified Management Dashboard">
                        <Dashboard />
                      </AdminWorkspaceWrapper>
                    </RoleRouteGuard>
                  } />
                  <Route path="/dashboard/owner" element={
                    <RoleRouteGuard allowedRoles={['owner', 'admin']}>
                      <AdminWorkspaceWrapper title="Restaurant Owner Workspace">
                        <Dashboard forcedRole="owner" />
                      </AdminWorkspaceWrapper>
                    </RoleRouteGuard>
                  } />
                  <Route path="/dashboard/manager" element={
                    <RoleRouteGuard allowedRoles={['manager', 'owner', 'admin']}>
                      <AdminWorkspaceWrapper title="Operations Manager Dashboard">
                        <Dashboard forcedRole="manager" />
                      </AdminWorkspaceWrapper>
                    </RoleRouteGuard>
                  } />
                  <Route path="/dashboard/dispatch" element={
                    <RoleRouteGuard allowedRoles={['dispatch', 'owner', 'admin']}>
                      <AdminWorkspaceWrapper title="Dispatch Terminal">
                        <Dashboard forcedRole="dispatch" />
                      </AdminWorkspaceWrapper>
                    </RoleRouteGuard>
                  } />
                  <Route path="/dashboard/cashier" element={
                    <RoleRouteGuard allowedRoles={['cashier', 'owner', 'admin']}>
                      <AdminWorkspaceWrapper title="Cashier Terminal">
                        <Dashboard forcedRole="cashier" />
                      </AdminWorkspaceWrapper>
                    </RoleRouteGuard>
                  } />
                  <Route path="/dashboard/super-admin" element={<Navigate to="/super-admin" replace />} />
                  <Route path="/unified-dashboard" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/portal-dashboard" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/admin" element={
                    <AdminWorkspaceWrapper title="Restaurant Admin Workspace">
                      <Admin defaultMode="restaurant-workspace" />
                    </AdminWorkspaceWrapper>
                  } />
                  <Route path="/owner" element={<Navigate to="/admin" replace />} />
                  <Route path="/super-admin" element={
                    <AdminWorkspaceWrapper title="Super Admin Control Plane">
                      <SuperAdminDashboard />
                    </AdminWorkspaceWrapper>
                  } />
                  <Route path="/admin/super-admin" element={<Navigate to="/super-admin" replace />} />

                  {/* Documentation, Legal & Specifications */}
                  <Route path="/legal" element={<LegalAndPrivacy />} />
                  <Route path="/terms" element={<Navigate to="/legal" replace />} />
                  <Route path="/privacy" element={<Navigate to="/legal" replace />} />
                  <Route path="/manual" element={<UserManual />} />
                  <Route path="/docs" element={<Navigate to="/manual" replace />} />
                  <Route path="/feature-list" element={<FeatureListDoc />} />
                  <Route path="/features" element={<Navigate to="/feature-list" replace />} />
                  <Route path="/spec" element={<Navigate to="/feature-list" replace />} />
                  <Route path="/architecture" element={<ArchitectureExplorerPage />} />
                  <Route path="/system-design" element={<Navigate to="/architecture" replace />} />
                  <Route path="/3d-architecture" element={<Navigate to="/architecture" replace />} />

                  {/* Security Access Control */}
                  <Route path="/access-denied" element={<AccessDenied />} />
                  <Route path="/403" element={<Navigate to="/access-denied" replace />} />
                  <Route path="/unauthorized" element={<Navigate to="/access-denied" replace />} />

                  {/* Backward compatibility redirects */}
                  <Route path="/about" element={<Navigate to="/heritage" replace />} />
                  <Route path="/gallery" element={<Navigate to="/heritage" replace />} />
                  <Route path="/journal" element={<Navigate to="/heritage" replace />} />

                  {/* Dedicated 404 Not Found Handling */}
                  <Route path="/404" element={<NotFoundPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </ErrorBoundary>
      </main>

      {isDinerCustomerFacing && (
        <IsolatedErrorBoundary variant="minimal">
          <Footer />
        </IsolatedErrorBoundary>
      )}
      {isDinerCustomerFacing && <WhatsAppButton />}
      
      {isDinerCustomerFacing && (
        <IsolatedErrorBoundary variant="minimal" title="Cart Drawer">
          <CartDrawer />
        </IsolatedErrorBoundary>
      )}

      <IsolatedErrorBoundary variant="minimal" title="Authentication Modal">
        <AuthModal />
      </IsolatedErrorBoundary>

      {/* Floating QR Code Camera Scanner (Strictly Diner Customer Pages) */}
      {isDinerCustomerFacing && (
        <IsolatedErrorBoundary variant="minimal" title="Floating QR Scanner">
          <FloatingQrScanner />
        </IsolatedErrorBoundary>
      )}

      {/* Global Voice-Controlled Ordering Modal (Browser-native Web Speech API, 100% Free) */}
      {isDinerCustomerFacing && (
        <IsolatedErrorBoundary variant="minimal" title="Voice Order Assistant">
          <VoiceOrderAssistant
            isOpen={isGlobalVoiceOrderOpen}
            onClose={() => setIsGlobalVoiceOrderOpen(false)}
          />
        </IsolatedErrorBoundary>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmDialogProvider>
        <LanguageProvider>
          <MenuProvider>
            <AuthProvider>
              <SecurityProvider>
                <CartProvider>
                  <BrowserRouter>
                    <ScrollToTop />
                    <AppContent />
                  </BrowserRouter>
                </CartProvider>
              </SecurityProvider>
            </AuthProvider>
          </MenuProvider>
        </LanguageProvider>
      </ConfirmDialogProvider>
    </ToastProvider>
  );
}
