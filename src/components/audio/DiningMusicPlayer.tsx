import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Music2, 
  ChevronUp, 
  ChevronDown,
  Sparkles,
  Sliders
} from 'lucide-react';
import { ambientAudioEngine, SOUND_MOODS, DiningSoundMood } from '../../utils/ambientAudioEngine';

export const DiningMusicPlayer: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [currentMood, setCurrentMood] = useState<string>('vedic-flute');
  const [volume, setVolume] = useState<number>(0.35);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Sync state on mount and unmount
  useEffect(() => {
    return () => {
      ambientAudioEngine.stop();
    };
  }, []);

  const togglePlayback = () => {
    if (isPlaying) {
      ambientAudioEngine.stop();
      setIsPlaying(false);
    } else {
      ambientAudioEngine.start(currentMood);
      setIsPlaying(true);
    }
  };

  const handleSelectMood = (moodId: string) => {
    setCurrentMood(moodId);
    if (isPlaying) {
      ambientAudioEngine.start(moodId);
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (isMuted && newVol > 0) setIsMuted(false);
    ambientAudioEngine.setVolume(newVol);
  };

  const toggleMute = () => {
    if (isMuted) {
      ambientAudioEngine.setVolume(volume);
      setIsMuted(false);
    } else {
      ambientAudioEngine.setVolume(0);
      setIsMuted(true);
    }
  };

  const activeMoodObj = SOUND_MOODS.find(m => m.id === currentMood) || SOUND_MOODS[0];

  return (
    <div className="fixed bottom-20 left-4 z-40 select-none">
      <AnimatePresence>
        {/* Expanded Controls Drawer */}
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            className="mb-3 w-72 sm:w-80 bg-white rounded-3xl shadow-2xl border border-gold/30 p-4 text-charcoal backdrop-blur-md"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gold/20">
              <div className="flex items-center gap-2">
                <span className="text-xl">{activeMoodObj.icon}</span>
                <div>
                  <h4 className="font-dm font-bold text-xs text-charcoal">
                    Dining Mood Soundscape
                  </h4>
                  <span className="text-[10px] text-muted block">
                    Zero-latency harmonic acoustic audio
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 text-muted hover:text-charcoal rounded-full hover:bg-black/5 transition-colors"
                aria-label="Collapse sound player"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Sound Mood Options */}
            <div className="py-3 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted font-mono block">
                Select Acoustic Ambiance
              </span>

              <div className="grid grid-cols-1 gap-1.5">
                {SOUND_MOODS.map((mood: DiningSoundMood) => {
                  const isSelected = currentMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => handleSelectMood(mood.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between border cursor-pointer ${
                        isSelected
                          ? 'bg-parchment border-forest shadow-xs'
                          : 'bg-white hover:bg-parchment-light border-gold/15'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{mood.icon}</span>
                        <div>
                          <span className="font-dm font-bold text-xs text-charcoal block">
                            {mood.name}
                          </span>
                          <span className="text-[10px] text-muted line-clamp-1">
                            {mood.tagline}
                          </span>
                        </div>
                      </div>

                      {isSelected && isPlaying && (
                        <div className="flex items-end gap-0.5 h-3">
                          <span className="w-0.5 h-full bg-forest animate-pulse" />
                          <span className="w-0.5 h-2/3 bg-forest animate-pulse delay-75" />
                          <span className="w-0.5 h-4/5 bg-forest animate-pulse delay-150" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Volume & Playback Controls */}
            <div className="pt-2 border-t border-gold/20 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-dm text-muted flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-saffron" />
                  <span>Ambiance Volume</span>
                </span>
                <span className="font-mono text-[11px] font-bold text-charcoal">
                  {isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 text-muted hover:text-charcoal rounded-lg hover:bg-black/5 transition-colors"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-amber-700" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-forest" />
                  )}
                </button>

                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-gold/20 rounded-lg appearance-none cursor-pointer accent-forest"
                />
              </div>

              {/* Big Play / Stop Button */}
              <button
                type="button"
                onClick={togglePlayback}
                className={`w-full py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                  isPlaying
                    ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                    : 'bg-forest text-white hover:bg-forest-dark'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause Dining Ambiance</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Ambient Dining Music</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Pill Trigger */}
      <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg border backdrop-blur-md transition-all cursor-pointer ${
          isPlaying
            ? 'bg-forest text-white border-forest-dark shadow-forest/20'
            : 'bg-white/95 text-charcoal border-gold/40 hover:bg-parchment-light'
        }`}
      >
        <button
          type="button"
          onClick={togglePlayback}
          className="flex items-center gap-1.5 focus:outline-none"
          title={isPlaying ? 'Pause dining ambiance' : 'Play peaceful dining ambiance'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          <span className="text-xs font-dm font-bold">
            {isPlaying ? activeMoodObj.name : 'Dining Ambiance'}
          </span>
        </button>

        {/* Pulsing Sound wave indicators when playing */}
        {isPlaying && (
          <div className="flex items-end gap-0.5 h-3 px-1">
            <span className="w-0.5 h-full bg-white animate-bounce" />
            <span className="w-0.5 h-2/3 bg-white animate-bounce delay-100" />
            <span className="w-0.5 h-4/5 bg-white animate-bounce delay-200" />
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="pl-1 border-l border-current/20 hover:opacity-80 transition-opacity focus:outline-none"
          title="Sound options & volume"
          aria-label="Sound options and volume"
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </button>
      </motion.div>
    </div>
  );
};
