import React, { useState } from 'react';
import { SuperAdminTab } from '../../../components/admin/SuperAdminTab';
import { useAuth } from '../../../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  ExternalLink,
  Smartphone,
  Store,
} from 'lucide-react';

const SUPER_ADMIN_ALLOWLIST = [
  'officialgungungupta13@gmail.com',
  'admin@sriharivansh.com',
  'admin@foodbite.app',
];

export const SuperAdminDashboard: React.FC = () => {
  const { user, isSuperAdmin, signInWithGooglePopup } = useAuth();

  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const normalizedEmail = user?.email?.toLowerCase() || '';
  const isAuthorized =
    isSuperAdmin ||
    user?.isSuperAdmin === true ||
    user?.role === 'super-admin' ||
    SUPER_ADMIN_ALLOWLIST.includes(normalizedEmail);

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup('super-admin');
    } catch {
      setAuthError('Google Sign-In was cancelled or failed. Please try again with a verified Super Admin account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Production gate: require verified Google OAuth identity (no hardcoded client PINs)
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 select-none">
        <div className="max-w-lg w-full bg-slate-900 border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 relative z-10">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-dm font-bold text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Restaurant Admin</span>
            </Link>
            <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-md uppercase tracking-wider">
              Verified Access Only
            </span>
          </div>

          <div className="text-center space-y-2.5 relative z-10">
            <div className="w-14 h-14 aspect-square bg-white border border-amber-500/40 rounded-full flex items-center justify-center mx-auto text-amber-400 shadow-inner overflow-hidden shrink-0">
              {!logoFailed ? (
                <img
                  src="/logo.png"
                  alt="Food Bite platform logo"
                  width={56}
                  height={56}
                  decoding="async"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <ShieldCheck className="w-7 h-7" aria-hidden="true" />
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-yatra text-white tracking-wide">
              Platform Super Admin Access
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-dm leading-relaxed">
              Restricted to verified Platform Super-Administrators via Google OAuth. Multi-tenant governance, health audits, and platform controls live inside this control plane.
            </p>
          </div>

          {user && !isAuthorized && (
            <div
              role="alert"
              className="relative z-10 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 font-dm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>
                Signed in as <strong className="text-white">{user.email}</strong>, which does not have Super Admin clearance. Switch to an authorized platform account below.
              </span>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="relative z-10 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 font-dm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          {/* Primary Google Sign-in */}
          <div className="relative z-10 space-y-3 pt-1">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-dm font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Verifying Google Account...' : 'Sign in with Verified Google Account'}</span>
            </button>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <p className="text-[11px] font-dm font-semibold text-slate-400 uppercase tracking-wider">
                Evaluating the platform?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  to="/admin?preview=sandbox"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-dm font-semibold transition-colors"
                >
                  <Store className="w-3.5 h-3.5 text-amber-400" />
                  <span>Owner Sandbox</span>
                </Link>
                <Link
                  to="/demo?table=04"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-dm font-semibold transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  <span>Diner Menu Demo</span>
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-dm text-slate-400 pt-1">
              <Link to="/admin" className="hover:text-amber-300 transition-colors">
                ← Switch to Restaurant Admin
              </Link>
              <Link to="/" className="hover:text-amber-300 transition-colors">
                Platform Home ↗
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 select-none">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 aspect-square rounded-full bg-white border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner shrink-0 overflow-hidden">
              {!logoFailed ? (
                <img
                  src="/logo.png"
                  alt="Food Bite platform logo"
                  width={44}
                  height={44}
                  decoding="async"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain rounded-full"
                />
              ) : (
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold font-yatra text-white tracking-wide">
                  Super Admin Control Plane
                </h1>
                <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider">
                  Root Master
                </span>
              </div>
              <p className="text-xs text-slate-400 font-dm">
                Multi-Tenant SaaS Governance, Health SLAs, Centralized Audits &amp; Design Studio
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/"
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Open SaaS Platform Home"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
              <span>SaaS Platform</span>
            </Link>

            <Link
              to="/menu?table=1"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>Diner Menu ↗</span>
            </Link>

            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-bold">{user?.email || 'Verified Admin'}</span>
            </div>
          </div>
        </div>

        <SuperAdminTab />
      </div>
    </div>
  );
};
