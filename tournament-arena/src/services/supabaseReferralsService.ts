import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { ReferredFriend } from '../types';
import type { ServiceResult } from './arenaService';

interface ReferralRow {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  bonus_amount: number | string;
  status: string | null;
  created_at: string;
}

interface ReferredProfileLite {
  id: string;
  full_name: string | null;
  efootball_ign: string | null;
  avatar_url: string | null;
}

const REFERRALS_COLUMNS =
  'id, referrer_id, referred_user_id, bonus_amount, status, created_at';

function toSafeNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeReferralStatus(raw: string | null | undefined): 'pending' | 'completed' {
  const normalized = (raw || '').trim().toLowerCase();
  if (
    normalized === 'completed' ||
    normalized === 'paid' ||
    normalized === 'credited' ||
    normalized === 'rewarded' ||
    normalized === 'approved'
  ) {
    return 'completed';
  }
  return 'pending';
}

function shortUserLabel(userId: string): string {
  const compact = userId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return compact ? `Player #${compact}` : 'Invited Player';
}

export const supabaseReferralsService = {
  /**
   * Direct SELECT on `public.referrals` for the logged-in user (`referrer_id = userId`),
   * ordered by `created_at` DESC, using exact Supabase column names.
   */
  async fetchUserReferrals(
    userId: string
  ): Promise<ServiceResult<ReferredFriend[]>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    if (!userId) {
      return { ok: true, data: [] };
    }

    const { data, error } = await supabase
      .from('referrals')
      .select(REFERRALS_COLUMNS)
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not load referral history.',
      };
    }

    const rows = (data ?? []) as ReferralRow[];
    if (rows.length === 0) {
      return { ok: true, data: [] };
    }

    // Best-effort lookup of referred player names from `public.profiles` (never fails if RLS restricts other users)
    const profileMap: Record<string, ReferredProfileLite> = {};
    const referredIds = Array.from(
      new Set(rows.map((r) => r.referred_user_id).filter(Boolean))
    );

    if (referredIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, efootball_ign, avatar_url')
        .in('id', referredIds);

      if (Array.isArray(profilesData)) {
        (profilesData as ReferredProfileLite[]).forEach((p) => {
          if (p?.id) {
            profileMap[p.id] = p;
          }
        });
      }
    }

    const mapped: ReferredFriend[] = rows.map((row) => {
      const profile = profileMap[row.referred_user_id];
      const fullName =
        profile?.full_name?.trim() ||
        profile?.efootball_ign?.trim() ||
        shortUserLabel(row.referred_user_id);
      const ign = profile?.efootball_ign?.trim() || '';

      return {
        id: row.id,
        referrer_id: row.referrer_id,
        referred_user_id: row.referred_user_id,
        full_name: fullName,
        efootball_ign: ign,
        avatarUrl: profile?.avatar_url || undefined,
        joined_at: row.created_at,
        status: normalizeReferralStatus(row.status),
        raw_status: row.status ?? undefined,
        bonus_amount: toSafeNumber(row.bonus_amount),
      };
    });

    return { ok: true, data: mapped };
  },
};
