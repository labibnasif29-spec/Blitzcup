import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PasswordRecoveryModal() {
  const navigate = useNavigate();
  const {
    user,
    passwordRecoveryPending,
    completePasswordRecovery,
    dismissPasswordRecovery,
  } = useApp();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (passwordRecoveryPending) {
      setNewPassword('');
      setConfirmPassword('');
      setShowNew(false);
      setShowConfirm(false);
      setError(null);
      setSuccess(false);
    }
  }, [passwordRecoveryPending]);

  if (!passwordRecoveryPending) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Confirm password does not match your new password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completePasswordRecovery(newPassword);
      if (!res.ok) {
        setError(res.error ?? 'Could not update password. Please try again.');
        return;
      }

      setSuccess(true);
      // Clean any leftover query params from the recovery redirect URL
      if (typeof window !== 'undefined' && window.location.search) {
        window.history.replaceState(
          null,
          '',
          `${window.location.origin}${window.location.pathname}${window.location.hash}`
        );
      }
      navigate(user ? '/' : '/auth', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-recovery-title"
    >
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="password-recovery-title"
                className="text-base font-extrabold text-slate-900 leading-tight"
              >
                Set New Password
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Choose a strong password for your BlitzCup account.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              dismissPasswordRecovery();
              navigate(user ? '/' : '/auth', { replace: true });
            }}
            aria-label="Close password recovery"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug font-medium break-words">{error}</span>
          </div>
        )}

        {success ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Password updated successfully!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="recovery-new-password"
                className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
              >
                NEW PASSWORD
              </label>
              <div className="relative">
                <input
                  id="recovery-new-password"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                  className="w-full h-12 pl-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="recovery-confirm-password"
                className="block text-[11px] font-bold tracking-wider text-slate-600 mb-1.5"
              >
                CONFIRM NEW PASSWORD
              </label>
              <div className="relative">
                <input
                  id="recovery-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  className="w-full h-12 pl-4 pr-11 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm ? 'Hide confirm password' : 'Show confirm password'
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showConfirm ? (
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
              className="w-full h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:cursor-not-allowed mt-1"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
