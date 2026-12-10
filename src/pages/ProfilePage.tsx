import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  ChevronRight,
  Gift,
  Headphones,
  Info,
  LogOut,
  Plus,
  Send,
  UserPen,
  Wallet,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import {
  AboutModal,
  EditProfileModal,
  TelegramModal,
} from '../components/ProfileModals';
import { RulesPolicyModal } from '../components/RulesPolicyModal';
import { UserAvatar } from '../components/UserAvatar';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/format';
import {
  hasActiveLiveSupport,
  isTelegramChannelVisible,
} from '../utils/supportLinks';

export function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, totalBalance, logout, refreshProfile, setSupportOpen, settings } = useApp();

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const showTelegramRow = isTelegramChannelVisible(settings.support);
  const showLiveSupportRow = hasActiveLiveSupport(settings.support);

  const [editOpen, setEditOpen] = useState(() =>
    Boolean((location.state as { openEditProfile?: boolean } | null)?.openEditProfile)
  );
  const [telegramOpen, setTelegramOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [rulesState, setRulesState] = useState<{
    open: boolean;
    tab: 'rules' | 'policy';
  }>({ open: false, tab: 'rules' });

  useEffect(() => {
    if ((location.state as { openEditProfile?: boolean } | null)?.openEditProfile) {
      setEditOpen(true);
    }
  }, [location.state]);

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/auth', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 h-14 flex items-center justify-between">
        <h1 className="text-base font-extrabold text-slate-900">Profile</h1>
        <span className="text-xs font-semibold text-slate-500">
          {user.efootball_ign ? `IGN: ${user.efootball_ign}` : 'Set IGN in Edit Profile'}
        </span>
      </header>

      <main className="px-4 pt-4 space-y-5">
        {/* White Summary Card */}
        <section className="bg-white rounded-3xl border border-slate-100 shadow-xs p-4 space-y-4">
          {/* Avatar + Full Name + UID Pill */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              aria-label="Change profile picture"
              className="relative shrink-0 group cursor-pointer"
            >
              <UserAvatar
                user={user}
                size="lg"
                className="ring-2 ring-emerald-500/25 shadow-sm group-hover:ring-emerald-500/50 transition-all"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-blue-600 text-white border-2 border-white flex items-center justify-center shadow-xs">
                <Camera className="w-2.5 h-2.5" />
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-slate-900 truncate">
                {user.full_name}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100 text-[11px] font-bold tabular-nums">
                  UID: #{user.uid_code || '---'}
                </span>
                {user.phone && (
                  <span className="text-[11px] text-slate-400 truncate tabular-nums">
                    +88{user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Inner Available Balance Box */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                AVAILABLE BALANCE
              </p>
              <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5 tabular-nums">
                {formatCurrency(totalBalance)}
              </p>
              <p className="text-xs font-semibold text-emerald-600 mt-0.5 tabular-nums">
                Total Winnings: {formatCurrency(user.winnings_balance)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/wallet')}
              className="h-10 px-4 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-[0.97] text-white font-extrabold text-xs inline-flex items-center gap-1 shadow-sm shadow-emerald-600/25 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>ADD</span>
            </button>
          </div>

          {/* 3 Light-Grey Stat Tiles */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-slate-100/80 py-3 px-2 text-center">
              <p className="text-base font-extrabold text-slate-900 tabular-nums">
                {user.matches_played}
              </p>
              <p className="text-[10px] font-bold tracking-wider text-slate-500 mt-0.5">
                MATCHES
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100/80 py-3 px-2 text-center">
              <p className="text-base font-extrabold text-slate-900 tabular-nums">
                {user.matches_won}
              </p>
              <p className="text-[10px] font-bold tracking-wider text-slate-500 mt-0.5">
                WINS
              </p>
            </div>
            <div className="rounded-2xl bg-slate-100/80 py-3 px-2 text-center">
              <p className="text-base font-extrabold text-emerald-700 tabular-nums">
                {formatCurrency(user.lifetime_winnings)}
              </p>
              <p className="text-[10px] font-bold tracking-wider text-slate-500 mt-0.5">
                EARNINGS
              </p>
            </div>
          </div>
        </section>

        {/* ACCOUNT Section */}
        <section>
          <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            ACCOUNT
          </h3>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs divide-y divide-slate-100 overflow-hidden">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <UserPen className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-900">Edit Profile</p>
                  <p className="text-[11px] text-slate-500">
                    Username, eFootball Game Name &amp; Avatar
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/wallet')}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-900">My Wallet</p>
                  <p className="text-[11px] text-slate-500">
                    Deposit, withdraw winnings & history
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>

        {/* MORE Section */}
        <section>
          <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            MORE
          </h3>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {settings.payment.referAndEarnEnabled && (
              <button
                type="button"
                onClick={() => navigate('/refer')}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    Refer &amp; Earn
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold tabular-nums">
                    Code: {user.refer_code}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                navigate('/notifications', { state: { openSettings: true } })
              }
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4" />
                </div>
                <span className="text-sm font-semibold text-slate-900 truncate">
                  Notification & Mute Settings
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {showTelegramRow && (
              <button
                type="button"
                onClick={() => setTelegramOpen(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    Official Telegram Channel
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-sky-500 text-white text-[10.5px] font-extrabold tracking-wide">
                    JOIN
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            )}

            {showLiveSupportRow && (
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                    <Headphones className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    Help &amp; Live Support
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4" />
                </div>
                <span className="text-sm font-semibold text-slate-900 truncate">
                  About BlitzCup
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                  {APP_CONFIG.version}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>
          </div>
        </section>

        {/* Red-bordered Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full h-12 rounded-2xl bg-white hover:bg-rose-50 active:scale-[0.99] border border-rose-300 text-rose-600 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>

        {/* Subtle Developer Credit Footer */}
        <footer className="pt-2 pb-1 text-center space-y-0.5 select-none">
          <p className="text-xs text-slate-400 tracking-wide">
            Developed by{' '}
            <span className="font-semibold text-emerald-600">Labib Nasif</span>
          </p>
          <p className="text-[10.5px] font-medium text-slate-400/80">
            {APP_CONFIG.appName} {APP_CONFIG.version}
          </p>
        </footer>
      </main>

      <BottomNav />

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <TelegramModal
        open={telegramOpen}
        onClose={() => setTelegramOpen(false)}
      />
      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onOpenRules={(tab) => setRulesState({ open: true, tab })}
      />
      <RulesPolicyModal
        open={rulesState.open}
        initialTab={rulesState.tab}
        onClose={() => setRulesState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
