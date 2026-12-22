import React, { ReactNode } from 'react';
import { IsolatedErrorBoundary } from '../common/ErrorBoundary';

interface AdminWorkspaceWrapperProps {
  children: ReactNode;
  title?: string;
  badge?: string;
}

/**
 * AdminWorkspaceWrapper
 * Strict layout isolation boundary for all Administrative and Staff operational paths.
 * Enforces zero customer navbar/footer bleed, isolated error handling, and dedicated styling.
 */
export const AdminWorkspaceWrapper: React.FC<AdminWorkspaceWrapperProps> = ({ 
  children,
  title = 'Administrative Console'
}) => {
  return (
    <div 
      id="admin-workspace-isolated-shell" 
      className="admin-workspace-root min-h-screen w-full flex flex-col bg-slate-950 text-slate-100 select-none antialiased"
      data-workspace-type="administrative-control"
    >
      <IsolatedErrorBoundary 
        title={`${title} Notice`} 
        message="A component inside this administrative module encountered an issue. The platform control plane remains active."
      >
        <div className="flex-1 w-full">
          {children}
        </div>
      </IsolatedErrorBoundary>
    </div>
  );
};
