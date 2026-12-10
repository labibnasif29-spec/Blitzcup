import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Check,
  CheckCircle2,
  Mail,
  X,
} from 'lucide-react';
import { AppLogo, BrandWordmark } from '../components/AppLogo';
import { RulesPolicyModal } from '../components/RulesPolicyModal';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import { isValidBDPhone, sanitizeDigits } from '../utils/format';

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRef = (searchParams.get('ref') ?? '').toUpperCase();
  const { login, register, requestPasswordReset, settings } = useApp();
  const referEnabled = Boolean(settings.payment.referAndEarnEnabled);

  const [mode, setMode] = useState<'login' | 'register'>(
    referEnabled && initialRef ? 'register' : 'login'
  );

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Forgot Password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);

  // Register fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [efootballIgn, setEfootballIgn] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referCode, setReferCode] = useState(initialRef);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rulesModal, setRulesModal] = useState<{
    open: boolean;
    tab: 'rules' | 'policy';
  }>({ open: false, tab: 'rules' });

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    const trimmedEmail = loginIdentifier.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await login({
        identifier: trimmedEmail,
        password: loginPassword,
      });
      if (!res.ok) {
        setError(res.error ?? 'Login failed.');
        return;
      }
      navigate('/', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const openForgotModal = () => {
    setForgotEmail(loginIdentifier.trim());
    setForgotError(null);
    setForgotSent(false);
    setForgotOpen(true);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotSubmitting) return;
    setForgotError(null);

    const trimmedEmail = forgotEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setForgotError('Please enter a valid registered email address.');
      return;
    }

    setForgotSubmitting(true);
    try {
      const res = await requestPasswordReset(trimmedEmail);
      if (!res.ok) {
        setForgotError(
          res.error ?? 'Could not send reset link. Please try again later.'
        );
        return;
      }
      setForgotSent(true);
    } finally {
      setForgotSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidBDPhone(phone)) {
      setError('Enter a valid 11-digit BD number starting with 013–019 (e.g., 01712345678).');
      return;
    }
    if (!efootballIgn.trim()) {
      setError('Please enter your In-Game Username (eFootball).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Confirm password does not match your password.');
      return;
    }
    if (!agreedTerms) {
      setError('You must agree to all Rules, Regulations and Policy to register.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        full_name: fullName,
        email,
        phone,
        efootball_ign: efootballIgn,
        password,
        refer_code: referEnabled ? referCode : undefined,
      });
      if (!res.ok) {
        setError(res.error ?? 'Registration failed.');
        return;
      }
      navigate('/', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const phoneValid = phone.length === 0 || isValidBDPhone(phone);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between px-4 py-6">
      <div className="w-full">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center pt-2 pb-6">
          <AppLogo size="lg" />
          <h1 className="mt-3">
            <BrandWordmark size="lg" />
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Competitive eFootball 1v1 Tournaments & Cups
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug font-medium">{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold tracking-wider text-slate-600">
                    PASSWORD
                  </label>
                  <button
                    type="button"
                    onClick={openForgotModal}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full h-12 pl-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              {/* 1. FULL NAME */}
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  FULL NAME
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* 2. EMAIL ADDRESS */}
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  EMAIL ADDRESS
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* 3. PHONE NUMBER with fixed +88 prefix */}
              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  PHONE NUMBER
                </label>
                <div
                  className={`flex items-center h-12 rounded-xl bg-slate-50 border transition-all overflow-hidden focus-within:bg-white focus-within:ring-2 ${
                    !phoneValid
                      ? 'border-rose-400 focus-within:ring-rose-500/20 focus-within:border-rose-500'
                      : 'border-slate-200 focus-within:ring-indigo-500/20 focus-within:border-indigo-500'
                  }`}
                >
                  <span className="h-full px-3.5 flex items-center justify-center bg-slate-100 border-r border-slate-200 text-sm font-bold text-slate-700 select-none shrink-0">
                    +88
                  </span>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(sanitizeDigits(e.target.value, 11))}
                    placeholder="01XXXXXXXXX"
                    maxLength={11}
                    autoComplete="tel-national"
                    className="w-full h-full px-3.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                  />
                </div>
                {!phoneValid && (
                  <p className="mt-1 text-[11px] text-rose-600 font-medium">
                    Must match valid BD mobile number (013–019, 11 digits)
                  </p>
                )}
              </div>

              {/* 4. IN-GAME USERNAME (EFOOTBALL) — REQUIRED */}
              <div>
                <label
                  htmlFor="reg-ign"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  IN-GAME USERNAME (EFOOTBALL) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-ign"
                  type="text"
                  required
                  value={efootballIgn}
                  onChange={(e) => setEfootballIgn(e.target.value)}
                  placeholder="e.g. ARIFUL_FC"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* 5. PASSWORD */}
              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                    className="w-full h-12 pl-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* 5. CONFIRM PASSWORD */}
              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                >
                  CONFIRM PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className="w-full h-12 pl-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* 6. REFER CODE (OPTIONAL — shown only when Refer & Earn is ON) */}
              {referEnabled && (
                <div>
                  <label
                    htmlFor="reg-refer"
                    className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                  >
                    REFER CODE (OPTIONAL)
                  </label>
                  <input
                    id="reg-refer"
                    type="text"
                    value={referCode}
                    onChange={(e) => setReferCode(e.target.value.toUpperCase())}
                    placeholder="Enter refer code if any"
                    className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              )}

              {/* 7. Mandatory Terms Checkbox */}
              <div className="pt-1">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={agreedTerms}
                    onClick={() => setAgreedTerms((prev) => !prev)}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      agreedTerms
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white border-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {agreedTerms && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    I agree to all{' '}
                    <button
                      type="button"
                      onClick={() => setRulesModal({ open: true, tab: 'rules' })}
                      className="text-indigo-600 font-semibold underline underline-offset-2 hover:text-indigo-800 cursor-pointer"
                    >
                      Rules, Regulations
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setRulesModal({ open: true, tab: 'policy' })}
                      className="text-indigo-600 font-semibold underline underline-offset-2 hover:text-indigo-800 cursor-pointer"
                    >
                      Policy
                    </button>
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:cursor-not-allowed mt-2"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center pt-5">
        {APP_CONFIG.appName} {APP_CONFIG.version}
      </p>

      <RulesPolicyModal
        open={rulesModal.open}
        initialTab={rulesModal.tab}
        onClose={() => setRulesModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="forgot-password-title"
                    className="text-base font-extrabold text-slate-900 leading-tight"
                  >
                    Forgot Password
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    We&apos;ll send a secure reset link to your email.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={forgotSubmitting}
                onClick={() => setForgotOpen(false)}
                aria-label="Close forgot password modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {forgotError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-snug font-medium break-words">
                  {forgotError}
                </span>
              </div>
            )}

            {forgotSent ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1.5">
                  <div className="flex items-center gap-2 font-extrabold text-xs text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Reset Link Requested</span>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-800/90">
                    If an account is registered with that email, we&apos;ve sent a
                    password reset link. Please check your inbox and spam folder.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm shadow-indigo-600/20 cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-email-input"
                    className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
                  >
                    REGISTERED EMAIL ADDRESS
                  </label>
                  <input
                    id="forgot-email-input"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    disabled={forgotSubmitting}
                    placeholder="Enter your registered email"
                    autoComplete="email"
                    className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:opacity-60"
                  />
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    disabled={forgotSubmitting}
                    onClick={() => setForgotOpen(false)}
                    className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="flex-[1.5] h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {forgotSubmitting ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
