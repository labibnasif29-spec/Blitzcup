import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { UserAvatar } from '../../components/UserAvatar';
import { useApp } from '../../context/AppContext';
import type { UserProfile } from '../../types';
import {
  copyToClipboard,
  formatCurrency,
  formatDhakaDateTime,
} from '../../utils/format';

type UserFilter = 'all' | 'active' | 'banned';

const ADJUST_REASON_CHIPS = ['Bonus', 'Correction', 'Penalty', 'Refund'] as const;
const BAN_REASON_CHIPS = [
  'একাধিক অ্যাকাউন্ট ব্যবহার',
  'ভুয়া রেজাল্ট স্ক্রিনশট',
  'ল্যাগ চিটিং / নিয়ম ভঙ্গ',
] as const;

export function AdminUsersPage() {
  const {
    user: currentAdmin,
    allUsers,
    usersLoading,
    refreshUsers,
    allTransactions,
    adminAdjustUserBalance,
    adminToggleUserBan,
    showToast,
  } = useApp();

  useEffect(() => {
    void refreshUsers();
  }, [refreshUsers]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserFilter>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Manual Balance Adjust state
  const [adjustBucket, setAdjustBucket] = useState<'deposit' | 'winnings'>(
    'deposit'
  );
  const [adjustOp, setAdjustOp] = useState<'add' | 'deduct'>('add');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [confirmAdjustOpen, setConfirmAdjustOpen] = useState(false);

  // Ban / Unban modal state
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [banReasonInput, setBanReasonInput] = useState<string>(
    BAN_REASON_CHIPS[0]
  );
  const [banError, setBanError] = useState<string | null>(null);
  const [confirmUnbanOpen, setConfirmUnbanOpen] = useState(false);

  const counts = useMemo(() => {
    let active = 0;
    let banned = 0;
    allUsers.forEach((u) => {
      if (u.is_banned) banned += 1;
      else active += 1;
    });
    return { all: allUsers.length, active, banned };
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers
      .filter((u) => {
        if (statusFilter === 'active' && u.is_banned) return false;
        if (statusFilter === 'banned' && !u.is_banned) return false;
        if (!q) return true;
        const haystack = [
          u.uid_code,
          u.full_name,
          u.phone,
          u.email,
          u.efootball_ign,
          u.owner_id,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const aNum = Number(a.uid_code);
        const bNum = Number(b.uid_code);
        if (a.uid_code && b.uid_code && Number.isFinite(aNum) && Number.isFinite(bNum)) {
          return aNum - bNum;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [allUsers, statusFilter, searchQuery]);

  const selectedUser: UserProfile | null = useMemo(
    () => allUsers.find((u) => u.id === selectedUserId) ?? null,
    [allUsers, selectedUserId]
  );

  const selectedUserTransactions = useMemo(() => {
    if (!selectedUser) return [];
    return allTransactions
      .filter((tx) => tx.user_id === selectedUser.id)
      .slice(0, 8);
  }, [allTransactions, selectedUser]);

  const openUserDetail = (u: UserProfile) => {
    setSelectedUserId(u.id);
    setAdjustBucket('deposit');
    setAdjustOp('add');
    setAdjustAmount('');
    setAdjustReason('');
    setAdjustError(null);
    setBanError(null);
    setBanModalOpen(false);
    setConfirmAdjustOpen(false);
    setConfirmUnbanOpen(false);
  };

  const handleCopy = async (key: string, value: string, label: string) => {
    if (!value) return;
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      showToast(`${label} কপি হয়েছে: ${value}`, 'success');
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    }
  };

  const handleRequestAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setAdjustError(null);

    const parsedAmount = Math.round(Number(adjustAmount) || 0);
    if (parsedAmount <= 0) {
      setAdjustError('Enter a valid amount greater than ৳0.');
      return;
    }

    const bucketBalance =
      adjustBucket === 'deposit'
        ? selectedUser.deposit_balance
        : selectedUser.winnings_balance;

    if (adjustOp === 'deduct' && parsedAmount > bucketBalance) {
      setAdjustError(
        `Cannot deduct ${formatCurrency(parsedAmount)} — available ${
          adjustBucket === 'deposit' ? 'Deposit' : 'Winnings'
        } balance is ${formatCurrency(bucketBalance)}.`
      );
      return;
    }

    if (!adjustReason.trim()) {
      setAdjustError('Please enter a mandatory reason (e.g. Bonus, Correction, Penalty).');
      return;
    }

    setConfirmAdjustOpen(true);
  };

  const handleConfirmAdjust = async () => {
    if (!selectedUser || actionBusy) return;
    setActionBusy(true);
    setAdjustError(null);
    try {
      const parsedAmount = Math.round(Number(adjustAmount) || 0);
      const res = await adminAdjustUserBalance({
        user_id: selectedUser.id,
        wallet_bucket: adjustBucket,
        operation: adjustOp,
        amount: parsedAmount,
        reason: adjustReason.trim(),
      });
      setConfirmAdjustOpen(false);
      if (res.ok) {
        setAdjustAmount('');
        setAdjustReason('');
        setAdjustError(null);
      } else {
        setAdjustError(res.error ?? 'Could not adjust player balance.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmBan = async () => {
    if (!selectedUser || actionBusy) return;
    const cleanReason = banReasonInput.trim();
    setActionBusy(true);
    setBanError(null);
    try {
      const res = await adminToggleUserBan(selectedUser.id, true, cleanReason);
      if (res.ok) {
        setBanModalOpen(false);
        setBanError(null);
      } else {
        setBanError(res.error ?? 'Could not ban player.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmUnban = async () => {
    if (!selectedUser || actionBusy) return;
    setActionBusy(true);
    setBanError(null);
    try {
      const res = await adminToggleUserBan(selectedUser.id, false, '');
      setConfirmUnbanOpen(false);
      if (!res.ok) {
        setBanError(res.error ?? 'Could not unban player.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const isViewingSelfAdmin = Boolean(
    selectedUser && currentAdmin && selectedUser.id === currentAdmin.id
  );

  return (
    <AdminLayout
      title="Users"
      subtitle="Player Directory, Balance & Bans"
      headerRight={
        <button
          type="button"
          onClick={() => void refreshUsers()}
          disabled={usersLoading}
          aria-label="Refresh users"
          className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-60 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by UID, Name, Phone, Email, or IGN..."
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

      {/* 3 Clean Filter Pills: All | Active | Banned */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            {
              id: 'all' as UserFilter,
              label: 'All',
              count: counts.all,
              activeCls: 'bg-indigo-600 text-white border-indigo-600',
            },
            {
              id: 'active' as UserFilter,
              label: 'Active',
              count: counts.active,
              activeCls: 'bg-emerald-600 text-white border-emerald-600',
            },
            {
              id: 'banned' as UserFilter,
              label: 'Banned',
              count: counts.banned,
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

      {/* Player List Cards */}
      {usersLoading && allUsers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center space-y-2">
          <div className="w-7 h-7 mx-auto rounded-full border-2 border-slate-200 border-t-indigo-600 animate-spin" />
          <p className="text-xs font-bold text-slate-500">
            Loading players from Supabase...
          </p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-800">No players found</p>
          <p className="font-bangla text-xs text-slate-500">
            অন্য নাম, UID বা ফোন নাম্বার দিয়ে সার্চ করে দেখুন।
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredUsers.map((player) => {
            const totalWallet =
              player.deposit_balance + player.winnings_balance;
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => openUserDetail(player)}
                className="w-full bg-white hover:border-indigo-300 rounded-2xl border border-slate-200/80 p-3.5 text-left shadow-2xs transition-all cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    user={player}
                    size="md"
                    className={
                      player.is_banned
                        ? 'ring-2 ring-rose-300 opacity-85'
                        : 'ring-1 ring-slate-200'
                    }
                    fallbackClassName={
                      player.is_banned
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-indigo-50 text-indigo-700'
                    }
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-extrabold text-slate-900 truncate">
                        {player.full_name}
                      </p>
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-extrabold tabular-nums">
                        UID #{player.uid_code}
                      </span>
                      {player.role === 'admin' && (
                        <span className="px-1.5 py-0.5 rounded-md bg-indigo-600 text-white text-[9.5px] font-extrabold">
                          ADMIN
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          player.is_banned
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {player.is_banned ? 'Banned' : 'Active'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {player.matches_played} Matches / {player.matches_won}{' '}
                        Wins
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(totalWallet)}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400">
                    Total Balance
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ==================== USER DETAIL MODAL / SHEET ==================== */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Player Details"
        >
          <div className="w-full max-w-lg max-h-[92vh] bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-200/80 px-5 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  user={selectedUser}
                  size="md"
                  className={
                    selectedUser.is_banned
                      ? 'ring-2 ring-rose-300'
                      : 'ring-2 ring-emerald-500/20'
                  }
                  fallbackClassName={
                    selectedUser.is_banned
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-indigo-600 text-white'
                  }
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-sm font-extrabold text-slate-900 truncate">
                      {selectedUser.full_name}
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10.5px] font-extrabold tabular-nums">
                      UID #{selectedUser.uid_code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                aria-label="Close player details"
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Banned Alert Banner */}
              {selectedUser.is_banned && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
                  <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-extrabold text-rose-900">
                      🚫 Account Banned
                    </p>
                    <p className="font-bangla text-rose-800 mt-0.5">
                      কারণ: {selectedUser.ban_reason || 'Rule violation'}
                    </p>
                  </div>
                </div>
              )}

              {/* 1. Player Info & Stats */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Deposit Balance
                    </p>
                    <p className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatCurrency(selectedUser.deposit_balance)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">
                      Winnings Balance
                    </p>
                    <p className="text-lg font-extrabold text-emerald-900 tabular-nums mt-0.5">
                      {formatCurrency(selectedUser.winnings_balance)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Phone Number
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('phone', selectedUser.phone, 'Phone')
                      }
                      className="mt-0.5 inline-flex items-center gap-1 font-extrabold text-blue-700 hover:text-blue-900 tabular-nums cursor-pointer"
                    >
                      <span>{selectedUser.phone}</span>
                      {copiedKey === 'phone' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Matches / Wins
                    </p>
                    <p className="mt-0.5 font-extrabold text-slate-900 tabular-nums">
                      {selectedUser.matches_played} Played ·{' '}
                      {selectedUser.matches_won} Won
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      eFootball IGN
                    </p>
                    <p className="mt-0.5 font-extrabold text-slate-900 truncate">
                      {selectedUser.efootball_ign || 'Not set'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Owner ID
                    </p>
                    {selectedUser.owner_id ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'ownerId',
                            selectedUser.owner_id,
                            'Owner ID'
                          )
                        }
                        className="mt-0.5 inline-flex items-center gap-1 font-extrabold text-blue-700 hover:text-blue-900 tabular-nums cursor-pointer"
                      >
                        <span>{selectedUser.owner_id}</span>
                        {copiedKey === 'ownerId' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    ) : (
                      <p className="mt-0.5 font-bold text-slate-400">Not set</p>
                    )}
                  </div>
                </div>
              </section>

              {/* 2. Manual Balance Adjust (+ Add / - Deduct) */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                      Manual Balance Adjust
                    </h3>
                    <p className="font-bangla text-[11px] text-slate-500">
                      ব্যালেন্স যোগ বা বিয়োগ করুন (অডিট লগে সেভ হবে)
                    </p>
                  </div>
                </div>

                <form onSubmit={handleRequestAdjust} className="space-y-3">
                  {/* Wallet Bucket */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustBucket('deposit');
                        setAdjustError(null);
                      }}
                      className={`h-10 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                        adjustBucket === 'deposit'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      Deposit Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustBucket('winnings');
                        setAdjustError(null);
                      }}
                      className={`h-10 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                        adjustBucket === 'winnings'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      Winnings Balance
                    </button>
                  </div>

                  {/* Operation (+ Add / - Deduct) + Amount */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustOp('add');
                          setAdjustError(null);
                        }}
                        className={`h-9 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          adjustOp === 'add'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustOp('deduct');
                          setAdjustError(null);
                        }}
                        className={`h-9 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          adjustOp === 'deduct'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                        <span>Deduct</span>
                      </button>
                    </div>

                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={adjustAmount}
                      onChange={(e) => {
                        setAdjustAmount(e.target.value);
                        setAdjustError(null);
                      }}
                      placeholder="Amount (৳)"
                      className="h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Quick Reason Chips + Input */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      {ADJUST_REASON_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setAdjustReason(chip);
                            setAdjustError(null);
                          }}
                          className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                            adjustReason === chip
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      maxLength={100}
                      value={adjustReason}
                      onChange={(e) => {
                        setAdjustReason(e.target.value);
                        setAdjustError(null);
                      }}
                      placeholder="Mandatory reason (e.g. Bonus, Correction, Penalty)"
                      className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {adjustError && (
                    <p
                      role="alert"
                      className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
                    >
                      {adjustError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={actionBusy}
                    className={`w-full h-11 rounded-xl font-extrabold text-xs text-white shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      adjustOp === 'add'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    {actionBusy
                      ? 'Processing...'
                      : adjustOp === 'add'
                        ? '+ Add Balance to Player'
                        : '- Deduct Balance from Player'}
                  </button>
                </form>
              </section>

              {/* 3. Ban / Unban Player */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Account Status Control
                </h3>
                {banError && !banModalOpen && (
                  <p
                    role="alert"
                    className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
                  >
                    {banError}
                  </p>
                )}
                {isViewingSelfAdmin ? (
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs font-bold text-indigo-800 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>This is your current Admin account (cannot be banned).</span>
                  </div>
                ) : selectedUser.is_banned ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setBanError(null);
                      setConfirmUnbanOpen(true);
                    }}
                    className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionBusy ? 'Processing...' : '✅ Unban Player'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => {
                      setBanError(null);
                      setBanReasonInput(BAN_REASON_CHIPS[0]);
                      setBanModalOpen(true);
                    }}
                    className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Ban className="w-4 h-4" />
                    <span>🚫 Ban Player</span>
                  </button>
                )}
              </section>

              {/* 4. Recent Wallet Transactions */}
              <section className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Recent Wallet Transactions ({selectedUserTransactions.length})
                </h3>

                {selectedUserTransactions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">
                    No wallet transactions yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedUserTransactions.map((tx) => {
                      const isCredit =
                        tx.type === 'deposit' || tx.type === 'winnings';
                      const Icon =
                        tx.type === 'deposit'
                          ? ArrowDownLeft
                          : tx.type === 'withdraw'
                            ? ArrowUpRight
                            : tx.type === 'winnings'
                              ? Trophy
                              : Wallet;
                      return (
                        <div
                          key={tx.id}
                          className="py-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isCredit
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {tx.title}
                              </p>
                              <p className="text-[10.5px] text-slate-400 tabular-nums">
                                {formatDhakaDateTime(tx.created_at)} ·{' '}
                                <span className="capitalize">{tx.status}</span>
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-extrabold tabular-nums shrink-0 ${
                              isCredit ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(tx.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog: Manual Balance Adjust */}
      <ConfirmDialog
        open={confirmAdjustOpen && Boolean(selectedUser)}
        title={
          adjustOp === 'add'
            ? `Add ${formatCurrency(Number(adjustAmount) || 0)}?`
            : `Deduct ${formatCurrency(Number(adjustAmount) || 0)}?`
        }
        description={
          selectedUser
            ? `${adjustOp === 'add' ? 'Credit' : 'Deduct'} ${formatCurrency(
                Number(adjustAmount) || 0
              )} ${adjustOp === 'add' ? 'to' : 'from'} ${
                selectedUser.full_name
              } (UID #${selectedUser.uid_code})'s ${
                adjustBucket === 'deposit'
                  ? 'Deposit Balance'
                  : 'Winnings Balance'
              }. Reason: "${adjustReason.trim()}".`
            : ''
        }
        confirmLabel={adjustOp === 'add' ? 'Confirm Add' : 'Confirm Deduct'}
        tone={adjustOp === 'add' ? 'success' : 'danger'}
        onConfirm={handleConfirmAdjust}
        onCancel={() => setConfirmAdjustOpen(false)}
      />

      {/* Confirmation Dialog: Unban Player */}
      <ConfirmDialog
        open={confirmUnbanOpen && Boolean(selectedUser)}
        title={`Unban ${selectedUser?.full_name ?? 'Player'}?`}
        description="This player will immediately regain access to join matches and submit withdrawal requests."
        confirmLabel="✅ Unban Player"
        tone="success"
        onConfirm={handleConfirmUnban}
        onCancel={() => setConfirmUnbanOpen(false)}
      />

      {/* Ban Player Reason Modal */}
      {banModalOpen && selectedUser && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-player-title"
        >
          <div className="w-full max-w-[380px] bg-white rounded-3xl shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="ban-player-title"
                  className="text-base font-extrabold text-slate-900"
                >
                  🚫 Ban {selectedUser.full_name}?
                </h3>
                <p className="font-bangla text-xs text-slate-500 mt-0.5">
                  UID #{selectedUser.uid_code} · ব্যান করলে ম্যাচে জয়েন ও উইথড্র
                  বন্ধ হয়ে যাবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBanModalOpen(false)}
                aria-label="Close ban modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="block font-bangla text-xs font-extrabold text-slate-700">
                ব্যান করার কারণ সিলেক্ট করুন বা লিখুন:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {BAN_REASON_CHIPS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setBanReasonInput(reason)}
                    className={`font-bangla h-8 px-3 rounded-xl border text-[11.5px] font-bold transition-colors cursor-pointer ${
                      banReasonInput === reason
                        ? 'bg-rose-600 border-rose-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={140}
                value={banReasonInput}
                onChange={(e) => {
                  setBanReasonInput(e.target.value);
                  setBanError(null);
                }}
                placeholder="কারণ লিখুন..."
                className="font-bangla w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-rose-500"
              />
            </div>

            {banError && (
              <p
                role="alert"
                className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
              >
                {banError}
              </p>
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setBanModalOpen(false)}
                className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-bangla font-bold text-xs cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleConfirmBan()}
                className="flex-[1.3] h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-rose-600/20 cursor-pointer disabled:cursor-not-allowed"
              >
                {actionBusy ? 'Banning...' : '🚫 Confirm Ban'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
