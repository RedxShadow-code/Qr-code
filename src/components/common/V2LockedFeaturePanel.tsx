import React from 'react';
import { Lock, ArrowRight, Sparkles } from 'lucide-react';

interface V2LockedFeaturePanelProps {
  title: string;
  subtitle: string;
  v2Capabilities: [string, string, string];
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onActivateV2?: () => void;
  activateV2Label?: string;
  eyebrow?: string;
}

export const V2LockedFeaturePanel: React.FC<V2LockedFeaturePanelProps> = ({
  title,
  subtitle,
  v2Capabilities,
  primaryActionLabel = 'Return to Menu Catalog',
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  onActivateV2,
  activateV2Label = 'Activate SaaS v2 Suite',
  eyebrow = 'SaaS v1 Focus Mode',
}) => {
  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
      data-testid="v2-locked-feature-panel"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-dm font-semibold text-amber-800">
            <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>Locked · Coming in v2</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500 font-medium">{eyebrow}</span>
          </div>
          <h2 className="font-yatra text-2xl text-slate-900 leading-snug">
            {title}
          </h2>
          <p className="font-dm text-sm text-slate-600 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-dm font-semibold text-slate-500 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Reserved for SaaS v2 Release</span>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-dm font-bold uppercase tracking-wider text-slate-500">
          Included in SaaS v2 Release
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {v2Capabilities.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5"
            >
              <span className="text-[11px] font-mono font-semibold text-slate-400 tabular-nums">
                0{idx + 1} · v2 Module
              </span>
              <p className="text-xs font-dm font-semibold text-slate-800 leading-relaxed">
                {item}
              </p>
            </div>
          ))}
        </div>
      </div>

      {(onActivateV2 || onPrimaryAction || onSecondaryAction) && (
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          {onActivateV2 && (
            <button
              type="button"
              onClick={onActivateV2}
              data-testid="activate-v2-suite-btn"
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-dm font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{activateV2Label}</span>
            </button>
          )}
          {onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{primaryActionLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          {onSecondaryAction && secondaryActionLabel && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-dm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </section>
  );
};
