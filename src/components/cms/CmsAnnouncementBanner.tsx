import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, X, ArrowRight, Sparkles } from 'lucide-react';
import { useCms } from '../../hooks/useCms';
import { ContentItem } from '../../types/cms';
import { CmsDetailModal } from './CmsDetailModal';

export const CmsAnnouncementBanner: React.FC = () => {
  const { pinnedAnnouncements, announcements } = useCms();
  const [isDismissed, setIsDismissed] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);

  // Pick top pinned announcement, or the latest published announcement
  const activeAnnouncement = pinnedAnnouncements[0] || announcements[0];

  if (!activeAnnouncement || isDismissed) {
    return null;
  }

  return (
    <>
      <div className="relative z-40 bg-gradient-to-r from-saffron-dark via-saffron to-saffron-dark text-white border-b border-gold/40 shadow-sm py-2.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs font-dm">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <span className="p-1 rounded-md bg-white/20 text-white shrink-0">
              <Megaphone className="w-3.5 h-3.5" />
            </span>
            <div className="truncate">
              <span className="font-bold uppercase tracking-wider text-[10px] bg-black/20 px-1.5 py-0.5 rounded mr-2">
                {activeAnnouncement.category || 'Special Notice'}
              </span>
              <strong className="font-semibold text-white">
                {activeAnnouncement.title}
              </strong>
              {activeAnnouncement.summary && (
                <span className="hidden md:inline ml-2 text-white/90">
                  — {activeAnnouncement.summary}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedItem(activeAnnouncement)}
              className="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white rounded-lg text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Read Details</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              className="p-1 text-white/80 hover:text-white rounded-md hover:bg-white/20 transition-colors cursor-pointer"
              title="Dismiss announcement"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <CmsDetailModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
      />
    </>
  );
};
