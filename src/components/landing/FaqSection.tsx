import React, { useState } from 'react';
import { ChevronDown, HelpCircle, ArrowRight, CheckCircle2, ShieldCheck, Sparkles, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FaqItem {
  id: string;
  category: 'onboarding' | 'hardware' | 'operations' | 'pricing';
  question: string;
  answer: string;
  keyHighlight?: string;
}

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'onboarding' | 'hardware' | 'operations' | 'pricing'>('all');

  const faqs: FaqItem[] = [
    {
      id: 'app-download',
      category: 'onboarding',
      question: 'Do diners need to download an application from the App Store or Google Play?',
      answer: 'No! Absolutely zero app downloads are required. The entire Foodie Bite platform runs as an ultra-fast Progressive Web App (PWA). When customers scan the table QR code using their iPhone or Android camera, the full digital menu opens in under 1.2 seconds directly inside their web browser.',
      keyHighlight: 'Zero app friction · Sub-second camera scan load'
    },
    {
      id: 'out-of-stock',
      category: 'operations',
      question: 'How fast do price changes and 86 (sold-out) items update across customer phones?',
      answer: 'Updates are instant. The moment your chef or manager marks a dish as "86 (Sold Out)" or changes a price in the Foodie Bite dashboard, the change synchronizes to all connected customer phones across your dining hall in less than 500 milliseconds via real-time WebSockets.',
      keyHighlight: 'Under 500ms real-time sync speed'
    },
    {
      id: 'table-routing',
      category: 'operations',
      question: 'Can we generate distinct QR codes for multiple dining floors and private booths?',
      answer: 'Yes. Foodie Bite OS features full multi-floor zoning. You can define specific sections—such as Main Dining Hall, Rooftop Terrace, Garden Lawn, or Private Cabanas—and assign unique QR codes to each table. When diners request water or order dishes, floor captains instantly see the exact floor and table number.',
      keyHighlight: 'Multi-floor zone routing included'
    },
    {
      id: 'menu-import',
      category: 'onboarding',
      question: 'What if we already have our menu in an Excel spreadsheet or Google Sheet?',
      answer: 'You can migrate your entire catalog in seconds using our built-in Bulk CSV Import tool. Simply download our pre-formatted spreadsheet template, paste your dish names, prices, categories, and dietary tags, and import hundreds of dishes in a single click.',
      keyHighlight: '1-click bulk spreadsheet migration'
    },
    {
      id: 'hardware-cost',
      category: 'hardware',
      question: 'Do we need to purchase expensive proprietary POS terminals or tablets?',
      answer: 'Not at all. Foodie Bite runs cleanly on any existing hardware: iPads, Android tablets, kitchen display monitors, or smartphones already owned by your managers and floor staff. No vendor lock-in or proprietary hardware leases required.',
      keyHighlight: 'Runs on any smartphone, tablet, or PC'
    },
    {
      id: 'trial-tier',
      category: 'pricing',
      question: 'How does the 14-Day Trial Tier work, and is a credit card required?',
      answer: 'Every restaurant starts on a full-access 14-day Trial Tier with zero commissions or setup fees. When your trial ends, pick Starter, Pro, or Enterprise based on your table count and concurrent diner capacity—no surprise lock-in.',
      keyHighlight: '14-Day Trial Tier · Zero commissions'
    },
    {
      id: 'waiter-calling',
      category: 'operations',
      question: 'How does the Smart Waiter Call Bell feature work without hardware buzzers on tables?',
      answer: 'Every diner’s digital menu includes quick-action service buttons: "Request Water Refill", "Extra Cutlery", "Call Captain", or "Request Bill". Tapping any button immediately sends a discreet, color-coded notification to your floor staff dispatch screen with the table number and timestamp.',
      keyHighlight: 'Zero hardware buzzers · Instant captain alerts'
    },
    {
      id: 'print-support',
      category: 'hardware',
      question: 'Can we still print physical daily menus for senior citizens or traditional diners?',
      answer: 'Yes. Foodie Bite includes a built-in Printable Daily Menu generator. With one click, format and print an elegant, high-contrast physical menu sheet formatted for standard A4 or letter paper to keep alongside your digital QR standees.',
      keyHighlight: 'One-click high-resolution print export'
    }
  ];

  const filteredFaqs = selectedCategory === 'all' 
    ? faqs 
    : faqs.filter(f => f.category === selectedCategory);

  const toggleFaq = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="relative z-10 py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto border-t border-stone-200/80">
      {/* FAQ Header */}
      <div className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-800 bg-amber-100/60 px-3 py-1 rounded-sm border border-amber-300/40">
          <HelpCircle className="w-3.5 h-3.5 text-amber-700" />
          <span>Clear Answers for Restaurateurs</span>
        </div>

        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-cormorant font-normal text-stone-900 tracking-tight">
          Frequently Asked Questions
        </h2>

        <p className="text-base sm:text-lg font-dm text-stone-600 max-w-2xl mx-auto leading-relaxed">
          Everything you need to know about setting up your restaurant, managing QR codes, and going live in under 5 minutes.
        </p>

        {/* Category Filter Tabs */}
        <div className="pt-4 flex items-center justify-center">
          <div className="inline-flex items-center gap-1 p-1 bg-stone-100/80 rounded-xl border border-stone-200/70 max-w-full overflow-x-auto">
            {[
              { id: 'all', label: 'All Questions' },
              { id: 'onboarding', label: 'Onboarding & Setup' },
              { id: 'operations', label: 'Kitchen & Floor Ops' },
              { id: 'hardware', label: 'Hardware & QR' },
              { id: 'pricing', label: 'Plans & Pricing' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id as any)}
                className={`px-3.5 py-1.5 text-xs font-dm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === tab.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {filteredFaqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={faq.id}
              className={`rounded-2xl border transition-all overflow-hidden ${
                isOpen 
                  ? 'bg-white border-amber-400/80 shadow-xs ring-1 ring-amber-400/20' 
                  : 'bg-white/90 border-stone-200 hover:border-stone-300'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleFaq(index)}
                className="w-full py-5 px-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                aria-expanded={isOpen}
              >
                <span className="text-base sm:text-lg font-dm font-bold text-stone-900 pr-2">
                  {faq.question}
                </span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                  isOpen ? 'bg-stone-900 text-amber-400 rotate-180' : 'bg-stone-100 text-stone-600'
                }`}>
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-1 text-stone-600 text-sm sm:text-base font-dm leading-relaxed border-t border-stone-100 mt-1 space-y-3">
                  <p>{faq.answer}</p>
                  
                  {faq.keyHighlight && (
                    <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-sm border border-amber-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>{faq.keyHighlight}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Direct Contact / Still Have Questions Card */}
      <div className="mt-12 p-8 rounded-2xl bg-stone-900 text-stone-100 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm border border-stone-800">
        <div className="space-y-1.5 text-center sm:text-left">
          <h3 className="text-xl sm:text-2xl font-cormorant font-normal text-white">
            Have a question specific to your restaurant?
          </h3>
          <p className="text-xs sm:text-sm font-dm text-stone-300 max-w-xl">
            Our hospitality technical team helps restaurants set up their tables, import menus, and train floor captains free of charge.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/register-restaurant"
            className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-dm font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>Start 14-Day Trial</span>
            <ArrowRight className="w-4 h-4 text-amber-200" />
          </Link>
        </div>
      </div>
    </section>
  );
};
