import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { ServiceResult } from './arenaService';

export interface AdminDashboardStats {
  admin_net_balance: number;
  total_players_deposit: number;
  total_players_winnings: number;
  pending_deposits: number;
  pending_withdrawals: number;
  active_matches: number;
  total_users: number;
}

function toSafeNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export const supabaseAdminStatsService = {
  async fetchAdminDashboardStats(): Promise<ServiceResult<AdminDashboardStats>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data, error } = await supabase.rpc('get_admin_dashboard_stats');

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not load admin dashboard stats.',
      };
    }

    const raw = (Array.isArray(data) ? data[0] : data) as Record<
      string,
      unknown
    > | null;

    if (!raw || typeof raw !== 'object') {
      return {
        ok: false,
        error: 'Dashboard stats RPC returned an empty response.',
      };
    }

    return {
      ok: true,
      data: {
        admin_net_balance: toSafeNumber(raw.admin_net_balance),
        total_players_deposit: toSafeNumber(raw.total_players_deposit),
        total_players_winnings: toSafeNumber(raw.total_players_winnings),
        pending_deposits: toSafeNumber(raw.pending_deposits),
        pending_withdrawals: toSafeNumber(raw.pending_withdrawals),
        active_matches: toSafeNumber(raw.active_matches),
        total_users: toSafeNumber(raw.total_users),
      },
    };
  },
};
