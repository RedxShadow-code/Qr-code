import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, AppUserRole } from '../../context/AuthContext';
import { PageLoadingFallback } from '../PageLoadingFallback';

export interface RoleGuardOptions {
  allowedRoles: AppUserRole[];
  allowSuperAdminBypass?: boolean;
  allowOwnerBypassForStaffRoles?: boolean;
  fallbackPath?: string;
}

interface RoleRouteGuardProps extends RoleGuardOptions {
  children: React.ReactNode;
}

/**
 * Route wrapper that strictly enforces role-based access control based on AuthContext.
 * If unauthorized, immediately redirects to /access-denied with audit query parameters.
 */
export const RoleRouteGuard: React.FC<RoleGuardOptions & { children: React.ReactNode }> = ({
  allowedRoles,
  allowSuperAdminBypass = false,
  allowOwnerBypassForStaffRoles = true,
  fallbackPath = '/access-denied',
  children
}) => {
  const { user, isSuperAdmin, isFirebaseReady } = useAuth();
  const location = useLocation();

  // Allow read-only Kitchen KDS Sandbox when explicitly requested via /kitchen*?demo=true
  const isKitchenDemoSandbox =
    (location.pathname === '/kitchen' || location.pathname === '/kitchen-kds') &&
    new URLSearchParams(location.search).get('demo') === 'true';

  if (isKitchenDemoSandbox) {
    return <>{children}</>;
  }

  // Show branded loading state only if session is not yet loaded and no cached user exists
  if (!isFirebaseReady && !user) {
    return (
      <PageLoadingFallback
        fullScreen
        message="Verifying security privileges..."
        sublabel="Checking role permissions"
      />
    );
  }

  // Derive effective role from AuthContext user or active staff session
  let effectiveRole: AppUserRole | undefined = user?.role;
  let isSuper = isSuperAdmin || user?.isSuperAdmin || user?.role === 'super-admin';

  const userEmail = user?.email?.toLowerCase();
  if (
    userEmail === 'officialgungungupta13@gmail.com' ||
    userEmail === 'admin@sriharivansh.com' ||
    userEmail === 'admin@foodbite.app'
  ) {
    effectiveRole = 'super-admin';
    isSuper = true;
  }

  if (!effectiveRole || effectiveRole === 'guest' || effectiveRole === 'user') {
    try {
      const staffRaw = localStorage.getItem('shk_active_staff_session');
      if (staffRaw) {
        const staff = JSON.parse(staffRaw);
        if (staff?.role) {
          effectiveRole = staff.role as AppUserRole;
          if (
            staff.role === 'super-admin' ||
            staff.email?.toLowerCase() === 'officialgungungupta13@gmail.com' ||
            staff.email?.toLowerCase() === 'admin@sriharivansh.com' ||
            staff.email?.toLowerCase() === 'admin@foodbite.app'
          ) {
            isSuper = true;
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // Not authenticated
  if (!effectiveRole || effectiveRole === 'guest' || effectiveRole === 'user') {
    const searchParams = new URLSearchParams({
      reason: 'role_unauthorized',
      required: allowedRoles.join(','),
      path: location.pathname + location.search,
      currentRole: effectiveRole || 'unauthenticated'
    });
    return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
  }

  // Strict Tenant Isolation: Super Admin CANNOT enter restaurant website admin/management panels
  if (isSuper && !allowedRoles.includes('super-admin') && !allowSuperAdminBypass) {
    const searchParams = new URLSearchParams({
      reason: 'super_admin_tenant_isolation',
      required: allowedRoles.join(', '),
      path: location.pathname + location.search,
      currentRole: 'super-admin'
    });
    return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
  }

  // Super Admin explicit route clearance (only when opted in)
  if (allowSuperAdminBypass && isSuper) {
    return <>{children}</>;
  }

  // Restaurant Owner bypass for departmental staff roles
  const isStaffRole = allowedRoles.some(r => ['manager', 'dispatch', 'cashier', 'kitchen', 'waiter'].includes(r));
  if (allowOwnerBypassForStaffRoles && isStaffRole && (effectiveRole === 'owner' || effectiveRole === 'admin')) {
    return <>{children}</>;
  }

  // Direct role authorization check
  const isAuthorized = allowedRoles.includes(effectiveRole);

  if (!isAuthorized) {
    const searchParams = new URLSearchParams({
      reason: 'role_unauthorized',
      required: allowedRoles.join(', '),
      path: location.pathname + location.search,
      currentRole: effectiveRole
    });
    return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
  }

  return <>{children}</>;
};

/**
 * Higher-Order Component (HOC) version of the Role Route Guard.
 * Usage:
 *   const ProtectedManagerDashboard = withRoleGuard(ManagerDashboardView, ['manager', 'owner']);
 */
export function withRoleGuard<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles: AppUserRole[],
  options?: Omit<RoleGuardOptions, 'allowedRoles'>
): React.FC<P> {
  const GuardedComponent: React.FC<P> = (props: P) => {
    return (
      <RoleRouteGuard allowedRoles={allowedRoles} {...options}>
        <Component {...props} />
      </RoleRouteGuard>
    );
  };

  GuardedComponent.displayName = `withRoleGuard(${Component.displayName || Component.name || 'Component'})`;
  return GuardedComponent;
}
