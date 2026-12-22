import React, { useState } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, 
  ShieldCheck, 
  Key, 
  Mail, 
  UserCheck, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  ArrowLeft,
  Eye,
  EyeOff,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenu } from '../../context/MenuContext';
import { useAuth } from '../../context/AuthContext';
import { 
  StaffPanelRole, 
  StaffMember, 
  verifyStaffByGoogleEmail, 
  verifyStaffCredentials, 
  requestPasswordResetByGmail, 
  confirmPasswordResetWithCode,
  setActiveStaffSession,
  getStaffRoster
} from '../../services/staffRosterService';

interface PanelAuthGateProps {
  requiredRole: StaffPanelRole;
  panelTitle: string;
  panelSubtitle: string;
  panelPath: string;
  onAuthenticated: (member: StaffMember) => void;
}

export const PanelAuthGate: React.FC<PanelAuthGateProps> = ({
  requiredRole,
  panelTitle,
  panelSubtitle,
  panelPath,
  onAuthenticated
}) => {
  const { activeTenant } = useMenu();
  const { signInWithGooglePopup } = useAuth();

  // Mode: 'credentials' | 'google' | 'reset-request' | 'reset-confirm'
  const [authMode, setAuthMode] = useState<'credentials' | 'google' | 'reset-request' | 'reset-confirm'>('credentials');
  
  // Credentials Form State
  const [memberId, setMemberId] = useState('');
  const [passwordOrPin, setPasswordOrPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Google Auth Direct / Fallback State
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  // Password Reset State
  const [resetMemberId, setResetMemberId] = useState('');
  const [resetGmail, setResetGmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [simulatedCodeSent, setSimulatedCodeSent] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Status & Feedback
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showQuickHelp, setShowQuickHelp] = useState(false);

  // Get active roster for demo convenience
  const currentTenantId = activeTenant?.id || getTenantSlug(activeTenant);
  const currentRoster = getStaffRoster(currentTenantId);
  const roleStaffMembers = currentRoster.filter(m => m.role === requiredRole || m.role === 'owner');

  // 1. Handle Member ID + Password/PIN submission
  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!memberId.trim()) {
      setErrorMessage('Please enter your Member ID (e.g. MGR-701).');
      return;
    }
    if (!passwordOrPin.trim()) {
      setErrorMessage('Please enter your Password or 4-digit Staff PIN.');
      return;
    }

    const res = verifyStaffCredentials(
      currentTenantId,
      memberId,
      passwordOrPin,
      requiredRole
    );

    if (res.verified && res.member) {
      setActiveStaffSession({
        memberId: res.member.memberId,
        name: res.member.name,
        email: res.member.email,
        role: res.member.role,
        tenantId: currentTenantId,
        authenticatedVia: 'password',
        authenticatedAt: new Date().toISOString()
      });
      setSuccessMessage(`Welcome, ${res.member.name}! Access verified for ${panelTitle}.`);
      setTimeout(() => {
        onAuthenticated(res.member!);
      }, 500);
    } else {
      setErrorMessage(res.error || 'Authentication failed. Please check credentials.');
    }
  };

  // 2. Handle Google Authentication Popup
  const handleGooglePopupClick = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleSigningIn(true);

    try {
      const res = await signInWithGooglePopup();
      if (res.success) {
        // Retrieve logged in user's email from localStorage or auth
        const savedUserStr = localStorage.getItem('sri_harivansh_user');
        const savedUser = savedUserStr ? JSON.parse(savedUserStr) : null;
        const email = savedUser?.email;

        if (email) {
          verifyGoogleEmail(email);
          return;
        }
      }
      // If popup didn't return an email or was closed, fall back to email selector
      setAuthMode('google');
    } catch (err: any) {
      console.warn('Google popup notice:', err);
      setAuthMode('google');
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  // 3. Verify Google Email against Owner's Staff Roster
  const verifyGoogleEmail = (email: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = verifyStaffByGoogleEmail(
      currentTenantId,
      email,
      requiredRole
    );

    if (res.verified && res.member) {
      setActiveStaffSession({
        memberId: res.member.memberId,
        name: res.member.name,
        email: res.member.email,
        role: res.member.role,
        tenantId: currentTenantId,
        authenticatedVia: 'google',
        authenticatedAt: new Date().toISOString()
      });
      setSuccessMessage(`Google ID Verified: ${res.member.name} (${res.member.memberId})`);
      setTimeout(() => {
        onAuthenticated(res.member!);
      }, 600);
    } else {
      setErrorMessage(
        res.error || `Google Account ${email} is not authorized for this panel in the restaurant owner's staff roster.`
      );
    }
  };

  // 4. Request Password Reset by Gmail ID
  const handleRequestReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!resetMemberId.trim() || !resetGmail.trim()) {
      setErrorMessage('Please provide both your Member ID and your registered Google Gmail ID.');
      return;
    }

    const res = requestPasswordResetByGmail(
      currentTenantId,
      resetMemberId,
      resetGmail
    );

    if (res.success && res.resetCode) {
      setSimulatedCodeSent(res.resetCode);
      setSuccessMessage(`Verification code sent to ${resetGmail.trim().toLowerCase()}! Use the code below to set your new password.`);
      setAuthMode('reset-confirm');
    } else {
      setErrorMessage(res.error || 'Password reset request failed.');
    }
  };

  // 5. Confirm Password Reset with Code
  const handleConfirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!verificationCode.trim()) {
      setErrorMessage('Please enter the 6-digit verification code sent to your Gmail ID.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMessage('New passwords do not match. Please re-type.');
      return;
    }

    const res = confirmPasswordResetWithCode(
      currentTenantId,
      resetMemberId,
      verificationCode,
      newPassword
    );

    if (res.success) {
      setSuccessMessage('Password successfully reset! You can now sign in with your new employee password.');
      setMemberId(resetMemberId);
      setPasswordOrPin(newPassword);
      setAuthMode('credentials');
    } else {
      setErrorMessage(res.error || 'Failed to reset password.');
    }
  };

  return (
    <div className="min-h-screen bg-parchment flex flex-col items-center justify-center p-4 sm:p-6 select-none relative">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gold/40 shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden z-10">
        
        {/* Top Decorative Banner */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-saffron via-gold to-forest" />

        {/* Panel Header */}
        <div className="text-center space-y-2 pt-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-forest/10 border border-forest/25 flex items-center justify-center text-forest shadow-inner">
            <Lock className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-full text-xs font-mono font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{panelPath}</span>
          </div>

          <h2 className="font-yatra text-2xl sm:text-3xl text-charcoal">
            {panelTitle}
          </h2>
          <p className="text-xs font-dm text-charcoal/70 leading-relaxed">
            {panelSubtitle}
          </p>
          <div className="text-[11px] font-dm text-muted">
            Restaurant: <strong>{getTenantDisplayName(activeTenant)}</strong>
          </div>
        </div>

        {/* Alerts & Messages */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-dm flex items-start gap-2 animate-shake">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-dm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">{successMessage}</div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODE 1: Credentials Login (Member ID + Password or PIN)              */}
        {/* ==================================================================== */}
        {authMode === 'credentials' && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal flex items-center justify-between">
                <span>Member ID (Assigned by Owner)</span>
                <span className="text-[10px] text-muted font-normal">e.g. MGR-701, KTC-402</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value.toUpperCase())}
                  placeholder="Enter Member ID"
                  className="w-full px-4 py-3 rounded-xl border border-gold/40 bg-parchment/30 text-charcoal font-mono text-sm tracking-wider uppercase focus:ring-2 focus:ring-forest/30 focus:outline-hidden"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-dm font-bold text-charcoal">
                  Employee Password or Staff PIN
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMemberId(memberId);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                    setAuthMode('reset-request');
                  }}
                  className="text-[11px] font-dm text-saffron hover:underline cursor-pointer"
                >
                  Forgot / Reset via Gmail?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordOrPin}
                  onChange={(e) => setPasswordOrPin(e.target.value)}
                  placeholder="Enter your password or 4-digit PIN"
                  className="w-full px-4 py-3 pr-10 rounded-xl border border-gold/40 bg-parchment/30 text-charcoal font-dm text-sm focus:ring-2 focus:ring-forest/30 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-sm font-bold tracking-wide transition-all shadow-md hover:shadow-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <Key className="w-4 h-4 text-gold-light" />
              <span>Unlock {panelTitle}</span>
            </button>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-4">
              <div className="border-t border-gold/20 w-full" />
              <span className="bg-white px-3 text-[11px] font-dm text-muted uppercase tracking-wider">
                Or Verify With Google
              </span>
              <div className="border-t border-gold/20 w-full" />
            </div>

            {/* Google Authentication Button */}
            <button
              type="button"
              onClick={handleGooglePopupClick}
              disabled={isGoogleSigningIn}
              className="w-full py-3 px-4 rounded-xl border border-gold/40 hover:border-gold bg-white hover:bg-parchment/50 text-charcoal text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isGoogleSigningIn ? 'Connecting to Google...' : 'Sign In with Authorized Google Account'}</span>
            </button>
          </form>
        )}

        {/* ==================================================================== */}
        {/* MODE 2: Direct Google Gmail ID Whitelist Verification                 */}
        {/* ==================================================================== */}
        {authMode === 'google' && (
          <div className="space-y-4">
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs font-dm text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-amber-700" />
                <span>Google Gmail ID Verification</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Enter your authorized Gmail ID. The system checks it directly against the Restaurant Owner's staff roster for <strong>/{requiredRole}</strong> access.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                Your Google Gmail Address
              </label>
              <input
                type="email"
                value={googleEmailInput}
                onChange={(e) => setGoogleEmailInput(e.target.value)}
                placeholder="name.staff@gmail.com"
                className="w-full px-4 py-3 rounded-xl border border-gold/40 bg-white text-charcoal font-dm text-sm focus:ring-2 focus:ring-forest/30 focus:outline-hidden"
                autoFocus
              />
            </div>

            <button
              type="button"
              onClick={() => verifyGoogleEmail(googleEmailInput)}
              disabled={!googleEmailInput.trim()}
              className="w-full py-3 px-4 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-gold-light" />
              <span>Verify Google Identity & Enter</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setAuthMode('credentials');
              }}
              className="w-full py-2 text-xs font-dm text-charcoal/70 hover:text-charcoal underline cursor-pointer"
            >
              ← Back to Member ID & PIN sign-in
            </button>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODE 3: Request Password Reset via Authorized Gmail ID                */}
        {/* ==================================================================== */}
        {authMode === 'reset-request' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs font-dm text-blue-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-blue-700" />
                <span>Employee Self-Service Password Reset</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Enter your Member ID and your registered Google Gmail ID. We will verify the match and generate a 6-digit reset code.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                Your Member ID
              </label>
              <input
                type="text"
                value={resetMemberId}
                onChange={(e) => setResetMemberId(e.target.value.toUpperCase())}
                placeholder="e.g. MGR-701"
                className="w-full px-4 py-2.5 rounded-xl border border-gold/40 bg-white text-charcoal font-mono text-xs uppercase"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                Your Registered Google Gmail ID
              </label>
              <input
                type="email"
                value={resetGmail}
                onChange={(e) => setResetGmail(e.target.value)}
                placeholder="e.g. ramesh.manager@gmail.com"
                className="w-full px-4 py-2.5 rounded-xl border border-gold/40 bg-white text-charcoal font-dm text-xs"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-saffron hover:bg-saffron-dark text-white font-dm text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Send Verification Code to Gmail</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setAuthMode('credentials');
              }}
              className="w-full text-center text-xs font-dm text-charcoal/70 hover:text-charcoal underline cursor-pointer"
            >
              Cancel and Return
            </button>
          </form>
        )}

        {/* ==================================================================== */}
        {/* MODE 4: Confirm Code & Set New Employee Password                      */}
        {/* ==================================================================== */}
        {authMode === 'reset-confirm' && (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            {simulatedCodeSent && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs font-dm text-emerald-900 space-y-1">
                <div className="font-bold flex items-center justify-between">
                  <span>Gmail Verification Code Generated:</span>
                  <span className="font-mono bg-emerald-200 px-2 py-0.5 rounded text-emerald-900 font-bold tracking-widest text-sm">
                    {simulatedCodeSent}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800">
                  (Simulated delivery to {resetGmail}: Use this 6-digit code below to set your new password)
                </p>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full px-4 py-2.5 rounded-xl border border-gold/40 bg-white text-center font-mono text-lg tracking-widest text-charcoal"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                New Employee Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-4 py-2.5 rounded-xl border border-gold/40 bg-white text-charcoal font-dm text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-dm font-bold text-charcoal">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-4 py-2.5 rounded-xl border border-gold/40 bg-white text-charcoal font-dm text-xs"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-gold-light" />
              <span>Save Password & Return to Login</span>
            </button>
          </form>
        )}

        {/* Quick Demo Credentials Accordion */}
        <div className="pt-2 border-t border-gold/20">
          <button
            type="button"
            onClick={() => setShowQuickHelp(!showQuickHelp)}
            className="w-full flex items-center justify-between text-[11px] font-dm text-muted hover:text-charcoal py-1 cursor-pointer"
          >
            <span>Authorized Staff Whitelist for this Restaurant</span>
            <span>{showQuickHelp ? '▲ Hide' : '▼ View Credentials'}</span>
          </button>

          {showQuickHelp && (
            <div className="mt-2 p-3 rounded-2xl bg-parchment/60 border border-gold/30 text-xs font-dm space-y-2">
              <p className="text-[10px] text-muted leading-tight">
                Click any credential to prefill for instant sign-in:
              </p>
              <div className="space-y-1.5">
                {roleStaffMembers.map(staff => (
                  <div
                    key={staff.id}
                    onClick={() => {
                      setMemberId(staff.memberId);
                      setPasswordOrPin(staff.password || staff.pin);
                      setGoogleEmailInput(staff.email);
                      setAuthMode('credentials');
                    }}
                    className="p-2 rounded-xl bg-white border border-gold/20 hover:border-gold hover:bg-gold/5 cursor-pointer flex items-center justify-between transition-all"
                  >
                    <div>
                      <div className="font-bold text-charcoal text-xs flex items-center gap-1.5">
                        <span className="font-mono text-forest font-semibold">{staff.memberId}</span>
                        <span>•</span>
                        <span>{staff.name}</span>
                      </div>
                      <div className="text-[10px] text-muted font-mono">{staff.email}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] bg-forest-light text-forest-dark px-2 py-0.5 rounded-full font-bold uppercase">
                        {staff.role}
                      </span>
                      <div className="text-[9px] text-muted font-mono mt-0.5">PIN: {staff.pin}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between text-xs font-dm text-muted pt-2 border-t border-gold/10">
          <Link to="/menu" className="hover:text-forest underline">
            ← Diner Menu
          </Link>
          <Link to="/owner" className="hover:text-forest underline">
            Owner Master Panel →
          </Link>
        </div>
      </div>
    </div>
  );
};
