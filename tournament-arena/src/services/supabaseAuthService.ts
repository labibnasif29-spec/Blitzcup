import { isSupabaseConfigured, supabase } from '../config/supabase';
import type {
  LoginPayload,
  NotificationCategory,
  RegisterPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types';
import { isValidBDPhone } from '../utils/format';
import type { ServiceResult } from './arenaService';

/**
 * Exact column structure of `public.profiles` in Supabase.
 */
export interface SupabaseProfileRow {
  id: string;
  uid_code: string | null;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  efootball_ign: string | null;
  owner_id: string | null;
  avatar_url: string | null;
  role: 'user' | 'admin' | null;
  is_banned: boolean | null;
  ban_reason: string | null;
  deposit_balance: number | string | null;
  winnings_balance: number | string | null;
  matches_played: number | null;
  matches_won: number | null;
  referred_by: string | null;
  created_at: string;
  updated_at: string | null;
}

const PROFILE_SELECT_COLUMNS =
  'id, uid_code, email, full_name, phone, efootball_ign, owner_id, avatar_url, role, is_banned, ban_reason, deposit_balance, winnings_balance, matches_played, matches_won, referred_by, created_at, updated_at';

/**
 * Safe allowlist of columns a user is permitted to update on `public.profiles`.
 * Restricted columns (role, deposit_balance, winnings_balance, matches_played,
 * matches_won, uid_code, email, is_banned) are NEVER sent by the client.
 */
interface SafeProfileUpdatePatch {
  full_name: string;
  efootball_ign: string;
  phone?: string;
  owner_id?: string;
  avatar_url?: string | null;
}

export interface LocalUiPreferences {
  muted_categories?: NotificationCategory[];
  dismissed_notice_version?: string | null;
}

function toSafeNumber(value: number | string | null | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function formatSupabaseAuthError(message?: string): string {
  const raw = (message ?? '').trim();
  const lower = raw.toLowerCase();

  if (!raw) {
    return 'Authentication failed. Please try again.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('email rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach Supabase right now. Please check your internet connection.';
  }
  return raw;
}

export function mapSupabaseProfileRow(
  row: SupabaseProfileRow,
  localPrefs?: LocalUiPreferences
): UserProfile {
  const uidCode = (row.uid_code ?? '').trim();
  const winningsBalance = toSafeNumber(row.winnings_balance);

  return {
    id: row.id,
    uid_code: uidCode,
    role: row.role === 'admin' ? 'admin' : 'user',
    full_name: row.full_name ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    efootball_ign: row.efootball_ign ?? '',
    owner_id: row.owner_id ?? '',
    avatarUrl: row.avatar_url ?? undefined,
    refer_code: uidCode,
    referred_by: row.referred_by ?? undefined,
    deposit_balance: toSafeNumber(row.deposit_balance),
    winnings_balance: winningsBalance,
    lifetime_winnings: winningsBalance,
    matches_played: toSafeNumber(row.matches_played),
    matches_won: toSafeNumber(row.matches_won),
    muted_categories: localPrefs?.muted_categories ?? [],
    dismissed_notice_version: localPrefs?.dismissed_notice_version ?? null,
    is_banned: Boolean(row.is_banned),
    ban_reason: row.ban_reason ?? undefined,
    created_at: row.created_at,
    updated_at: row.updated_at ?? undefined,
  };
}

export const supabaseAuthService = {
  async fetchProfileById(
    userId: string,
    maxAttempts = 3,
    retryDelayMs = 350,
    localPrefs?: LocalUiPreferences
  ): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    let lastError = 'Could not load user profile from Supabase.';
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const { data, error } = await supabase
        .from('profiles')
        .select(PROFILE_SELECT_COLUMNS)
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        return {
          ok: true,
          data: mapSupabaseProfileRow(data as SupabaseProfileRow, localPrefs),
        };
      }

      if (error) {
        lastError = error.message;
      }

      if (attempt < maxAttempts) {
        await delay(retryDelayMs);
      }
    }

    return { ok: false, error: lastError };
  },

  async getCurrentSessionProfile(
    getLocalPrefs?: (userId: string) => LocalUiPreferences | undefined
  ): Promise<UserProfile | null> {
    if (!isSupabaseConfigured) return null;

    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }

    const userId = data.session.user.id;
    const profileRes = await this.fetchProfileById(
      userId,
      3,
      300,
      getLocalPrefs?.(userId)
    );
    return profileRes.ok && profileRes.data ? profileRes.data : null;
  },

  async signInWithPassword(
    payload: LoginPayload,
    getLocalPrefs?: (userId: string) => LocalUiPreferences | undefined
  ): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const email = payload.identifier.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        ok: false,
        error: 'Please enter a valid email address to sign in.',
      };
    }
    if (!payload.password) {
      return { ok: false, error: 'Please enter your password.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: payload.password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: formatSupabaseAuthError(error?.message),
      };
    }

    const profileRes = await this.fetchProfileById(
      data.user.id,
      3,
      300,
      getLocalPrefs?.(data.user.id)
    );
    if (!profileRes.ok || !profileRes.data) {
      return {
        ok: false,
        error:
          profileRes.error ??
          'Signed in, but your profile record could not be loaded.',
      };
    }

    return { ok: true, data: profileRes.data };
  },

  async signUp(
    payload: RegisterPayload,
    getLocalPrefs?: (userId: string) => LocalUiPreferences | undefined
  ): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const fullName = payload.full_name.trim();
    const email = payload.email.trim().toLowerCase();
    const phone = payload.phone.trim();
    const efootballIgn = (payload.efootball_ign ?? '').trim();
    const referralCode = payload.refer_code?.trim() || null;

    if (fullName.length < 2) {
      return { ok: false, error: 'Please enter your full name.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!isValidBDPhone(phone)) {
      return {
        ok: false,
        error: 'Phone number must be a valid 11-digit BD number (01XXXXXXXXX).',
      };
    }
    if (!efootballIgn) {
      return {
        ok: false,
        error: 'Please enter your In-Game Username (eFootball).',
      };
    }
    if (payload.password.length < 6) {
      return {
        ok: false,
        error: 'Password must be at least 6 characters long.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: payload.password,
      options: {
        data: {
          full_name: fullName,
          phone,
          efootball_ign: efootballIgn,
          referral_code: referralCode,
        },
      },
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: formatSupabaseAuthError(error?.message),
      };
    }

    // Wait briefly with retries for Postgres trigger `handle_new_user()` to insert `public.profiles`
    const profileRes = await this.fetchProfileById(
      data.user.id,
      6,
      400,
      getLocalPrefs?.(data.user.id)
    );

    if (!profileRes.ok || !profileRes.data) {
      return {
        ok: false,
        error:
          profileRes.error ??
          'Account created, but profile initialization is taking longer than expected. Please try signing in.',
      };
    }

    // Ensure `efootball_ign` is saved in `public.profiles` even if the DB trigger omitted it
    if (profileRes.data.efootball_ign.trim() !== efootballIgn) {
      const { data: syncedRow } = await supabase
        .from('profiles')
        .update({ efootball_ign: efootballIgn })
        .eq('id', data.user.id)
        .select(PROFILE_SELECT_COLUMNS)
        .single();
      if (syncedRow) {
        return {
          ok: true,
          data: mapSupabaseProfileRow(
            syncedRow as SupabaseProfileRow,
            getLocalPrefs?.(data.user.id)
          ),
        };
      }
    }

    return { ok: true, data: profileRes.data };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
  },

  async requestPasswordReset(email: string): Promise<ServiceResult<void>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return {
        ok: false,
        error: 'Please enter a valid email address.',
      };
    }

    // IMPORTANT: Pass window.location.origin (no '#' hash) so Supabase recovery tokens do not conflict with HashRouter
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.origin,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not send password reset email.',
      };
    }

    return { ok: true };
  },

  async updateRecoveredPassword(
    newPassword: string
  ): Promise<ServiceResult<void>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    if (newPassword.length < 6) {
      return {
        ok: false,
        error: 'New password must be at least 6 characters long.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not update password.',
      };
    }

    return { ok: true };
  },

  async updateSafeProfile(
    userId: string,
    email: string,
    payload: UpdateProfilePayload,
    localPrefs?: LocalUiPreferences
  ): Promise<ServiceResult<UserProfile>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    const fullName = payload.full_name.trim();
    if (fullName.length < 2) {
      return { ok: false, error: 'Please enter your username (min 2 characters).' };
    }

    const cleanIgn = payload.efootball_ign.trim();
    if (!cleanIgn) {
      return {
        ok: false,
        error: 'Please enter your In-Game Username (eFootball).',
      };
    }

    if (payload.phone !== undefined) {
      const cleanPhone = payload.phone.trim();
      if (cleanPhone && !isValidBDPhone(cleanPhone)) {
        return {
          ok: false,
          error: 'Phone number must be a valid 11-digit BD number (01XXXXXXXXX).',
        };
      }
    }

    let sanitizedAvatar: string | null | undefined = undefined;
    if (payload.avatarUrl !== undefined) {
      const cleanUrl = payload.avatarUrl.trim();
      if (cleanUrl) {
        const isSafe =
          cleanUrl.startsWith('preset:') ||
          cleanUrl.startsWith('data:image/') ||
          cleanUrl.startsWith('https://') ||
          cleanUrl.startsWith('http://');
        if (!isSafe) {
          return {
            ok: false,
            error:
              'Please select a preset avatar, upload from gallery, or paste a valid http/https image URL.',
          };
        }
        sanitizedAvatar = cleanUrl;
      } else {
        sanitizedAvatar = null;
      }
    }

    // Handle optional password update through Supabase Auth
    if (payload.new_password && payload.new_password.trim().length > 0) {
      if (!payload.current_password) {
        return {
          ok: false,
          error: 'Please enter your current password to set a new password.',
        };
      }
      if (payload.new_password.length < 6) {
        return {
          ok: false,
          error: 'New password must be at least 6 characters long.',
        };
      }

      const verifyRes = await supabase.auth.signInWithPassword({
        email,
        password: payload.current_password,
      });
      if (verifyRes.error) {
        return { ok: false, error: 'Current password is incorrect.' };
      }

      const pwdRes = await supabase.auth.updateUser({
        password: payload.new_password,
      });
      if (pwdRes.error) {
        return {
          ok: false,
          error: formatSupabaseAuthError(pwdRes.error.message),
        };
      }
    }

    // Strict allowlist of safe columns only — NEVER include role, balances, matches, uid_code, email, or is_banned
    const safePatch: SafeProfileUpdatePatch = {
      full_name: fullName,
      efootball_ign: payload.efootball_ign.trim(),
    };

    if (payload.phone !== undefined) {
      safePatch.phone = payload.phone.trim();
    }
    if (payload.owner_id !== undefined) {
      safePatch.owner_id = payload.owner_id.trim();
    }
    if (sanitizedAvatar !== undefined) {
      safePatch.avatar_url = sanitizedAvatar;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(safePatch)
      .eq('id', userId)
      .select(PROFILE_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Could not update profile in Supabase.',
      };
    }

    return {
      ok: true,
      data: mapSupabaseProfileRow(data as SupabaseProfileRow, localPrefs),
    };
  },
};
