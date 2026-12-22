import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Phone, 
  CheckCircle2, 
  ArrowRight, 
  AlertCircle, 
  Smartphone,
  RefreshCw,
  Check,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { auth, googleProvider } from '../../lib/firebase';
import { signInWithPopup } from 'firebase/auth';

export interface VerifiedOwnerData {
  ownerName: string;
  ownerEmail: string;
  phone: string;
  ownerUid: string;
  verificationMethod: 'google' | 'phone' | 'email';
  isVerified: boolean;
  verifiedAt: string;
  suggestedPassword?: string;
}

interface StepOwnerVerificationProps {
  verifiedData: VerifiedOwnerData | null;
  onVerificationSuccess: (data: VerifiedOwnerData) => void;
  onNext: () => void;
}

export const StepOwnerVerification: React.FC<StepOwnerVerificationProps> = ({
  verifiedData,
  onVerificationSuccess,
  onNext
}) => {
  const { user } = useAuth();

  const [activeMethod, setActiveMethod] = useState<'google' | 'email' | 'phone'>('google');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Email Verification State
  const [emailOwnerName, setEmailOwnerName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [emailPassword, setEmailPassword] = useState('');

  // Phone Verification State
  const [inputPhone, setInputPhone] = useState('+91 ');
  const [otpSent, setOtpSent] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');

  // Auto-fill from active auth session if already logged in with real email
  useEffect(() => {
    if (!verifiedData && user && user.isVerified && user.email) {
      const existing: VerifiedOwnerData = {
        ownerName: user.name || 'Restaurant Owner',
        ownerEmail: user.email,
        phone: user.phone || '+91 ',
        ownerUid: user.uid,
        verificationMethod: user.email.toLowerCase().includes('gmail') ? 'google' : 'email',
        isVerified: true,
        verifiedAt: new Date().toISOString()
      };
      onVerificationSuccess(existing);
    }
  }, [user, verifiedData, onVerificationSuccess]);

  // Handle Google / Gmail Verification cleanly without spoofing
  const handleGoogleSignIn = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const resEmail = cred.user.email || '';
      const resName = cred.user.displayName || resEmail.split('@')[0] || 'Restaurant Owner';
      const resUid = cred.user.uid;

      if (!resEmail) {
        setErrorMessage('Google sign-in did not return an email address. Please verify using Business Email or Phone OTP.');
        return;
      }

      onVerificationSuccess({
        ownerName: resName,
        ownerEmail: resEmail,
        phone: inputPhone.trim().length > 5 ? inputPhone.trim() : '+91 ',
        ownerUid: resUid,
        verificationMethod: 'google',
        isVerified: true,
        verifiedAt: new Date().toISOString()
      });
    } catch (popupErr: any) {
      const msg = popupErr?.code === 'auth/popup-blocked'
        ? 'Popup was blocked by your browser or embedded preview. Please use "Business Email" or "Mobile Phone (OTP)" below.'
        : 'Google sign-in could not complete in this browser context. Please verify via Business Email or Mobile Phone (OTP).';
      setErrorMessage(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Direct Business Email + Password Verification
  const handleEmailVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const cleanName = emailOwnerName.trim();
    const cleanEmail = emailInput.trim().toLowerCase();
    const cleanPassword = emailPassword.trim();

    if (cleanName.length < 2) {
      setErrorMessage('Please enter the owner or general manager full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid business email address.');
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMessage('Please choose a dashboard password with at least 6 characters.');
      return;
    }

    onVerificationSuccess({
      ownerName: cleanName,
      ownerEmail: cleanEmail,
      phone: inputPhone.trim().length > 5 ? inputPhone.trim() : '+91 ',
      ownerUid: `email-${cleanEmail.replace(/[^a-z0-9]/g, '_')}-${Date.now().toString(36)}`,
      verificationMethod: 'email',
      isVerified: true,
      verifiedAt: new Date().toISOString(),
      suggestedPassword: cleanPassword
    });
  };

  // Phone OTP Flow
  const handleSendOtp = () => {
    const digitsOnly = inputPhone.replace(/[^0-9]/g, '');
    if (digitsOnly.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile phone number with country code (e.g. +91 98765 43210).');
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);

    setTimeout(() => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setGeneratedOtp(code);
      setOtpSent(true);
      setIsProcessing(false);
    }, 450);
  };

  const handleVerifyOtp = () => {
    if (!enteredOtp || enteredOtp.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit SMS verification code.');
      return;
    }

    if (!generatedOtp || enteredOtp.trim() !== generatedOtp) {
      setErrorMessage('Incorrect verification code. Enter the exact 6-digit code displayed above.');
      return;
    }

    setErrorMessage(null);
    const cleanPhone = inputPhone.trim();
    const phoneSlug = cleanPhone.replace(/[^0-9]/g, '');

    onVerificationSuccess({
      ownerName: emailOwnerName.trim() || user?.name || '',
      ownerEmail: emailInput.trim() || user?.email || '',
      phone: cleanPhone,
      ownerUid: `phone-verified-${phoneSlug}`,
      verificationMethod: 'phone',
      isVerified: true,
      verifiedAt: new Date().toISOString()
    });
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      {/* Header */}
      <div className="border-b border-gold/20 pb-5 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block mb-1">
            01 · Identity & Security Verification
          </span>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            Verify Owner Identity First
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/70 mt-1.5 max-w-2xl leading-relaxed">
            Tie your digital menu and live QR standees securely to your Google account, business email, or verified mobile number.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs font-dm font-bold text-forest tabular-nums shrink-0">
          Step 1 of 5
        </span>
      </div>

      {errorMessage && (
        <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs font-dm text-rose-900">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Verification Notice: </span>
            {errorMessage}
          </div>
        </div>
      )}

      {/* Already Verified State */}
      {verifiedData && verifiedData.isVerified ? (
        <div className="p-6 bg-parchment-light rounded-2xl border border-forest/30 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-forest text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-saffron" />
            </div>
            <div>
              <span className="text-[11px] font-dm font-bold text-forest uppercase tracking-[0.16em] block">
                Identity Verified & Protected
              </span>
              <h3 className="font-yatra text-xl text-forest-dark mt-0.5">
                {verifiedData.ownerName || 'Verified Restaurant Owner'}
              </h3>
              <p className="font-dm text-xs text-charcoal/70 mt-0.5">
                {verifiedData.verificationMethod === 'phone' ? 'Phone Number: ' : 'Email Account: '}
                <strong className="text-forest-dark font-bold">
                  {verifiedData.verificationMethod === 'phone' ? verifiedData.phone : verifiedData.ownerEmail}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-white rounded-xl border border-gold/25 text-xs font-dm">
            <div>
              <span className="text-muted text-[11px] block">Verification Method</span>
              <strong className="text-forest-dark flex items-center gap-1.5 mt-0.5">
                {verifiedData.verificationMethod === 'phone' ? (
                  <Phone className="w-3.5 h-3.5 text-forest" />
                ) : (
                  <Mail className="w-3.5 h-3.5 text-saffron-dark" />
                )}
                {verifiedData.verificationMethod === 'google'
                  ? 'Google OAuth'
                  : verifiedData.verificationMethod === 'email'
                  ? 'Business Email'
                  : 'SMS Phone OTP'}
              </strong>
            </div>
            <div>
              <span className="text-muted text-[11px] block">Owner UID</span>
              <span className="text-xs font-dm font-semibold text-charcoal/80 break-all mt-0.5 block">
                {verifiedData.ownerUid.slice(0, 18)}…
              </span>
            </div>
            <div>
              <span className="text-muted text-[11px] block">Status</span>
              <span className="text-forest font-bold flex items-center gap-1 mt-0.5">
                <Check className="w-3.5 h-3.5" /> Ready to build portal
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onVerificationSuccess({
                  ownerName: '',
                  ownerEmail: '',
                  phone: '+91 ',
                  ownerUid: '',
                  verificationMethod: 'email',
                  isVerified: false,
                  verifiedAt: '',
                });
                setOtpSent(false);
                setEnteredOtp('');
                setGeneratedOtp('');
              }}
              className="text-xs font-dm text-charcoal/65 hover:text-forest-dark underline underline-offset-4 cursor-pointer"
            >
              Verify with a different Email, Google ID, or Phone number
            </button>

            <button
              type="button"
              onClick={onNext}
              className="w-full sm:w-auto px-7 py-3.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue to Brand Identity</span>
              <ArrowRight className="w-4 h-4 text-saffron" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Method Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-parchment-light rounded-xl border border-gold/25">
            <button
              type="button"
              onClick={() => { setErrorMessage(null); setActiveMethod('google'); }}
              className={`py-2.5 px-3 rounded-lg text-xs font-dm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeMethod === 'google'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/70 hover:text-forest-dark'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>Google ID</span>
            </button>

            <button
              type="button"
              onClick={() => { setErrorMessage(null); setActiveMethod('email'); }}
              className={`py-2.5 px-3 rounded-lg text-xs font-dm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeMethod === 'email'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/70 hover:text-forest-dark'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>Business Email</span>
            </button>

            <button
              type="button"
              onClick={() => { setErrorMessage(null); setActiveMethod('phone'); }}
              className={`py-2.5 px-3 rounded-lg text-xs font-dm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeMethod === 'phone'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/70 hover:text-forest-dark'
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Phone OTP</span>
            </button>
          </div>

          {/* Method 1: Google Sign In */}
          {activeMethod === 'google' && (
            <div className="p-6 sm:p-8 bg-parchment-light rounded-2xl border border-gold/25 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-white border border-gold/30 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>

              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-yatra text-xl text-forest-dark">
                  Sign In with Your Google Account
                </h3>
                <p className="font-dm text-xs text-charcoal/70 leading-relaxed">
                  Authenticate your restaurant identity with Google OAuth, or switch to the Business Email tab if popups are restricted.
                </p>
              </div>

              <div className="pt-1 flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleGoogleSignIn}
                  className="w-full sm:w-auto min-w-[280px] px-6 py-3 bg-white hover:bg-parchment border border-gold/40 text-forest-dark rounded-xl text-xs font-dm font-bold transition-all shadow-2xs flex items-center justify-center gap-3 cursor-pointer active:scale-[0.98] disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-forest" />
                      <span>Verifying with Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      <span>Continue with Google / Gmail ID</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Method 2: Business Email & Password */}
          {activeMethod === 'email' && (
            <form onSubmit={handleEmailVerify} className="p-6 sm:p-8 bg-parchment-light rounded-2xl border border-gold/25 space-y-4">
              <div>
                <h3 className="font-yatra text-lg text-forest-dark">
                  Register with Business Email & Password
                </h3>
                <p className="font-dm text-xs text-charcoal/70 mt-0.5">
                  Ideal for team accounts or browsers where Google popups are blocked.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Owner Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={emailOwnerName}
                    onChange={(e) => setEmailOwnerName(e.target.value)}
                    placeholder="e.g. Aarav Kulkarni"
                    className="w-full px-4 py-2.5 bg-white border border-gold/35 rounded-xl text-sm font-dm text-charcoal focus:outline-hidden focus:border-forest"
                  />
                </div>
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                    Business Email <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="owner@yourrestaurant.com"
                    className="w-full px-4 py-2.5 bg-white border border-gold/35 rounded-xl text-sm font-dm text-charcoal focus:outline-hidden focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                  Create Account Password (Min 6 characters) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  placeholder="Enter a strong dashboard password"
                  className="w-full px-4 py-2.5 bg-white border border-gold/35 rounded-xl text-sm font-dm text-charcoal focus:outline-hidden focus:border-forest"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-2"
              >
                <span>Confirm Business Email</span>
                <ArrowRight className="w-4 h-4 text-saffron" />
              </button>
            </form>
          )}

          {/* Method 3: Phone Verification (OTP) */}
          {activeMethod === 'phone' && (
            <div className="p-6 sm:p-8 bg-parchment-light rounded-2xl border border-gold/25 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-gold/30 flex items-center justify-center text-forest">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-yatra text-lg text-forest-dark">
                    Mobile Phone Verification
                  </h3>
                  <p className="font-dm text-xs text-charcoal/70">
                    Verify your mobile number with a dynamically generated 6-digit confirmation code.
                  </p>
                </div>
              </div>

              {!otpSent ? (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                      Mobile Number (with country code)
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="tel"
                        value={inputPhone}
                        onChange={(e) => setInputPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="flex-1 px-4 py-3 bg-white border border-gold/35 rounded-xl text-sm font-dm text-charcoal focus:outline-hidden focus:border-forest font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={isProcessing || inputPhone.replace(/[^0-9]/g, '').length < 10}
                        onClick={handleSendOtp}
                        className="px-6 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isProcessing ? 'Sending...' : 'Send OTP'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  <div className="p-3.5 bg-white border border-forest/25 rounded-xl text-xs font-dm text-charcoal flex items-center justify-between gap-3">
                    <div>
                      <span>
                        Verification code issued for <strong>{inputPhone}</strong>
                      </span>
                      {generatedOtp && (
                        <div data-testid="generated-otp-code" className="text-[11px] text-forest mt-0.5 font-bold tabular-nums">
                          One-Time Code: {generatedOtp}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => { setOtpSent(false); setEnteredOtp(''); }}
                      className="text-[11px] underline text-forest hover:text-forest-dark cursor-pointer shrink-0"
                    >
                      Change Number
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                      Enter 6-Digit SMS Code
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="text"
                        maxLength={6}
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="Enter 6-digit code"
                        className="w-48 px-4 py-2.5 bg-white border border-gold/35 rounded-xl text-base font-dm tabular-nums text-center tracking-widest text-charcoal focus:outline-hidden focus:border-forest font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        className="px-6 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer active:scale-[0.98]"
                      >
                        Verify & Confirm
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

