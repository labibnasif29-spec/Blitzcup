import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Copy,
  History,
  Info,
  Plus,
  Trophy,
  Wallet,
} from 'lucide-react';
import { PaymentMethodLogo } from '../components/PaymentMethodLogo';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import type { PaymentMethod, TransactionType } from '../types';
import {
  copyToClipboard,
  formatBDT,
  formatCurrency,
  formatDhakaDateTime,
  isValidBDPhone,
  sanitizeDigits,
} from '../utils/format';

type WalletTab = 'deposit' | 'withdraw' | 'history';
type HistoryFilter = 'all' | TransactionType;

const PAYMENT_METHODS: PaymentMethod[] = ['bkash', 'nagad', 'rocket'];

const HISTORY_FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'deposit', label: 'Deposits' },
  { id: 'withdraw', label: 'Withdrawals' },
  { id: 'match_fee', label: 'Match Fees' },
  { id: 'winnings', label: 'Winnings' },
];

export function WalletPage() {
  const navigate = useNavigate();
  const {
    user,
    totalBalance,
    transactions,
    walletLoading,
    walletError,
    settings,
    submitDeposit,
    submitWithdraw,
    refreshProfile,
    refreshWallet,
    showToast,
  } = useApp();

  useEffect(() => {
    void refreshProfile();
    void refreshWallet();
  }, [refreshProfile, refreshWallet]);

  const [activeTab, setActiveTab] = useState<WalletTab>('deposit');

  // Deposit flow state
  const [depositStep, setDepositStep] = useState<1 | 2>(1);
  const [depositMethod, setDepositMethod] = useState<PaymentMethod>('nagad');
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState<string>(user?.phone ?? '');
  const [trxId, setTrxId] = useState<string>('');
  const [depositError, setDepositError] = useState<string | null>(null);
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  // Withdraw flow state
  const [withdrawMethod, setWithdrawMethod] = useState<PaymentMethod>('bkash');
  const [withdrawNumber, setWithdrawNumber] = useState<string>(user?.phone ?? '');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  // History filter
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');

  const filteredTransactions = useMemo(() => {
    if (historyFilter === 'all') return transactions;
    return transactions.filter((tx) => tx.type === historyFilter);
  }, [transactions, historyFilter]);

  if (!user) return null;

  const baseDepositConfig = APP_CONFIG.paymentMethods[depositMethod];
  const liveMethodConfig = settings.payment.methods[depositMethod];
  const selectedDepositConfig = {
    ...baseDepositConfig,
    adminNumber: liveMethodConfig.adminNumber,
    accountType: liveMethodConfig.accountType,
  };
  const minDeposit = settings.payment.minDeposit;
  const maxDeposit = settings.payment.maxDeposit;
  const minWithdraw = settings.payment.minWithdraw;
  const maxWithdraw = settings.payment.maxWithdraw;

  const handleDepositContinue = (e: React.FormEvent) => {
    e.preventDefault();
    setDepositError(null);
    const amount = Number(depositAmount);
    if (!Number.isFinite(amount) || amount < minDeposit) {
      setDepositError(`Minimum deposit amount is ${minDeposit} TK.`);
      return;
    }
    if (amount > maxDeposit) {
      setDepositError(`Maximum deposit amount is ${maxDeposit} TK.`);
      return;
    }
    setDepositStep(2);
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingDeposit) return;
    setDepositError(null);

    if (!isValidBDPhone(senderNumber)) {
      setDepositError('Enter a valid 11-digit BD number (01XXXXXXXXX).');
      return;
    }
    const cleanTrx = trxId.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,20}$/.test(cleanTrx)) {
      setDepositError('Enter a valid TrxID (6–20 letters/numbers).');
      return;
    }

    setSubmittingDeposit(true);
    try {
      const res = await submitDeposit({
        method: depositMethod,
        amount: Number(depositAmount),
        sender_number: senderNumber,
        trx_id: cleanTrx,
      });

      if (!res.ok) {
        setDepositError(res.error ?? 'Failed to submit deposit request.');
        return;
      }

      // Reset deposit form and jump to History so user sees their pending deposit
      setDepositAmount('');
      setTrxId('');
      setDepositStep(1);
      setHistoryFilter('deposit');
      setActiveTab('history');
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingWithdraw) return;
    setWithdrawError(null);

    if (user.is_banned) {
      const reasonText = user.ban_reason?.trim() || 'Rule violation';
      setWithdrawError(
        `🚫 আপনার অ্যাকাউন্টটি ব্যান করা হয়েছে (কারণ: ${reasonText})। টাকা উত্তোলন করতে পারবেন না — সাপোর্টে যোগাযোগ করুন।`
      );
      return;
    }

    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount < minWithdraw) {
      setWithdrawError(`Minimum withdrawal amount is ${minWithdraw} TK.`);
      return;
    }
    if (amount > maxWithdraw) {
      setWithdrawError(`Maximum withdrawal amount is ${maxWithdraw} TK.`);
      return;
    }
    if (amount > user.winnings_balance) {
      setWithdrawError(
        `You can only withdraw from Winnings Balance (${formatCurrency(user.winnings_balance)}).`
      );
      return;
    }
    if (!isValidBDPhone(withdrawNumber)) {
      setWithdrawError('Enter a valid 11-digit BD receiver number (01XXXXXXXXX).');
      return;
    }

    setSubmittingWithdraw(true);
    try {
      const res = await submitWithdraw({
        method: withdrawMethod,
        amount,
        receiver_number: withdrawNumber,
      });

      if (!res.ok) {
        setWithdrawError(res.error ?? 'Failed to request withdrawal.');
        return;
      }

      setWithdrawAmount('');
      setHistoryFilter('withdraw');
      setActiveTab('history');
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleCopyAdminNumber = async () => {
    const ok = await copyToClipboard(selectedDepositConfig.adminNumber);
    if (ok) {
      showToast(
        `${selectedDepositConfig.label} number copied: ${selectedDepositConfig.adminNumber}`,
        'success'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#000000] text-white pb-10">
      {/* Pure Black Top Bar */}
      <header className="sticky top-0 z-30 bg-[#000000]/95 backdrop-blur-md px-3 h-14 flex items-center gap-2 border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-base font-bold text-white tracking-tight">
          Add Money
        </h1>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* White Elevated Balance Card */}
        <section className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">
                Available Balance
              </p>
              <p className="text-2xl font-extrabold text-slate-950 tracking-tight leading-tight tabular-nums">
                {formatBDT(totalBalance)}
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              Withdrawable:{' '}
              <strong className="text-emerald-700">
                {formatCurrency(user.winnings_balance)}
              </strong>
            </span>
            <span>
              Lifetime Winnings:{' '}
              <strong className="text-slate-900">
                {formatCurrency(user.lifetime_winnings)}
              </strong>
            </span>
          </div>
        </section>

        {/* 3-Tab Switcher */}
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-neutral-900 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setActiveTab('deposit');
              setDepositError(null);
            }}
            className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'deposit'
                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
            <span>Deposit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('withdraw');
              setWithdrawError(null);
            }}
            className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'withdraw'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <span>Withdraw</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>

        {/* ==================== DEPOSIT TAB ==================== */}
        {activeTab === 'deposit' && depositStep === 1 && (
          <form onSubmit={handleDepositContinue} className="space-y-4">
            {/* White Card 1: Select Payment Method */}
            <section className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl space-y-3">
              <h2 className="text-sm font-extrabold text-slate-900">
                Select Payment Method
              </h2>

              <div className="grid grid-cols-3 gap-2.5">
                {PAYMENT_METHODS.map((method) => {
                  const cfg = APP_CONFIG.paymentMethods[method];
                  const selected = depositMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setDepositMethod(method)}
                      className={`relative p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                        selected
                          ? 'bg-slate-100 border-slate-900 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {selected && (
                        <span
                          aria-label="Selected"
                          className="absolute top-2 right-2 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <PaymentMethodLogo method={method} />
                      <span className="text-xs font-bold text-slate-900">
                        {cfg.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* White Card 2: + Deposit Amount */}
            <section className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl space-y-4">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-600 stroke-[3]" />
                <span>Deposit Amount</span>
              </h2>

              <div>
                <label
                  htmlFor="deposit-amount-input"
                  className="block text-xs font-bold text-slate-600 mb-1.5"
                >
                  Amount (৳)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-slate-500">
                    ৳
                  </span>
                  <input
                    id="deposit-amount-input"
                    type="number"
                    inputMode="numeric"
                    min={minDeposit}
                    max={maxDeposit}
                    value={depositAmount}
                    onChange={(e) => {
                      setDepositAmount(e.target.value);
                      setDepositError(null);
                    }}
                    placeholder="Enter amount"
                    className="w-full h-13 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-lg font-extrabold text-slate-900 placeholder:text-slate-400 placeholder:font-medium placeholder:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 tabular-nums"
                  />
                </div>
              </div>

              {/* Quick Chips */}
              <div className="grid grid-cols-4 gap-2">
                {APP_CONFIG.quickDepositChips.map((chip) => {
                  const isChosen = Number(depositAmount) === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setDepositAmount(String(chip));
                        setDepositError(null);
                      }}
                      className={`h-10 rounded-xl text-xs font-extrabold tabular-nums border transition-all cursor-pointer ${
                        isChosen
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      ৳{chip}
                    </button>
                  );
                })}
              </div>

              {/* Soft Amber Notice */}
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tracking-wide flex items-center justify-center gap-1.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  MINIMUM DEPOSIT {minDeposit} TK · MAX {maxDeposit} TK
                </span>
              </div>

              {depositError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{depositError}</span>
                </div>
              )}

              {/* Full-width Red Continue Button */}
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 transition-all cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </section>
          </form>
        )}

        {/* ==================== DEPOSIT STEP 2 ==================== */}
        {activeTab === 'deposit' && depositStep === 2 && (
          <form onSubmit={handleDepositSubmit} className="space-y-4">
            <section className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setDepositStep(1);
                    setDepositError(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Change Amount
                </button>
                <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full tabular-nums">
                  {selectedDepositConfig.label} · {formatCurrency(Number(depositAmount))}
                </span>
              </div>

              {/* Copyable Admin MFS Number */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {selectedDepositConfig.label} ({selectedDepositConfig.accountType}) Number
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Send Money Only
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xl font-extrabold text-slate-950 tracking-wide tabular-nums">
                    {selectedDepositConfig.adminNumber}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyAdminNumber}
                    className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                </div>
              </div>

              {/* Send Money Steps */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-900">
                  How to Send Money
                </p>
                <ol className="space-y-1.5">
                  {selectedDepositConfig.steps.map((stepText, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span>{stepText}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Sender BD Number */}
              <div>
                <label
                  htmlFor="dep-sender-phone"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Sender {selectedDepositConfig.label} Number
                </label>
                <div className="flex items-center h-12 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600">
                  <span className="h-full px-3 flex items-center bg-slate-100 border-r border-slate-200 text-sm font-bold text-slate-700">
                    +88
                  </span>
                  <input
                    id="dep-sender-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={senderNumber}
                    onChange={(e) => {
                      setSenderNumber(sanitizeDigits(e.target.value, 11));
                      setDepositError(null);
                    }}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-full px-3 bg-transparent text-sm font-semibold text-slate-900 focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              {/* TrxID Input */}
              <div>
                <label
                  htmlFor="dep-trx-id"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Transaction ID (TrxID)
                </label>
                <input
                  id="dep-trx-id"
                  type="text"
                  value={trxId}
                  onChange={(e) => {
                    setTrxId(e.target.value.toUpperCase());
                    setDepositError(null);
                  }}
                  placeholder="e.g. NGD83A91K2"
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold uppercase tracking-wider text-slate-900 placeholder:text-slate-400 placeholder:normal-case placeholder:font-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11.5px] text-amber-900 leading-relaxed">
                Deposits are verified manually by admin. Your balance updates once status changes from <strong>Pending</strong> to <strong>Approved</strong>.
              </div>

              {depositError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{depositError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingDeposit}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 active:scale-[0.99] text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {submittingDeposit ? 'Submitting...' : 'Submit Deposit Verification'}
              </button>
            </section>
          </form>
        )}

        {/* ==================== WITHDRAW TAB ==================== */}
        {activeTab === 'withdraw' && (
          <form onSubmit={handleWithdrawSubmit} className="space-y-4">
            <section className="bg-white text-slate-900 rounded-2xl p-4 shadow-xl space-y-4">
              {user.is_banned && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="font-bangla text-xs font-bold leading-relaxed">
                    🚫 আপনার অ্যাকাউন্টটি ব্যান করা হয়েছে (কারণ:{' '}
                    {user.ban_reason || 'Rule violation'})। ব্যান অবস্থায় টাকা উত্তোলন বন্ধ রয়েছে।
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Withdrawable Winnings
                  </p>
                  <p className="text-xl font-extrabold text-emerald-950 tabular-nums mt-0.5">
                    {formatCurrency(user.winnings_balance)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setWithdrawAmount(
                      String(Math.min(user.winnings_balance, maxWithdraw))
                    )
                  }
                  disabled={user.winnings_balance < minWithdraw}
                  className="h-9 px-3 rounded-xl bg-emerald-600 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  Use Max
                </button>
              </div>

              <p className="text-[11.5px] text-slate-500 leading-relaxed">
                Only <strong>Winnings Balance</strong> can be withdrawn. Deposit Balance ({formatCurrency(user.deposit_balance)}) is reserved for tournament entries.
              </p>

              {/* Payment Method */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Receive Payout Via
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const cfg = APP_CONFIG.paymentMethods[method];
                    const selected = withdrawMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setWithdrawMethod(method)}
                        className={`relative p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          selected
                            ? 'bg-slate-100 border-slate-900'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                        <PaymentMethodLogo method={method} />
                        <span className="text-xs font-bold text-slate-900">
                          {cfg.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Receiver BD Number */}
              <div>
                <label
                  htmlFor="withdraw-phone"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Receiver {APP_CONFIG.paymentMethods[withdrawMethod].label} Number
                </label>
                <div className="flex items-center h-12 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-900/15 focus-within:border-slate-900">
                  <span className="h-full px-3 flex items-center bg-slate-100 border-r border-slate-200 text-sm font-bold text-slate-700">
                    +88
                  </span>
                  <input
                    id="withdraw-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={11}
                    value={withdrawNumber}
                    onChange={(e) => {
                      setWithdrawNumber(sanitizeDigits(e.target.value, 11));
                      setWithdrawError(null);
                    }}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-full px-3 bg-transparent text-sm font-semibold text-slate-900 focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              {/* Amount */}
              <div>
                <label
                  htmlFor="withdraw-amount"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Withdraw Amount (৳)
                </label>
                <input
                  id="withdraw-amount"
                  type="number"
                  inputMode="numeric"
                  min={minWithdraw}
                  max={Math.min(user.winnings_balance, maxWithdraw)}
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value);
                    setWithdrawError(null);
                  }}
                  placeholder={`Minimum ${minWithdraw} TK`}
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-base font-extrabold text-slate-900 placeholder:text-slate-400 placeholder:font-normal placeholder:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 tabular-nums"
                />
              </div>

              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tracking-wide text-center">
                MIN WITHDRAW {minWithdraw} TK · MAX {maxWithdraw} TK · WINNINGS ONLY
              </div>

              {withdrawError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{withdrawError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingWithdraw}
                className="w-full h-12 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:bg-slate-400 active:scale-[0.99] text-white font-extrabold text-sm transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {submittingWithdraw ? 'Submitting...' : 'Request Withdrawal'}
              </button>
            </section>
          </form>
        )}

        {/* ==================== HISTORY TAB ==================== */}
        {activeTab === 'history' && (
          <section className="space-y-3">
            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {HISTORY_FILTERS.map((f) => {
                const active = historyFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHistoryFilter(f.id)}
                    className={`h-9 px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-white'
                        : 'bg-neutral-900 text-neutral-300 border border-white/10 hover:bg-neutral-800'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {walletError && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{walletError}</span>
              </div>
            )}

            {walletLoading && transactions.length === 0 ? (
              <div className="bg-white text-slate-900 rounded-2xl p-8 text-center shadow-xl">
                <History className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-pulse" />
                <p className="text-sm font-bold text-slate-800">
                  Loading wallet history...
                </p>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="bg-white text-slate-900 rounded-2xl p-8 text-center shadow-xl">
                <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-800">
                  No transactions found
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Your deposits, withdrawals, match fees, and winnings will appear here.
                </p>
              </div>
            ) : (
              <div className="bg-white text-slate-900 rounded-2xl shadow-xl divide-y divide-slate-100 overflow-hidden">
                {filteredTransactions.map((tx) => {
                  const isCredit =
                    tx.type === 'deposit' || tx.type === 'winnings';
                  const StatusTone =
                    tx.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : tx.status === 'pending'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200';

                  const IconBox =
                    tx.type === 'deposit'
                      ? { Icon: ArrowDownLeft, cls: 'bg-emerald-50 text-emerald-600' }
                      : tx.type === 'withdraw'
                        ? { Icon: ArrowUpRight, cls: 'bg-rose-50 text-rose-600' }
                        : tx.type === 'winnings'
                          ? { Icon: Trophy, cls: 'bg-amber-50 text-amber-600' }
                          : { Icon: Wallet, cls: 'bg-indigo-50 text-indigo-600' };

                  const Icon = IconBox.Icon;

                  return (
                    <div
                      key={tx.id}
                      className="p-4 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${IconBox.cls}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 leading-snug">
                            {tx.title}
                          </p>
                          {tx.subtitle && (
                            <p className="text-[11px] text-slate-500 mt-0.5 break-all">
                              {tx.subtitle}
                            </p>
                          )}
                          <p className="text-[10.5px] text-slate-400 mt-1">
                            {formatDhakaDateTime(tx.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                        <span
                          className={`text-sm font-extrabold tabular-nums ${
                            isCredit ? 'text-emerald-600' : 'text-slate-900'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatCurrency(tx.amount)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${StatusTone}`}
                        >
                          {tx.type === 'withdraw' && tx.status === 'approved'
                            ? 'paid'
                            : tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
