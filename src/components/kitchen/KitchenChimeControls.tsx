import React, { useEffect, useRef } from 'react';
import { Bell, BellOff, BellRing, ChevronDown, Clock } from 'lucide-react';
import {
  CHIME_TONE_PRESETS,
  ChimeStationChannel,
  ChimeTonePreset,
  KitchenChimeSettings,
  getSnoozeRemainingSeconds,
  isChimeSnoozed
} from '../../utils/kitchenChimeEngine';

interface KitchenChimeControlsProps {
  chimeSettings: KitchenChimeSettings;
  chimePulse: boolean;
  isOpen: boolean;
  nowMs: number;
  onToggleOpen: () => void;
  onClose: () => void;
  onToggleEnabled: () => void;
  onUpdateSettings: (patch: Partial<KitchenChimeSettings>) => void;
  onPreviewTone: (tone: ChimeTonePreset, isHighPriority: boolean, escalate?: boolean) => void;
  onSnoozeMinutes: (minutes: number) => void;
  onClearSnooze: () => void;
}

const STATION_LABELS: Array<{ id: ChimeStationChannel; label: string }> = [
  { id: 'dine-in', label: 'Dine-In' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'pickup', label: 'Pickup' }
];

function formatSnoozeCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const KitchenChimeControls: React.FC<KitchenChimeControlsProps> = ({
  chimeSettings,
  chimePulse,
  isOpen,
  nowMs,
  onToggleOpen,
  onClose,
  onToggleEnabled,
  onUpdateSettings,
  onPreviewTone,
  onSnoozeMinutes,
  onClearSnooze
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const snoozed = isChimeSnoozed(chimeSettings, nowMs);
  const snoozeSecs = getSnoozeRemainingSeconds(chimeSettings, nowMs);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen, onClose]);

  const toggleStation = (station: ChimeStationChannel) => {
    onUpdateSettings({
      chimeStations: {
        ...chimeSettings.chimeStations,
        [station]: !chimeSettings.chimeStations[station]
      }
    });
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className="flex items-center">
        <button
          type="button"
          data-testid="kds-chime-toggle"
          onClick={onToggleEnabled}
          className={`px-2.5 py-2 rounded-l-xl text-xs font-dm font-bold transition-all flex items-center gap-1 cursor-pointer border ${
            !chimeSettings.enabled
              ? 'bg-stone-800 border-stone-700 text-stone-500 hover:bg-stone-750'
              : snoozed
                ? 'bg-stone-800 border-amber-500/40 text-amber-300/80 hover:bg-stone-750'
                : chimePulse
                  ? 'bg-amber-400 border-amber-300 text-stone-950 shadow-md ring-2 ring-amber-400/50'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
          }`}
          title="Toggle real-time order chime bell (shortcut: M)"
        >
          {!chimeSettings.enabled || snoozed ? (
            <BellOff className="w-4 h-4" />
          ) : chimePulse ? (
            <BellRing className="w-4 h-4 animate-bounce" />
          ) : (
            <Bell className="w-4 h-4" />
          )}
          <span className="hidden lg:inline text-[11px] tabular-nums">
            {!chimeSettings.enabled
              ? 'Chime OFF'
              : snoozed
                ? `Snooze ${formatSnoozeCountdown(snoozeSecs)}`
                : 'Chime ON'}
          </span>
        </button>

        <button
          type="button"
          data-testid="kds-chime-settings-btn"
          onClick={onToggleOpen}
          className={`px-1.5 py-2 rounded-r-xl border border-l-0 transition-colors cursor-pointer ${
            isOpen
              ? 'bg-amber-500 text-stone-950 border-amber-400'
              : chimeSettings.enabled && !snoozed
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                : 'bg-stone-800 border-stone-700 text-stone-400 hover:text-stone-200'
          }`}
          aria-label="Configure chime tone and volume"
          aria-expanded={isOpen}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {isOpen && (
        <div
          data-testid="kds-chime-popover"
          className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-stone-900 border border-amber-500/40 shadow-2xl p-4 z-50 space-y-4 text-left font-dm"
        >
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Order Chime Settings</h4>
              <p className="text-[11px] text-stone-400">Saved automatically for this station</p>
            </div>
            <span className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
              {Math.round(chimeSettings.volume * 100)}%
            </span>
          </div>

          {/* Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-stone-300">
              <label htmlFor="kds-chime-volume">Chime Volume</label>
              <span className="font-mono text-amber-400 tabular-nums">{Math.round(chimeSettings.volume * 100)}%</span>
            </div>
            <input
              id="kds-chime-volume"
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={chimeSettings.volume}
              onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Tone preset */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-stone-300 block">Chime Tone</span>
            <div className="grid grid-cols-2 gap-1.5">
              {CHIME_TONE_PRESETS.map((preset) => {
                const active = chimeSettings.tone === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ tone: preset.id as ChimeTonePreset });
                      onPreviewTone(preset.id, preset.id === 'urgent-triple', false);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-stone-950 border-stone-800 text-stone-400 hover:border-stone-600 hover:text-stone-200'
                    }`}
                    title={preset.description}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Station-Only Chime Filters */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-stone-300 block">Alert Stations</span>
            <div className="grid grid-cols-3 gap-1.5">
              {STATION_LABELS.map((station) => {
                const active = chimeSettings.chimeStations[station.id] !== false;
                return (
                  <button
                    key={station.id}
                    type="button"
                    data-testid={`kds-chime-station-${station.id}`}
                    onClick={() => toggleStation(station.id)}
                    className={`py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-stone-950 border-stone-800 text-stone-500 line-through'
                    }`}
                  >
                    {station.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Snooze Mute Controls */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-stone-300 flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Temporary Snooze</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="kds-chime-snooze-5"
                onClick={() => onSnoozeMinutes(5)}
                className="py-1.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-200 text-[11px] font-bold cursor-pointer"
              >
                Mute 5m
              </button>
              <button
                type="button"
                data-testid="kds-chime-snooze-15"
                onClick={() => onSnoozeMinutes(15)}
                className="py-1.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-700 text-stone-200 text-[11px] font-bold cursor-pointer"
              >
                Mute 15m
              </button>
              <button
                type="button"
                onClick={onClearSnooze}
                disabled={!snoozed}
                className="py-1.5 rounded-xl bg-stone-950 hover:bg-amber-500/20 border border-stone-700 text-amber-300 text-[11px] font-bold cursor-pointer disabled:opacity-40"
              >
                Resume
              </button>
            </div>
          </div>

          {/* Repeat Reminder */}
          <div className="space-y-1">
            <label htmlFor="kds-chime-repeat" className="text-[11px] font-bold text-stone-300 block">
              Repeat Reminder (Queued Orders)
            </label>
            <select
              id="kds-chime-repeat"
              value={chimeSettings.repeatIntervalSec}
              onChange={(e) =>
                onUpdateSettings({ repeatIntervalSec: Number(e.target.value) as 0 | 15 | 30 | 60 })
              }
              className="w-full rounded-xl bg-stone-950 border border-stone-700 px-2.5 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
            >
              <option value={0}>Off (ring once per new order)</option>
              <option value={15}>Every 15 seconds until started</option>
              <option value={30}>Every 30 seconds until started</option>
              <option value={60}>Every 60 seconds until started</option>
            </select>
          </div>

          {/* Rush Escalation Toggle */}
          <label className="flex items-center gap-2 text-[11px] text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={chimeSettings.escalateRushToTriple}
              onChange={(e) => onUpdateSettings({ escalateRushToTriple: e.target.checked })}
              className="accent-amber-500 cursor-pointer"
            />
            <span>Escalate Rush/VIP tickets to Urgent Triple-Tone</span>
          </label>

          {/* Test Actions */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-800">
            <button
              type="button"
              onClick={() => onPreviewTone(chimeSettings.tone, false, true)}
              className="py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold cursor-pointer"
            >
              Test Chime
            </button>
            <button
              type="button"
              onClick={() => onPreviewTone(chimeSettings.tone, true, true)}
              className="py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold cursor-pointer"
            >
              Test Rush Chime
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
