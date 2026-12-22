import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Server, ShieldCheck, ExternalLink } from 'lucide-react';
import { SystemScalabilityReport } from '../components/admin/SystemScalabilityReport';

export const SystemScalabilityReportPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-parchment py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 text-xs font-dm font-bold text-forest hover:text-forest-dark transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Restaurant Admin Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/manager"
              className="px-3 py-1.5 rounded-xl bg-white border border-gold/30 text-charcoal hover:bg-gold/15 text-xs font-dm font-semibold transition-all"
            >
              Manager Panel
            </Link>
            <Link
              to="/menu"
              target="_blank"
              className="px-3 py-1.5 rounded-xl bg-forest text-white hover:bg-forest-dark text-xs font-dm font-semibold transition-all flex items-center gap-1"
            >
              <span>Live Diner Menu</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Scalability Report Module */}
        <SystemScalabilityReport />

      </div>
    </div>
  );
};

export default SystemScalabilityReportPage;
