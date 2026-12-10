import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { AdminAuditLogEntry, AdminBalanceEntry } from '../types';
import type { ServiceResult } from './arenaService';

interface AdminLedgerRow {
  id: string;
  type: string;
  amount: number | string;
  description: string | null;
  reference_id: string | null;
  created_by: string | null;
  created_at: string;
}

interface AuditLogRow {
  id: string;
  admin_id: string | null;
  category: string | null;
  action: string | null;
  details: unknown;
  created_at: string;
}

const ADMIN_LEDGER_COLUMNS =
  'id, type, amount, description, reference_id, created_by, created_at';

const AUDIT_LOGS_COLUMNS =
  'id, admin_id, category, action, details, created_at';

function toSafeNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function formatCodeLabel(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return 'Admin Activity';
  if (cleaned.includes(' ') && !cleaned.includes('_')) {
    return cleaned;
  }
  return cleaned
    .toLowerCase()
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function isOutflowLedgerType(rawType: string): boolean {
  const t = rawType.trim().toLowerCase();
  return (
    t.includes('withdraw') ||
    t.includes('prize') ||
    t.includes('payout') ||
    t.includes('refund') ||
    t.includes('bonus') ||
    t.includes('debit') ||
    t.includes('expense')
  );
}

function mapAdminLedgerRow(row: AdminLedgerRow): AdminBalanceEntry {
  const rawType = (row.type || 'entry').trim();
  const rawAmount = toSafeNumber(row.amount);
  const signedAmount =
    rawAmount < 0
      ? rawAmount
      : isOutflowLedgerType(rawType)
        ? -Math.abs(rawAmount)
        : rawAmount;

  const typeLabel = formatCodeLabel(rawType);
  const description = row.description?.trim() || '';

  return {
    id: row.id,
    type: rawType,
    raw_type: typeLabel,
    amount: signedAmount,
    title: description || typeLabel,
    note: description ? typeLabel : undefined,
    reference_id: row.reference_id,
    created_by: row.created_by,
    created_at: row.created_at,
  };
}

function formatAuditDetails(details: unknown): string | undefined {
  if (details === null || details === undefined) return undefined;
  if (typeof details === 'string') {
    const trimmed = details.trim();
    return trimmed || undefined;
  }
  if (typeof details === 'number' || typeof details === 'boolean') {
    return String(details);
  }
  if (typeof details === 'object') {
    try {
      const entries = Object.entries(details as Record<string, unknown>).filter(
        ([, val]) => val !== null && val !== undefined && val !== ''
      );
      if (entries.length === 0) return undefined;
      return entries
        .map(([k, v]) => {
          const formattedVal =
            typeof v === 'object' ? JSON.stringify(v) : String(v);
          return `${formatCodeLabel(k)}: ${formattedVal}`;
        })
        .join(' · ');
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function mapAuditLogRow(row: AuditLogRow): AdminAuditLogEntry {
  const rawAction = (row.action || 'ADMIN_ACTION').trim();
  const rawCategory = (row.category || '').trim();

  return {
    id: row.id,
    admin_id: row.admin_id,
    category: rawCategory || undefined,
    action: rawAction,
    actor_name: 'Admin',
    summary: formatCodeLabel(rawAction),
    details: formatAuditDetails(row.details),
    created_at: row.created_at,
  };
}

export const supabaseAdminFinanceService = {
  /**
   * Withdraws admin profit atomically via Supabase RPC `admin_withdraw_profit`.
   */
  async adminWithdrawProfit(
    amount: number,
    note?: string
  ): Promise<ServiceResult<void>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return { ok: false, error: 'Withdrawal amount must be greater than 0.' };
    }

    const cleanNote = (note ?? '').trim();

    const { error } = await supabase.rpc('admin_withdraw_profit', {
      p_amount: numericAmount,
      p_note: cleanNote,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not complete admin profit withdrawal.',
      };
    }

    return { ok: true };
  },

  /**
   * Direct SELECT on `public.admin_ledger` ordered by `created_at` DESC.
   */
  async fetchAdminLedger(): Promise<ServiceResult<AdminBalanceEntry[]>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data, error } = await supabase
      .from('admin_ledger')
      .select(ADMIN_LEDGER_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not load admin ledger history.',
      };
    }

    const rows = (data ?? []) as AdminLedgerRow[];
    return {
      ok: true,
      data: rows.map(mapAdminLedgerRow),
    };
  },

  /**
   * Direct SELECT on `public.audit_logs` ordered by `created_at` DESC.
   */
  async fetchAuditLogs(): Promise<ServiceResult<AdminAuditLogEntry[]>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data, error } = await supabase
      .from('audit_logs')
      .select(AUDIT_LOGS_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not load audit logs.',
      };
    }

    const rows = (data ?? []) as AuditLogRow[];
    return {
      ok: true,
      data: rows.map(mapAuditLogRow),
    };
  },
};
