import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  History,
  Megaphone,
  Plus,
  RefreshCw,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  BroadcastModal,
  DailyNoticeModal,
} from '../../components/admin/AdminSettingsModals';
import { MatchFormModal } from '../../components/admin/MatchFormModal';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDhakaDateTime } from '../../utils/format';

function formatSignedTaka(amount: number): string {
  if (amount < 0) {
    return `-৳${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
  }
  return `+${formatCurrency(amount)}`;
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const {
    tournaments,
    allUsers,
    refreshUsers,
    refreshMatches,
    refreshWallet,
    adminDashboardStats,
    adminStatsLoading,
    adminStatsError,
    refreshAdminDashboardStats,
    adminLedgerLoading,
    adminLedgerError,
    refreshAdminLedger,
    allRegistrations,
    allTransactions,
    allLobbies,
    adminBalance,
    adminBalanceHistory,
    adminSelfWithdraw,
  } = useApp();

  useEffect(() => {
    void refreshAdminDashboardStats();
    void refreshAdminLedger();
    void refreshUsers();
    void refreshMatches();
    void refreshWallet();
  }, [
    refreshAdminDashboardStats,
    refreshAdminLedger,
    refreshUsers,
    refreshMatches,
    refreshWallet,
  ]);

  const [createOpen, setCreateOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);

  const pendingCounts = useMemo(() => {
    const pendingDeposits = allTransactions.filter(
      (tx) => tx.type === 'deposit' && tx.status === 'pending'
    ).length;
    const pendingWithdrawals = allTransactions.filter(
      (tx) => tx.type === 'withdraw' && tx.status === 'pending'
    ).length;

    const pendingReviewMatchIds = new Set<string>();
    tournaments.forEach((t) => {
      if (t.payout_locked) return;
      const hasPendingResult = allRegistrations.some(
        (r) =>
          r.tournament_id === t.id &&
          r.result_submission?.review_status === 'pending'
      );
      const hasOpenDispute = Boolean(
        allLobbies[t.id]?.dispute &&
          allLobbies[t.id].dispute?.status !== 'resolved'
      );
      if (t.is_result_pending || hasPendingResult || hasOpenDispute) {
        pendingReviewMatchIds.add(t.id);
      }
    });

    return {
      deposits: adminDashboardStats
        ? adminDashboardStats.pending_deposits
        : pendingDeposits,
      withdrawals: adminDashboardStats
        ? adminDashboardStats.pending_withdrawals
        : pendingWithdrawals,
      results: pendingReviewMatchIds.size,
    };
  }, [
    tournaments,
    allRegistrations,
    allTransactions,
    allLobbies,
    adminDashboardStats,
  ]);

  const effectiveAdminBalance =
    adminDashboardStats?.admin_net_balance ?? adminBalance;

  const activeMatchesCount = useMemo(() => {
    if (adminDashboardStats) {
      return adminDashboardStats.active_matches;
    }
    return tournaments.filter(
      (t) => !t.is_cancelled && (t.status === 'upcoming' || t.status === 'live')
    ).length;
  }, [adminDashboardStats, tournaments]);

  const totalUsersCount = adminDashboardStats
    ? adminDashboardStats.total_users
    : allUsers.length;

  const playersWallet = useMemo(() => {
    let activeHolders = 0;
    let fallbackDeposit = 0;
    let fallbackWinnings = 0;

    allUsers.forEach((u) => {
      const dep = Math.max(0, u.deposit_balance);
      const win = Math.max(0, u.winnings_balance);
      fallbackDeposit += dep;
      fallbackWinnings += win;
      if (dep + win > 0) {
        activeHolders += 1;
      }
    });

    const depositTotal = adminDashboardStats
      ? adminDashboardStats.total_players_deposit
      : fallbackDeposit;
    const winningsTotal = adminDashboardStats
      ? adminDashboardStats.total_players_winnings
      : fallbackWinnings;

    return {
      total: depositTotal + winningsTotal,
      depositTotal,
      winningsTotal,
      activeHolders,
    };
  }, [allUsers, adminDashboardStats]);

  const openWithdrawModal = () => {
    setWithdrawAmount('');
    setWithdrawNote('');
    setWithdrawError(null);
    setWithdrawOpen(true);
  };

  const openHistoryModal = () => {
    setHistoryOpen(true);
    void refreshAdminLedger();
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawBusy) return;
    setWithdrawError(null);

    const parsed = Number(withdrawAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setWithdrawError('Please enter an amount greater than ৳0.');
      return;
    }
    if (parsed > effectiveAdminBalance) {
      setWithdrawError(
        `Amount cannot exceed your Admin Balance (${formatCurrency(effectiveAdminBalance)}).`
      );
      return;
    }

    setWithdrawBusy(true);
    try {
      const res = await adminSelfWithdraw(parsed, withdrawNote.trim());
      if (!res.ok) {
        setWithdrawError(res.error ?? 'Could not complete withdrawal.');
        return;
      }

      setWithdrawOpen(false);
      setWithdrawAmount('');
      setWithdrawNote('');
    } finally {
      setWithdrawBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Dashboard"
      subtitle="BlitzCup Admin"
      headerRight={
        <button
          type="button"
          onClick={() => {
            void refreshAdminDashboardStats();
            void refreshAdminLedger();
            void refreshUsers();
            void refreshMatches();
            void refreshWallet();
          }}
          disabled={adminStatsLoading}
          aria-label="Refresh dashboard stats"
          className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${adminStatsLoading ? 'animate-spin' : ''}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {/* Dashboard Stats RPC Error Banner */}
      {adminStatsError && (
        <section
          role="alert"
          className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3 text-rose-700 text-xs font-bold"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span className="break-words">{adminStatsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshAdminDashboardStats()}
            className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </section>
      )}

      {/* SECTION 1: Clean Admin Balance Wallet Card */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white p-5 shadow-lg shadow-slate-900/15 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Admin Balance
            </p>
            <p className="text-4xl font-extrabold tracking-tight tabular-nums mt-1.5 leading-none">
              {effectiveAdminBalance < 0
                ? `-৳${Math.abs(effectiveAdminBalance).toLocaleString('en-US')}`
                : formatCurrency(effectiveAdminBalance)}
            </p>
            <p className="font-bangla text-[11.5px] text-slate-300/90 mt-2">
              ম্যাচ এন্ট্রি যোগ হয় · প্রাইজ ও রিফান্ড অটোমেটিক বাদ যায়
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-emerald-300" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={openWithdrawModal}
            className="h-11 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            <span>Withdraw</span>
          </button>

          <button
            type="button"
            onClick={openHistoryModal}
            className="h-11 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-[0.98] border border-white/15 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>
        </div>
      </section>

      {/* SECTION 2: Pending Action Bar + 3 Quick Action Buttons */}
      <section className="space-y-3">
        {/* Compact 1-Tap Pending Action Pills */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() =>
              navigate('/admin/money', { state: { initialTab: 'deposits' } })
            }
            className="bg-white hover:bg-amber-50/50 rounded-2xl border border-amber-200/80 px-3 py-3 text-left shadow-2xs transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <ArrowDownLeft className="w-4 h-4 text-amber-600" />
              <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                {pendingCounts.deposits}
              </span>
            </div>
            <p className="text-[11px] font-extrabold text-slate-800 leading-tight">
              Pending Deposits
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate('/admin/money', { state: { initialTab: 'withdrawals' } })
            }
            className="bg-white hover:bg-rose-50/50 rounded-2xl border border-rose-200/80 px-3 py-3 text-left shadow-2xs transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <ArrowUpRight className="w-4 h-4 text-rose-600" />
              <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                {pendingCounts.withdrawals}
              </span>
            </div>
            <p className="text-[11px] font-extrabold text-slate-800 leading-tight">
              Pending Withdraws
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate('/admin/matches', { state: { initialTab: 'review' } })
            }
            className="bg-white hover:bg-indigo-50/50 rounded-2xl border border-indigo-200/80 px-3 py-3 text-left shadow-2xs transition-colors cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <AlertCircle className="w-4 h-4 text-indigo-600" />
              <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                {pendingCounts.results}
              </span>
            </div>
            <p className="text-[11px] font-extrabold text-slate-800 leading-tight">
              Pending Results
            </p>
          </button>
        </div>

        {/* 3 Quick Action Buttons */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-12 px-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bangla font-extrabold text-xs flex items-center justify-center gap-1 shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.6] shrink-0" />
            <span className="truncate">নতুন ম্যাচ</span>
          </button>

          <button
            type="button"
            onClick={() => setNoticeOpen(true)}
            className="h-12 px-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bangla font-extrabold text-xs flex items-center justify-center gap-1 shadow-2xs transition-colors cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">📢 নোটিশ</span>
          </button>

          <button
            type="button"
            onClick={() => setBroadcastOpen(true)}
            className="h-12 px-2.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bangla font-extrabold text-xs flex items-center justify-center gap-1 shadow-2xs transition-colors cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="truncate">📣 মেসেজ</span>
          </button>
        </div>
      </section>

      {/* SECTION 3: Simple Players' Current Balance Card */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Players&apos; Current Balance
            </p>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1 leading-none">
              {formatCurrency(playersWallet.total)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-800 text-xs font-extrabold tabular-nums">
            <Users className="w-3.5 h-3.5" />
            <span>
              {totalUsersCount} Registered {totalUsersCount === 1 ? 'User' : 'Users'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => navigate('/admin/matches')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold tabular-nums transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {activeMatchesCount} Active{' '}
              {activeMatchesCount === 1 ? 'Match' : 'Matches'}
            </span>
          </button>
          <span className="font-bangla inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 text-blue-800 text-xs font-extrabold tabular-nums">
            👥 {playersWallet.activeHolders} জন প্লেয়ারের কাছে টাকা আছে
          </span>
        </div>

        <div className="flex items-center gap-4 pt-2 border-t border-slate-100 text-xs tabular-nums">
          <span className="text-slate-500 font-semibold">
            Deposit:{' '}
            <strong className="text-slate-900">
              {formatCurrency(playersWallet.depositTotal)}
            </strong>
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-slate-500 font-semibold">
            Winnings:{' '}
            <strong className="text-emerald-700">
              {formatCurrency(playersWallet.winningsTotal)}
            </strong>
          </span>
        </div>
      </section>

      {/* Admin Instant Withdraw Modal */}
      {withdrawOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-withdraw-title"
        >
          <div className="w-full max-w-[380px] bg-white rounded-3xl shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="admin-withdraw-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  Admin Instant Withdraw
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Available Admin Balance:{' '}
                  <strong className="text-emerald-700">
                    {formatCurrency(Math.max(0, adminBalance))}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawOpen(false)}
                aria-label="Close withdraw modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {withdrawError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="break-words">{withdrawError}</span>
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="admin-wd-amount"
                    className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
                  >
                    Withdraw Amount (৳)
                  </label>
                  {effectiveAdminBalance > 0 && (
                    <button
                      type="button"
                      disabled={withdrawBusy}
                      onClick={() => setWithdrawAmount(String(effectiveAdminBalance))}
                      className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-800 disabled:opacity-50 cursor-pointer"
                    >
                      Max ({formatCurrency(effectiveAdminBalance)})
                    </button>
                  )}
                </div>
                <input
                  id="admin-wd-amount"
                  type="number"
                  min={1}
                  max={Math.max(0, effectiveAdminBalance)}
                  step="any"
                  disabled={withdrawBusy}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Enter amount in ৳"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-wd-note"
                  className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Note (Optional)
                </label>
                <input
                  id="admin-wd-note"
                  type="text"
                  maxLength={120}
                  disabled={withdrawBusy}
                  value={withdrawNote}
                  onChange={(e) => setWithdrawNote(e.target.value)}
                  placeholder="e.g. Took to personal bKash"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:opacity-60"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={withdrawBusy}
                  onClick={() => setWithdrawOpen(false)}
                  className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={effectiveAdminBalance <= 0 || withdrawBusy}
                  className="flex-[1.4] h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-extrabold text-xs shadow-md shadow-emerald-600/20 cursor-pointer disabled:cursor-not-allowed"
                >
                  {withdrawBusy ? 'Processing...' : 'Confirm Instant Withdraw'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Balance History Modal */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-history-title"
        >
          <div className="w-full max-w-lg max-h-[85vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3
                  id="admin-history-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  Admin Balance History
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  Current Balance:{' '}
                  <strong className="text-slate-900">
                    {effectiveAdminBalance < 0
                      ? `-৳${Math.abs(effectiveAdminBalance).toLocaleString('en-US')}`
                      : formatCurrency(effectiveAdminBalance)}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void refreshAdminLedger()}
                  disabled={adminLedgerLoading}
                  aria-label="Refresh admin ledger"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-60 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${adminLedgerLoading ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close history modal"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F8FAFC]">
              {adminLedgerError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-rose-50 border border-rose-200 p-3 flex items-center justify-between gap-2.5 text-rose-700 text-xs font-bold"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span className="break-words">{adminLedgerError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshAdminLedger()}
                    className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {adminLedgerLoading && adminBalanceHistory.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center">
                  <p className="text-xs font-bold text-slate-500">
                    Loading admin ledger...
                  </p>
                </div>
              ) : adminBalanceHistory.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center">
                  <p className="text-xs font-bold text-slate-500">
                    No Admin Balance activity yet.
                  </p>
                </div>
              ) : (
                adminBalanceHistory.map((item) => {
                  const isInflow = item.amount >= 0;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200/70 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 leading-snug break-words">
                          {item.title}
                        </p>
                        {item.note && (
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {item.note}
                          </p>
                        )}
                        <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
                          {formatDhakaDateTime(item.created_at)}
                        </p>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p
                          className={`text-sm font-extrabold ${
                            isInflow ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {formatSignedTaka(item.amount)}
                        </p>
                        {typeof item.balance_after === 'number' ? (
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                            Bal: {formatCurrency(item.balance_after)}
                          </p>
                        ) : (
                          item.raw_type && (
                            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                              {item.raw_type}
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Match Modal */}
      <MatchFormModal
        open={createOpen}
        initialTournament={null}
        onClose={() => setCreateOpen(false)}
      />

      {/* Quick Action Notice & Broadcast Modals */}
      <DailyNoticeModal
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
      />
      <BroadcastModal
        open={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
      />
    </AdminLayout>
  );
}
