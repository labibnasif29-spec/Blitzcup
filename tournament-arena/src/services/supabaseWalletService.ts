import { isSupabaseConfigured, supabase } from '../config/supabase';
import type {
  DepositPayload,
  PaymentMethod,
  TransactionStatus,
  TransactionType,
  WalletTransaction,
  WithdrawPayload,
} from '../types';
import { isValidBDPhone } from '../utils/format';
import type { ServiceResult } from './arenaService';

/* ==================== EXACT SUPABASE COLUMN LISTS ==================== */

export const DEPOSITS_SELECT_COLUMNS =
  'id, user_id, method, amount, sender_number, trx_id, status, admin_note, processed_by, processed_at, created_at';

export const WITHDRAWALS_SELECT_COLUMNS =
  'id, user_id, method, amount, receiver_number, status, admin_note, processed_by, processed_at, created_at';

export const WALLET_TRANSACTIONS_SELECT_COLUMNS =
  'id, user_id, type, wallet_bucket, amount, description, reference_id, created_at';

interface SupabaseDepositRow {
  id: string;
  user_id: string;
  method: string;
  amount: number | string;
  sender_number: string | null;
  trx_id: string | null;
  status: string | null;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
}

interface SupabaseWithdrawalRow {
  id: string;
  user_id: string;
  method: string;
  amount: number | string;
  receiver_number: string | null;
  status: string | null;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
}

interface SupabaseWalletTxRow {
  id: string;
  user_id: string;
  type: string;
  wallet_bucket: string | null;
  amount: number | string;
  description: string | null;
  reference_id: string | null;
  created_at: string;
}

export interface WalletLimits {
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  maxWithdraw: number;
}

export interface LiveWalletSnapshot {
  /** Logged-in user's full wallet history (deposits + withdrawals + wallet_transactions) */
  transactions: WalletTransaction[];
  /** Admin queue list (all deposits + all withdrawals across users) */
  allTransactions: WalletTransaction[];
}

/* ==================== STRICT SUPABASE CHECK CONSTRAINT TYPES ==================== */

export type SupabasePaymentMethod = 'bKash' | 'Nagad' | 'Rocket';
export type SupabaseDepositStatus = 'pending' | 'approved' | 'rejected';
export type SupabaseWithdrawalStatus = 'pending' | 'paid' | 'rejected';
export type SupabaseWalletTransactionType =
  | 'deposit'
  | 'withdraw'
  | 'withdraw_refund'
  | 'match_join'
  | 'match_win'
  | 'match_refund'
  | 'referral_bonus'
  | 'admin_adjust';
export type SupabaseWalletBucket = 'deposit' | 'winnings' | 'mixed';

/* ==================== VALIDATION & MAPPING HELPERS ==================== */

const UI_TO_SUPABASE_METHOD: Record<PaymentMethod, SupabasePaymentMethod> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
};

const METHOD_LABELS: Record<PaymentMethod, SupabasePaymentMethod> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
};

