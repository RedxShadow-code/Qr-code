import React from 'react';
import { Download, FileCode, FileImage, FileSpreadsheet, Loader2 } from 'lucide-react';

interface QrBatchDownloadToolbarProps {
  totalTablesCount: number;
  selectedCount: number;
  targetedCount: number;
  exportMode: 'standee' | 'qr-only';
  isBatchDownloading: boolean;
  progress: { completed: number; total: number; label: string };
  onChangeExportMode: (mode: 'standee' | 'qr-only') => void;
  onDownloadSequentialPngs: () => void;
  onDownloadHtmlSheet: () => void;
  onDownloadCsv: () => void;
  onCancel: () => void;
}

export const QrBatchDownloadToolbar: React.FC<QrBatchDownloadToolbarProps> = ({
  totalTablesCount,
  selectedCount,
  targetedCount,
  exportMode,
  isBatchDownloading,
  progress,
  onChangeExportMode,
  onDownloadSequentialPngs,
  onDownloadHtmlSheet,
  onDownloadCsv,
  onCancel
}) => {
  const percent = progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gold/30 shadow-xs space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="font-dm font-bold text-sm text-charcoal flex items-center gap-2">
            <Download className="w-4 h-4 text-saffron" />
            <span>
              Batch Table QR Downloader — {targetedCount} {targetedCount === 1 ? 'Table' : 'Tables'} Targeted
            </span>
          </h3>
          <p className="text-[11px] font-dm text-muted">
            {selectedCount > 0
              ? `Exporting ${selectedCount} selected dining tables. Clear selection to export all ${totalTablesCount}.`
              : `No subset checked — batch downloads include all ${totalTablesCount} dining tables across every floor.`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-parchment-light border border-gold/30 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => onChangeExportMode('standee')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-dm font-bold cursor-pointer transition-colors ${
                exportMode === 'standee' ? 'bg-forest text-white' : 'text-charcoal hover:bg-gold/15'
              }`}
            >
              Branded Standees
            </button>
            <button
              type="button"
              onClick={() => onChangeExportMode('qr-only')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-dm font-bold cursor-pointer transition-colors ${
                exportMode === 'qr-only' ? 'bg-forest text-white' : 'text-charcoal hover:bg-gold/15'
              }`}
            >
              QR Codes Only
            </button>
          </div>

          <button
            type="button"
            data-testid="manager-qr-batch-pngs-btn"
            onClick={onDownloadSequentialPngs}
            disabled={isBatchDownloading || targetedCount === 0}
            className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/20 border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileImage className="w-3.5 h-3.5 text-forest" />
            <span>Individual PNGs</span>
          </button>

          <button
            type="button"
            data-testid="manager-qr-batch-html-btn"
            onClick={onDownloadHtmlSheet}
            disabled={isBatchDownloading || targetedCount === 0}
            className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/20 border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileCode className="w-3.5 h-3.5 text-forest" />
            <span>Printable A4 Sheet</span>
          </button>

          <button
            type="button"
            data-testid="manager-qr-batch-csv-btn"
            onClick={onDownloadCsv}
            disabled={isBatchDownloading || targetedCount === 0}
            className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/20 border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-forest" />
            <span>URLs CSV</span>
          </button>
        </div>
      </div>

      {isBatchDownloading && (
        <div
          data-testid="manager-qr-batch-progress"
          className="p-3 rounded-xl bg-parchment-light border border-gold/30 space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-dm">
            <span className="font-semibold text-charcoal flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-saffron" />
              <span>
                Generating {progress.completed} / {progress.total}
                {progress.label ? ` — ${progress.label}` : ''}
              </span>
            </span>
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="w-full h-2 rounded-full bg-gold/20 overflow-hidden">
            <div
              className="h-full bg-saffron transition-all duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
