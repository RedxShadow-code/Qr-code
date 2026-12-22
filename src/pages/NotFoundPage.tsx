import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Home, 
  Utensils, 
  QrCode, 
  Store, 
  Search, 
  Compass,
  AlertCircle
} from 'lucide-react';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-charcoal flex flex-col justify-between select-none">
      
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gold/30 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <FoodieBiteLogo size="sm" showTagline={false} />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/menu"
              className="px-3.5 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1.5"
            >
              <Utensils className="w-3.5 h-3.5 text-gold-light" />
              <span>Customer Menu</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main 404 Body */}
      <main className="flex-grow flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-xl w-full text-center space-y-6 bg-white p-8 sm:p-12 rounded-3xl border-2 border-stone-200 shadow-xl">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>HTTP 404 &bull; Page Not Found</span>
          </div>

          {/* Big 404 Numeral */}
          <div className="relative">
            <span className="font-yatra text-7xl sm:text-9xl text-stone-200 block font-black select-none tracking-tight">
              404
            </span>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center text-amber-700 shadow-inner">
                <Utensils className="w-9 h-9 text-amber-600" />
              </div>
            </div>
          </div>

          {/* Explanation */}
          <div className="space-y-2 max-w-md mx-auto">
            <h1 className="font-yatra text-2xl sm:text-3xl text-charcoal font-bold">
              Table or Menu Page Not Found
            </h1>
            <p className="font-dm text-xs sm:text-sm text-charcoal/70 leading-relaxed">
              The digital menu page or QR table context you are trying to visit might have expired, been re-allocated, or entered incorrectly.
            </p>
          </div>

          {/* Action Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left">
            <Link
              to="/menu"
              className="p-3.5 rounded-2xl bg-forest hover:bg-forest-dark text-white font-dm transition-all shadow-sm hover:scale-[1.02] flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4 text-gold-light" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">View Digital Menu</span>
                <span className="text-[10px] text-white/70">Browse dishes & specialties</span>
              </div>
            </Link>

            <Link
              to="/qr"
              className="p-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm transition-all border border-stone-300 hover:scale-[1.02] flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-stone-200 flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4 text-stone-700" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">Scan Table QR Standee</span>
                <span className="text-[10px] text-stone-500">Scan camera table code</span>
              </div>
            </Link>

            <Link
              to="/"
              className="p-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm transition-all border border-stone-300 hover:scale-[1.02] flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-stone-200 flex items-center justify-center shrink-0">
                <Home className="w-4 h-4 text-stone-700" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">Return to Homepage</span>
                <span className="text-[10px] text-stone-500">Foodie Bite SaaS landing</span>
              </div>
            </Link>

            <Link
              to="/admin"
              className="p-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm transition-all border border-stone-300 hover:scale-[1.02] flex items-center gap-3 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-stone-200 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4 text-forest" />
              </div>
              <div>
                <span className="text-xs font-bold block leading-tight">Owner & Staff Login</span>
                <span className="text-[10px] text-stone-500">Manage restaurant menu</span>
              </div>
            </Link>
          </div>

          {/* Quick Back Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-xs font-dm font-semibold text-stone-500 hover:text-stone-800 inline-flex items-center gap-1.5 underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Go back to previous page</span>
            </button>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs font-dm text-stone-500 border-t border-stone-200">
        Food Bite &bull; Multi-Tenant Hospitality Platform &bull; High Reliability QR Dining
      </footer>

    </div>
  );
};
