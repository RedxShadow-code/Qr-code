import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Sparkles, ArrowRight, Calendar, User, ChevronRight } from 'lucide-react';
import { useCms } from '../../hooks/useCms';
import { ContentItem } from '../../types/cms';
import { CmsDetailModal } from './CmsDetailModal';
import { LotusDivider } from '../LotusDivider';

export const CmsStoriesGrid: React.FC = () => {
  const { articles, highlights } = useCms();
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);

  // Combine articles and highlights
  const stories = [...highlights, ...articles].slice(0, 3);

  if (stories.length === 0) return null;

  return (
    <section className="relative py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold border border-saffron/20 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Vedic Culinary Chronicles & Wisdom</span>
        </div>
        <h2 className="font-yatra text-3xl sm:text-4xl text-forest-dark">
          Kitchen Chronicles & Ayurvedic Insights
        </h2>
        <p className="text-xs sm:text-sm font-dm text-charcoal/70 mt-2">
          Stories, philosophies, and ingredient disclosures written directly by our head chefs and spiritual founders.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stories.map((story) => (
          <div
            key={story.id}
            onClick={() => setSelectedItem(story)}
            className="group bg-white rounded-3xl p-5 border border-gold/30 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1"
          >
            <div className="space-y-4">
              {story.imageUrl ? (
                <div className="h-44 w-full rounded-2xl overflow-hidden relative bg-stone-100">
                  <img
                    src={story.imageUrl}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-dm uppercase tracking-wider bg-black/60 text-white backdrop-blur-xs border border-white/20">
                    {story.category}
                  </span>
                </div>
              ) : (
                <div className="h-32 w-full rounded-2xl bg-gradient-to-br from-amber-50 to-saffron/10 border border-gold/20 flex items-center justify-center p-4 text-center">
                  <BookOpen className="w-8 h-8 text-saffron mb-1" />
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 text-[11px] font-dm text-stone-400 mb-1.5">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    <span>{story.author}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(story.publishedAt || story.updatedAt).toLocaleDateString()}</span>
                  </span>
                </div>

                <h3 className="font-dm font-bold text-base text-stone-900 group-hover:text-forest transition-colors line-clamp-2">
                  {story.title}
                </h3>

                <p className="text-xs font-dm text-stone-600 mt-2 line-clamp-3 leading-relaxed">
                  {story.summary || story.content.slice(0, 120)}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs font-dm font-bold text-forest group-hover:text-forest-dark">
              <span>Read Full Article</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        ))}
      </div>

      <CmsDetailModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
      />
    </section>
  );
};
