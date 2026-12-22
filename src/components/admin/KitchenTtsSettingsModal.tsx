import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Volume2, 
  X, 
  Sparkles, 
  Check, 
  Flame, 
  Sliders, 
  Play, 
  Square, 
  ShieldCheck, 
  Info, 
  Settings2, 
  Mic, 
  VolumeX,
  RotateCcw
} from 'lucide-react';
import { 
  KitchenTtsSettings, 
  getStoredTtsSettings, 
  saveTtsSettings, 
  DEFAULT_TTS_SETTINGS, 
  testKitchenTtsVoice, 
  cancelSpeech 
} from '../../utils/kitchenSpeechService';

interface KitchenTtsSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved: (newSettings: KitchenTtsSettings) => void;
}

export const KitchenTtsSettingsModal: React.FC<KitchenTtsSettingsModalProps> = ({
  isOpen,
  onClose,
  onSettingsSaved
}) => {
  const [settings, setSettings] = useState<KitchenTtsSettings>(getStoredTtsSettings);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isPlayingTest, setIsPlayingTest] = useState<boolean>(false);
  const [isTestHighPriority, setIsTestHighPriority] = useState<boolean>(true);

  // Fetch browser speech synthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      const v = window.speechSynthesis.getVoices();
      setAvailableVoices(v);
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleSave = () => {
    saveTtsSettings(settings);
    onSettingsSaved(settings);
    onClose();
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_TTS_SETTINGS);
  };

  const handleTriggerTest = (highPriority: boolean) => {
    setIsPlayingTest(true);
    testKitchenTtsVoice(
      settings,
      highPriority,
      {
        onStart: () => setIsPlayingTest(true),
        onEnd: () => setIsPlayingTest(false)
      }
    );
  };

  const handleStopTest = () => {
    cancelSpeech();
    setIsPlayingTest(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-stone-900 border-2 border-amber-500/40 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-stone-100 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-yatra text-lg text-white">Voice Announcement Settings</h3>
              <p className="text-xs font-dm text-stone-400">
                Text-to-Speech audio alerts for high-priority kitchen tickets
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master Voice Enable Switch */}
        <div className="bg-stone-950 p-4 rounded-2xl border border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${settings.enabled ? 'bg-amber-500/20 text-amber-400' : 'bg-stone-800 text-stone-500'}`}>
              {settings.enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </div>
            <div>
              <span className="font-dm font-bold text-sm block">Voice Notifications</span>
              <span className="text-[11px] font-dm text-stone-400 block">
                Audibly broadcast order details over kitchen speakers
              </span>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => setSettings(s => ({ ...s, enabled: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-stone-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
          </label>
        </div>

        {/* Filter Mode: High Priority vs All Orders */}
        <div className="space-y-2">
          <label className="text-xs font-dm font-bold text-stone-300 block">
            Announcement Trigger Mode:
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSettings(s => ({ ...s, highPriorityOnly: true }))}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                settings.highPriorityOnly
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300 ring-1 ring-amber-500/40'
                  : 'bg-stone-950 border-stone-800 text-stone-400 hover:bg-stone-850'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-dm font-bold">Rush & VIP Only</span>
              </div>
              <p className="text-[10px] text-stone-400 leading-tight">
                Announce high-value, rush, or VIP tickets only. Ideal for busy peak hours.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSettings(s => ({ ...s, highPriorityOnly: false }))}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                !settings.highPriorityOnly
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300 ring-1 ring-amber-500/40'
                  : 'bg-stone-950 border-stone-800 text-stone-400 hover:bg-stone-850'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-dm font-bold">All Incoming Tickets</span>
              </div>
              <p className="text-[10px] text-stone-400 leading-tight">
                Announce every incoming order (Dine-in, delivery, and takeaway).
              </p>
            </button>
          </div>
        </div>

        {/* High Priority Value Threshold */}
        <div className="bg-stone-950/60 p-3.5 rounded-2xl border border-stone-800 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-dm font-bold text-stone-300">
              High-Value Rush Threshold:
            </label>
            <span className="text-xs font-mono font-bold text-amber-400">
              ₹{settings.highPriorityThresholdAmount}
            </span>
          </div>
          <p className="text-[11px] font-dm text-stone-400">
            Tickets exceeding this amount are automatically announced as High Priority Rush orders.
          </p>
          <div className="flex items-center gap-2 pt-1">
            {[500, 800, 1200, 1500].map(amt => (
              <button
                key={amt}
                type="button"
                onClick={() => setSettings(s => ({ ...s, highPriorityThresholdAmount: amt }))}
                className={`flex-1 py-1 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${
                  settings.highPriorityThresholdAmount === amt
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                }`}
              >
                ₹{amt}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders: Speech Volume & Speech Speed */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-dm">
              <span className="text-stone-400">Volume:</span>
              <span className="font-mono text-amber-400 font-bold">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.1"
              value={settings.volume}
              onChange={(e) => setSettings(s => ({ ...s, volume: parseFloat(e.target.value) }))}
              className="w-full accent-amber-500 bg-stone-800 rounded-lg cursor-pointer h-1.5"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-dm">
              <span className="text-stone-400">Speech Rate:</span>
              <span className="font-mono text-amber-400 font-bold">{settings.rate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.8"
              max="1.4"
              step="0.1"
              value={settings.rate}
              onChange={(e) => setSettings(s => ({ ...s, rate: parseFloat(e.target.value) }))}
              className="w-full accent-amber-500 bg-stone-800 rounded-lg cursor-pointer h-1.5"
            />
          </div>
        </div>

        {/* Voice Selection (if available) */}
        {availableVoices.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-dm font-bold text-stone-300 block">
              Synthesizer Voice:
            </label>
            <select
              value={settings.preferredVoiceUri}
              onChange={(e) => setSettings(s => ({ ...s, preferredVoiceUri: e.target.value }))}
              className="w-full px-3 py-2 bg-stone-950 border border-stone-800 rounded-xl text-xs font-dm text-stone-200 focus:outline-hidden focus:border-amber-500"
            >
              <option value="">Auto Detect (Recommended: English / Indian)</option>
              {availableVoices.map(v => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Additional Audio Toggles */}
        <div className="space-y-2 pt-1 border-t border-stone-800">
          <label className="flex items-center gap-2.5 text-xs font-dm text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.playChimeBeforeSpeech}
              onChange={(e) => setSettings(s => ({ ...s, playChimeBeforeSpeech: e.target.checked }))}
              className="w-4 h-4 rounded text-amber-500 bg-stone-950 border-stone-700 focus:ring-amber-500 cursor-pointer"
            />
            <span>Ring acoustic chime tone before voice begins</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs font-dm text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.repeatHighPriority}
              onChange={(e) => setSettings(s => ({ ...s, repeatHighPriority: e.target.checked }))}
              className="w-4 h-4 rounded text-amber-500 bg-stone-950 border-stone-700 focus:ring-amber-500 cursor-pointer"
            />
            <span>Repeat urgent announcements once after 3.5 seconds</span>
          </label>
        </div>

        {/* Test Announcement Bar */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-dm font-bold text-amber-400 flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" />
              <span>Test Voice Announcement:</span>
            </span>

            {isPlayingTest && (
              <span className="text-[10px] font-mono text-amber-300 animate-pulse flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Speaking...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleTriggerTest(true)}
              className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-stone-950" />
              <span>Test High-Priority Alert</span>
            </button>

            <button
              type="button"
              onClick={() => handleTriggerTest(false)}
              className="flex-1 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-dm font-bold transition-all border border-stone-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-stone-400" />
              <span>Test Standard Alert</span>
            </button>

            {isPlayingTest && (
              <button
                type="button"
                onClick={handleStopTest}
                className="p-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition-all cursor-pointer"
                title="Stop Speech"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-stone-800 flex items-center justify-between">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-xs text-stone-400 hover:text-stone-200 font-dm flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-dm font-bold text-stone-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl text-xs font-dm font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Save Settings</span>
            </button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};
