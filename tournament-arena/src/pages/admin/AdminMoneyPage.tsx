import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  Search,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { useApp } from '../../context/AppContext';
import type {
  PaymentMethod,
  TransactionStatus,
  UserProfile,
  WalletTransaction,
} from '../../types';
import {
  copyToClipboard,
  formatCurrency,
  formatDhakaDateTime,
} from '../../utils/format';

type MoneyTab = 'deposits' | 'withdrawals';

interface MoneyLocationState {
  initialTab?: MoneyTab;
}

const DEPOSIT_REJECT_PRESETS = [
  'TrxID মেলেনি',
  'টাকা আসেনি',
  'ভুল অ্যামাউন্ট',
] as const;

const WITHDRAW_REJECT_PRESETS = ['ভুল নাম্বার', 'নিয়ম ভঙ্গ'] as const;

const METHOD_BADGE: Record<
  PaymentMethod,
  { label: string; badgeCls: string }
> = {
  bkash: {
    label: 'bKash',
    badgeCls: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  nagad: {
    label: 'Nagad',
    badgeCls: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  rocket: {
    label: 'Rocket',
    badgeCls: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

export function AdminMoneyPage() {
  const location = useLocation();
  const {
    allUsers,
    allTransactions,
    walletLoading,
    walletError,
    refreshWallet,
    refreshUsers,
    adminApproveDeposit,
    adminRejectDeposit,
    adminMarkWithdrawPaid,
    adminRejectWithdrawAndRefund,
    showToast,
  } = useApp();

  const navState = location.state as MoneyLocationState | null;
  const [activeTab, setActiveTab] = useState<MoneyTab>(
    navState?.initialTab ?? 'deposits'
  );
  const [statusFilter, setStatusFilter] =
    useState<TransactionStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Action Modals
  const [approvingDeposit, setApprovingDeposit] =
    useState<WalletTransaction | null>(null);
  const [payingWithdraw, setPayingWithdraw] =
    useState<WalletTransaction | null>(null);
  const [payoutTrxId, setPayoutTrxId] = useState('');

  const [rejectingTx, setRejectingTx] = useState<WalletTransaction | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    void refreshWallet();
    void refreshUsers();
  }, [refreshWallet, refreshUsers]);

  useEffect(() => {
    if (navState?.initialTab) {
      setActiveTab(navState.initialTab);
      setStatusFilter('pending');
    }
  }, [navState?.initialTab]);

  const usersById = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    allUsers.forEach((u) => {
      map[u.id] = u;
    });
    return map;
  }, [allUsers]);

  // Separate real deposit requests (MFS) and withdrawal requests
  const depositList = useMemo(
    () =>
      allTransactions
        .filter((tx) => tx.type === 'deposit' && Boolean(tx.method))
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ),
    [allTransactions]
  );

  const withdrawList = useMemo(
    () =>
      allTransactions
        .filter((tx) => tx.type === 'withdraw')
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ),
    [allTransactions]
  );

  const pendingDepositsCount = useMemo(
    () => depositList.filter((tx) => tx.status === 'pending').length,
    [depositList]
  );

  const pendingWithdrawsCount = useMemo(
    () => withdrawList.filter((tx) => tx.status === 'pending').length,
    [withdrawList]
  );

  const currentTypeList =
    activeTab === 'deposits' ? depositList : withdrawList;

  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    currentTypeList.forEach((tx) => {
      if (tx.status === 'pending') pending += 1;
      else if (tx.status === 'approved') approved += 1;
      else if (tx.status === 'rejected') rejected += 1;
    });
    return { pending, approved, rejected };
  }, [currentTypeList]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentTypeList.filter((tx) => {
      if (tx.status !== statusFilter) return false;
      if (!q) return true;
      const u = usersById[tx.user_id];
      const haystack = [
        u?.full_name ?? '',
        u?.uid_code ?? '',
        u?.phone ?? '',
        tx.trx_id ?? '',
        tx.sender_or_receiver_number ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [currentTypeList, statusFilter, searchQuery, usersById]);

  const handleCopy = async (key: string, value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      showToast(`${label} কপি হয়েছে: ${value}`, 'success');
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    }
  };

  const openRejectModal = (tx: WalletTransaction) => {
    setActionError(null);
    setRejectingTx(tx);
    setRejectReason(
      tx.type === 'deposit'
        ? DEPOSIT_REJECT_PRESETS[0]
        : WITHDRAW_REJECT_PRESETS[0]
    );
  };

  const handleConfirmApproveDeposit = async () => {
    if (!approvingDeposit || busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await adminApproveDeposit(approvingDeposit.id);
      if (!res.ok) {
        setActionError(res.error ?? 'Could not approve deposit.');
      }
      setApprovingDeposit(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingTx || busy) return;
    const finalReason = rejectReason.trim();
    if (!finalReason) {
      const msg = 'অনুগ্রহ করে একটি কারণ লিখুন বা সিলেক্ট করুন।';
      setActionError(msg);
      showToast(msg, 'error');
      return;
    }
    setActionError(null);
    setBusy(true);
    try {
      const res =
        rejectingTx.type === 'deposit'
          ? await adminRejectDeposit(rejectingTx.id, finalReason)
          : await adminRejectWithdrawAndRefund(rejectingTx.id, finalReason);
      if (res.ok) {
        setRejectingTx(null);
        setRejectReason('');
      } else {
        setActionError(res.error ?? 'Could not reject request.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOpenPayModal = (tx: WalletTransaction) => {
    setActionError(null);
    setPayingWithdraw(tx);
    setPayoutTrxId('');
  };

  const handleConfirmWithdrawPaid = async () => {
    if (!payingWithdraw || busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await adminMarkWithdrawPaid(
        payingWithdraw.id,
        payoutTrxId.trim() || undefined
      );
      if (res.ok) {
        setPayingWithdraw(null);
        setPayoutTrxId('');
      } else {
        setActionError(res.error ?? 'Could not mark withdrawal as paid.');
      }
    } finally {
      setBusy(false);
    }
  };

  const approvingUser = approvingDeposit
    ? usersById[approvingDeposit.user_id]
    : undefined;
  const payingUser = payingWithdraw
    ? usersById[payingWithdraw.user_id]
    : undefined;
  const rejectingUser = rejectingTx ? usersById[rejectingTx.user_id] : undefined;

  return (
    <AdminLayout
      title="Money"
      subtitle="Deposits & Withdrawals Queue"
      headerRight={
        <button
          type="button"
          onClick={() => {
            void refreshWallet();
            void refreshUsers();
          }}
          disabled={walletLoading}
          aria-label="Refresh money queue"
          className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={`w-4 h-4 ${walletLoading ? 'animate-spin' : ''}`}
          />
        </button>
      }
    >
      {/* Top 2-Tab Switcher: Deposits | Withdrawals */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1.5 grid grid-cols-2 gap-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('deposits')}
          className={`h-11 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'deposits'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ArrowDownLeft className="w-4 h-4 shrink-0" />
          <span>Deposits</span>
          {pendingDepositsCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums">
              {pendingDepositsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('withdrawals')}
          className={`h-11 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'withdrawals'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ArrowUpRight className="w-4 h-4 shrink-0" />
          <span>Withdrawals</span>
          {pendingWithdrawsCount > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10.5px] font-extrabold flex items-center justify-center tabular-nums">
              {pendingWithdrawsCount}
            </span>
          )}
        </button>
      </div>

      {/* Status Filter Pills + Simple Search Bar */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              {
                id: 'pending' as TransactionStatus,
                label: 'Pending',
                count: statusCounts.pending,
                activeCls: 'bg-amber-500 text-white border-amber-500',
              },
              {
                id: 'approved' as TransactionStatus,
                label: activeTab === 'deposits' ? 'Approved' : 'Paid',
                count: statusCounts.approved,
                activeCls: 'bg-emerald-600 text-white border-emerald-600',
              },
              {
                id: 'rejected' as TransactionStatus,
                label: 'Rejected',
                count: statusCounts.rejected,
                activeCls: 'bg-rose-600 text-white border-rose-600',
              },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`h-9 px-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? `${pill.activeCls} shadow-xs`
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`text-[10.5px] font-bold tabular-nums ${
                    active ? 'text-white/90' : 'text-slate-400'
                  }`}
                >
                  ({pill.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by UID, Name, Number, or TrxID..."
            className="w-full h-11 pl-10 pr-10 rounded-2xl bg-white border border-slate-200/90 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {(walletError || actionError) && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="break-words">{actionError || walletError}</span>
          </div>
          {actionError && (
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Dismiss error"
              className="w-6 h-6 rounded-full hover:bg-rose-100 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Queue List */}
      {walletLoading && allTransactions.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto animate-pulse">
            <Wallet className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-800">
            Loading deposits &amp; withdrawals...
          </p>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-800">
            No {statusFilter}{' '}
            {activeTab === 'deposits' ? 'deposits' : 'withdrawals'}
          </p>
          <p className="font-bangla text-xs text-slate-500 max-w-xs mx-auto">
            {searchQuery
              ? 'সার্চ অনুযায়ী কোনো রিকোয়েস্ট পাওয়া যায়নি।'
              : statusFilter === 'pending'
                ? 'এই মুহূর্তে কোনো পেন্ডিং রিকোয়েস্ট বাকি নেই!'
                : 'এখনো কোনো রেকর্ড জমা হয়নি।'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredList.map((tx) => {
            const player = usersById[tx.user_id];
            const methodMeta = tx.method
              ? METHOD_BADGE[tx.method]
              : {
                  label: 'MFS',
                  badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
                };
            const isDeposit = tx.type === 'deposit';
            const copyId = `${tx.id}-copy`;
            const isCopied = copiedKey === copyId;

            return (
              <article
                key={tx.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-2xs space-y-3.5"
              >
                {/* Top Row: User Name + UID + Timestamp */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-extrabold text-slate-900 truncate">
                        {player?.full_name || 'Unknown Player'}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10.5px] font-extrabold tabular-nums">
                        UID #{player?.uid_code || '----'}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5 tabular-nums">
                      {formatDhakaDateTime(tx.created_at)}
                    </p>
                  </div>

                  {/* Status Pill */}
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 border ${
                      tx.status === 'pending'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : tx.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {tx.status === 'pending'
                      ? 'Pending'
                      : tx.status === 'approved'
                        ? isDeposit
                          ? 'Approved'
                          : 'Paid'
                        : isDeposit
                          ? 'Rejected'
                          : 'Refunded'}
                  </span>
                </div>

                {/* Middle Row: Method Badge + Big Bold Amount */}
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${methodMeta.badgeCls}`}
                  >
                    {methodMeta.label}
                  </span>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                    {formatCurrency(tx.amount)}
                  </p>
                </div>

                {/* Payment Details Box */}
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-2">
                  {isDeposit ? (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 font-semibold">
                          Sender Number
                        </span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {tx.sender_or_receiver_number || 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200/70">
                        <span className="text-slate-500 font-semibold">
                          TrxID
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-slate-900 tracking-wide">
                            {tx.trx_id || 'N/A'}
                          </span>
                          {tx.trx_id && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(copyId, tx.trx_id!, 'TrxID')
                              }
                              className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3 h-3 stroke-[2.6]" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 font-semibold">
                          Receiver Number
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-slate-900 tabular-nums">
                            {tx.sender_or_receiver_number || 'N/A'}
                          </span>
                          {tx.sender_or_receiver_number && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  copyId,
                                  tx.sender_or_receiver_number!,
                                  'Receiver Number'
                                )
                              }
                              className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3 h-3 stroke-[2.6]" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      {tx.status === 'approved' && tx.trx_id && (
                        <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200/70">
                          <span className="text-slate-500 font-semibold">
                            Payout TrxID
                          </span>
                          <span className="font-mono font-extrabold text-emerald-700">
                            {tx.trx_id}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Rejection Note / Refund Indicator */}
                {tx.status === 'rejected' && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-100 text-xs font-bangla text-rose-800 space-y-0.5">
                    <p className="font-extrabold">
                      কারণ: {tx.admin_note || 'Rejected by Admin'}
                    </p>
                    {!isDeposit && tx.refund_applied && (
                      <p className="text-[11px] font-semibold text-rose-700">
                        ✓ {formatCurrency(tx.amount)} প্লেয়ারের Winnings
                        Balance-এ ফেরত দেওয়া হয়েছে।
                      </p>
                    )}
                  </div>
                )}

                {/* Pending Action Buttons */}
                {tx.status === 'pending' && (
                  <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openRejectModal(tx)}
                      className="h-11 rounded-2xl bg-rose-50 hover:bg-rose-100 disabled:opacity-50 border border-rose-200 text-rose-700 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isDeposit ? '❌ Reject' : '❌ Reject & Refund'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setActionError(null);
                        if (isDeposit) {
                          setApprovingDeposit(tx);
                        } else {
                          handleOpenPayModal(tx);
                        }
                      }}
                      className="h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isDeposit ? '✅ Approve' : '✅ Mark Paid'}</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 1. Deposit Approve Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(approvingDeposit)}
        title={
          approvingDeposit
            ? `${formatCurrency(approvingDeposit.amount)} ইউজারের ব্যালেন্সে যোগ করবেন?`
            : ''
        }
        description={
          approvingDeposit
            ? `${approvingUser?.full_name || 'Player'} (UID #${approvingUser?.uid_code || '----'}) · ${approvingDeposit.title} · TrxID: ${approvingDeposit.trx_id || 'N/A'}। কনফার্ম করলে টাকা সাথে সাথে প্লেয়ারের Deposit Balance-এ যুক্ত হবে।`
            : ''
        }
        confirmLabel={busy ? 'Processing...' : '✅ Approve Deposit'}
        cancelLabel="বাতিল"
        tone="success"
        onConfirm={() => {
          void handleConfirmApproveDeposit();
        }}
        onCancel={() => {
          if (!busy) setApprovingDeposit(null);
        }}
      />

      {/* 2. Withdraw Mark Paid Modal (with optional Admin Payout TrxID) */}
      {payingWithdraw && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-paid-title"
        >
          <div className="w-full max-w-[380px] bg-white rounded-3xl shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="mark-paid-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  ✅ Mark Withdrawal Paid
                </h3>
                <p className="font-bangla text-xs text-slate-500 mt-0.5">
                  {payingUser?.full_name || 'Player'} (UID #
                  {payingUser?.uid_code || '----'}) —{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(payingWithdraw.amount)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingWithdraw(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-xs flex items-center justify-between">
              <span className="text-emerald-800 font-bold">Send To Number</span>
              <span className="font-extrabold text-emerald-950 tabular-nums">
                {payingWithdraw.sender_or_receiver_number}
              </span>
            </div>

            <div>
              <label
                htmlFor="admin-payout-trx"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Admin Payout TrxID (Optional)
              </label>
              <input
                id="admin-payout-trx"
                type="text"
                value={payoutTrxId}
                onChange={(e) => setPayoutTrxId(e.target.value)}
                placeholder="e.g. BKS99X2M4P (ঐচ্ছিক)"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono font-bold uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="break-words">{actionError}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setActionError(null);
                  setPayingWithdraw(null);
                }}
                className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bangla font-bold text-xs cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void handleConfirmWithdrawPaid();
                }}
                className="flex-[1.4] h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {busy
                  ? 'Processing...'
                  : `✅ Confirm Paid (${formatCurrency(payingWithdraw.amount)})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Reject Modal (Preset Bangla Reasons + Custom Input) */}
      {rejectingTx && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-tx-title"
        >
          <div className="w-full max-w-[380px] bg-white rounded-3xl shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reject-tx-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  {rejectingTx.type === 'deposit'
                    ? '❌ Reject Deposit'
                    : '❌ Reject & Refund Withdrawal'}
                </h3>
                <p className="font-bangla text-xs text-slate-500 mt-0.5">
                  {rejectingUser?.full_name || 'Player'} (UID #
                  {rejectingUser?.uid_code || '----'}) ·{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(rejectingTx.amount)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectingTx(null)}
                aria-label="Close reject modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {rejectingTx.type === 'withdraw' && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 font-bangla text-[11.5px] font-bold text-amber-900">
                💡 রিজেক্ট করলে {formatCurrency(rejectingTx.amount)} সাথে সাথে
                প্লেয়ারের Winnings Balance-এ অটোমেটিক ফেরত যাবে।
              </div>
            )}

            {/* 1-Tap Bangla Preset Reasons */}
            <div className="space-y-2">
              <span className="block font-bangla text-xs font-extrabold text-slate-700">
                কারণ সিলেক্ট করুন (১-ট্যাপ):
              </span>
              <div className="flex flex-wrap gap-2">
                {(rejectingTx.type === 'deposit'
                  ? DEPOSIT_REJECT_PRESETS
                  : WITHDRAW_REJECT_PRESETS
                ).map((preset) => {
                  const active = rejectReason === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className={`font-bangla h-9 px-3.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Reason Input */}
            <div>
              <label
                htmlFor="reject-custom-reason"
                className="block font-bangla text-[11px] font-bold text-slate-500 mb-1"
              >
                অথবা নিজের ভাষায় কারণ লিখুন:
              </label>
              <input
                id="reject-custom-reason"
                type="text"
                maxLength={140}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="কারণ লিখুন..."
                className="font-bangla w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="break-words">{actionError}</span>
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setActionError(null);
                  setRejectingTx(null);
                }}
                className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bangla font-bold text-xs cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void handleConfirmReject();
                }}
                className="flex-[1.4] h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white font-extrabold text-xs shadow-md shadow-rose-600/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {busy
                  ? 'Processing...'
                  : rejectingTx.type === 'deposit'
                    ? '❌ Confirm Reject'
                    : '❌ Reject & Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
