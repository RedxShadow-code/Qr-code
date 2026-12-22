import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Download, 
  FileJson, 
  FileSpreadsheet, 
  CheckCircle2, 
  X, 
  Database, 
  ShieldCheck, 
  Package, 
  QrCode, 
  Layers, 
  Copy, 
  Check
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';

interface TenantDataExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount | null;
}

export const TenantDataExportModal: React.FC<TenantDataExportModalProps> = ({
  isOpen,
  onClose,
  tenant
}) => {
  if (!isOpen || !tenant) return null;

  const [copied, setCopied] = useState(false);
  const [downloadedFormat, setDownloadedFormat] = useState<string | null>(null);

  const exportPackage = {
    exportVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    platform: 'Multi-Tenant QR Digital Menu Platform SaaS',
    restaurantProfile: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      tagline: tenant.tagline,
      ownerName: tenant.ownerName,
      ownerEmail: tenant.ownerEmail,
      phone: tenant.phone,
      whatsappNumber: tenant.whatsappNumber,
      status: tenant.status,
      plan: tenant.plan,
      tableCount: tenant.tableCount,
      qrScansCount: tenant.qrScansCount,
      createdAt: tenant.createdAt,
      lastActive: tenant.lastActive
    },
    menuCategories: tenant.categories || [],
    menuDishes: tenant.dishes || [],
    floorsAndTables: tenant.floors || [],
    themeConfiguration: {
      palette: tenant.themePalette || 'amber',
      websiteConfig: tenant.websiteConfig
    },
    featureEntitlements: tenant.featureEntitlements || {}
  };

  const jsonString = JSON.stringify(exportPackage, null, 2);

  const handleDownloadJSON = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tenant.slug}-complete-menu-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedFormat('JSON');
    setTimeout(() => setDownloadedFormat(null), 3000);
  };

  const handleDownloadDishesCSV = () => {
    const dishes = tenant.dishes || [];
    const headers = ['ID', 'Name', 'Category', 'Subcategory', 'Price', 'Description', 'Is Available', 'Is Active', 'Spice Level', 'Dietary Tags'];
    const rows = dishes.map(d => [
      `"${d.id}"`,
      `"${(d.name || '').replace(/"/g, '""')}"`,
      `"${(Array.isArray(d.category) ? d.category.join('; ') : d.category || '').replace(/"/g, '""')}"`,
      `"${(d.subcategory || '').replace(/"/g, '""')}"`,
      d.price,
      `"${(d.description || '').replace(/"/g, '""')}"`,
      d.isAvailable !== false ? 'YES' : 'NO',
      d.isActive !== false ? 'YES' : 'NO',
      `"${d.spiceLevel || 'Mild'}"`,
      `"${(d.tags || []).join('; ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tenant.slug}-dishes-catalog-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedFormat('CSV');
    setTimeout(() => setDownloadedFormat(null), 3000);
  };

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl text-slate-100 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-dm font-bold text-white flex items-center gap-2">
                  <span>Export & Backup Restaurant Data</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-800 text-sky-300 border border-slate-700">
                    {tenant.name}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-dm mt-0.5">
                  GDPR-compliant comprehensive dataset package (Menu, Categories, Tables, Theme)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6 overflow-y-auto flex-1 font-dm">
            {/* Package Summary Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/80">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Categories</span>
                  <Layers className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-xl font-bold text-white">
                  {(tenant.categories || []).length}
                </div>
                <p className="text-[10px] text-slate-400">Hierarchy & ordering</p>
              </div>

              <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/80">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Menu Dishes</span>
                  <Package className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-xl font-bold text-white">
                  {(tenant.dishes || []).length}
                </div>
                <p className="text-[10px] text-slate-400">With dietary & spice tags</p>
              </div>

              <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/80">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Tables & QR</span>
                  <QrCode className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-xl font-bold text-white">
                  {tenant.tableCount || 0}
                </div>
                <p className="text-[10px] text-slate-400">Table numbers & sections</p>
              </div>
            </div>

            {/* Export Format Cards */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Choose Export Format
              </label>

              {/* JSON Complete Package */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 flex items-center justify-between gap-4 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <FileJson className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Full JSON Backup Package</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Includes complete schema, dish metadata, dietary tags, theme palette, and restaurant settings.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadJSON}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-dm font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .JSON</span>
                </button>
              </div>

              {/* CSV Dishes Catalog */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 flex items-center justify-between gap-4 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Dishes Catalog (.CSV Spreadsheet)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Tabular format suitable for Excel, Google Sheets, inventory review, and accountant records.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadDishesCSV}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-dm font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .CSV</span>
                </button>
              </div>
            </div>

            {/* Quick Preview Box */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                  Data Structure Preview
                </label>
                <button
                  type="button"
                  onClick={handleCopyJSON}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer font-mono"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Payload</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[10px] font-mono text-slate-300 max-h-36 overflow-auto">
                {jsonString.slice(0, 700)}...
              </pre>
            </div>

            {downloadedFormat && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/50 rounded-xl text-xs text-emerald-300 flex items-center gap-2 font-dm">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Successfully initiated {downloadedFormat} download package!</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-slate-800 bg-slate-950/70 flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-dm font-bold transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
