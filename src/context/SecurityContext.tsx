import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useMenu } from './MenuContext';
import { ShieldAlert, Lock, ArrowLeft, Building2 } from 'lucide-react';

export class CrossTenantAccessError extends Error {
  resourceRestaurantId: string;
  userAssignedRestaurantId: string | null;

  constructor(resourceRestaurantId: string, userAssignedRestaurantId: string | null, resourceName?: string) {
    super(
      `Cross-Tenant Access Denied: User assigned to restaurant '${userAssignedRestaurantId || 'none'}' cannot access ${resourceName ? `resource '${resourceName}' belonging to` : 'data for'} restaurant '${resourceRestaurantId}'.`
    );
    this.name = 'CrossTenantAccessError';
    this.resourceRestaurantId = resourceRestaurantId;
    this.userAssignedRestaurantId = userAssignedRestaurantId;
  }
}

export interface SecurityContextType {
  /**
   * The active restaurant identifier in the current context
   */
  currentRestaurantId: string;
  /**
   * The authenticated user's explicitly assigned restaurant ID (null if unassigned or super-admin)
   */
  userAssignedRestaurantId: string | null;
  /**
   * Whether the authenticated session has platform-wide Super Admin authority
   */
  isSuperAdmin: boolean;
  /**
   * Whether the current active restaurant is authorized for the user
   */
  isTenantAuthorized: boolean;
  /**
   * Validates if the authenticated user has rights to access data belonging to targetRestaurantId
   */
  validateAccess: (targetRestaurantId: string) => boolean;
  /**
   * Asserts access to targetRestaurantId, throwing a CrossTenantAccessError if unauthorized
   */
  assertAccess: (targetRestaurantId: string, resourceName?: string) => void;
  /**
   * Safe boolean check for resource access
   */
  canAccess: (targetRestaurantId: string) => boolean;
  /**
   * Active security violation message if any was encountered
   */
  securityError: string | null;
  /**
   * Clear active security error
   */
  clearSecurityError: () => void;
}

const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

export const SecurityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isSuperAdmin: authIsSuperAdmin } = useAuth();
  const { activeTenant, logAuditEvent } = useMenu();
  const [securityError, setSecurityError] = useState<string | null>(null);

  // Check if session has Super Admin authorization
  const isSuperAdmin = Boolean(
    authIsSuperAdmin || 
    user?.isSuperAdmin || 
    user?.role === 'super-admin' || 
    user?.email?.toLowerCase() === 'admin@sriharivansh.com'
  );

  // Determine user's assigned restaurant ID
  const userAssignedRestaurantId = useMemo<string | null>(() => {
    if (isSuperAdmin) return null; // Super admin is tenant-agnostic
    const assigned = (user as any)?.restaurantId || (user as any)?.tenantId;
    if (assigned) return assigned;
    // Default fallback to activeTenant ID for owner/kitchen demo sessions
    return activeTenant?.id || 'sri-harivansh';
  }, [user, isSuperAdmin, activeTenant?.id]);

  const currentRestaurantId = activeTenant?.id || 'sri-harivansh';

  // Validation function: checks if user has permission for resource's restaurantId
  const validateAccess = (targetRestaurantId: string): boolean => {
    if (!targetRestaurantId) return true;
    if (isSuperAdmin) return true; // Super admins can access any tenant
    
    // Non-super-admins must match their assigned restaurant ID
    if (userAssignedRestaurantId && userAssignedRestaurantId !== targetRestaurantId) {
      return false;
    }
    return true;
  };

  const canAccess = (targetRestaurantId: string): boolean => {
    return validateAccess(targetRestaurantId);
  };

  // Assertion function: throws error & logs security incident if unauthorized
  const assertAccess = (targetRestaurantId: string, resourceName?: string): void => {
    if (!validateAccess(targetRestaurantId)) {
      const err = new CrossTenantAccessError(targetRestaurantId, userAssignedRestaurantId, resourceName);
      setSecurityError(err.message);

      // Record security incident in the audit trail
      if (logAuditEvent) {
        logAuditEvent({
          actionType: 'security_policy_change',
          actionTitle: 'Cross-Tenant Access Blocked',
          actorName: user?.email ? `Staff (${user.email})` : 'Anonymous Request',
          actorEmail: user?.email || undefined,
          actorRole: 'staff',
          targetEntity: targetRestaurantId,
          summary: `Security violation: Blocked cross-tenant access attempt by user '${user?.email || 'anonymous'}' (assigned: ${userAssignedRestaurantId || 'none'}) on restaurant '${targetRestaurantId}' resource '${resourceName || 'general'}'.`,
          severity: 'critical',
          metadata: {
            targetRestaurantId,
            userAssignedRestaurantId,
            resourceName,
            timestamp: new Date().toISOString()
          }
        });
      }

      console.error('[SecurityContext]', err.message);
      throw err;
    }
  };

  const isTenantAuthorized = validateAccess(currentRestaurantId);

  return (
    <SecurityContext.Provider value={{
      currentRestaurantId,
      userAssignedRestaurantId,
      isSuperAdmin,
      isTenantAuthorized,
      validateAccess,
      assertAccess,
      canAccess,
      securityError,
      clearSecurityError: () => setSecurityError(null)
    }}>
      {children}
    </SecurityContext.Provider>
  );
};

