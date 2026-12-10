import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  Gift,
  RefreshCw,
  Share2,
  UserPlus,
  Zap,
} from 'lucide-react';
import { UserAvatar } from '../components/UserAvatar';
import { useApp } from '../context/AppContext';
import {
  copyToClipboard,
  formatCurrency,
  formatDhakaDateTime,
} from '../utils/format';

export function ReferEarnPage() {
  const navigate = useNavigate();
  const {
    user,
    settings,
    referredFriends,
    referralsLoading,
    referralsError,
    refreshReferrals,
    showToast,
  } = useApp();

  useEffect(() => {
    if (user?.id) {
      void refreshReferrals();
    }
  }, [user?.id, refreshReferrals]);

  const stats = useMemo(() => {
    const total = referredFriends.length;
    const completedList = referredFriends.filter(
      (f) => f.status === 'completed'
    );
    const completed = completedList.length;
    const earned = completedList.reduce((sum, f) => sum + f.bonus_amount, 0);
    return { total, completed, earned };
  }, [referredFriends]);

  if (!user) return null;

  const isEnabled = Boolean(settings.payment.referAndEarnEnabled);
  const bonusAmount = settings.payment.referralBonusAmount;

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(user.refer_code);
    if (ok) {
      showToast('রেফার কোড কপি হয়েছে!', 'success');
    } else {
      showToast('কোড কপি করা যায়নি, অনুগ্রহ করে আবার চেষ্টা করুন।', 'error');
    }
  };

  const handleShareInvite = async () => {
    const inviteLink = `${window.location.origin}/#/auth?ref=${encodeURIComponent(
      user.refer_code
    )}`;
    const inviteMessage = `⚡ BlitzCup-এ আমার সাথে eFootball 1v1 টুর্নামেন্ট খেলো!\nআমার রেফার কোড: ${user.refer_code}\nএই কোড দিয়ে সাইন আপ করলে প্রতি সফল রেফারে ${formatCurrency(
      bonusAmount
    )} বোনাস!\nজয়েন লিংক: ${inviteLink}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'BlitzCup — Refer & Earn',
          text: inviteMessage,
          url: inviteLink,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    const ok = await copyToClipboard(inviteMessage);
    if (ok) {
      showToast('ইনভাইট মেসেজ কপি হয়েছে! বন্ধুদের শেয়ার করুন।', 'success');
    } else {
      showToast('শেয়ার মেসেজ কপি করা যায়নি।', 'error');
    }
  };

  if (!isEnabled) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3.5">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Profile</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-5 py-10">
          <div className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <Gift className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-bangla text-base font-extrabold text-slate-900">
                Refer &amp; Earn বর্তমানে বন্ধ আছে
              </h1>
              <p className="font-bangla text-xs text-slate-500 leading-relaxed">
                অ্যাডমিন পুনরায় চালু করলে আপনি এখান থেকে বন্ধুদের ইনভাইট করে বোনাস আয় করতে পারবেন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/profile', { replace: true })}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-xs transition-all cursor-pointer"
            >
              Back to Profile
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 pt-3.5 pb-4 space-y-2.5">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Profile</span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
            Refer &amp; Earn
          </h1>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Blue Gradient Hero Banner Card */}
        <section className="rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#0EA5E9] p-5 text-white shadow-md shadow-blue-600/20 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-2 -bottom-10 w-24 h-24 rounded-full bg-sky-300/15"
          />

          <div className="relative space-y-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10.5px] font-extrabold tracking-wider uppercase text-white">
              <Zap className="w-3 h-3 fill-current" />
              <span>REFER BONUS</span>
            </span>

            <h2 className="font-bangla text-xl font-extrabold leading-snug text-white">
              বন্ধুদের ইনভাইট করুন ও বোনাস জিতুন!
            </h2>

            <p className="font-bangla text-sm font-medium text-blue-50/95">
              প্রতি সফল রেফারে{' '}
              <span className="font-extrabold text-white tabular-nums">
                {formatCurrency(bonusAmount)}
              </span>{' '}
              বোনাস!
            </p>
          </div>
        </section>

        {/* Referral Code Dashed Box */}
        <section className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/45 p-5 text-center space-y-3.5">
          <p className="font-bangla text-xs font-bold text-slate-500">
            আপনার রেফার কোড
          </p>

          <p className="tracking-widest text-3xl font-extrabold text-slate-900 tabular-nums select-all">
            {user.refer_code}
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopyCode}
              className="h-11 px-3 rounded-xl bg-white hover:bg-blue-50 active:scale-[0.98] border border-blue-200 text-blue-600 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Copy Code</span>
            </button>

            <button
              type="button"
              onClick={handleShareInvite}
              className="h-11 px-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 active:scale-[0.98] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/25 transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Share Invite</span>
            </button>
          </div>
        </section>

        {/* 3-Column Stats Row */}
        <section className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 py-3.5 px-2 text-center shadow-2xs">
            <p className="text-xl font-extrabold text-slate-900 tabular-nums leading-tight">
              {stats.total}
            </p>
            <p className="font-bangla text-[11px] font-bold text-slate-500 mt-1">
              মোট রেফার
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 py-3.5 px-2 text-center shadow-2xs">
            <p className="text-xl font-extrabold text-emerald-600 tabular-nums leading-tight">
              {stats.completed}
            </p>
            <p className="font-bangla text-[11px] font-bold text-slate-500 mt-1">
              বোনাস কমপ্লিট
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 py-3.5 px-2 text-center shadow-2xs">
            <p className="text-xl font-extrabold text-blue-600 tabular-nums leading-tight">
              {formatCurrency(stats.earned)}
            </p>
            <p className="font-bangla text-[11px] font-bold text-slate-500 mt-1">
              মোট আয়
            </p>
          </div>
        </section>

        {/* Referrals Error Banner */}
        {referralsError && (
          <section
            role="alert"
            className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3 text-rose-700 text-xs font-bold"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="break-words">{referralsError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshReferrals()}
              className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </section>
        )}

        {/* Referred Friends List */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bangla text-sm font-extrabold text-slate-900">
              আপনার রেফার করা বন্ধুরা
            </h3>
            <div className="flex items-center gap-2">
              {referredFriends.length > 0 && (
                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                  {referredFriends.length} জন
                </span>
              )}
              <button
                type="button"
                onClick={() => void refreshReferrals()}
                disabled={referralsLoading}
                aria-label="Refresh referrals"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-60 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${referralsLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </div>

          {referralsLoading && referredFriends.length === 0 ? (
            <div className="py-8 px-4 text-center">
              <p className="font-bangla text-xs font-semibold text-slate-500">
                রেফারেল তালিকা লোড হচ্ছে...
              </p>
            </div>
          ) : referredFriends.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                <UserPlus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-bangla text-xs font-semibold text-slate-500">
                  এখনো কেউ আপনার রেফার কোড দিয়ে জয়েন করেনি।
                </p>
                <p className="font-bangla text-xs font-bold text-slate-400">
                  কোড শেয়ার করুন!
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {referredFriends.map((friend) => (
                <div
                  key={friend.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      user={{
                        full_name: friend.full_name,
                        avatarUrl: friend.avatarUrl,
                      }}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {friend.full_name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {formatDhakaDateTime(friend.joined_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`font-bangla px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                        friend.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {friend.status === 'completed'
                        ? 'বোনাস কমপ্লিট'
                        : 'পেন্ডিং'}
                    </span>
                    <span
                      className={`text-xs font-extrabold tabular-nums ${
                        friend.status === 'completed'
                          ? 'text-emerald-600'
                          : 'text-slate-400'
                      }`}
                    >
                      +{formatCurrency(friend.bonus_amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
