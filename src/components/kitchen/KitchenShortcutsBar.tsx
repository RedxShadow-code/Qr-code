import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface KitchenShortcutsBarProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: '1', label: 'All Stations' },
  { key: '2', label: 'Dine-In' },
  { key: '3', label: 'Delivery' },
  { key: '4', label: 'Pickup' },
  { key: 'M', label: 'Mute / Unmute Chime' },
  { key: 'T', label: 'Test Audio Chime' },
  { key: '?', label: 'Toggle Shortcuts' }
];

export const KitchenShortcutsBar: React.FC<KitchenShortcutsBarProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      data-testid="kds-shortcuts-bar"
      className="max-w-7xl mx-auto mb-4 px-4 py-2.5 rounded-2xl bg-stone-900 border border-stone-700 flex items-center justify-between gap-3 flex-wrap text-xs font-dm"
    >
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-amber-400 font-bold flex items-center gap-1.5">
          <Keyboard className="w-3.5 h-3.5" />
          <span>Shortcuts</span>
        </span>
        {SHORTCUTS.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5 text-stone-300">
            <kbd className="px-1.5 py-0.5 rounded bg-stone-800 border border-stone-600 text-amber-300 font-mono text-[10px] font-bold">
              {s.key}
            </kbd>
            <span className="text-[11px] text-stone-400">{s.label}</span>
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="text-stone-400 hover:text-white cursor-pointer"
        aria-label="Close shortcuts bar"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
