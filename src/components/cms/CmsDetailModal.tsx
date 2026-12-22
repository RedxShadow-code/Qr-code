import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, User, Tag, Sparkles, Megaphone, BookOpen, HelpCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ContentItem } from '../../types/cms';

interface CmsDetailModalProps {
  item: ContentItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CmsDetailModal: React.FC<CmsDetailModalProps> = ({
  item,
  isOpen,
  onClose
}) => {
  if (!isOpen || !item) return null;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'announcement': return <Megaphone className="w-4 h-4 text-amber-500" />;
      case 'article': return <BookOpen className="w-4 h-4 text-emerald-500" />;
      case 'highlight': return <Sparkles className="w-4 h-4 text-purple-500" />;
      default: return <HelpCircle className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-maroon-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-2xl bg-surface border border-gold/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-cream"
        >
          {/* Header */}
          <div className="relative p-6 bg-gradient-to-r from-maroon-900 via-maroon-950 to-maroon-900 border-b border-gold/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-gold/20 text-gold border border-gold/30">
                {getTypeIcon(item.type)}
              </div>
              <div>
                <span className="text-[10px] font-bold font-dm uppercase tracking-wider text-gold/90 px-2 py-0.5 rounded bg-gold/10 border border-gold/20 inline-block mb-1">
                  {item.category} • {item.type}
                </span>
                <div className="flex items-center gap-3 text-xs text-cream/70 font-dm">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3 text-gold/70" />
                    <span>{item.author}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-gold/70" />
                    <span>{new Date(item.publishedAt || item.updatedAt).toLocaleDateString()}</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-gold/60 hover:text-gold hover:bg-gold/10 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-6 sm:p-8 overflow-y-auto space-y-5 font-dm">
            {item.imageUrl && (
              <div className="h-56 w-full rounded-2xl overflow-hidden border border-gold/30 shadow-md">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div>
              <h2 className="font-yatra text-2xl sm:text-3xl text-gold">
                {item.title}
              </h2>
              {item.summary && (
                <p className="text-sm font-dm text-cream/80 italic mt-2 border-l-2 border-gold/50 pl-3">
                  {item.summary}
                </p>
              )}
            </div>

            <div className="prose prose-invert prose-p:text-cream/90 prose-headings:text-gold prose-a:text-saffron prose-strong:text-cream max-w-none text-sm pt-3 border-t border-gold/20">
              <ReactMarkdown>{item.content}</ReactMarkdown>
            </div>

            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-gold/15">
                <Tag className="w-3.5 h-3.5 text-gold/60" />
                {item.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-dm bg-maroon-900/60 border border-gold/20 text-cream/80 px-2.5 py-0.5 rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
