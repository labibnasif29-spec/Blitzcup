import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { ManualBalanceAdjustPayload, UserProfile } from '../types';
import type { ServiceResult } from './arenaService';
import {
  mapSupabaseProfileRow,
  type SupabaseProfileRow,
} from './supabaseAuthService';

const PROFILE_SELECT_COLUMNS =
  'id, uid_code, email, full_name, phone, efootball_ign, owner_id, avatar_url, role, is_banned, ban_reason, deposit_balance, winnings_balance, matches_played, matches_won, referred_by, created_at, updated_at';

export const supabaseProfilesService = {
  /**
   * Fetch all registered player profiles directly from `public.profiles`.
   * Intended for Admin Panel usage (protected by caller role check + Supabase RLS).
   */
  async fetchAllProfiles(): Promise<ServiceResult<UserProfile[]>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        data: [],
        error: 'Supabase is not configured.',
      };
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        data: [],
        error: error.message || 'Could not load users from Supabase.',
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseProfileRow[]) : [];
    return {
      ok: true,
      data: rows.map((row) => mapSupabaseProfileRow(row)),
    };
  },

  /**
   * Admin manual balance adjustment via Supabase RPC `admin_adjust_balance`.
   */
  async adminAdjustUserBalance(
    payload: ManualBalanceAdjustPayload
  ): Promise<ServiceResult<void>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const amount = Number(payload.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Enter a valid amount greater than ৳0.' };
    }

    const reason = payload.reason.trim();
    if (!reason) {
      return { ok: false, error: 'Please provide a reason for this balance adjustment.' };
    }

    const bucket: 'deposit' | 'winnings' =
      payload.wallet_bucket === 'winnings' ? 'winnings' : 'deposit';
    const action: 'add' | 'deduct' =
      payload.operation === 'deduct' ? 'deduct' : 'add';

    const { error } = await supabase.rpc('admin_adjust_balance', {
      p_target_user_id: payload.user_id,
      p_bucket: bucket,
      p_action: action,
      p_amount: amount,
      p_reason: reason,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not adjust player balance.',
      };
    }

    return { ok: true };
  },

  /**
   * Admin Ban / Unban via Supabase RPC `admin_toggle_ban`.
   */
  async adminToggleUserBan(
    currentAdminId: string,
    targetUserId: string,
    ban: boolean,
    reason?: string
  ): Promise<ServiceResult<void>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    if (targetUserId === currentAdminId) {
      return { ok: false, error: 'You cannot ban your own admin account.' };
    }

    const cleanReason = ban ? (reason?.trim() ?? '') : '';

    const { error } = await supabase.rpc('admin_toggle_ban', {
      p_target_user_id: targetUserId,
      p_ban: Boolean(ban),
      p_reason: cleanReason,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not update player ban status.',
      };
    }

    return { ok: true };
  },
};
