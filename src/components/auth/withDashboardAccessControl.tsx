import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, AppUserRole } from '../../context/AuthContext';
import { PageLoadingFallback } from '../PageLoadingFallback';

export interface DashboardAccessControlOptions {
  allowedRoles?: AppUserRole[];
  allowElevatedBypass?: boolean; // Owner & Super-Admin bypass
  fallbackPath?: string; // Redirect target on unauthorized access
}

/**
 * withDashboardAccessControl - High-Order Component (HOC)
 * Enforces role-based dashboard view access control based on AuthContext roles.
 * Redirects unauthenticated or unauthorized users to /access-denied with audit query params.
 */
export function withDashboardAccessControl<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  allowedRoles: AppUserRole[] = ['owner', 'admin', 'manager', 'dispatch', 'cashier', 'super-admin'],
  options: DashboardAccessControlOptions = {}
): React.FC<P> {
  const {
    allowElevatedBypass = true,
    fallbackPath = '/access-denied'
  } = options;

  const GuardedDashboardComponent: React.FC<P> = (props: P) => {
    const { user, isSuperAdmin, isFirebaseReady } = useAuth();
    const location = useLocation();

    // 1. Session verification & hydration branded loader
    if (!isFirebaseReady) {
      return (
        <PageLoadingFallback
          fullScreen
          message="Verifying dashboard security access..."
          sublabel="Confirming workspace clearance"
        />
      );
    }

    // 2. Unauthenticated or generic diner guest
    if (!user || user.role === 'guest' || user.role === 'user') {
      const searchParams = new URLSearchParams({
        reason: 'unauthenticated_dashboard',
        required: allowedRoles.join(', '),
        path: location.pathname + location.search,
        currentRole: user?.role || 'unauthenticated'
      });
      return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
    }

    // 3. Super Admin isolation guard: only enter super-admin routes, never restaurant operational panels
    if (isSuperAdmin || user.role === 'super-admin') {
      if (allowedRoles.includes('super-admin')) {
        return <WrappedComponent {...props} />;
      }
      const searchParams = new URLSearchParams({
        reason: 'super_admin_tenant_isolation',
        required: allowedRoles.join(', '),
        path: location.pathname + location.search,
        currentRole: 'super-admin'
      });
      return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
    }

    // 4. Restaurant Owner bypass for departmental staff roles
    const isStaffRole = allowedRoles.some(r => ['manager', 'dispatch', 'cashier', 'kitchen'].includes(r));
    if (allowElevatedBypass && isStaffRole && (user.role === 'owner' || user.role === 'admin')) {
      return <WrappedComponent {...props} />;
    }

    // 5. Role authorization check
    const isAuthorized = allowedRoles.includes(user.role);
    if (!isAuthorized) {
      const searchParams = new URLSearchParams({
        reason: 'role_unauthorized',
        required: allowedRoles.join(', '),
        path: location.pathname + location.search,
        currentRole: user.role
      });
      return <Navigate to={`${fallbackPath}?${searchParams.toString()}`} replace />;
    }

    return <WrappedComponent {...props} />;
  };

  GuardedDashboardComponent.displayName = `withDashboardAccessControl(${
    WrappedComponent.displayName || WrappedComponent.name || 'Component'
  })`;

  return GuardedDashboardComponent;
}

export default withDashboardAccessControl;
