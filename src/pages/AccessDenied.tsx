import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ArrowLeft, 
  Key, 
  Users, 
  Lock, 
  CheckCircle2, 
  Home, 
  ShieldCheck, 
  Utensils, 
  LayoutDashboard,
  ExternalLink
} from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { JaliTexture } from '../components/JaliTexture';

export const AccessDenied: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { activeTenant } = useMenu();
  const { user, signInWithGooglePopup } = useAuth();
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);

  const handleGoogleAuth = async () => {
    setIsSigningInGoogle(true);
    const res = await signInWithGooglePopup('owner');
    setIsSigningInGoogle(false);
    if (res.success) {
      navigate(res.targetUrl || attemptedPath || '/admin');
    }
  };

  const reason = searchParams.get('reason') || 'insufficient_privileges';
  const requiredRole = searchParams.get('required') || 'Restaurant Owner';
  const attemptedPath = searchParams.get('path') || '/dashboard';
  const userCurrentRole = user?.role || searchParams.get('currentRole') || 'guest';

  const getExplanation = () => {
    switch (reason) {
      case 'super_admin_tenant_isolation':
        return {
          title: 'Tenant Isolation — Restaurant Workspace Restricted',
          desc: `Only the restaurant owner and authorized management staff can access "${attemptedPath}".`,
          badge: 'Tenant Isolation Enforced'
        };
      case 'super_admin_required':
        return {
          title: 'Super Admin Access Restricted',
          desc: `The segment "${attemptedPath}" is restricted to platform super-administrators.`,
          badge: 'Clearance Level: Super Admin Only'
        };
      case 'tenant_suspended':
        return {
          title: 'Restaurant Tenant Suspended',
          desc: `The restaurant instance "${activeTenant?.name}" is currently paused by platform administration.`,
          badge: 'Instance Status: Suspended'
        };
      case 'role_unauthorized':
        return {
          title: 'Access Denied — Insufficient Permissions',
          desc: `Your current role (${userCurrentRole.toUpperCase()}) cannot access "${attemptedPath}". Required: ${requiredRole}.`,
          badge: `Role Required: ${requiredRole}`
        };
      default:
        return {
          title: 'Access Restricted',
          desc: `You do not have permission to view "${attemptedPath}".`,
          badge: '403 Forbidden'
        };
    }
  };

  const explanation = getExplanation();

  return (
    <div className="min-h-screen bg-warm-50 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <JaliTexture />
      </div>

      <div className="relative z-10 max-w-xl w-full bg-white/95 backdrop-blur-md border border-crimson-200 rounded-2xl p-6 sm:p-8 shadow-2xl text-center space-y-6">
        
        {/* Warning Icon Badge */}
        <div className="w-16 h-16 rounded-2xl bg-crimson-100 border border-crimson-300 text-crimson-700 flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="w-9 h-9" />
        </div>

        {/* Title and Description */}
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 bg-crimson-50 text-crimson-800 border border-crimson-200 rounded-full text-xs font-mono font-bold tracking-wider uppercase">
            {explanation.badge}
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-warm-900">
            {explanation.title}
          </h1>
          <p className="text-sm text-warm-700 leading-relaxed max-w-md mx-auto">
            {explanation.desc}
          </p>
        </div>

        {/* Session Role Details Box */}
        <div className="bg-warm-50 border border-gold-200 rounded-xl p-4 text-left space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-warm-600 font-semibold">Active Restaurant Tenant:</span>
            <span className="font-bold text-warm-900">{activeTenant?.name}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-warm-600 font-semibold">Current Role:</span>
            <span className="font-bold text-saffron-600 capitalize">{userCurrentRole}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-warm-600 font-semibold">Required Role(s):</span>
            <span className="font-mono text-[11px] text-crimson-700 bg-crimson-50 px-2 py-0.5 rounded border border-crimson-200 font-bold">
              {requiredRole}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-warm-600 font-semibold">Attempted Path:</span>
            <span className="font-mono text-[11px] text-warm-800 bg-white px-2 py-0.5 rounded border border-gold-200">
              {attemptedPath}
            </span>
          </div>
        </div>

        {/* Authentication Actions */}
        <div className="p-4 bg-saffron-50 border border-saffron-200 rounded-2xl space-y-2.5">
          <p className="text-xs font-bold text-saffron-900 uppercase tracking-wide">
            Authorized Sign-In
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isSigningInGoogle}
              className="w-full py-2.5 px-3 bg-white hover:bg-warm-100 border border-warm-300 rounded-xl text-xs font-bold text-warm-900 shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isSigningInGoogle ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="w-full py-2.5 px-3 bg-saffron-500 hover:bg-saffron-600 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Owner / Staff PIN Login</span>
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="space-y-2.5 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex items-center justify-center gap-2 px-3 py-3 bg-saffron-600 text-white rounded-xl text-xs font-bold hover:bg-saffron-700 transition-all shadow-md cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 text-gold-200" />
              <span>My Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/super-admin')}
              className="flex items-center justify-center gap-2 px-3 py-3 bg-warm-900 text-warm-50 rounded-xl text-xs font-bold hover:bg-warm-800 transition-all shadow-md cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-gold-300" />
              <span>Super Admin Gate</span>
            </button>
          </div>

          <div className="pt-2 flex items-center justify-center gap-4 text-xs">
            <Link
              to={`/menu?tenant=${activeTenant?.slug}`}
              className="inline-flex items-center gap-1.5 text-saffron-700 hover:text-saffron-800 font-bold transition-colors"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Return to Customer Menu</span>
            </Link>
            <span>·</span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-warm-600 hover:text-warm-900 font-semibold underline"
            >
              <span>Platform Home</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
