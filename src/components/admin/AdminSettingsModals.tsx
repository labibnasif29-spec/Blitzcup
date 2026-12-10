import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  ClipboardList,
  CreditCard,
  Edit3,
  Gift,
  Image as ImageIcon,
  Link2,
  Megaphone,
  MessageCircle,
  Palette,
  Plus,
  RefreshCw,
  ScrollText,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useApp } from '../../context/AppContext';
import type {
  AdminAuditLogEntry,
  BannerTargetType,
  HomeBannerItem,
  PaymentMethod,
  TournamentCategory,
} from '../../types';
import { formatDhakaDateTime } from '../../utils/format';
import {
  formatTelegramInboxUrl,
  formatWhatsAppUrl,
  sanitizeExternalUrl,
} from '../../utils/supportLinks';

/* ==================== 1. DAILY NOTICE POPUP EDITOR MODAL ==================== */

export function DailyNoticeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, adminSaveNoticeSettings } = useApp();

  const [active, setActive] = useState(settings.notice.active);
  const [title, setTitle] = useState(settings.notice.title);
  const [ctaLabel, setCtaLabel] = useState(settings.notice.ctaLabel);
  const [bullets, setBullets] = useState<string[]>(settings.notice.bullets);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActive(settings.notice.active);
    setTitle(settings.notice.title);
    setCtaLabel(settings.notice.ctaLabel);
    setBullets(
      settings.notice.bullets.length > 0 ? [...settings.notice.bullets] : ['']
    );
    setError(null);
    setSaving(false);
  }, [open, settings.notice]);

  if (!open) return null;

  const updateBullet = (idx: number, val: string) => {
    setBullets((prev) => prev.map((line, i) => (i === idx ? val : line)));
  };

  const removeBullet = (idx: number) => {
    setBullets((prev) => prev.filter((_, i) => i !== idx));
  };

  const addBullet = () => {
    setBullets((prev) => [...prev, '✅ ']);
  };

  const handleSave = async (showToAllNow: boolean) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminSaveNoticeSettings(
        {
          active,
          version: settings.notice.version,
          title: title.trim() || 'নোটিশ',
          bullets: bullets.map((b) => b.trim()).filter(Boolean),
          ctaLabel: ctaLabel.trim() || 'Okay',
        },
        showToAllNow
      );
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? 'Could not save Daily Notice settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-notice-editor-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="daily-notice-editor-title"
                className="font-bangla text-sm font-extrabold text-slate-900"
              >
                📢 ডেইলি নোটিশ পপআপ
              </h2>
              <p className="text-[11px] text-slate-500">
                Daily Notice Popup shown on User Home
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice editor"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Active ON/OFF Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Popup Active Status
              </p>
              <p className="font-bangla text-[11px] text-slate-500">
                চালু থাকলে ইউজার হোম পেজে নোটিশ পপআপ দেখবে
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActive((v) => !v)}
              className={`h-8 px-3.5 rounded-full text-xs font-extrabold transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {active ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Notice Title & Button Label */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                Notice Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="নোটিশ"
                className="font-bangla w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                Button Text
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Okay"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Individual Emoji Bullet Lines */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                Notice Bullet Lines ({bullets.length})
              </span>
              <button
                type="button"
                onClick={addBullet}
                className="h-8 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Line</span>
              </button>
            </div>

            <div className="space-y-2">
              {bullets.map((line, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={line}
                    onChange={(e) => updateBullet(idx, e.target.value)}
                    placeholder="✅ বাংলা নোটিশ লাইন লিখুন..."
                    className="font-bangla flex-1 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:border-indigo-500 resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeBullet(idx)}
                    aria-label="Delete bullet line"
                    className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 cursor-pointer mt-0.5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 active:scale-[0.99] transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save & Show to All Users Now'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
            >
              Save Quietly (Without Re-Popup)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. BROADCAST NOTIFICATION MODAL ==================== */

export function BroadcastModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { allUsers, adminSendBroadcast } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setMessage('');
    setError(null);
    setSending(false);
  }, [open]);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError(null);
    if (title.trim().length < 2) {
      setError('Please enter a notification title.');
      return;
    }
    if (message.trim().length < 4) {
      setError('Please write a message to send.');
      return;
    }
    setSending(true);
    try {
      const res = await adminSendBroadcast(title.trim(), message.trim());
      if (!res.ok) {
        setError(res.error ?? 'Could not send broadcast.');
        return;
      }
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="broadcast-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="broadcast-modal-title"
                className="font-bangla text-sm font-extrabold text-slate-900"
              >
                📣 সবার কাছে মেসেজ
              </h2>
              <p className="text-[11px] text-slate-500">
                Pushes to all {allUsers.length} players&apos; Notification Inbox
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close broadcast modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSend} className="p-5 space-y-4">
          {error && (
            <p className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {error}
            </p>
          )}

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              Announcement Title
            </label>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. আজ রাত ৯টায় স্পেশাল ফ্রি ম্যাচ!"
              className="font-bangla w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              Message Body
            </label>
            <textarea
              rows={4}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="সকল প্লেয়ারদের জন্য বিস্তারিত মেসেজ লিখুন..."
              className="font-bangla w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 leading-relaxed focus:bg-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="flex-[1.5] h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : 'Send to All Users'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== 3. PAYMENT NUMBERS & LIMITS MODAL ==================== */

export function PaymentSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, adminSavePaymentSettings } = useApp();

  const [methods, setMethods] = useState(settings.payment.methods);
  const [minDeposit, setMinDeposit] = useState(String(settings.payment.minDeposit));
  const [maxDeposit, setMaxDeposit] = useState(String(settings.payment.maxDeposit));
  const [minWithdraw, setMinWithdraw] = useState(
    String(settings.payment.minWithdraw)
  );
  const [maxWithdraw, setMaxWithdraw] = useState(
    String(settings.payment.maxWithdraw)
  );
  const [referAndEarnEnabled, setReferAndEarnEnabled] = useState(
    Boolean(settings.payment.referAndEarnEnabled)
  );
  const [referralBonusAmount, setReferralBonusAmount] = useState(
    String(settings.payment.referralBonusAmount ?? settings.payment.referBonus)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMethods({
      bkash: { ...settings.payment.methods.bkash },
      nagad: { ...settings.payment.methods.nagad },
      rocket: { ...settings.payment.methods.rocket },
    });
    setMinDeposit(String(settings.payment.minDeposit));
    setMaxDeposit(String(settings.payment.maxDeposit));
    setMinWithdraw(String(settings.payment.minWithdraw));
    setMaxWithdraw(String(settings.payment.maxWithdraw));
    setReferAndEarnEnabled(Boolean(settings.payment.referAndEarnEnabled));
    setReferralBonusAmount(
      String(settings.payment.referralBonusAmount ?? settings.payment.referBonus)
    );
    setError(null);
    setSaving(false);
  }, [open, settings.payment]);

  if (!open) return null;

  const updateMethod = (
    id: PaymentMethod,
    field: 'adminNumber' | 'accountType',
    val: string
  ) => {
    setMethods((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: field === 'accountType' ? (val as 'Personal' | 'Agent') : val,
      },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const parsedBonus = Math.max(0, Math.round(Number(referralBonusAmount) || 0));
      const res = await adminSavePaymentSettings({
        methods,
        minDeposit: Math.max(10, Math.round(Number(minDeposit) || 20)),
        maxDeposit: Math.max(100, Math.round(Number(maxDeposit) || 25000)),
        minWithdraw: Math.max(20, Math.round(Number(minWithdraw) || 100)),
        maxWithdraw: Math.max(100, Math.round(Number(maxWithdraw) || 15000)),
        referAndEarnEnabled,
        referralBonusAmount: parsedBonus,
        referBonus: parsedBonus,
      });
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? 'Could not save payment settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-settings-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="payment-settings-title"
                className="font-bangla text-sm font-extrabold text-slate-900"
              >
                💳 পেমেন্ট নাম্বার ও লিমিট
              </h2>
              <p className="text-[11px] text-slate-500">
                Updates User Wallet Deposit numbers &amp; limits live
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment settings"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {/* bKash / Nagad / Rocket receiver configs */}
          <div className="space-y-3">
            {(
              [
                { id: 'bkash', label: 'bKash', accent: 'text-pink-700 bg-pink-50 border-pink-200' },
                { id: 'nagad', label: 'Nagad', accent: 'text-orange-700 bg-orange-50 border-orange-200' },
                { id: 'rocket', label: 'Rocket', accent: 'text-purple-700 bg-purple-50 border-purple-200' },
              ] as const
            ).map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold border ${m.accent}`}
                  >
                    {m.label}
                  </span>
                  <div className="flex gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
                    {(['Personal', 'Agent'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => updateMethod(m.id, 'accountType', type)}
                        className={`h-7 px-2.5 rounded-md text-[11px] font-extrabold transition-colors cursor-pointer ${
                          methods[m.id].accountType === type
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="tel"
                  value={methods[m.id].adminNumber}
                  onChange={(e) =>
                    updateMethod(m.id, 'adminNumber', e.target.value)
                  }
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>

          {/* Min / Max Deposit & Withdraw */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Min Deposit (৳)
              </label>
              <input
                type="number"
                min={10}
                value={minDeposit}
                onChange={(e) => setMinDeposit(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Max Deposit (৳)
              </label>
              <input
                type="number"
                min={100}
                value={maxDeposit}
                onChange={(e) => setMaxDeposit(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Min Withdraw (৳)
              </label>
              <input
                type="number"
                min={20}
                value={minWithdraw}
                onChange={(e) => setMinWithdraw(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-slate-600 mb-1">
                Max Withdraw (৳)
              </label>
              <input
                type="number"
                min={100}
                value={maxWithdraw}
                onChange={(e) => setMaxWithdraw(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Highlighted Refer & Earn Control Card */}
          <div
            className={`rounded-2xl border p-4 space-y-3.5 transition-colors ${
              referAndEarnEnabled
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    referAndEarnEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <Gift className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bangla text-xs font-extrabold text-slate-900">
                    🎁 Refer &amp; Earn Control
                  </p>
                  <p className="font-bangla text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {referAndEarnEnabled
                      ? 'চালু আছে — ইউজার প্রোফাইল ও সাইন আপে দেখা যাবে।'
                      : 'বন্ধ আছে — ইউজার প্রোফাইল ও সাইন আপ থেকে হাইড থাকবে।'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={referAndEarnEnabled}
                onClick={() => setReferAndEarnEnabled((prev) => !prev)}
                className={`shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-[11px] font-extrabold font-bangla transition-colors cursor-pointer ${
                  referAndEarnEnabled
                    ? 'bg-emerald-600 text-white shadow-xs shadow-emerald-600/25'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    referAndEarnEnabled ? 'bg-white' : 'bg-slate-500'
                  }`}
                />
                {referAndEarnEnabled ? 'চালু আছে (ON)' : 'বন্ধ আছে (OFF)'}
              </button>
            </div>

            <div>
              <label
                htmlFor="admin-referral-bonus-input"
                className="block font-bangla text-xs font-extrabold text-slate-700 mb-1.5"
              >
                প্রতি রেফারে বোনাস (Per-Referral Bonus ৳)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-extrabold text-slate-500">
                  ৳
                </span>
                <input
                  id="admin-referral-bonus-input"
                  type="number"
                  min={0}
                  value={referralBonusAmount}
                  onChange={(e) => setReferralBonusAmount(e.target.value)}
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-white border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== 4. HOME BANNER & SUPPORT LINKS MODAL ==================== */

const ALLOWED_BANNER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BANNER_BYTES = 2 * 1024 * 1024; // 2MB

function getBannerTargetSummary(banner: HomeBannerItem): string {
  if (banner.targetType === 'category' && banner.targetValue) {
    const cat = APP_CONFIG.categories.find((c) => c.id === banner.targetValue);
    return cat ? cat.title : banner.targetValue;
  }
  if (banner.targetType === 'url' && banner.targetValue) {
    return banner.targetValue;
  }
  return 'Display Only (No Link)';
}

function BannerItemEditorModal({
  open,
  initialBanner,
  onCancel,
  onSave,
}: {
  open: boolean;
  initialBanner: HomeBannerItem | null;
  onCancel: () => void;
  onSave: (banner: HomeBannerItem) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [imageUrl, setImageUrl] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [targetType, setTargetType] = useState<BannerTargetType>('none');
  const [targetCategory, setTargetCategory] =
    useState<TournamentCategory>('free-match');
  const [targetUrl, setTargetUrl] = useState('');
  const [buttonLabel, setButtonLabel] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialBanner) {
      setImageUrl(initialBanner.imageUrl);
      setUrlInput(
        initialBanner.imageUrl.startsWith('data:') ? '' : initialBanner.imageUrl
      );
      setTargetType(initialBanner.targetType);
      if (initialBanner.targetType === 'category' && initialBanner.targetValue) {
        setTargetCategory(initialBanner.targetValue as TournamentCategory);
        setTargetUrl('');
      } else if (initialBanner.targetType === 'url') {
        setTargetUrl(initialBanner.targetValue ?? '');
      } else {
        setTargetUrl('');
      }
      setButtonLabel(initialBanner.buttonLabel ?? '');
      setIsActive(initialBanner.isActive);
    } else {
      setImageUrl('');
      setUrlInput('');
      setTargetType('none');
      setTargetCategory('free-match');
      setTargetUrl('');
      setButtonLabel('');
      setIsActive(true);
    }
  }, [open, initialBanner]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_BANNER_TYPES.includes(file.type)) {
      setError('Only JPG, PNG, or WEBP images are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BANNER_BYTES) {
      setError('Image is too large. Please choose a file under 2MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setUrlInput('');
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleUrlPasteChange = (val: string) => {
    setUrlInput(val);
    setError(null);
    const trimmed = val.trim();
    if (trimmed) {
      setImageUrl(trimmed);
    } else if (!imageUrl.startsWith('data:')) {
      setImageUrl('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalImage = imageUrl.trim();
    if (!finalImage) {
      setError('Please upload a banner image or paste an Image URL.');
      return;
    }

    if (
      !finalImage.startsWith('data:image/') &&
      !sanitizeExternalUrl(finalImage)
    ) {
      setError('Please enter a valid http(s) Image URL or upload a file.');
      return;
    }

    let finalTargetValue = '';
    if (targetType === 'category') {
      finalTargetValue = targetCategory;
    } else if (targetType === 'url') {
      const safeTarget = sanitizeExternalUrl(targetUrl);
      if (!safeTarget) {
        setError('Please enter a valid custom link (e.g. https://example.com).');
        return;
      }
      finalTargetValue = safeTarget;
    }

    onSave({
      id:
        initialBanner?.id ??
        `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      imageUrl: finalImage.startsWith('data:image/')
        ? finalImage
        : sanitizeExternalUrl(finalImage),
      isActive,
      targetType,
      targetValue: finalTargetValue,
      buttonLabel: buttonLabel.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-item-editor-title"
    >
      <div className="w-full max-w-md max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="banner-item-editor-title"
                className="text-sm font-extrabold text-slate-900"
              >
                {initialBanner ? 'Edit Banner' : 'Add New Banner'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Recommended size: 1200×600px (2:1 ratio)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close banner editor"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {/* Live 2:1 Instant Preview */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              2:1 Live Preview (Zero Forced Overlay)
            </span>
            <div className="relative aspect-[2/1] w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
              {imageUrl ? (
                <>
                  <img
                    src={imageUrl}
                    alt="Banner preview"
                    className="w-full h-full object-cover block"
                  />
                  {buttonLabel.trim().length > 0 && (
                    <span className="absolute bottom-2.5 right-2.5 h-7 px-3 rounded-full bg-white/95 text-slate-900 font-bangla text-[10.5px] font-extrabold inline-flex items-center justify-center shadow-md">
                      {buttonLabel.trim()}
                    </span>
                  )}
                </>
              ) : (
                <div className="text-center px-4 py-3 text-slate-400">
                  <ImageIcon className="w-7 h-7 mx-auto mb-1 opacity-60" />
                  <p className="text-xs font-bold text-slate-500">
                    1200 × 600px (2:1)
                  </p>
                  <p className="text-[11px]">
                    Upload an image or paste a link below
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Direct File Upload Box */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-3.5 rounded-2xl border-2 border-dashed border-purple-200 hover:border-purple-400 bg-purple-50/50 hover:bg-purple-50 transition-colors flex items-center justify-center gap-2.5 text-purple-700 cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-extrabold leading-tight">
                  Upload Banner Image (JPG / PNG / WEBP)
                </p>
                <p className="text-[10.5px] text-purple-600/80">
                  Recommended size: 1200×600px (2:1) · Max 2MB
                </p>
              </div>
            </button>
          </div>

          {/* Optional Paste Image URL */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Or Paste Image URL (Optional)
            </label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => handleUrlPasteChange(e.target.value)}
              placeholder="https://example.com/banner-1200x600.jpg"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Tap Target Selector */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5">
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              On Tap Action (Target)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'none', label: 'None' },
                  { id: 'category', label: 'Category' },
                  { id: 'url', label: 'Custom URL' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTargetType(opt.id);
                    setError(null);
                  }}
                  className={`h-9 rounded-xl text-[11.5px] font-extrabold border transition-colors cursor-pointer ${
                    targetType === opt.id
                      ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {targetType === 'category' && (
              <select
                value={targetCategory}
                onChange={(e) =>
                  setTargetCategory(e.target.value as TournamentCategory)
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
              >
                {APP_CONFIG.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            )}

            {targetType === 'url' && (
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => {
                  setTargetUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://t.me/YourChannel or https://..."
                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-500"
              />
            )}
          </div>

          {/* Strictly Optional Button Label */}
          <div>
            <label className="font-bangla block text-[11.5px] font-bold text-slate-700 mb-1">
              Button Label (Optional — খালি রাখলে বাটন দেখাবে না)
            </label>
            <input
              type="text"
              maxLength={32}
              value={buttonLabel}
              onChange={(e) => setButtonLabel(e.target.value)}
              placeholder="Leave blank for pure clean image"
              className="font-bangla w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:bg-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-[1.5] h-11 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-md shadow-purple-600/20 cursor-pointer"
            >
              {initialBanner ? 'Update Banner' : 'Add Banner'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BannerSupportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, adminSaveBannerAndSupportSettings } = useApp();

  const [banners, setBanners] = useState<HomeBannerItem[]>(
    settings.homeBanners ?? []
  );
  const [bannerEditorState, setBannerEditorState] = useState<{
    open: boolean;
    editingBanner: HomeBannerItem | null;
  }>({ open: false, editingBanner: null });

  // WhatsApp Live Support state
  const [whatsappEnabled, setWhatsappEnabled] = useState(
    settings.support.whatsappEnabled
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings.support.whatsappNumber
  );

  // Telegram Live Support (Direct Inbox) state
  const [telegramSupportEnabled, setTelegramSupportEnabled] = useState(
    Boolean(settings.support.telegramSupportEnabled)
  );
  const [telegramSupportUsername, setTelegramSupportUsername] = useState(
    settings.support.telegramSupportUsername ?? ''
  );

  // Official Telegram Channel state (separate & optional)
  const [telegramEnabled, setTelegramEnabled] = useState(
    settings.support.telegramEnabled
  );
  const [telegramUrl, setTelegramUrl] = useState(settings.support.telegramUrl);
  const [telegramChannelName, setTelegramChannelName] = useState(
    settings.support.telegramChannelName
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setBanners((settings.homeBanners ?? []).map((b) => ({ ...b })));
    setWhatsappEnabled(settings.support.whatsappEnabled);
    setWhatsappNumber(settings.support.whatsappNumber);
    setTelegramSupportEnabled(Boolean(settings.support.telegramSupportEnabled));
    setTelegramSupportUsername(settings.support.telegramSupportUsername ?? '');
    setTelegramEnabled(settings.support.telegramEnabled);
    setTelegramUrl(settings.support.telegramUrl);
    setTelegramChannelName(settings.support.telegramChannelName);
    setError(null);
    setSaving(false);
  }, [open, settings.homeBanners, settings.support]);

  const previewWhatsAppLink = useMemo(
    () => formatWhatsAppUrl(whatsappNumber),
    [whatsappNumber]
  );

  const previewTelegramInboxLink = useMemo(
    () => formatTelegramInboxUrl(telegramSupportUsername),
    [telegramSupportUsername]
  );

  if (!open) return null;

  const toggleBannerActive = (id: string) => {
    setBanners((prev) =>
      prev.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b))
    );
  };

  const moveBanner = (index: number, direction: -1 | 1) => {
    setBanners((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const deleteBanner = (id: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== id));
  };

  const handleSaveBannerItem = (saved: HomeBannerItem) => {
    setBanners((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      if (exists) {
        return prev.map((b) => (b.id === saved.id ? saved : b));
      }
      return [...prev, saved];
    });
    setBannerEditorState({ open: false, editingBanner: null });
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminSaveBannerAndSupportSettings(banners, {
        ...settings.support,
        whatsappEnabled,
        whatsappNumber: whatsappNumber.trim(),
        telegramSupportEnabled,
        telegramSupportUsername: telegramSupportUsername.trim(),
        telegramEnabled,
        telegramUrl: telegramUrl.trim(),
        telegramChannelName: telegramChannelName.trim(),
      });
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? 'Could not save banners and support settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  const activeBannerCount = banners.filter((b) => b.isActive).length;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banner-support-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="banner-support-title"
                className="font-bangla text-sm font-extrabold text-slate-900"
              >
                🎨 হোম ব্যানার ও সাপোর্ট লিংক
              </h2>
              <p className="text-[11px] text-slate-500">
                Image Auto-Slider &amp; Optional WhatsApp / Telegram Controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close banner and links editor"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSaveAll}
          className="flex-1 overflow-y-auto p-5 space-y-5"
        >
          {/* SECTION 1: Home Image Banners Manager */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700">
                  Home Image Banners ({activeBannerCount}/{banners.length} ON)
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  2+ active banners auto-slide every 4s · 2:1 clean full-bleed
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setBannerEditorState({ open: true, editingBanner: null })
                }
                className="h-9 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-xs shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                <span>Add Banner</span>
              </button>
            </div>

            {banners.length === 0 ? (
              <div className="p-5 rounded-2xl bg-white border border-dashed border-slate-200 text-center space-y-1.5">
                <ImageIcon className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">
                  No banners added yet
                </p>
                <p className="text-[11px] text-slate-400">
                  Users will see a clean default Welcome Banner on Home.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {banners.map((banner, idx) => (
                  <div
                    key={banner.id}
                    className={`p-2.5 rounded-2xl bg-white border transition-colors ${
                      banner.isActive
                        ? 'border-slate-200'
                        : 'border-slate-200/60 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* 2:1 Thumbnail Preview */}
                      <div className="w-24 aspect-[2/1] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
                        <img
                          src={banner.imageUrl}
                          alt={`Banner ${idx + 1}`}
                          className="w-full h-full object-cover block"
                        />
                      </div>

                      {/* Target Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-slate-900">
                            Banner #{idx + 1}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              banner.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {banner.isActive ? 'ON' : 'OFF'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-500 truncate inline-flex items-center gap-1 max-w-full">
                          <Link2 className="w-3 h-3 shrink-0 text-slate-400" />
                          <span className="truncate">
                            {getBannerTargetSummary(banner)}
                          </span>
                        </p>
                        {banner.buttonLabel?.trim() && (
                          <p className="font-bangla text-[10px] font-bold text-purple-700 truncate">
                            Btn: {banner.buttonLabel.trim()}
                          </p>
                        )}
                      </div>

                      {/* ON/OFF Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={banner.isActive}
                        aria-label={`Toggle banner ${idx + 1}`}
                        onClick={() => toggleBannerActive(banner.id)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                          banner.isActive ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                            banner.isActive ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Action Row: Move Up, Move Down, Edit, Delete */}
                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => moveBanner(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move banner up"
                          className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3 h-3" />
                          Up
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBanner(idx, 1)}
                          disabled={idx === banners.length - 1}
                          aria-label="Move banner down"
                          className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3 h-3" />
                          Down
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setBannerEditorState({
                              open: true,
                              editingBanner: banner,
                            })
                          }
                          className="h-7 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBanner(banner.id)}
                          aria-label="Delete banner"
                          className="h-7 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 2: WhatsApp Live Support (Direct Inbox ON / OFF) */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    WhatsApp Live Support
                  </p>
                  <p className="font-bangla text-[10.5px] text-slate-600">
                    ক্লিক করলে সরাসরি আপনার WhatsApp ইনবক্সে যাবে
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={whatsappEnabled}
                aria-label="Toggle WhatsApp Live Support"
                onClick={() => setWhatsappEnabled((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  whatsappEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    whatsappEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className={whatsappEnabled ? 'space-y-2.5' : 'space-y-2.5 opacity-60'}>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  BD WhatsApp Number (e.g. 01XXXXXXXXX)
                </label>
                <input
                  type="text"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-500"
                />
                <p className="font-bangla text-[10.5px] text-slate-500 mt-1">
                  ক্লিক করলে সরাসরি আপনার WhatsApp ইনবক্সে যাবে
                </p>
              </div>

              {whatsappEnabled && previewWhatsAppLink && (
                <div className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-1.5 truncate">
                  <span className="font-extrabold shrink-0">Direct Inbox:</span>
                  <span className="truncate font-mono text-[10.5px]">
                    {previewWhatsAppLink}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Telegram Live Support (Direct Inbox ON / OFF) */}
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/80 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    Telegram Live Support
                  </p>
                  <p className="font-bangla text-[10.5px] text-slate-600">
                    ক্লিক করলে সরাসরি আপনার Telegram ইনবক্সে যাবে
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={telegramSupportEnabled}
                aria-label="Toggle Telegram Live Support"
                onClick={() => setTelegramSupportEnabled((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  telegramSupportEnabled ? 'bg-sky-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    telegramSupportEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div
              className={
                telegramSupportEnabled
                  ? 'space-y-2.5'
                  : 'space-y-2.5 opacity-60'
              }
            >
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Telegram Username or Link (e.g. @your_username)
                </label>
                <input
                  type="text"
                  value={telegramSupportUsername}
                  onChange={(e) => setTelegramSupportUsername(e.target.value)}
                  placeholder="@your_username or https://t.me/your_username"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                />
                <p className="font-bangla text-[10.5px] text-slate-500 mt-1">
                  ক্লিক করলে সরাসরি আপনার Telegram ইনবক্সে যাবে
                </p>
              </div>

              {telegramSupportEnabled && previewTelegramInboxLink && (
                <div className="px-3 py-2 rounded-xl bg-white border border-sky-200 text-[11px] text-sky-800 flex items-center gap-1.5 truncate">
                  <span className="font-extrabold shrink-0">Direct Inbox:</span>
                  <span className="truncate font-mono text-[10.5px]">
                    {previewTelegramInboxLink}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Official Telegram Channel (ON / OFF, completely optional) */}
          <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200/80 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    Official Telegram Channel
                  </p>
                  <p className="font-bangla text-[10.5px] text-slate-600">
                    OFF রাখলে বা লিংক খালি রাখলে Profile থেকে লুকানো থাকবে
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={telegramEnabled}
                aria-label="Toggle Official Telegram Channel"
                onClick={() => setTelegramEnabled((v) => !v)}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  telegramEnabled ? 'bg-sky-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    telegramEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className={telegramEnabled ? 'space-y-2.5' : 'space-y-2.5 opacity-60'}>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Telegram Channel URL (Optional)
                </label>
                <input
                  type="text"
                  value={telegramUrl}
                  onChange={(e) => setTelegramUrl(e.target.value)}
                  placeholder="Optional (e.g. https://t.me/TournamentArenaBD)"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Telegram Handle / Label (Optional)
                </label>
                <input
                  type="text"
                  value={telegramChannelName}
                  onChange={(e) => setTelegramChannelName(e.target.value)}
                  placeholder="Optional (e.g. @TournamentArenaBD)"
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Banners & Support'}
            </button>
          </div>
        </form>
      </div>

      {/* Add / Edit Single Banner Sub-Modal */}
      <BannerItemEditorModal
        open={bannerEditorState.open}
        initialBanner={bannerEditorState.editingBanner}
        onCancel={() =>
          setBannerEditorState({ open: false, editingBanner: null })
        }
        onSave={handleSaveBannerItem}
      />
    </div>
  );
}

/* ==================== 5. RULES, POLICY & MAINTENANCE MODAL ==================== */

type RulesEditorTab = 'match' | 'app' | 'policy' | 'maintenance';

export function RulesMaintenanceModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, adminSaveRulesAndMaintenanceSettings } = useApp();

  const [activeTab, setActiveTab] = useState<RulesEditorTab>('app');
  const [maintenanceOn, setMaintenanceOn] = useState(
    settings.maintenance.enabled
  );
  const [maintenanceMsg, setMaintenanceMsg] = useState(
    settings.maintenance.message
  );
  const [defaultMatchRules, setDefaultMatchRules] = useState(
    settings.rules.defaultMatchRules.join('\n')
  );
  const [appRules, setAppRules] = useState(settings.rules.appRules.join('\n'));
  const [privacyPolicy, setPrivacyPolicy] = useState(
    settings.rules.privacyPolicy.join('\n')
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(settings.maintenance.enabled ? 'maintenance' : 'app');
    setMaintenanceOn(settings.maintenance.enabled);
    setMaintenanceMsg(settings.maintenance.message);
    setDefaultMatchRules(settings.rules.defaultMatchRules.join('\n'));
    setAppRules(settings.rules.appRules.join('\n'));
    setPrivacyPolicy(settings.rules.privacyPolicy.join('\n'));
    setError(null);
    setSaving(false);
  }, [open, settings.maintenance, settings.rules]);

  if (!open) return null;

  const parseFormattedLines = (text: string, fallback: string[]) => {
    const raw = text.split('\n').map((l) => l.trim());
    return raw.some((l) => l.length > 0) ? raw : fallback;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminSaveRulesAndMaintenanceSettings(
        {
          defaultMatchRules: parseFormattedLines(
            defaultMatchRules,
            settings.rules.defaultMatchRules
          ),
          appRules: parseFormattedLines(appRules, settings.rules.appRules),
          privacyPolicy: parseFormattedLines(
            privacyPolicy,
            settings.rules.privacyPolicy
          ),
        },
        {
          enabled: maintenanceOn,
          message:
            maintenanceMsg.trim() ||
            'অ্যাপ আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।',
        }
      );
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? 'Could not save rules and maintenance settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-maintenance-title"
    >
      <div className="w-full max-w-lg h-[90vh] sm:h-auto sm:max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="rules-maintenance-title"
                className="font-bangla text-sm font-extrabold text-slate-900"
              >
                📜 রুলস, পলিসি ও মেইনটেন্যান্স
              </h2>
              <p className="text-[11px] text-slate-500">
                Match Rules, App Rules, Privacy Policy &amp; Maintenance
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules and maintenance editor"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 4-Tab Bar */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-100 bg-white shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: 'app', label: 'App Rules' },
                { id: 'policy', label: 'Policy' },
                { id: 'match', label: 'Match Rules' },
                { id: 'maintenance', label: 'Maint.' },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`relative h-9 px-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{t.label}</span>
                  {t.id === 'maintenance' && maintenanceOn && (
                    <span
                      className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                      aria-label="Maintenance active"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Active Tab Editor */}
        <form
          onSubmit={handleSave}
          className="flex-1 flex flex-col overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {activeTab === 'app' && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  App Rules &amp; Regulations
                </label>
                <p className="font-bangla text-[11px] text-slate-500">
                  Sign Up ও Profile → About App-এ দেখায় (লাইন ব্রেক ও ইমোজি ঠিকভাবে দেখাবে)
                </p>
                <textarea
                  rows={14}
                  value={appRules}
                  onChange={(e) => setAppRules(e.target.value)}
                  className="font-bangla w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[13px] text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
                />
              </div>
            )}

            {activeTab === 'policy' && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  Wallet &amp; Privacy Policy
                </label>
                <p className="font-bangla text-[11px] text-slate-500">
                  Sign Up ও Profile → About App-এ দেখায় (লাইন ব্রেক ও ইমোজি ঠিকভাবে দেখাবে)
                </p>
                <textarea
                  rows={14}
                  value={privacyPolicy}
                  onChange={(e) => setPrivacyPolicy(e.target.value)}
                  className="font-bangla w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[13px] text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
                />
              </div>
            )}

            {activeTab === 'match' && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  Default Match Rules
                </label>
                <p className="font-bangla text-[11px] text-slate-500">
                  Create Match-এ অটো-ফিল হয় এবং ম্যাচ কার্ডের 📋 Rules বাটনে দেখায়
                </p>
                <textarea
                  rows={14}
                  value={defaultMatchRules}
                  onChange={(e) => setDefaultMatchRules(e.target.value)}
                  className="font-bangla w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[13px] text-slate-800 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
                />
              </div>
            )}

            {activeTab === 'maintenance' && (
              <div
                className={`p-4 rounded-2xl border space-y-3.5 ${
                  maintenanceOn
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle
                      className={`w-5 h-5 shrink-0 ${
                        maintenanceOn ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        App Maintenance Mode
                      </p>
                      <p className="font-bangla text-[11px] text-slate-600 mt-0.5">
                        চালু করলে প্লেয়াররা মেইনটেন্যান্স স্ক্রিন দেখবে (অ্যাডমিন প্যানেল খোলা থাকবে)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMaintenanceOn((v) => !v)}
                    className={`h-8 px-3.5 rounded-full text-xs font-extrabold shrink-0 transition-colors cursor-pointer ${
                      maintenanceOn
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {maintenanceOn ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div>
                  <label className="block font-bangla text-[11px] font-bold text-slate-600 mb-1">
                    Maintenance Message (Bangla)
                  </label>
                  <textarea
                    rows={4}
                    value={maintenanceMsg}
                    onChange={(e) => setMaintenanceMsg(e.target.value)}
                    placeholder="অ্যাপ আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।"
                    className="font-bangla w-full p-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 leading-relaxed focus:outline-none focus:border-rose-500 resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="px-5 pt-3 bg-white shrink-0">
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"
              >
                {error}
              </div>
            </div>
          )}

          {/* Sticky Footer */}
          <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex gap-2.5 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Rules & Maintenance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== 6. ADMIN AUDIT LOG MODAL ==================== */

type AuditFilter = 'all' | 'money' | 'matches' | 'users' | 'settings';

function getAuditCategory(entry: AdminAuditLogEntry): Exclude<AuditFilter, 'all'> {
  const cat = (entry.category || '').trim().toLowerCase();
  if (
    cat === 'money' ||
    cat === 'finance' ||
    cat === 'wallet' ||
    cat === 'payment' ||
    cat === 'deposit' ||
    cat === 'withdraw' ||
    cat === 'deposits' ||
    cat === 'withdrawals'
  ) {
    return 'money';
  }
  if (cat === 'matches' || cat === 'match' || cat === 'tournament' || cat === 'tournaments') {
    return 'matches';
  }
  if (cat === 'users' || cat === 'user' || cat === 'player' || cat === 'players') {
    return 'users';
  }
  if (cat === 'settings' || cat === 'setting' || cat === 'system' || cat === 'broadcast') {
    return 'settings';
  }

  const action = (entry.action || '').trim().toUpperCase();
  if (
    action.startsWith('DEPOSIT_') ||
    action.startsWith('WITHDRAW_') ||
    action.includes('WITHDRAW') ||
    action.includes('DEPOSIT') ||
    action.includes('PROFIT')
  ) {
    return 'money';
  }
  if (
    action.startsWith('MATCH_') ||
    action.includes('MATCH') ||
    action.includes('WINNER') ||
    action === 'PLAYER_KICKED' ||
    action === 'ADMIN_CHAT_MESSAGE'
  ) {
    return 'matches';
  }
  if (
    action.includes('BALANCE') ||
    action.includes('BAN') ||
    action.startsWith('USER_')
  ) {
    return 'users';
  }
  return 'settings';
}

const AUDIT_CATEGORY_BADGE: Record<
  Exclude<AuditFilter, 'all'>,
  { label: string; cls: string }
> = {
  money: { label: 'Money', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  matches: { label: 'Matches', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  users: { label: 'Users', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  settings: { label: 'Settings', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
};

export function AuditLogModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { auditLogs, auditLogsLoading, auditLogsError, refreshAuditLogs } = useApp();
  const [filter, setFilter] = useState<AuditFilter>('all');

  useEffect(() => {
    if (open) {
      setFilter('all');
      void refreshAuditLogs();
    }
  }, [open, refreshAuditLogs]);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return auditLogs;
    return auditLogs.filter(
      (entry: AdminAuditLogEntry) => getAuditCategory(entry) === filter
    );
  }, [auditLogs, filter]);

  if (!open) return null;

  const filters: Array<{ id: AuditFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'money', label: 'Money' },
    { id: 'matches', label: 'Matches' },
    { id: 'users', label: 'Users' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-log-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="bg-white px-5 py-4 border-b border-slate-100 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="audit-log-title"
                  className="font-bangla text-sm font-extrabold text-slate-900"
                >
                  📋 অ্যাডমিন অডিট লগ
                </h2>
                <p className="text-[11px] text-slate-500">
                  Read-only timeline of all Admin actions ({auditLogs.length})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void refreshAuditLogs()}
                disabled={auditLogsLoading}
                aria-label="Refresh audit logs"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-60 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 ${auditLogsLoading ? 'animate-spin' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close audit logs"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 5 Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`h-8 px-3 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {auditLogsError && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between gap-2.5 text-rose-700 text-xs font-bold"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="break-words">{auditLogsError}</span>
              </div>
              <button
                type="button"
                onClick={() => void refreshAuditLogs()}
                className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {auditLogsLoading && auditLogs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center">
              <p className="text-xs font-bold text-slate-500">
                Loading audit logs...
              </p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center">
              <p className="text-xs font-bold text-slate-500">
                No audit entries in this category yet.
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const cat = getAuditCategory(log);
              const badge = AUDIT_CATEGORY_BADGE[cat];
              return (
                <div
                  key={log.id}
                  className="bg-white rounded-2xl border border-slate-200/70 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                    <span className="text-[10.5px] font-semibold text-slate-400 tabular-nums">
                      {formatDhakaDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-slate-900 leading-snug break-words">
                    {log.summary}
                  </p>
                  {log.details && (
                    <p className="font-bangla text-[11px] text-slate-600 leading-relaxed break-words">
                      {log.details}
                    </p>
                  )}
                  <p className="text-[10px] font-bold text-slate-400">
                    By {log.actor_name}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