export const useTenantSecurity = (): SecurityContextType => {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useTenantSecurity must be used within a SecurityProvider');
  }
  return context;
};

export const useSecurityContext = useTenantSecurity;

/**
 * TenantSecurityBoundary Component
 * Protects child components from cross-tenant data access.
 * If user lacks authorization for the resourceRestaurantId, displays a security warning state.
 */
interface TenantSecurityBoundaryProps {
  resourceRestaurantId: string;
  resourceName?: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export const TenantSecurityBoundary: React.FC<TenantSecurityBoundaryProps> = ({
  resourceRestaurantId,
  resourceName,
  fallback,
  children
}) => {
  const { validateAccess, userAssignedRestaurantId, isSuperAdmin } = useTenantSecurity();
  const isAllowed = validateAccess(resourceRestaurantId);

  if (isAllowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="p-6 sm:p-8 bg-rose-50 border-2 border-rose-300 rounded-3xl text-rose-950 space-y-4 my-4 max-w-2xl mx-auto shadow-md">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-rose-600 text-white rounded-2xl shadow-sm">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-yatra text-lg text-rose-950">Cross-Tenant Access Restricted</h3>
          <p className="font-dm text-xs text-rose-800">
            Security Context Isolation Guard • Zero-Trust Policy Enforced
          </p>
        </div>
      </div>

      <div className="p-4 bg-white/90 rounded-2xl border border-rose-200 text-xs font-dm space-y-2">
        <p className="font-semibold text-rose-900">
          You do not have authorization to view or manipulate data belonging to restaurant:
        </p>
        <div className="font-mono bg-rose-100/60 p-2 rounded-xl text-[11px] text-rose-900">
          Requested Restaurant ID: <strong>{resourceRestaurantId}</strong>
          {resourceName && <span> ({resourceName})</span>}
        </div>
        <div className="font-mono bg-slate-100 p-2 rounded-xl text-[11px] text-slate-800">
          Your Assigned Restaurant ID: <strong>{userAssignedRestaurantId || 'None (Unauthorized)'}</strong>
        </div>
        <p className="text-charcoal/70 text-[11px] pt-1">
          If you require access to this restaurant instance, please contact the Platform Super Administrator.
        </p>
      </div>

      <div className="pt-2 flex items-center justify-end">
        <button
          type="button"
          onClick={() => window.location.href = '/admin'}
          className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to My Restaurant Workspace</span>
        </button>
      </div>
    </div>
  );
};
