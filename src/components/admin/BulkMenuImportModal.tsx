import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  Check, 
  FileText,
  Sparkles,
  RefreshCw,
  Plus
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { Dish } from '../../data/menuData';
import { canAddDishToTenant } from '../../types/entitlements';
import { 
  generateSampleCsvTemplate, 
  exportDishesToCsv, 
  parseMenuCsv, 
  ParsedCsvDish 
} from '../../utils/csvMenuParser';

interface BulkMenuImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BulkMenuImportModal: React.FC<BulkMenuImportModalProps> = ({ isOpen, onClose }) => {
  const { dishes, addDish, currencySymbol, activeTenant } = useMenu();
  const { success: toastSuccess, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'import' | 'export'>('import');
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [parsedData, setParsedData] = useState<{
    items: ParsedCsvDish[];
    totalRows: number;
    validCount: number;
    errorCount: number;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const csvContent = generateSampleCsvTemplate();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'menu_catalog_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toastSuccess('Sample CSV template downloaded!');
  };

  const handleExportMenu = () => {
    const csvContent = exportDishesToCsv(dishes);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `menu_catalog_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toastSuccess(`Exported ${dishes.length} menu items to CSV!`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvRawText(text);
      const parsed = parseMenuCsv(text);
      setParsedData(parsed);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!parsedData || parsedData.validCount === 0) {
      toastError('No valid dish rows found to import.');
      return;
    }

    const validItems = parsedData.items.filter((i) => i.isValid);
    const capCheck = canAddDishToTenant(activeTenant, dishes.length, validItems.length);
    if (!capCheck.allowed) {
      toastError(capCheck.reason || `Plan limit exceeded (${capCheck.limit} dishes max).`);
      return;
    }

    setIsProcessing(true);
    let imported = 0;

    try {
      for (const item of validItems) {
        const newDishData: Omit<Dish, 'id'> = {
          name: item.name,
          region: item.region || 'India',
          category: [item.category],
          subcategory: item.subcategory || 'Specialties',
          tags: item.tags,
          description: item.description,
          price: item.price,
          components: [
            { name: 'Standard Serving', quantity: '1 portion', adjustable: false }
          ],
          hasSpiceLevel: Boolean(item.spiceLevel),
          hasSweetnessLevel: false,
          spiceLevel: item.spiceLevel,
          isAvailable: item.isAvailable,
          isActive: true,
          image: item.image || null
        };

        const res = addDish(newDishData);
        if (res && !res.success) {
          toastError(res.reason || 'Dish limit reached mid-import.');
          break;
        }
        imported++;
      }

      if (imported > 0) {
        toastSuccess(`Successfully imported ${imported} new dishes to your live menu catalog!`);
        onClose();
      }
    } catch (err) {
      console.error(err);
      toastError('Failed to complete batch import.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gold/20 bg-parchment-light/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-yatra text-forest-dark">
                Bulk Menu Operations (CSV & Spreadsheet)
              </h2>
              <p className="text-xs font-dm text-muted">
                Import large menus at once or backup existing catalog to CSV
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-charcoal/50 hover:text-charcoal hover:bg-black/5 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Toggle */}
        <div className="flex border-b border-gold/15 px-6 pt-3 bg-white gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`pb-3 text-sm font-dm font-semibold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === 'import'
                ? 'border-saffron text-forest font-bold'
                : 'border-transparent text-charcoal/50 hover:text-charcoal'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Import CSV Menu</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('export')}
            className={`pb-3 text-sm font-dm font-semibold transition-all border-b-2 cursor-pointer flex items-center gap-2 ${
              activeTab === 'export'
                ? 'border-saffron text-forest font-bold'
                : 'border-transparent text-charcoal/50 hover:text-charcoal'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Export Catalog ({dishes.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-grow">
          {activeTab === 'import' ? (
            <div className="space-y-6">
              {/* Step 1: Download Template */}
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 font-dm uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>Step 1: Get the Sample Template</span>
                  </div>
                  <p className="text-xs text-amber-800 font-dm">
                    Download our pre-formatted spreadsheet template with the exact column headers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-4 py-2 bg-white border border-amber-300 text-amber-900 rounded-xl text-xs font-dm font-bold hover:bg-amber-100/60 transition-colors shadow-2xs flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Sample CSV</span>
                </button>
              </div>

              {/* Step 2: Upload File Area */}
              <div className="space-y-2">
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  Step 2: Upload Completed CSV File
                </label>
                
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".csv,text/csv"
                  className="hidden"
                />

                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gold/40 hover:border-saffron rounded-3xl p-8 text-center cursor-pointer bg-parchment-light/30 hover:bg-parchment-light/60 transition-all group"
                >
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-saffron/10 border border-saffron/20 flex items-center justify-center text-saffron group-hover:scale-110 transition-transform mb-3">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-dm font-bold text-forest-dark">
                    {fileName ? `Selected: ${fileName}` : 'Click to select or drop CSV file'}
                  </p>
                  <p className="text-xs font-dm text-muted mt-1">
                    Accepts standard comma-separated .csv files
                  </p>
                </div>
              </div>

              {/* Step 3: Parsed Preview */}
              {parsedData && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-dm font-bold uppercase text-charcoal">
                        Validation Summary:
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3" />
                        {parsedData.validCount} Ready to Import
                      </span>
                      {parsedData.errorCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                          <AlertCircle className="w-3 h-3" />
                          {parsedData.errorCount} Errors
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Preview Table */}
                  <div className="max-h-56 overflow-y-auto border border-gold/20 rounded-2xl">
                    <table className="w-full text-left text-xs font-dm border-collapse">
                      <thead className="bg-parchment-dark/40 sticky top-0 text-charcoal font-bold border-b border-gold/20">
                        <tr>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Dish Name</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Price</th>
                          <th className="p-2.5">Spice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gold/15 bg-white">
                        {parsedData.items.map((item, idx) => (
                          <tr key={idx} className={item.isValid ? 'hover:bg-emerald-50/30' : 'bg-rose-50/50'}>
                            <td className="p-2.5">
                              {item.isValid ? (
                                <span className="text-emerald-600 font-bold flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> Valid
                                </span>
                              ) : (
                                <span className="text-rose-600 font-bold flex items-center gap-1" title={item.validationError}>
                                  <AlertCircle className="w-3.5 h-3.5" /> Error
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 font-medium text-charcoal">{item.name || '(Blank)'}</td>
                            <td className="p-2.5 text-muted capitalize">{item.category}</td>
                            <td className="p-2.5 font-bold text-forest-dark">{currencySymbol}{item.price}</td>
                            <td className="p-2.5 text-muted">{item.spiceLevel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Export Tab */
            <div className="space-y-6 text-center py-6">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest">
                <FileSpreadsheet className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h3 className="text-lg font-yatra text-forest-dark">
                  Export Menu Catalog as CSV
                </h3>
                <p className="text-xs font-dm text-muted">
                  Download a complete backup spreadsheet containing all {dishes.length} items, including pricing, categories, tags, dietary options, and image URLs.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleExportMenu}
                  className="px-6 py-3 bg-forest text-white font-dm font-bold text-sm rounded-2xl hover:bg-forest-dark shadow-md hover:shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Menu Catalog (.CSV)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {activeTab === 'import' && (
          <div className="p-4 px-6 border-t border-gold/20 bg-parchment-light/40 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-dm font-bold text-charcoal/60 hover:text-charcoal hover:bg-black/5 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={!parsedData || parsedData.validCount === 0 || isProcessing}
              className="px-6 py-2.5 bg-forest text-white font-dm font-bold text-xs rounded-xl hover:bg-forest-dark disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Importing...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Import {parsedData?.validCount || 0} Dishes</span>
                </>
              )}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
