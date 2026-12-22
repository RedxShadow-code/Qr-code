import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  X, 
  AlertTriangle, 
  Info, 
  CheckCircle2, 
  ShieldAlert, 
  ArrowRight, 
  Clock, 
  User, 
  Building2, 
  Layers, 
  RotateCcw,
  FileSpreadsheet,
  FileJson
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { AuditLogEntry, AuditSeverity, AuditActionType } from '../../types/auditLog';

interface AuditLogViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  scopeTenantId?: string; // If provided, limits to this tenant; if undefined/empty, allows multi-tenant filter
}

export const AuditLogViewerModal: React.FC<AuditLogViewerModalProps> = ({
  isOpen,
  onClose,
  scopeTenantId
}) => {
  const { auditLogs, tenants, activeTenant, clearAuditLogs } = useMenu();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedActionType, setSelectedActionType] = useState<string>('all');
  const [selectedTenantFilter, setSelectedTenantFilter] = useState<string>(scopeTenantId || 'all');
  const [selectedLogDetail, setSelectedLogDetail] = useState<AuditLogEntry | null>(null);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      // Tenant scope
      if (scopeTenantId && log.tenantId !== scopeTenantId) return false;
      if (!scopeTenantId && selectedTenantFilter !== 'all' && log.tenantId !== selectedTenantFilter) return false;

      // Severity
      if (selectedSeverity !== 'all' && log.severity !== selectedSeverity) return false;

      // Action type
      if (selectedActionType !== 'all' && log.actionType !== selectedActionType) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTarget = log.targetEntity?.toLowerCase().includes(q);
        const matchesTitle = log.actionTitle?.toLowerCase().includes(q);
        const matchesSummary = log.summary?.toLowerCase().includes(q);
        const matchesActor = log.actorName?.toLowerCase().includes(q);
        const matchesTenant = log.tenantName?.toLowerCase().includes(q);
        const matchesIp = log.ipAddress?.toLowerCase().includes(q);
        return matchesTarget || matchesTitle || matchesSummary || matchesActor || matchesTenant || matchesIp;
      }

      return true;
    });
  }, [auditLogs, scopeTenantId, selectedTenantFilter, selectedSeverity, selectedActionType, searchQuery]);

  if (!isOpen) return null;

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Timestamp', 'Tenant Name', 'Tenant ID', 'Actor', 'Role', 'Action Title', 'Action Type', 'Target Entity', 'Summary', 'Severity', 'IP Address'];
    const rows = filteredLogs.map(l => [
      `"${new Date(l.timestamp).toLocaleString()}"`,
      `"${l.tenantName || ''}"`,
      `"${l.tenantId}"`,
      `"${l.actorName}"`,
      `"${l.actorRole}"`,
      `"${l.actionTitle}"`,
      `"${l.actionType}"`,
      `"${l.targetEntity}"`,
      `"${(l.summary || '').replace(/"/g, '""')}"`,
      `"${l.severity}"`,
      `"${l.ipAddress || 'N/A'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `saas_audit_log_${scopeTenantId || 'platform'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `saas_audit_log_${scopeTenantId || 'platform'}_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getSeverityBadge = (sev: AuditSeverity) => {
    switch (sev) {
      case 'critical':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">Critical</span>;
      case 'warning':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">Warning</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">Info</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div className="bg-parchment-light border border-gold/40 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-6 bg-charcoal text-parchment flex items-center justify-between border-b border-gold/30 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-saffron/20 border border-saffron/40 flex items-center justify-center text-saffron">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-lg sm:text-xl font-bold text-parchment">
                  Centralized Audit Trail & Activity Log
                </h2>
                <span className="text-xs bg-saffron/20 text-saffron border border-saffron/40 px-2 py-0.5 rounded-full font-mono font-bold">
                  {filteredLogs.length} entries
                </span>
              </div>
              <p className="text-xs text-parchment/60 mt-0.5">
                {scopeTenantId 
                  ? `Tracking mutations and actions for ${activeTenant?.name || scopeTenantId}`
                  : 'Platform-wide immutable accountability ledger across all restaurant instances'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-charcoal-light hover:bg-charcoal-light/80 text-parchment border border-gold/30 rounded-lg text-xs font-semibold transition-colors"
              title="Download CSV report"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleExportJSON}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-charcoal-light hover:bg-charcoal-light/80 text-parchment border border-gold/30 rounded-lg text-xs font-semibold transition-colors"
              title="Download JSON report"
            >
              <FileJson className="w-3.5 h-3.5 text-sky-400" />
              <span>JSON</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-parchment/60 hover:text-parchment hover:bg-charcoal-light rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 bg-white border-b border-gold/20 flex flex-wrap items-center gap-3 shrink-0">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-charcoal/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by action, dish, actor, entity or IP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-parchment-light border border-gold/30 rounded-lg focus:outline-none focus:border-saffron font-medium text-charcoal"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-charcoal/50 hover:text-charcoal"
              >
                ✕
              </button>
            )}
          </div>

          {/* Tenant Selector (if multi-tenant) */}
          {!scopeTenantId && (
            <div className="flex items-center gap-1.5 text-xs">
              <Building2 className="w-3.5 h-3.5 text-charcoal/50" />
              <select
                value={selectedTenantFilter}
                onChange={(e) => setSelectedTenantFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-parchment-light border border-gold/30 rounded-lg text-xs font-medium text-charcoal"
              >
                <option value="all">All Restaurants ({tenants.length})</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Severity filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-charcoal/50" />
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="px-2.5 py-1.5 bg-parchment-light border border-gold/30 rounded-lg text-xs font-medium text-charcoal"
            >
              <option value="all">All Severities</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Action Type filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <select
              value={selectedActionType}
              onChange={(e) => setSelectedActionType(e.target.value)}
              className="px-2.5 py-1.5 bg-parchment-light border border-gold/30 rounded-lg text-xs font-medium text-charcoal"
            >
              <option value="all">All Actions</option>
              <option value="dish_86_toggle">86 Out of Stock</option>
              <option value="price_change">Price Adjustments</option>
              <option value="menu_item_create">Menu Item Add</option>
              <option value="menu_item_update">Menu Item Edit</option>
              <option value="menu_item_delete">Menu Item Delete</option>
              <option value="category_create">Category Updates</option>
              <option value="order_status_update">Kitchen Dispatch</option>
              <option value="tenant_status_change">Suspension/Status</option>
              <option value="feature_entitlement_update">Feature Entitlements</option>
            </select>
          </div>
        </div>

        {/* Audit Log Table / List Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gold/30 p-8 space-y-3">
              <History className="w-12 h-12 text-charcoal/20 mx-auto" />
              <p className="text-sm font-bold text-charcoal">No audit records found matching your filters</p>
              <p className="text-xs text-charcoal/60">Try clearing the search query or adjusting the selected criteria.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSeverity('all');
                  setSelectedActionType('all');
                  setSelectedTenantFilter(scopeTenantId || 'all');
                }}
                className="px-3 py-1.5 bg-saffron/20 hover:bg-saffron/30 text-saffron-dark font-bold text-xs rounded-lg transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLogs.map(log => (
                <div
                  key={log.id}
                  onClick={() => setSelectedLogDetail(log)}
                  className={`p-4 rounded-xl border bg-white hover:border-gold/60 transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    log.severity === 'critical' 
                      ? 'border-rose-200 hover:bg-rose-50/30' 
                      : log.severity === 'warning' 
                      ? 'border-amber-200 hover:bg-amber-50/30' 
                      : 'border-gold/20 hover:bg-parchment-light/40'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 shrink-0">
                      {getSeverityBadge(log.severity)}
                    </div>
                    
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-charcoal">
                          {log.actionTitle}
                        </span>
                        <span className="font-mono text-[11px] text-charcoal/60 bg-parchment px-1.5 py-0.5 rounded border border-gold/20">
                          {log.targetEntity}
                        </span>
                        {!scopeTenantId && (
                          <span className="text-[10px] text-forest-dark font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            {log.tenantName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-charcoal/80 line-clamp-1">
                        {log.summary}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-charcoal/60 font-mono">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-gold" />
                          <span>{log.actorName}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-charcoal/40" />
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </span>
                        {log.ipAddress && (
                          <>
                            <span>•</span>
                            <span className="text-charcoal/40">IP: {log.ipAddress}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="text-xs font-bold text-saffron hover:underline">
                      View Diff →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-parchment border-t border-gold/30 flex items-center justify-between text-xs text-charcoal/60 shrink-0">
          <span>Audit entries are immutable and timestamped in UTC.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-charcoal text-parchment rounded-lg text-xs font-bold hover:bg-charcoal-light transition-colors"
          >
            Close Viewer
          </button>
        </div>

        {/* Deep Diff / Inspector Sub-Modal */}
        {selectedLogDetail && (
          <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-gold/50 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gold/20">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-saffron" />
                  <h3 className="font-serif text-base font-bold text-charcoal">Audit Entry Inspector</h3>
                </div>
                <button
                  onClick={() => setSelectedLogDetail(null)}
                  className="text-charcoal/50 hover:text-charcoal font-bold text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[10px] uppercase font-bold text-charcoal/50">Action</label>
                  <p className="text-sm font-bold text-charcoal">{selectedLogDetail.actionTitle} ({selectedLogDetail.actionType})</p>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-charcoal/50">Target Entity</label>
                  <p className="font-mono text-xs font-semibold text-charcoal bg-parchment-light p-2 rounded border border-gold/20">
                    {selectedLogDetail.targetEntity} {selectedLogDetail.entityId ? `[ID: ${selectedLogDetail.entityId}]` : ''}
                  </p>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-charcoal/50">Summary & Intent</label>
                  <p className="text-xs text-charcoal/80 bg-parchment-light/60 p-2.5 rounded border border-gold/20">
                    {selectedLogDetail.summary}
                  </p>
                </div>

                {(selectedLogDetail.previousValue !== undefined || selectedLogDetail.newValue !== undefined) && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg">
                      <span className="text-[10px] font-bold uppercase text-rose-800 block mb-1">Previous Value</span>
                      <pre className="text-[11px] font-mono text-rose-950 whitespace-pre-wrap break-all">
                        {typeof selectedLogDetail.previousValue === 'object' 
                          ? JSON.stringify(selectedLogDetail.previousValue, null, 2) 
                          : String(selectedLogDetail.previousValue ?? 'None / Unset')}
                      </pre>
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <span className="text-[10px] font-bold uppercase text-emerald-800 block mb-1">New Value</span>
                      <pre className="text-[11px] font-mono text-emerald-950 whitespace-pre-wrap break-all">
                        {typeof selectedLogDetail.newValue === 'object' 
                          ? JSON.stringify(selectedLogDetail.newValue, null, 2) 
                          : String(selectedLogDetail.newValue ?? 'None / Applied')}
                      </pre>
                    </div>
                  </div>
                )}

                <div className="border-t border-gold/20 pt-3 grid grid-cols-2 gap-2 text-[11px] text-charcoal/70">
                  <div>
                    <span className="font-bold text-charcoal">Actor:</span> {selectedLogDetail.actorName} ({selectedLogDetail.actorRole})
                  </div>
                  <div>
                    <span className="font-bold text-charcoal">IP Address:</span> {selectedLogDetail.ipAddress || 'Internal Proxy'}
                  </div>
                  <div>
                    <span className="font-bold text-charcoal">Tenant:</span> {selectedLogDetail.tenantName} ({selectedLogDetail.tenantId})
                  </div>
                  <div>
                    <span className="font-bold text-charcoal">Timestamp:</span> {new Date(selectedLogDetail.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedLogDetail(null)}
                  className="px-4 py-2 bg-charcoal text-parchment rounded-lg text-xs font-bold hover:bg-charcoal-light transition-colors"
                >
                  Close Inspector
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
