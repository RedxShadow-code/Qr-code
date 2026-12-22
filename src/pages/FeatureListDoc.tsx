import React from 'react';
import { ArrowLeft, ExternalLink, Printer, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export const FeatureListDoc: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FDFBF7] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-4 mb-6 bg-white p-4 rounded-2xl border border-[#E8DECF] shadow-xs">
          <Link
            to="/welcome"
            className="inline-flex items-center gap-2 text-sm font-dm font-bold text-forest hover:text-forest-dark transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Application</span>
          </Link>

          <div className="flex items-center gap-2">
            <a
              href="/feature-list.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-forest/10 hover:bg-forest/20 text-forest text-xs font-dm font-bold rounded-xl transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Raw HTML Document</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gold/20 hover:bg-gold/30 text-charcoal text-xs font-dm font-bold rounded-xl transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Specification</span>
            </button>
          </div>
        </div>

        {/* Embedded Iframe of HTML Document */}
        <div className="bg-white rounded-3xl border border-[#E8DECF] shadow-md overflow-hidden min-h-[900px]">
          <iframe
            src="/feature-list.html"
            title="QR Digital Menu Platform - Feature List Specification"
            className="w-full h-[1200px] border-none"
          />
        </div>
      </div>
    </div>
  );
};
