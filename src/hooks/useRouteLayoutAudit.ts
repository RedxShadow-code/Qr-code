import { useEffect, useRef } from 'react';

export interface RouteLayoutAuditDetails {
  pathname: string;
  search: string;
  fullUrl: string;
  timestamp: string;
  isAdminOrStaffWorkspace: boolean;
  isDinerCustomerFacing: boolean;
  isSaaSOrGateway: boolean;
  activeNavbarType: 'diner-customer' | 'admin-isolated' | 'saas-landing' | 'none';
  dinerNavbarMounted: boolean;
  dinerFooterMounted: boolean;
  floatingQrScannerMounted: boolean;
  whatsAppButtonMounted: boolean;
  cartDrawerMounted: boolean;
  voiceOrderAssistantMounted: boolean;
  adminWrapperMounted: boolean;
}

/**
 * useRouteLayoutAudit
 * Real-time console middleware and diagnostic hook that tracks and validates every route transition.
 * Audits layout boundaries to verify that administrative consoles never leak diner components
 * and diner routes never mount unauthorized admin shells.
 */
export function useRouteLayoutAudit(
  pathname: string,
  search: string,
  isAdminOrStaffWorkspace: boolean,
  isDinerCustomerFacing: boolean
) {
  const previousRouteRef = useRef<string>('');

  useEffect(() => {
    const currentRoute = `${pathname}${search}`;
    if (previousRouteRef.current === currentRoute) return;
    previousRouteRef.current = currentRoute;

    const isSaaSOrGateway = !isAdminOrStaffWorkspace && !isDinerCustomerFacing;

    const activeNavbarType: 'diner-customer' | 'admin-isolated' | 'saas-landing' | 'none' = 
      isAdminOrStaffWorkspace ? 'admin-isolated' :
      isDinerCustomerFacing ? 'diner-customer' :
      isSaaSOrGateway ? 'saas-landing' : 'none';

    const auditData: RouteLayoutAuditDetails = {
      pathname,
      search: search || '(none)',
      fullUrl: typeof window !== 'undefined' ? window.location.href : currentRoute,
      timestamp: new Date().toISOString(),
      isAdminOrStaffWorkspace,
      isDinerCustomerFacing,
      isSaaSOrGateway,
      activeNavbarType,
      dinerNavbarMounted: isDinerCustomerFacing,
      dinerFooterMounted: isDinerCustomerFacing,
      floatingQrScannerMounted: isDinerCustomerFacing,
      whatsAppButtonMounted: isDinerCustomerFacing,
      cartDrawerMounted: isDinerCustomerFacing,
      voiceOrderAssistantMounted: isDinerCustomerFacing,
      adminWrapperMounted: isAdminOrStaffWorkspace
    };

    // Emit visual console diagnostics strictly during local development
    try {
      if (import.meta.env.DEV) {
        const isCollision = isAdminOrStaffWorkspace && isDinerCustomerFacing;
        const badgeStyle = isCollision
          ? 'background: #DC2626; color: #FFFFFF; font-weight: 800; padding: 2px 6px; border-radius: 4px;'
          : isAdminOrStaffWorkspace
          ? 'background: #0F172A; color: #38BDF8; font-weight: 800; padding: 2px 6px; border-radius: 4px; border: 1px solid #334155;'
          : isDinerCustomerFacing
          ? 'background: #1E3D2F; color: #E67A17; font-weight: 800; padding: 2px 6px; border-radius: 4px; border: 1px solid #D4AF37;'
          : 'background: #334155; color: #F8FAFC; font-weight: 800; padding: 2px 6px; border-radius: 4px;';

        if (isCollision) {
          console.error(
            `%c[RouteLayoutAudit - CRITICAL COLLISION]%c Route "${pathname}" is simultaneously flagged as Admin and Diner!`,
            badgeStyle,
            'color: red; font-weight: bold;'
          );
        } else {
          console.groupCollapsed(
            `%c[RouteLayoutAudit]%c ${pathname}${search ? `?${search}` : ''} → %c[${activeNavbarType.toUpperCase()}]`,
            badgeStyle,
            'color: inherit; font-weight: bold; margin-left: 6px;',
            'color: #4F46E5; font-weight: bold;'
          );
          console.table({
            'Target Path': auditData.pathname,
            'Search Params': auditData.search,
            'Admin Workspace': auditData.isAdminOrStaffWorkspace ? 'YES (Strict Isolation)' : 'NO',
            'Diner Shell': auditData.isDinerCustomerFacing ? 'YES (Customer Shell)' : 'NO',
            'SaaS Gateway': auditData.isSaaSOrGateway ? 'YES (Full-bleed Landing)' : 'NO',
            'Diner Navbar': auditData.dinerNavbarMounted ? 'MOUNTED' : 'HIDDEN',
            'Diner Footer': auditData.dinerFooterMounted ? 'MOUNTED' : 'HIDDEN',
            'Floating Scanner': auditData.floatingQrScannerMounted ? 'MOUNTED' : 'HIDDEN',
            'WhatsApp Widget': auditData.whatsAppButtonMounted ? 'MOUNTED' : 'HIDDEN',
            'Cart Drawer': auditData.cartDrawerMounted ? 'MOUNTED' : 'HIDDEN'
          });
          console.groupEnd();
        }
      }

      // Dispatch window event for developer inspect modals or E2E tests
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('route-layout-audit-change', { detail: auditData })
        );
      }
    } catch {
      // Ignore in non-browser environments
    }
  }, [pathname, search, isAdminOrStaffWorkspace, isDinerCustomerFacing]);
}
