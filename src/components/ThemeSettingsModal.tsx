import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Palette, Sparkles } from 'lucide-react';
import { ThemeSettings } from './ThemeSettings';

interface ThemeSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({ isOpen, onClose }) => {
  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-55 flex items-center justify-center p-3 sm:p-5">
        {/* Backdrop click to dismiss */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-4xl w-full overflow-hidden z-10 flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-forest via-forest-dark to-charcoal p-4 sm:p-5 text-white flex items-center justify-between border-b border-gold/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-gold-light border border-gold/30">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-yatra text-lg tracking-wide flex items-center gap-2">
                  <span>Theme & Color Studio</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-saffron/30 text-gold-light border border-gold/30">
                    Client Storage
                  </span>
                </h3>
                <p className="text-xs font-dm text-parchment-light/80">
                  Select your personal aesthetic: Sattvic Gold, Emerald Forest, Minimalist Slate & more
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              title="Close Settings"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content Body */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-grow">
            <ThemeSettings onClose={onClose} />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