function toSafeNumber(value: number | string | null | undefined, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Strictly maps UI/input method to the exact case-sensitive Supabase enum:
 * 'bKash' | 'Nagad' | 'Rocket'
 */
function toSupabaseMethod(raw: string | null | undefined): SupabasePaymentMethod | null {
  const key = (raw || '').trim().toLowerCase();
  if (key === 'bkash') return UI_TO_SUPABASE_METHOD.bkash;
  if (key === 'nagad') return UI_TO_SUPABASE_METHOD.nagad;
  if (key === 'rocket') return UI_TO_SUPABASE_METHOD.rocket;
  return null;
}

/**
 * Maps Supabase method ('bKash' | 'Nagad' | 'Rocket') back to internal UI key ('bkash' | 'nagad' | 'rocket').
 */
function fromSupabaseMethod(raw: string | null | undefined): PaymentMethod {
  const key = (raw || '').trim().toLowerCase();
  if (key === 'nagad') return 'nagad';
  if (key === 'rocket') return 'rocket';
  return 'bkash';
}

function normalizeDepositStatus(raw: string | null | undefined): TransactionStatus {
  const lower = (raw || 'pending').trim().toLowerCase();
  if (lower === 'approved') return 'approved';
  if (lower === 'rejected') return 'rejected';
  return 'pending';
}

function normalizeWithdrawalStatus(raw: string | null | undefined): TransactionStatus {
  const lower = (raw || 'pending').trim().toLowerCase();
  if (lower === 'paid' || lower === 'approved') return 'approved';
  if (lower === 'rejected') return 'rejected';
  return 'pending';
}

function normalizeWalletTxType(
  rawType: string | null | undefined,
  walletBucket: string | null | undefined
): TransactionType {
  const t = (rawType || '').trim().toLowerCase();
  switch (t) {
    case 'deposit':
      return 'deposit';
    case 'withdraw':
      return 'withdraw';
    case 'match_join':
      return 'match_fee';
    case 'match_win':
    case 'match_refund':
    case 'withdraw_refund':
    case 'referral_bonus':
      return 'winnings';
    case 'admin_adjust':
      return walletBucket === 'deposit' ? 'deposit' : 'winnings';
    default:
      return walletBucket === 'deposit' ? 'deposit' : 'winnings';
  }
}

function extractPayoutTrxFromNote(note: string | null | undefined): string | undefined {
  if (!note) return undefined;
  const match = note.match(/Payout\s*TrxID:\s*([A-Za-z0-9_-]+)/i);
  return match?.[1]?.toUpperCase();
}

function mapDepositRow(row: SupabaseDepositRow): WalletTransaction {
  const method = fromSupabaseMethod(row.method);
  const status = normalizeDepositStatus(row.status);
  const label = METHOD_LABELS[method];
  const sender = row.sender_number?.trim() || undefined;
  const trx = row.trx_id?.trim() || undefined;
  const note = row.admin_note?.trim() || undefined;

  const parts: string[] = [];
  if (sender) parts.push(`From ${sender}`);
  if (trx) parts.push(`TrxID: ${trx}`);
  if (status === 'rejected' && note) parts.push(`Reason: ${note}`);

  return {
    id: row.id,
    user_id: row.user_id,
    type: 'deposit',
    amount: Math.max(0, Math.round(toSafeNumber(row.amount, 0))),
    status,
    method,
    sender_or_receiver_number: sender,
    trx_id: trx,
    admin_note: note,
    processed_at: row.processed_at || undefined,
    title: `${label} Deposit`,
    subtitle: parts.join(' • ') || undefined,
    created_at: row.created_at || new Date().toISOString(),
  };
}

function mapWithdrawalRow(row: SupabaseWithdrawalRow): WalletTransaction {
  const method = fromSupabaseMethod(row.method);
  const status = normalizeWithdrawalStatus(row.status);
  const label = METHOD_LABELS[method];
  const receiver = row.receiver_number?.trim() || undefined;
  const note = row.admin_note?.trim() || undefined;
  const payoutTrx = status === 'approved' ? extractPayoutTrxFromNote(note) : undefined;

  const parts: string[] = [];
  if (receiver) parts.push(`To ${receiver}`);
  if (payoutTrx) parts.push(`TrxID: ${payoutTrx}`);
  else if (status === 'rejected' && note) parts.push(`Reason: ${note} (Refunded)`);

  return {
    id: row.id,
    user_id: row.user_id,
    type: 'withdraw',
    amount: Math.max(0, Math.round(toSafeNumber(row.amount, 0))),
    status,
    method,
    sender_or_receiver_number: receiver,
    trx_id: payoutTrx,
    admin_note: note,
    processed_at: row.processed_at || undefined,
    refund_applied: status === 'rejected',
    title: `${label} Withdrawal`,
    subtitle: parts.join(' • ') || undefined,
    created_at: row.created_at || new Date().toISOString(),
  };
}

function mapWalletTxRow(row: SupabaseWalletTxRow): WalletTransaction {
  const txType = normalizeWalletTxType(row.type, row.wallet_bucket);
  const bucketLabel =
    row.wallet_bucket === 'deposit'
      ? 'Deposit Wallet'
      : row.wallet_bucket === 'winnings'
        ? 'Winnings Wallet'
        : row.wallet_bucket === 'mixed'
          ? 'Mixed Wallet'
          : undefined;

  const defaultTitle =
    txType === 'deposit'
      ? 'Deposit Credited'
      : txType === 'withdraw'
        ? 'Withdrawal Paid'
        : txType === 'match_fee'
          ? 'Match Entry Fee'
          : 'Winnings Credit';

  return {
    id: row.id,
    user_id: row.user_id,
    type: txType,
    amount: Math.abs(Math.round(toSafeNumber(row.amount, 0))),
    status: 'approved',
    title: row.description?.trim() || defaultTitle,
    subtitle: bucketLabel,
    created_at: row.created_at || new Date().toISOString(),
  };
}

function sortByCreatedDesc(list: WalletTransaction[]): WalletTransaction[] {
  return [...list].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/* ==================== SUPABASE WALLET SERVICE ==================== */

export const supabaseWalletService = {
  /**
   * Fetch live wallet data from `public.deposits`, `public.withdrawals`,
   * and `public.wallet_transactions`.
   * - Regular users load their own rows.
   * - Admins additionally populate `allTransactions` with all deposits & withdrawals
   *   for the Admin Money queue & Dashboard pending counters.
   */
  async fetchWalletData(
    currentUserId: string | null,
    isAdmin: boolean
  ): Promise<ServiceResult<LiveWalletSnapshot>> {
    if (!isSupabaseConfigured || !currentUserId) {
      return {
        ok: true,
        data: { transactions: [], allTransactions: [] },
      };
    }

    const depositsQuery = isAdmin
      ? supabase
          .from('deposits')
          .select(DEPOSITS_SELECT_COLUMNS)
          .order('created_at', { ascending: false })
      : supabase
          .from('deposits')
          .select(DEPOSITS_SELECT_COLUMNS)
          .eq('user_id', currentUserId)
          .order('created_at', { ascending: false });

    const withdrawalsQuery = isAdmin
      ? supabase
          .from('withdrawals')
          .select(WITHDRAWALS_SELECT_COLUMNS)
          .order('created_at', { ascending: false })
      : supabase
          .from('withdrawals')
          .select(WITHDRAWALS_SELECT_COLUMNS)
          .eq('user_id', currentUserId)
          .order('created_at', { ascending: false });

    const walletTxQuery = supabase
      .from('wallet_transactions')
      .select(WALLET_TRANSACTIONS_SELECT_COLUMNS)
      .eq('user_id', currentUserId)
      .order('created_at', { ascending: false });

    const [depositsRes, withdrawalsRes, walletTxRes] = await Promise.all([
      depositsQuery,
      withdrawalsQuery,
      walletTxQuery,
    ]);

    if (depositsRes.error) {
      return {
        ok: false,
        error: depositsRes.error.message || 'Could not load deposits from Supabase.',
      };
    }
    if (withdrawalsRes.error) {
      return {
        ok: false,
        error:
          withdrawalsRes.error.message ||
          'Could not load withdrawals from Supabase.',
      };
    }
    if (walletTxRes.error) {
      return {
        ok: false,
        error:
          walletTxRes.error.message ||
          'Could not load wallet transactions from Supabase.',
      };
    }

    const depositRows = Array.isArray(depositsRes.data)
      ? (depositsRes.data as SupabaseDepositRow[])
      : [];
    const withdrawalRows = Array.isArray(withdrawalsRes.data)
      ? (withdrawalsRes.data as SupabaseWithdrawalRow[])
      : [];
    const walletTxRows = Array.isArray(walletTxRes.data)
      ? (walletTxRes.data as SupabaseWalletTxRow[])
      : [];

    const mappedAllDeposits = depositRows.map(mapDepositRow);
    const mappedAllWithdrawals = withdrawalRows.map(mapWithdrawalRow);

    // Admin Money queue: all deposit & withdrawal requests across users
    const allTransactions = isAdmin
      ? sortByCreatedDesc([...mappedAllDeposits, ...mappedAllWithdrawals])
      : [];

    // User's own history: user's deposits + withdrawals + non-duplicate wallet_transactions
    const userDeposits = mappedAllDeposits.filter((d) => d.user_id === currentUserId);
    const userWithdrawals = mappedAllWithdrawals.filter(
      (w) => w.user_id === currentUserId
    );
    const requestIds = new Set<string>([
      ...userDeposits.map((d) => d.id),
      ...userWithdrawals.map((w) => w.id),
    ]);

    const extraLedgerItems = walletTxRows
      .filter((row) => !row.reference_id || !requestIds.has(row.reference_id))
      .map(mapWalletTxRow);

    const transactions = sortByCreatedDesc([
      ...userDeposits,
      ...userWithdrawals,
      ...extraLedgerItems,
    ]);

    return {
      ok: true,
      data: {
        transactions,
        allTransactions,
      },
    };
  },

  /**
   * User submits a manual deposit request into `public.deposits` (`status: 'pending'`).
   */
  async submitDeposit(
    userId: string,
    payload: DepositPayload,
    limits: WalletLimits
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const dbMethod = toSupabaseMethod(payload.method);
    if (!dbMethod) {
      return {
        ok: false,
        error: 'Please select a valid payment method (bKash, Nagad, or Rocket).',
      };
    }

    const cleanAmount = Math.round(Number(payload.amount));
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0 || cleanAmount < limits.minDeposit) {
      return {
        ok: false,
        error: `Minimum deposit amount is ${Math.max(1, limits.minDeposit)} TK.`,
      };
    }
    if (cleanAmount > limits.maxDeposit) {
      return {
        ok: false,
        error: `Maximum deposit amount is ${limits.maxDeposit} TK.`,
      };
    }

    const cleanSender = payload.sender_number.trim();
    if (!isValidBDPhone(cleanSender)) {
      return {
        ok: false,
        error: 'Enter a valid 11-digit BD sender number (01XXXXXXXXX).',
      };
    }

    const cleanTrx = payload.trx_id.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,20}$/.test(cleanTrx)) {
      return {
        ok: false,
        error: 'Enter a valid TrxID (6–20 letters/numbers).',
      };
    }

    const depositStatus: SupabaseDepositStatus = 'pending';
    const { data, error } = await supabase
      .from('deposits')
      .insert({
        user_id: userId,
        method: dbMethod,
        amount: cleanAmount,
        sender_number: cleanSender,
        trx_id: cleanTrx,
        status: depositStatus,
      })
      .select(DEPOSITS_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      const isDuplicate =
        error?.code === '23505' || /duplicate|unique/i.test(error?.message || '');
      return {
        ok: false,
        error: isDuplicate
          ? 'This Transaction ID (TrxID) has already been submitted.'
          : error?.message || 'Could not submit deposit request.',
      };
    }

    return {
      ok: true,
      data: mapDepositRow(data as SupabaseDepositRow),
    };
  },

  /**
   * User submits a withdrawal request via the `request_withdrawal` Supabase RPC.
   * The database RPC atomically validates balance/ban, deducts winnings_balance,
   * and inserts the pending withdrawal + ledger record under RLS-safe security.
   */
  async submitWithdraw(
    userId: string,
    payload: WithdrawPayload,
    limits: WalletLimits
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const dbMethod = toSupabaseMethod(payload.method);
    if (!dbMethod) {
      return {
        ok: false,
        error: 'Please select a valid payout method (bKash, Nagad, or Rocket).',
      };
    }

    const cleanAmount = Math.round(Number(payload.amount));
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0 || cleanAmount < limits.minWithdraw) {
      return {
        ok: false,
        error: `Minimum withdrawal amount is ${Math.max(1, limits.minWithdraw)} TK.`,
      };
    }
    if (cleanAmount > limits.maxWithdraw) {
      return {
        ok: false,
        error: `Maximum withdrawal amount is ${limits.maxWithdraw} TK.`,
      };
    }

    const cleanReceiver = payload.receiver_number.trim();
    if (!isValidBDPhone(cleanReceiver)) {
      return {
        ok: false,
        error: 'Enter a valid 11-digit BD receiver number (01XXXXXXXXX).',
      };
    }

    const { data: rpcData, error } = await supabase.rpc('request_withdrawal', {
      p_method: dbMethod,
      p_amount: cleanAmount,
      p_receiver_number: cleanReceiver,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not submit withdrawal request.',
      };
    }

    // Attempt to read back the newly inserted withdrawal row via SELECT (allowed by RLS)
    const returnedId =
      typeof rpcData === 'string'
        ? rpcData
        : rpcData && typeof rpcData === 'object' && 'id' in rpcData
          ? String((rpcData as { id: unknown }).id)
          : null;

    if (returnedId) {
      const { data: row } = await supabase
        .from('withdrawals')
        .select(WITHDRAWALS_SELECT_COLUMNS)
        .eq('id', returnedId)
        .maybeSingle();

      if (row) {
        return {
          ok: true,
          data: mapWithdrawalRow(row as SupabaseWithdrawalRow),
        };
      }
    }

    const uiMethod = fromSupabaseMethod(dbMethod);
    return {
      ok: true,
      data: {
        id: returnedId ?? `wd-${Date.now()}`,
        user_id: userId,
        type: 'withdraw',
        amount: cleanAmount,
        status: 'pending',
        method: uiMethod,
        sender_or_receiver_number: cleanReceiver,
        title: `${dbMethod} Withdrawal`,
        subtitle: `To ${cleanReceiver}`,
        created_at: new Date().toISOString(),
      },
    };
  },

  /* ==================== ADMIN DEPOSIT & WITHDRAWAL ACTIONS (RPC) ==================== */

  /**
   * Admin approves a pending deposit via the `admin_process_deposit` Supabase RPC.
   * The RPC atomically updates `public.deposits`, credits `public.profiles.deposit_balance`,
   * and logs the entry in `public.wallet_transactions`.
   */
  async adminApproveDeposit(
    depositId: string
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error } = await supabase.rpc('admin_process_deposit', {
      p_deposit_id: depositId,
      p_approve: true,
      p_note: '',
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not approve deposit.',
      };
    }

    const { data: updatedRow } = await supabase
      .from('deposits')
      .select(DEPOSITS_SELECT_COLUMNS)
      .eq('id', depositId)
      .maybeSingle();

    return {
      ok: true,
      data: updatedRow
        ? mapDepositRow(updatedRow as SupabaseDepositRow)
        : undefined,
    };
  },

  /**
   * Admin rejects a pending deposit via the `admin_process_deposit` Supabase RPC.
   */
  async adminRejectDeposit(
    depositId: string,
    reason: string
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const cleanReason = reason.trim().slice(0, 200);
    if (!cleanReason) {
      return { ok: false, error: 'Please provide a rejection reason.' };
    }

    const { error } = await supabase.rpc('admin_process_deposit', {
      p_deposit_id: depositId,
      p_approve: false,
      p_note: cleanReason,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not reject deposit.',
      };
    }

    const { data: updatedRow } = await supabase
      .from('deposits')
      .select(DEPOSITS_SELECT_COLUMNS)
      .eq('id', depositId)
      .maybeSingle();

    return {
      ok: true,
      data: updatedRow
        ? mapDepositRow(updatedRow as SupabaseDepositRow)
        : undefined,
    };
  },

  /**
   * Admin marks a pending withdrawal as paid via the `admin_process_withdrawal` Supabase RPC.
   */
  async adminMarkWithdrawPaid(
    withdrawId: string,
    payoutTrxId?: string
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const cleanPayoutTrx = payoutTrxId?.trim().toUpperCase();
    const adminNote = cleanPayoutTrx ? `Payout TrxID: ${cleanPayoutTrx}` : '';

    const { error } = await supabase.rpc('admin_process_withdrawal', {
      p_withdrawal_id: withdrawId,
      p_approve: true,
      p_note: adminNote,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not mark withdrawal as paid.',
      };
    }

    const { data: updatedRow } = await supabase
      .from('withdrawals')
      .select(WITHDRAWALS_SELECT_COLUMNS)
      .eq('id', withdrawId)
      .maybeSingle();

    return {
      ok: true,
      data: updatedRow
        ? mapWithdrawalRow(updatedRow as SupabaseWithdrawalRow)
        : undefined,
    };
  },

  /**
   * Admin rejects a pending withdrawal and refunds winnings via the `admin_process_withdrawal` Supabase RPC.
   */
  async adminRejectWithdrawAndRefund(
    withdrawId: string,
    reason: string
  ): Promise<ServiceResult<WalletTransaction>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const cleanReason = reason.trim().slice(0, 200);
    if (!cleanReason) {
      return { ok: false, error: 'Please provide a rejection reason.' };
    }

    const { error } = await supabase.rpc('admin_process_withdrawal', {
      p_withdrawal_id: withdrawId,
      p_approve: false,
      p_note: cleanReason,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not reject withdrawal.',
      };
    }

    const { data: updatedRow } = await supabase
      .from('withdrawals')
      .select(WITHDRAWALS_SELECT_COLUMNS)
      .eq('id', withdrawId)
      .maybeSingle();

    return {
      ok: true,
      data: updatedRow
        ? mapWithdrawalRow(updatedRow as SupabaseWithdrawalRow)
        : undefined,
    };
  },
};
