import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { LandingAmbientBackdrop } from './LandingAmbientBackdrop';

export interface LandingFaqItem {
  category: 'onboarding' | 'floor' | 'pricing' | 'tech';
  q: string;
  a: string;
}

export const LANDING_FAQ_LIST: LandingFaqItem[] = [
  {
    category: 'onboarding',
    q: 'How does QR menu setup work, and how fast can we launch?',
    a: 'Under 5 minutes. Register your restaurant, pick a starter template or upload a CSV menu, and export print-ready 300 DPI table QR standees and thermal slips in one click.',
  },
  {
    category: 'onboarding',
    q: 'Do guests need to download an app to scan table QR codes?',
    a: 'No. Menus open instantaneously in any iOS or Android camera browser on your custom domain with zero app downloads or sign-ups.',
  },
  {
    category: 'floor',
    q: 'How does real-time 86 kitchen sync update guest table menus?',
    a: 'Mark a sold-out dish once on your Kitchen KDS or Owner Dashboard and every open table QR menu reflects the 86 out-of-stock state in under a second.',
  },
  {
    category: 'floor',
    q: 'How do waiter call bells notify our floor team?',
    a: 'Guest taps for water, cutlery, or the bill trigger instant table-numbered alerts and optional audio chimes on Captain and Kitchen screens.',
  },
  {
    category: 'floor',
    q: 'Can we schedule separate breakfast, lunch, and dinner menus?',
    a: 'Yes. Automated daypart scheduling activates or hides menu categories by service window while preserving dietary filters and spice badges.',
  },
  {
    category: 'pricing',
    q: 'Do you charge zero commission rates on table orders and QR scans?',
    a: 'Always 0% commission. Restaurants keep 100% of dining revenue with transparent flat monthly pricing and a 14-day full-feature trial.',
  },
  {
    category: 'tech',
    q: 'What happens if restaurant Wi-Fi drops during weekend rush hours?',
    a: 'Menus, dietary tags, and prices stay cached offline on guest devices, and 86 kitchen sync updates reconcile automatically once connectivity returns.',
  },
  {
    category: 'tech',
    q: 'Can we host QR menus on our own custom restaurant domain?',
    a: 'Yes. Connect menu.yourrestaurant.com via CNAME and TXT verification with automated HTTPS plus A4/A5 printable menu exports.',
  },
];

interface LandingFaqSectionProps {
  prefersReducedMotion: boolean;
}

