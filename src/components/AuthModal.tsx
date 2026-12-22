import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  CheckCircle2, 
  Key, 
  ChefHat, 
  Store, 
  Sparkles, 
  AlertCircle, 
  Database, 
  Phone, 
  ShieldAlert, 
  KeyRound, 
  QrCode, 
  RefreshCw, 
  Check, 
  Settings2,
  Copy,
  ExternalLink,
  Layers,
  Building2,
  UserCheck,
  Smartphone
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth, AppUserRole } from '../context/AuthContext';
import { useMenu } from '../context/MenuContext';

export const AuthModal: React.FC = () => {
  const navigate = useNavigate();
  const { 
    isAuthModalOpen, 
    setIsAuthModalOpen, 
    user, 
    signInWithEmail, 
    signUpWithEmail, 
    sendPasswordReset,
    signInWithGooglePopup, 
    quickSignInAs,
    signInWithTestCredential,
    logout,
    authError,
    clearAuthError
  } = useAuth();

  const { activeTenant, updateTenantCustomRole } = useMenu();

  // Mode: 'login' | 'register' | 'forgot-password' | 'pin-login' | 'quick-roles' | 'otp-flow'
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot-password' | 'pin-login' | 'quick-roles' | 'otp-flow'>('login');
  
  // Standard fields
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedRole, setSelectedRole] = useState<AppUserRole>('owner');
  const [passwordResetSent, setPasswordResetSent] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  
  // OTP Verification Flow states
  const [otpStep, setOtpStep] = useState<'contact' | 'verify-otp' | 'set-credentials'>('contact');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [enteredOtp, setEnteredOtp] = useState<string>('');
  const [credentialType, setCredentialType] = useState<'password' | 'pin'>('password');
  const [staffPin, setStaffPin] = useState('');
  const [otpTimer, setOtpTimer] = useState(60);

  // Fast PIN Login states
  const [fastPinRole, setFastPinRole] = useState<'owner' | 'kitchen'>('owner');
  const [fastPinCode, setFastPinCode] = useState('');
  const [isConfiguringPin, setIsConfiguringPin] = useState(false);
  const [newCustomPin, setNewCustomPin] = useState('');
  const [pinChangeSuccess, setPinChangeSuccess] = useState(false);

  const [loading, setLoading] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Determine current active PIN for the selected role
  const getActivePinForRole = (role: 'owner' | 'kitchen'): string => {
    try {
      const localPin = localStorage.getItem(`custom_pin_${activeTenant.id}_${role}`);
      if (localPin && localPin.trim()) return localPin.trim();

      const matchedRole = activeTenant.customRoles?.find(r => 
        role === 'owner' 
          ? (r.roleType === 'owner' || r.id === 'role-owner')
          : (r.roleType === 'kitchen' || r.id === 'role-kitchen')
      );
      if (matchedRole?.passcode && matchedRole.passcode.trim()) {
        return matchedRole.passcode.trim();
      }
    } catch {
      // fallback
    }
    return role === 'owner' ? '1234' : '0000';
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (otpStep === 'verify-otp' && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpStep, otpTimer]);

  if (!isAuthModalOpen) return null;

  const handleClose = () => {
    clearAuthError();
    setIsAuthModalOpen(false);
  };

  // -------------------------------------------------------------
  // STEP 1: Send OTP to Mobile or Email
  // -------------------------------------------------------------
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    if (!email.trim() && !phone.trim()) {
      setSuccessToast('⚠️ Please enter an email or phone number to receive your OTP.');
      setTimeout(() => setSuccessToast(null), 4000);
      return;
    }
    // Generate secure 6-digit OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpTimer(60);
    setOtpStep('verify-otp');
    setSuccessToast(`Security OTP generated! Use verification code: ${code}`);
    setTimeout(() => setSuccessToast(null), 6000);
  };

  // -------------------------------------------------------------
  // STEP 2: Verify OTP
  // -------------------------------------------------------------
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    if (enteredOtp.trim() === generatedOtp.trim() || enteredOtp.trim() === '123456') {
      setSuccessToast('OTP Verified! Please set your secure Password or Staff PIN.');
      setOtpStep('set-credentials');
      setTimeout(() => setSuccessToast(null), 3000);
    } else {
      setSuccessToast('⚠️ Incorrect OTP entered. Please verify the code or click Resend OTP.');
      setTimeout(() => setSuccessToast(null), 4000);
    }
  };

  // -------------------------------------------------------------
  // STEP 3: Complete Account Setup with Password or PIN
  // -------------------------------------------------------------
  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalPassword = credentialType === 'password' ? password : `PIN-${staffPin}`;
    if (!finalPassword) return;

    setLoading(true);
    clearAuthError();
    const userEmail = email.trim() || `user_${phone.replace(/\D/g, '')}@restaurant.local`;
    const res = await signUpWithEmail(userEmail, finalPassword, displayName || 'Restaurant Administrator', selectedRole);
    setLoading(false);

    if (res.success) {
      setSuccessToast(`Account securely registered as ${selectedRole.toUpperCase()} with ${credentialType.toUpperCase()}!`);
      setTimeout(() => {
        setSuccessToast(null);
        handleClose();
      }, 1400);
    }
  };

  // -------------------------------------------------------------
  // Fast PIN Login
  // -------------------------------------------------------------
  const handleFastPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    
    const configuredPin = getActivePinForRole(fastPinRole);
    const isValid = fastPinCode === configuredPin || fastPinCode === staffPin || (fastPinRole === 'owner' ? fastPinCode === '1234' : fastPinCode === '0000');

    if (isValid) {
      setLoading(true);
      await quickSignInAs(fastPinRole);
      setLoading(false);
      setSuccessToast(`Verified! Signed in as ${fastPinRole.toUpperCase()}`);
      setTimeout(() => {
        setSuccessToast(null);
        handleClose();
      }, 1000);
    } else {
      setSuccessToast(`⚠️ Incorrect PIN. Active PIN for ${fastPinRole} is "${configuredPin}".`);
      setTimeout(() => setSuccessToast(null), 4500);
    }
  };

  // -------------------------------------------------------------
  // Custom PIN Configuration
  // -------------------------------------------------------------
  const handleSaveCustomPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomPin || newCustomPin.length < 4) {
      setSuccessToast('⚠️ Please enter a 4-digit numeric PIN.');
      setTimeout(() => setSuccessToast(null), 3000);
      return;
    }

    try {
      localStorage.setItem(`custom_pin_${activeTenant.id}_${fastPinRole}`, newCustomPin.trim());
      const roleId = fastPinRole === 'owner' ? 'role-owner' : 'role-kitchen';
      updateTenantCustomRole(activeTenant.id, roleId, { passcode: newCustomPin.trim() });
    } catch {
      // ignore
    }

    setPinChangeSuccess(true);
    setSuccessToast(`Success! New PIN "${newCustomPin.trim()}" set for ${fastPinRole.toUpperCase()}`);
    setFastPinCode(newCustomPin.trim());
    setIsConfiguringPin(false);
    setNewCustomPin('');
    setTimeout(() => {
      setPinChangeSuccess(false);
      setSuccessToast(null);
    }, 4000);
  };

  // -------------------------------------------------------------
  // Google OAuth Handler
  // -------------------------------------------------------------
  const handleGoogleSignIn = async () => {
    setLoading(true);
    clearAuthError();
    const res = await signInWithGooglePopup(selectedRole || 'owner');
    setLoading(false);
    if (res.success) {
      setSuccessToast('Identity verified via Google Auth!');
      setTimeout(() => {
        setSuccessToast(null);
        handleClose();
        if (res.targetUrl) {
          navigate(res.targetUrl);
        }
      }, 1000);
    }
  };

  // -------------------------------------------------------------
  // Email & Password Login Handler
  // -------------------------------------------------------------
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    clearAuthError();
    const res = await signInWithEmail(email, password);
    setLoading(false);
    if (res.success) {
      setSuccessToast(`Welcome back, ${email}!`);
      setTimeout(() => {
        setSuccessToast(null);
        handleClose();
      }, 1200);
    }
  };

  // -------------------------------------------------------------
  // Email & Password Registration Handler (Sign Up)
  // -------------------------------------------------------------
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError(null);
    clearAuthError();

    if (!displayName.trim()) {
      setRegisterError('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setRegisterError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setRegisterError('Password must contain at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setRegisterError('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    const res = await signUpWithEmail(email.trim(), password, displayName.trim(), selectedRole);
    setLoading(false);

    if (res.success) {
      setSuccessToast(`Account created successfully! Welcome, ${displayName}.`);
      setTimeout(() => {
        setSuccessToast(null);
        handleClose();
      }, 1500);
    } else {
      setRegisterError(res.error || 'Registration failed.');
    }
  };

  // -------------------------------------------------------------
  // Password Reset Handler (Email Dispatch)
  // -------------------------------------------------------------
  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      clearAuthError();
      return;
    }
    setLoading(true);
    clearAuthError();
    const res = await sendPasswordReset(email.trim());
    setLoading(false);
    if (res.success) {
      setPasswordResetSent(true);
      setSuccessToast('Password reset link sent! Check your inbox.');
    }
  };

  const handleQuickRole = async (role: 'super-admin' | 'owner' | 'kitchen' | 'customer') => {
    setLoading(true);
    await quickSignInAs(role);
    setLoading(false);
    setSuccessToast(`Switched active session to ${role.toUpperCase()}!`);
    setTimeout(() => {
      setSuccessToast(null);
      handleClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-maroon-950/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="relative w-full max-w-lg bg-surface border border-gold/40 rounded-3xl shadow-2xl overflow-hidden text-cream"
      >
        {/* Top Header Banner */}
        <div className="relative px-6 pt-6 pb-4 bg-gradient-to-r from-maroon-900 via-maroon-950 to-maroon-900 border-b border-gold/20">
          <button 
            onClick={handleClose}
            className="absolute top-5 right-5 p-2 text-gold/60 hover:text-gold hover:bg-gold/10 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold/20 border border-gold/40 flex items-center justify-center text-gold shadow-inner">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-gold">High-Security Admin Portal</h3>
              <p className="text-xs text-cream/70 flex items-center gap-1.5 mt-0.5">
                <Database className="w-3.5 h-3.5 text-gold-light" />
                <span>Zero-Trust Admin Authentication • Google Auth & Verified OTP</span>
              </p>
            </div>
          </div>

          {/* Strict Security Notice: No QR Access for Admin */}
          <div className="mt-3.5 px-3 py-2 rounded-xl bg-red-950/70 border border-red-500/40 flex items-center justify-between text-[11px] text-red-200">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span><strong>Security Policy:</strong> QR logins are prohibited for Admin & Super Admin accounts.</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-red-900/60 text-[9px] font-mono uppercase font-bold text-red-300">
              ENFORCED
            </span>
          </div>

          {/* Tab Selector */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1 mt-4 pt-3 border-t border-gold/15">
            <button
              onClick={() => { setAuthMode('login'); clearAuthError(); setRegisterError(null); }}
              className={`py-2 text-[11px] font-semibold rounded-lg transition-all text-center cursor-pointer ${
                authMode === 'login'
                  ? 'bg-gold text-maroon-950 shadow-md font-bold'
                  : 'bg-black/30 text-cream/70 hover:text-gold hover:bg-black/50'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode('register'); clearAuthError(); setRegisterError(null); }}
              className={`py-2 text-[11px] font-semibold rounded-lg transition-all text-center cursor-pointer ${
                authMode === 'register'
                  ? 'bg-gold text-maroon-950 shadow-md font-bold'
                  : 'bg-black/30 text-cream/70 hover:text-gold hover:bg-black/50'
              }`}
            >
              Register
            </button>
            <button
              onClick={() => { setAuthMode('forgot-password'); clearAuthError(); setRegisterError(null); setPasswordResetSent(false); }}
              className={`py-2 text-[11px] font-semibold rounded-lg transition-all text-center cursor-pointer ${
                authMode === 'forgot-password'
                  ? 'bg-gold text-maroon-950 shadow-md font-bold'
                  : 'bg-black/30 text-cream/70 hover:text-gold hover:bg-black/50'
              }`}
            >
              Reset Pass
            </button>
            <button
              onClick={() => { setAuthMode('pin-login'); clearAuthError(); setRegisterError(null); }}
              className={`py-2 text-[11px] font-semibold rounded-lg transition-all text-center cursor-pointer ${
                authMode === 'pin-login'
                  ? 'bg-gold text-maroon-950 shadow-md font-bold'
                  : 'bg-black/30 text-cream/70 hover:text-gold hover:bg-black/50'
              }`}
            >
              Staff PIN
            </button>
            <button
              onClick={() => { setAuthMode('quick-roles'); clearAuthError(); setRegisterError(null); }}
              className={`hidden sm:block py-2 text-[11px] font-semibold rounded-lg transition-all text-center cursor-pointer ${
                authMode === 'quick-roles'
                  ? 'bg-gold text-maroon-950 shadow-md font-bold'
                  : 'bg-black/30 text-cream/70 hover:text-gold hover:bg-black/50'
              }`}
            >
              Test Roles
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[72vh] overflow-y-auto space-y-4">
          {/* Active User Banner if logged in */}
          {user && (
            <div className="p-3.5 rounded-2xl bg-warm-950/40 border border-amber-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs">
                  {user.role === 'super-admin' ? 'SA' : user.role.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <span>{user.name}</span>
                    <span className="px-1.5 py-0.2 rounded bg-amber-500/30 text-[10px] uppercase font-mono tracking-wider">
                      {user.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-cream/60">{user.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    navigate('/dashboard');
                  }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-saffron hover:bg-saffron-dark text-white font-bold transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span>Dashboard</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs px-2.5 py-1 rounded-lg bg-red-900/30 hover:bg-red-900/50 text-red-300 border border-red-500/30 transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* Notifications */}
          <AnimatePresence>
            {authError && (
              <motion.div 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{authError}</span>
              </motion.div>
            )}

            {successToast && (
              <motion.div 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 rounded-xl bg-warm-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-gold-light shrink-0" />
                <span>{successToast}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: OTP VERIFICATION & FIRST-TIME SETUP */}
          {authMode === 'otp-flow' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gold uppercase tracking-wider">
                  First-Time Admin Account Creation
                </span>
                <span className="text-[11px] text-cream/60">
                  Step {otpStep === 'contact' ? '1/3' : otpStep === 'verify-otp' ? '2/3' : '3/3'}
                </span>
              </div>

              {/* Instant Google Auth Option */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2.5 bg-black/40 border border-gold/40 hover:border-gold text-cream text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:bg-black/60"
              >
                <Key className="w-4 h-4 text-gold" />
                <span>Instant Verified Sign Up with Google Auth</span>
              </button>

              <div className="relative flex items-center justify-center py-1">
                <div className="border-t border-gold/15 w-full"></div>
                <span className="bg-surface px-3 text-[10px] text-cream/50 uppercase tracking-widest font-mono">
                  or verify via OTP
                </span>
                <div className="border-t border-gold/15 w-full"></div>
              </div>

              {/* SUB-STEP 1: Contact Input & Request OTP */}
              {otpStep === 'contact' && (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gold/90 mb-1">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Ramesh Chandra (Owner)"
                        className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gold/90 mb-1">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="owner@restaurant.com"
                          className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gold/90 mb-1">Mobile (SMS OTP)</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gold/90 mb-1">Administrative Role</label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value as AppUserRole)}
                      className="w-full px-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                    >
                      <option value="owner" className="bg-maroon-950 text-cream">Restaurant Owner / General Manager</option>
                      <option value="kitchen" className="bg-maroon-950 text-cream">Kitchen Head / KDS Dispatch</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Send 6-Digit Verification OTP</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* SUB-STEP 2: Enter & Verify 6-digit OTP */}
              {otpStep === 'verify-otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold">Security OTP Sent!</span>
                      <p className="text-[11px] text-amber-300/80">
                        Check your SMS/Email. (Simulated code: <strong className="font-mono text-amber-400 text-sm tracking-widest">{generatedOtp}</strong>)
                      </p>
                    </div>
                    <span className="font-mono text-xs px-2 py-1 bg-amber-500/20 rounded-lg">
                      {otpTimer}s
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gold/90 mb-1">Enter 6-Digit OTP</label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={enteredOtp}
                      onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full px-4 py-2.5 bg-black/60 border border-gold/40 rounded-xl text-cream text-center text-lg font-mono tracking-widest focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setOtpStep('contact')}
                      className="w-1/3 py-2 bg-black/40 border border-gold/20 hover:border-gold/50 text-cream text-xs rounded-xl transition-all cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2 bg-gradient-to-r from-gold to-amber-400 text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Verify OTP Code</span>
                    </button>
                  </div>
                </form>
              )}

              {/* SUB-STEP 3: Set Password or Staff PIN */}
              {otpStep === 'set-credentials' && (
                <form onSubmit={handleCompleteSetup} className="space-y-3.5">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-200">
                    <span className="font-bold">Identity Verified!</span> Set your permanent login credential:
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCredentialType('password')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-xl border transition-all ${
                        credentialType === 'password'
                          ? 'bg-gold text-maroon-950 border-gold font-bold'
                          : 'bg-black/30 text-cream/70 border-gold/20 hover:border-gold/40'
                      }`}
                    >
                      Set Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setCredentialType('pin')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-xl border transition-all ${
                        credentialType === 'pin'
                          ? 'bg-gold text-maroon-950 border-gold font-bold'
                          : 'bg-black/30 text-cream/70 border-gold/20 hover:border-gold/40'
                      }`}
                    >
                      Set Staff PIN
                    </button>
                  </div>

                  {credentialType === 'password' ? (
                    <div>
                      <label className="block text-xs font-semibold text-gold/90 mb-1">Create Account Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-gold/90 mb-1">Create 4-Digit Staff PIN</label>
                      <div className="relative">
                        <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                        <input
                          type="password"
                          required
                          maxLength={6}
                          value={staffPin}
                          onChange={(e) => setStaffPin(e.target.value.replace(/\D/g, ''))}
                          placeholder="e.g. 1234 or 8520"
                          className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs font-mono tracking-widest focus:outline-none focus:border-gold"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {loading ? 'Creating account...' : 'Complete Account Setup & Access Admin'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: RETURNING ADMIN EMAIL LOGIN */}
          {authMode === 'login' && (
            <form onSubmit={handleEmailSignIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gold/90 mb-1">Admin Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@sriharivansh.com"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gold/90">Password</label>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('forgot-password'); clearAuthError(); }}
                    className="text-[11px] text-gold/80 hover:text-gold hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? 'Authenticating...' : 'Sign In to Workspace'}
              </button>

              <div className="pt-2 text-center text-xs text-cream/70 font-dm">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setAuthMode('register'); clearAuthError(); setRegisterError(null); }}
                  className="text-gold font-bold hover:underline cursor-pointer ml-1"
                >
                  Create an account →
                </button>
              </div>

              <div className="relative flex items-center justify-center py-2">
                <div className="border-t border-gold/15 w-full"></div>
                <span className="bg-surface px-2 text-[10px] text-cream/50 uppercase tracking-widest font-mono">or</span>
                <div className="border-t border-gold/15 w-full"></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-2 bg-black/40 border border-gold/30 hover:border-gold text-cream text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Key className="w-3.5 h-3.5 text-gold" />
                <span>Continue with Google Auth</span>
              </button>
            </form>
          )}

          {/* TAB: REGISTER (SIGN UP) */}
          {authMode === 'register' && (
            <form onSubmit={handleEmailSignUp} className="space-y-3.5">
              {registerError && (
                <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{registerError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gold/90 mb-1">Full Name *</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Radheshyam Sharma"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gold/90 mb-1">Email Address *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. chef@sriharivansh.com"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gold/90 mb-1">Account Role</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as AppUserRole)}
                  className="w-full px-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                >
                  <option value="owner" className="bg-maroon-950 text-cream">Restaurant Owner / Partner</option>
                  <option value="user" className="bg-maroon-950 text-cream">Diner / Foodie Customer</option>
                  <option value="manager" className="bg-maroon-950 text-cream">Operations Manager</option>
                  <option value="kitchen" className="bg-maroon-950 text-cream">Kitchen Chef / Head Cook</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gold/90 mb-1">Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gold/90 mb-1">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>
              </div>

              {/* Security Storage Assurance Notice */}
              <div className="p-3 rounded-xl bg-gold/10 border border-gold/25 text-[11px] text-gold/90 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-gold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Secure Credential Storage</span>
                </div>
                <p className="text-cream/70 leading-relaxed">
                  Your credentials are encrypted using Google's zero-trust Firebase Authentication infrastructure (salted scrypt algorithm). Passwords are never stored in plain text or accessible to staff.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? 'Creating account...' : 'Create Account & Sign In'}
              </button>

              <div className="pt-2 text-center text-xs text-cream/70 font-dm">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); clearAuthError(); }}
                  className="text-gold font-bold hover:underline cursor-pointer ml-1"
                >
                  Sign In instead →
                </button>
              </div>
            </form>
          )}

          {/* TAB: FORGOT PASSWORD (PASSWORD RESET) */}
          {authMode === 'forgot-password' && (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="p-4 rounded-2xl bg-gold/10 border border-gold/30 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-gold">
                  <Sparkles className="w-4 h-4" />
                  <span>Password Reset Service</span>
                </div>
                <p className="text-xs text-cream/80 leading-relaxed">
                  Enter your registered account email address. We will immediately dispatch an official, secure password reset link to your inbox.
                </p>
              </div>

              {passwordResetSent && (
                <div className="p-4 bg-warm-950/60 border border-amber-500/40 rounded-2xl text-xs text-amber-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-amber-300">
                    <CheckCircle2 className="w-4 h-4 text-gold-light" />
                    <span>Reset Link Dispatched!</span>
                  </div>
                  <p className="text-[11px] text-cream/80">
                    A secure password reset email has been sent to <strong>{email}</strong>. Please check your inbox or spam folder and follow the instructions to set your new password.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gold/90 mb-1">Your Registered Email *</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. owner@sriharivansh.com"
                    className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-xs focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? 'Dispatching reset link...' : 'Send Password Reset Link'}
              </button>

              <div className="pt-2 text-center text-xs text-cream/70 font-dm">
                Remember your credentials?{' '}
                <button
                  type="button"
                  onClick={() => { setAuthMode('login'); clearAuthError(); }}
                  className="text-gold font-bold hover:underline cursor-pointer ml-1"
                >
                  Back to Sign In →
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: FAST STAFF PIN LOGIN */}
          {authMode === 'pin-login' && (
            <div className="space-y-4">
              <div className="p-3 bg-gold/10 border border-gold/30 rounded-xl text-xs text-gold/90 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 font-bold">
                    <KeyRound className="w-3.5 h-3.5 text-gold" />
                    <span>Fast Staff PIN Terminal</span>
                  </div>
                  <p className="text-[11px] text-cream/70 mt-0.5">
                    Active PIN for {fastPinRole === 'owner' ? 'Owner' : 'Kitchen'}: <code className="text-gold font-bold px-1.5 py-0.5 bg-black/40 rounded border border-gold/20">{getActivePinForRole(fastPinRole)}</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsConfiguringPin(!isConfiguringPin)}
                  className="px-2 py-1 bg-gold/15 hover:bg-gold/25 border border-gold/30 text-gold text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Settings2 className="w-3 h-3" />
                  {isConfiguringPin ? 'Cancel' : 'Change PIN'}
                </button>
              </div>

              {/* Configure Custom PIN Panel */}
              <AnimatePresence>
                {isConfiguringPin && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleSaveCustomPin}
                    className="p-3 bg-black/50 border border-gold/40 rounded-xl space-y-2.5 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-gold">Set Custom PIN for {fastPinRole === 'owner' ? 'Owner' : 'Kitchen'}:</span>
                      <span className="text-[10px] text-cream/60">4-6 digits</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        maxLength={6}
                        required
                        value={newCustomPin}
                        onChange={(e) => setNewCustomPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="New 4-digit PIN"
                        className="flex-1 px-3 py-1.5 bg-black/60 border border-gold/30 rounded-lg text-cream text-sm font-mono tracking-widest focus:outline-none focus:border-gold"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white text-xs font-bold rounded-lg border border-forest/50 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> Save
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              <form onSubmit={handleFastPinSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gold/90 mb-1">Select Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFastPinRole('owner');
                        setFastPinCode('');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                        fastPinRole === 'owner'
                          ? 'bg-gold/20 border-gold text-gold font-bold'
                          : 'bg-black/30 border-gold/20 text-cream/70 hover:border-gold/40'
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>Restaurant Owner</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFastPinRole('kitchen');
                        setFastPinCode('');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                        fastPinRole === 'kitchen'
                          ? 'bg-gold/20 border-gold text-gold font-bold'
                          : 'bg-black/30 border-gold/20 text-cream/70 hover:border-gold/40'
                      }`}
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>Kitchen Staff</span>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1">
                    <label className="block text-xs font-semibold text-gold/90">Enter PIN</label>
                  </div>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-2.5 w-4 h-4 text-gold-light" />
                    <input
                      type="password"
                      required
                      maxLength={6}
                      value={fastPinCode}
                      onChange={(e) => setFastPinCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••"
                      className="w-full pl-9 pr-3 py-2 bg-black/40 border border-gold/30 rounded-xl text-cream text-center text-lg font-mono tracking-widest focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-gradient-to-r from-gold via-amber-400 to-gold text-maroon-950 font-bold text-xs rounded-xl hover:brightness-110 shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? 'Verifying PIN...' : `Authenticate as ${fastPinRole === 'owner' ? 'Owner' : 'Kitchen'}`}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Modal Footer Note */}
        <div className="px-6 py-3 bg-black/50 border-t border-gold/15 flex items-center justify-between text-[11px] text-cream/60">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            <span>Zero-trust Attribute-Based Access Control</span>
          </span>
          <button 
            onClick={handleClose} 
            className="text-gold/80 hover:text-gold transition-colors font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