export const LandingFaqSection: React.FC<LandingFaqSectionProps> = ({
  prefersReducedMotion,
}) => {
  const [faqCategory, setFaqCategory] = useState<string>('all');
  const [faqSearchQuery, setFaqSearchQuery] = useState<string>('');
  const [expandedFaqKey, setExpandedFaqKey] = useState<string | null>(
    LANDING_FAQ_LIST[0].q
  );

  const normalizedFaqQuery = faqSearchQuery.trim().toLowerCase();
  const filteredFaqs = LANDING_FAQ_LIST.filter((f) => {
    const matchesCategory = faqCategory === 'all' || f.category === faqCategory;
    if (!matchesCategory) return false;
    if (!normalizedFaqQuery) return true;
    return (
      f.q.toLowerCase().includes(normalizedFaqQuery) ||
      f.a.toLowerCase().includes(normalizedFaqQuery) ||
      f.category.toLowerCase().includes(normalizedFaqQuery)
    );
  });

  return (
    <section
      id="faq"
      className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-saffron-100/90 via-gold-100/80 to-crimson-100/75 border-t border-saffron-300/60 px-4 sm:px-6 lg:px-8"
    >
      <LandingAmbientBackdrop intensity="vibrant" tone="saffron" />
      <div className="relative z-10 max-w-4xl mx-auto">
        <div className="text-center mb-10 space-y-2.5">
          <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
            Questions &amp; Answers
          </p>
          <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 [text-wrap:balance]">
            Frequently Asked Questions
          </h2>
          <p className="font-dm text-sm sm:text-base text-warm-700">
            Answers for restaurant teams on QR menu setup, 0% commission pricing, and real-time 86 kitchen sync.
          </p>
        </div>

        {/* Live Keyword Search Filter Input */}
        <div className="mb-4">
          <div className="relative flex items-center bg-white/80 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 focus-within:ring-2 focus-within:ring-saffron-500/50 transition-all">
            <Search className="w-4 h-4 text-saffron-600 ml-4 shrink-0" aria-hidden="true" />
            <input
              id="faq-search-input"
              type="search"
              value={faqSearchQuery}
              onChange={(e) => {
                const nextVal = e.target.value;
                setFaqSearchQuery(nextVal);
                const nextNorm = nextVal.trim().toLowerCase();
                const nextMatch = LANDING_FAQ_LIST.find(
                  (item) =>
                    (faqCategory === 'all' || item.category === faqCategory) &&
                    (!nextNorm ||
                      item.q.toLowerCase().includes(nextNorm) ||
                      item.a.toLowerCase().includes(nextNorm) ||
                      item.category.toLowerCase().includes(nextNorm))
                );
                if (nextMatch && nextNorm) {
                  setExpandedFaqKey(nextMatch.q);
                }
              }}
              aria-label="Search FAQ answers by keyword"
              placeholder="Search answers by keyword (e.g. QR setup, 0% commission, 86 sync, offline)..."
              className="w-full bg-transparent py-3.5 pl-3 pr-4 text-sm font-dm text-warm-900 placeholder:text-warm-600 focus:outline-none"
            />
            {normalizedFaqQuery && (
              <div className="flex items-center gap-2 pr-3 shrink-0">
                <span className="text-[11px] font-dm font-semibold text-saffron-700 tabular-nums whitespace-nowrap">
                  {filteredFaqs.length} of {LANDING_FAQ_LIST.length}
                </span>
                <button
                  type="button"
                  onClick={() => setFaqSearchQuery('')}
                  aria-label="Clear FAQ search"
                  className="w-7 h-7 rounded-lg bg-saffron-100 hover:bg-saffron-200 text-warm-900 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-white/60 backdrop-blur-md rounded-2xl border border-white/85 ring-1 ring-saffron-500/15 shadow-md shadow-saffron-900/5 mb-8">
          {[
            { id: 'all', label: `All (${LANDING_FAQ_LIST.length})` },
            { id: 'onboarding', label: 'Onboarding' },
            { id: 'floor', label: 'Floor Operations' },
            { id: 'pricing', label: 'Pricing' },
            { id: 'tech', label: 'Offline & DNS' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={faqCategory === tab.id}
              onClick={() => {
                setFaqCategory(tab.id);
                const firstVisible = LANDING_FAQ_LIST.find(
                  (item) => tab.id === 'all' || item.category === tab.id
                );
                setExpandedFaqKey(firstVisible ? firstVisible.q : null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-dm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                faqCategory === tab.id
                  ? 'bg-white text-warm-900 shadow-sm border border-white ring-1 ring-saffron-500/30'
                  : 'text-warm-700 hover:text-warm-900 hover:bg-white/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-3.5 mb-10">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 p-8 text-center space-y-3">
              <p className="font-dm text-sm font-bold text-warm-900">
                No FAQ answers match &ldquo;{faqSearchQuery.trim()}&rdquo;
              </p>
              <p className="font-dm text-xs text-warm-700">
                Try searching for QR setup, commission, 86 sync, dayparts, or custom domain.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFaqSearchQuery('');
                  setFaqCategory('all');
                  setExpandedFaqKey(LANDING_FAQ_LIST[0].q);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-xs font-dm font-bold transition-colors cursor-pointer"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = expandedFaqKey === faq.q;
              return (
                <div
                  key={faq.q}
                  className={`bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 overflow-hidden transition-all duration-200 ${
                    isOpen
                      ? 'bg-white/90 ring-2 ring-saffron-500/40 shadow-xl shadow-saffron-500/15'
                      : 'ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/35 hover:shadow-xl'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedFaqKey(isOpen ? null : faq.q)}
                    className="w-full text-left py-4 px-6 flex items-center justify-between gap-4 font-dm font-bold text-warm-900 text-sm hover:text-saffron-700 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.22,
                        ease: 'easeOut',
                      }}
                      className="shrink-0 inline-flex"
                    >
                      <ChevronDown className="w-4 h-4 text-saffron-600" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="faq-answer"
                        initial={
                          prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }
                        }
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={
                          prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.26,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 pt-3 text-xs sm:text-sm text-warm-700 leading-relaxed border-t border-saffron-200/70 bg-gradient-to-r from-saffron-50/75 to-gold-50/75">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })
          )}
        </div>

        <div className="text-center space-y-2 pt-2">
          <p className="font-dm text-xs text-warm-700">
            Need setup assistance for your floor plan?
          </p>
          <div className="flex items-center justify-center gap-4 text-xs font-dm font-semibold text-warm-900">
            <Link to="/manual" className="hover:underline inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-saffron-600" />
              <span>Read Operator Manual</span>
            </Link>
            <span aria-hidden="true" className="text-gold-500">·</span>
            <Link to="/register-restaurant" className="text-saffron-700 hover:underline">
              Start 14-Day Trial →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
