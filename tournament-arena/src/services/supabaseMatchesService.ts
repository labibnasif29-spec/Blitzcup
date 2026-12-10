import { isSupabaseConfigured, supabase } from '../config/supabase';
import type {
  JoinMatchPayload,
  MatchLobby,
  MatchRegistration,
  MatchStatus,
  ResultSubmission,
  SaveTournamentPayload,
  SubmitResultPayload,
  SupabaseMatchStatus,
  Tournament,
  TournamentCategory,
  UserProfile,
} from '../types';
import type { ServiceResult } from './arenaService';

/* ==================== EXACT SUPABASE COLUMN LISTS ==================== */

export const MATCHES_SELECT_COLUMNS =
  'id, match_number, title, category, entry_fee, prize_pool, max_players, match_time, status, rules, winner_id, created_by, created_at, updated_at';

export const PARTICIPANTS_SELECT_COLUMNS =
  'id, match_id, user_id, ign, paid_from_deposit, paid_from_winnings, result_score, result_screenshot_url, result_submitted_at, is_winner, joined_at';

interface SupabaseMatchRow {
  id: string;
  match_number?: number | string | null;
  title: string;
  category: string;
  entry_fee: number | string | null;
  prize_pool: number | string | null;
  max_players: number | string | null;
  match_time: string;
  status?: string | null;
  rules?: string | null;
  winner_id?: string | null;
  created_by?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

interface SupabaseParticipantRow {
  id: string;
  match_id: string;
  user_id: string;
  ign?: string | null;
  paid_from_deposit?: number | string | null;
  paid_from_winnings?: number | string | null;
  result_score?: string | null;
  result_screenshot_url?: string | null;
  result_submitted_at?: string | null;
  is_winner?: boolean | null;
  joined_at?: string | null;
}

export interface LiveMatchesSnapshot {
  tournaments: Tournament[];
  registrations: MatchRegistration[];
  allRegistrations: MatchRegistration[];
  lobbies: Record<string, MatchLobby>;
  allLobbies: Record<string, MatchLobby>;
}

/* ==================== STRICT DB CONSTRAINTS & MAPPERS ==================== */

export type SupabaseMatchCategory =
  | 'E FOOTBALL REGULAR'
  | 'PREMIUM TOURNAMENT'
  | 'FREE MATCH'
  | 'CHAMPIONSHIP';

const UI_TO_DB_CATEGORY: Record<TournamentCategory, SupabaseMatchCategory> = {
  regular: 'E FOOTBALL REGULAR',
  premium: 'PREMIUM TOURNAMENT',
  'free-match': 'FREE MATCH',
  championship: 'CHAMPIONSHIP',
};

const DB_TO_UI_CATEGORY: Record<string, TournamentCategory> = {
  'E FOOTBALL REGULAR': 'regular',
  'PREMIUM TOURNAMENT': 'premium',
  'FREE MATCH': 'free-match',
  CHAMPIONSHIP: 'championship',
  regular: 'regular',
  premium: 'premium',
  'free-match': 'free-match',
  championship: 'championship',
};

const ALLOWED_DB_STATUSES: readonly SupabaseMatchStatus[] = [
  'upcoming',
  'live',
  'result_pending',
  'completed',
  'cancelled',
];

function toSafeNumber(value: number | string | null | undefined, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Strictly maps any UI category id/label to one of the 4 allowed uppercase
 * values in `public.matches.category` (`matches_category_check`).
 */
export function toSupabaseCategory(
  raw: string | null | undefined
): SupabaseMatchCategory {
  const key = (raw || '').trim();
  const upper = key.toUpperCase();
  if (
    upper === 'E FOOTBALL REGULAR' ||
    upper === 'PREMIUM TOURNAMENT' ||
    upper === 'FREE MATCH' ||
    upper === 'CHAMPIONSHIP'
  ) {
    return upper as SupabaseMatchCategory;
  }
  const uiKey = key.toLowerCase() as TournamentCategory;
  return UI_TO_DB_CATEGORY[uiKey] ?? 'E FOOTBALL REGULAR';
}

function fromSupabaseCategory(raw: string | null | undefined): TournamentCategory {
  const key = (raw || '').trim();
  return (
    DB_TO_UI_CATEGORY[key] ??
    DB_TO_UI_CATEGORY[key.toUpperCase()] ??
    DB_TO_UI_CATEGORY[key.toLowerCase()] ??
    'regular'
  );
}

function toSupabaseStatus(raw: string | null | undefined): SupabaseMatchStatus {
  const s = (raw || 'upcoming').trim().toLowerCase() as SupabaseMatchStatus;
  return ALLOWED_DB_STATUSES.includes(s) ? s : 'upcoming';
}

function normalizeMatchStatus(rawStatus: string | null | undefined): {
  status: MatchStatus;
  rawStatus: SupabaseMatchStatus;
  isCancelled: boolean;
  isResultPending: boolean;
} {
  const dbStatus = toSupabaseStatus(rawStatus);
  if (dbStatus === 'cancelled') {
    return {
      status: 'completed',
      rawStatus: 'cancelled',
      isCancelled: true,
      isResultPending: false,
    };
  }
  if (dbStatus === 'completed') {
    return {
      status: 'completed',
      rawStatus: 'completed',
      isCancelled: false,
      isResultPending: false,
    };
  }
  if (dbStatus === 'result_pending') {
    return {
      status: 'live',
      rawStatus: 'result_pending',
      isCancelled: false,
      isResultPending: true,
    };
  }
  if (dbStatus === 'live') {
    return {
      status: 'live',
      rawStatus: 'live',
      isCancelled: false,
      isResultPending: false,
    };
  }
  return {
    status: 'upcoming',
    rawStatus: 'upcoming',
    isCancelled: false,
    isResultPending: false,
  };
}

function parseRulesText(raw: string | null | undefined): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function formatRulesText(payload: SaveTournamentPayload): string {
  const cleanedRules = payload.rules
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
    .slice(0, 25);

  return cleanedRules.join('\n');
}

function parseResultScoreText(raw: string | null | undefined): {
  outcome: 'won' | 'lost';
  myScore: number;
  opponentScore: number;
} {
  const text = (raw || '').trim();
  const match = text.match(/^(WON|LOST)?\s*(\d+)\s*[-:]\s*(\d+)/i);
  if (match) {
    const tag = (match[1] || '').toUpperCase();
    const myScore = Math.max(0, Math.min(30, Number(match[2]) || 0));
    const opponentScore = Math.max(0, Math.min(30, Number(match[3]) || 0));
    const outcome: 'won' | 'lost' =
      tag === 'LOST'
        ? 'lost'
        : tag === 'WON'
          ? 'won'
          : myScore >= opponentScore
            ? 'won'
            : 'lost';
    return { outcome, myScore, opponentScore };
  }
  return { outcome: 'won', myScore: 0, opponentScore: 0 };
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function mapMatchRow(
  row: SupabaseMatchRow,
  liveSlotCount = 0,
  winnerIgn?: string
): Tournament {
  const { status, rawStatus, isCancelled, isResultPending } =
    normalizeMatchStatus(row.status);
  const maxPlayers = Math.max(2, Math.round(toSafeNumber(row.max_players, 2)));
  const prizePool = Math.max(0, Math.round(toSafeNumber(row.prize_pool, 0)));
  const entryFee = Math.max(0, Math.round(toSafeNumber(row.entry_fee, 0)));
  const filledSlots = Math.min(maxPlayers, Math.max(0, liveSlotCount));
  const hasWinner = Boolean(row.winner_id);

  return {
    id: row.id,
    category: fromSupabaseCategory(row.category),
    title: (row.title || 'Untitled Match').trim(),
    format: maxPlayers === 2 ? '1v1 Knockout' : `${maxPlayers}-Player Tournament`,
    duration: '6 Min',
    match_time: row.match_time || new Date().toISOString(),
    entry_fee: entryFee,
    prize_pool: prizePool,
    prize_breakdown: `Winner: ৳${prizePool}`,
    max_slots: maxPlayers,
    filled_slots: filledSlots,
    status,
    raw_status: rawStatus,
    rules: parseRulesText(row.rules),
    winner_name: winnerIgn || undefined,
    declared_winner_user_id: row.winner_id || undefined,
    declared_winner_prize: hasWinner ? prizePool : undefined,
    payout_locked: hasWinner,
    is_cancelled: isCancelled,
    is_result_pending: isResultPending,
  };
}

function mapParticipantRow(
  row: SupabaseParticipantRow,
  matchWinnerId?: string | null
): MatchRegistration {
  let resultSubmission: ResultSubmission | undefined;

  if (row.result_submitted_at) {
    const parsed = parseResultScoreText(row.result_score);
    const reviewStatus: ResultSubmission['review_status'] = row.is_winner
      ? 'verified'
      : matchWinnerId && matchWinnerId !== row.user_id
        ? 'rejected'
        : 'pending';

    resultSubmission = {
      id: row.id,
      outcome: parsed.outcome,
      my_score: parsed.myScore,
      opponent_score: parsed.opponentScore,
      screenshot_name: 'match-result.jpg',
      screenshot_data_url: row.result_screenshot_url?.trim() || '',
      submitted_at: row.result_submitted_at,
      review_status: reviewStatus,
    };
  }

  return {
    id: row.id,
    tournament_id: row.match_id,
    user_id: row.user_id,
    efootball_ign: row.ign?.trim() || 'Player',
    owner_id: '',
    deducted_deposit: Math.max(0, Math.round(toSafeNumber(row.paid_from_deposit, 0))),
    deducted_winnings: Math.max(0, Math.round(toSafeNumber(row.paid_from_winnings, 0))),
    joined_at: row.joined_at || new Date().toISOString(),
    result_submission: resultSubmission,
  };
}

function buildLobbyPreviews(
  tournaments: Tournament[],
  allRegistrations: MatchRegistration[],
  usersById: Record<string, UserProfile>
): Record<string, MatchLobby> {
  const lobbies: Record<string, MatchLobby> = {};

  for (const match of tournaments) {
    const participants = allRegistrations
      .filter((r) => r.tournament_id === match.id)
      .sort((a, b) => a.joined_at.localeCompare(b.joined_at));

    if (participants.length === 0) continue;

    const hostReg = participants[0];
    const oppReg = participants[1];
    const hostProfile = usersById[hostReg.user_id];
    const oppProfile = oppReg ? usersById[oppReg.user_id] : undefined;

    lobbies[match.id] = {
      tournament_id: match.id,
      host: {
        user_id: hostReg.user_id,
        full_name: hostProfile?.full_name || hostReg.efootball_ign,
        efootball_ign: hostReg.efootball_ign,
        owner_id: hostProfile?.owner_id || hostReg.owner_id || 'N/A',
        avatarUrl: hostProfile?.avatarUrl,
        role: 'host',
        is_ready: false,
      },
      opponent: oppReg
        ? {
            user_id: oppReg.user_id,
            full_name: oppProfile?.full_name || oppReg.efootball_ign,
            efootball_ign: oppReg.efootball_ign,
            owner_id: oppProfile?.owner_id || oppReg.owner_id || 'N/A',
            avatarUrl: oppProfile?.avatarUrl,
            role: 'opponent',
            is_ready: false,
          }
        : null,
      room_id: '',
      room_password: '',
      // Live chat messages will be wired in Step 3 (`match_messages`)
      messages: [],
      unread_from_opponent: 0,
    };
  }

  return lobbies;
}

/* ==================== SUPABASE MATCHES SERVICE ==================== */

export const supabaseMatchesService = {
  /**
   * Fetch all live matches (`public.matches`) and participants + embedded result
   * submissions (`public.match_participants`).
   */
  async fetchMatchesData(
    currentUserId: string | null,
    _isAdmin: boolean,
    knownUsers: UserProfile[] = []
  ): Promise<ServiceResult<LiveMatchesSnapshot>> {
    if (!isSupabaseConfigured) {
      return {
        ok: false,
        data: {
          tournaments: [],
          registrations: [],
          allRegistrations: [],
          lobbies: {},
          allLobbies: {},
        },
        error: 'Supabase is not configured.',
      };
    }

    const [matchesRes, participantsRes] = await Promise.all([
      supabase
        .from('matches')
        .select(MATCHES_SELECT_COLUMNS)
        .order('match_time', { ascending: true }),
      supabase
        .from('match_participants')
        .select(PARTICIPANTS_SELECT_COLUMNS)
        .order('joined_at', { ascending: true }),
    ]);

    if (matchesRes.error) {
      return {
        ok: false,
        error: matchesRes.error.message || 'Could not load matches from Supabase.',
      };
    }

    if (participantsRes.error) {
      return {
        ok: false,
        error:
          participantsRes.error.message ||
          'Could not load match participants from Supabase.',
      };
    }

    const matchRows = Array.isArray(matchesRes.data)
      ? (matchesRes.data as SupabaseMatchRow[])
      : [];
    const participantRows = Array.isArray(participantsRes.data)
      ? (participantsRes.data as SupabaseParticipantRow[])
      : [];

    const winnerIdByMatch = new Map<string, string | null>();
    for (const row of matchRows) {
      winnerIdByMatch.set(row.id, row.winner_id ?? null);
    }

    // Live participant count & winner IGN lookup per match
    const countByMatch = new Map<string, number>();
    const winnerIgnByMatch = new Map<string, string>();

    const allRegistrations: MatchRegistration[] = participantRows.map((row) => {
      countByMatch.set(row.match_id, (countByMatch.get(row.match_id) ?? 0) + 1);
      const matchWinnerId = winnerIdByMatch.get(row.match_id) ?? null;
      if (row.is_winner || (matchWinnerId && row.user_id === matchWinnerId)) {
        if (row.ign?.trim()) {
          winnerIgnByMatch.set(row.match_id, row.ign.trim());
        }
      }
      return mapParticipantRow(row, matchWinnerId);
    });

    const tournaments: Tournament[] = matchRows.map((row) =>
      mapMatchRow(
        row,
        countByMatch.get(row.id) ?? 0,
        winnerIgnByMatch.get(row.id)
      )
    );

    const registrations = currentUserId
      ? allRegistrations.filter((r) => r.user_id === currentUserId)
      : [];

    const usersById: Record<string, UserProfile> = {};
    for (const u of knownUsers) {
      usersById[u.id] = u;
    }

    const allLobbies = buildLobbyPreviews(tournaments, allRegistrations, usersById);
    const userMatchIds = new Set(registrations.map((r) => r.tournament_id));
    const lobbies: Record<string, MatchLobby> = {};
    for (const [matchId, lobby] of Object.entries(allLobbies)) {
      if (userMatchIds.has(matchId)) {
        lobbies[matchId] = lobby;
      }
    }

    return {
      ok: true,
      data: {
        tournaments,
        registrations,
        allRegistrations,
        lobbies,
        allLobbies,
      },
    };
  },

  /**
   * User joins a free or paid match via the `join_match` Supabase RPC.
   * Automatically pulls the user's saved In-Game Username (`efootball_ign`) from `public.profiles`
   * and lets the database RPC atomically validate slots/balances, deduct fees, insert into
   * `public.match_participants`, and record `public.wallet_transactions`.
   */
  async joinMatch(
    userId: string,
    payload: JoinMatchPayload
  ): Promise<ServiceResult<MatchRegistration>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    // Read-only SELECT of saved In-Game Username from `public.profiles`
    const { data: profileRow, error: profileErr } = await supabase
      .from('profiles')
      .select('id, efootball_ign')
      .eq('id', userId)
      .maybeSingle();

    if (profileErr || !profileRow) {
      return {
        ok: false,
        error: profileErr?.message || 'Could not load your player profile.',
      };
    }

    const savedIgn =
      typeof profileRow.efootball_ign === 'string'
        ? profileRow.efootball_ign.trim()
        : '';
    if (!savedIgn) {
      return {
        ok: false,
        error:
          'Please set your In-Game Username (eFootball) in Edit Profile before joining a match.',
      };
    }

    const { error } = await supabase.rpc('join_match', {
      p_match_id: payload.tournament_id,
      p_ign: savedIgn,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not join match.',
      };
    }

    // Read back participant row via SELECT (allowed by RLS)
    const { data: partRow } = await supabase
      .from('match_participants')
      .select(PARTICIPANTS_SELECT_COLUMNS)
      .eq('match_id', payload.tournament_id)
      .eq('user_id', userId)
      .maybeSingle();

    return {
      ok: true,
      data: partRow
        ? mapParticipantRow(partRow as SupabaseParticipantRow)
        : undefined,
    };
  },

  /**
   * User submits match result proof via the `submit_match_result` Supabase RPC.
   */
  async submitMatchResult(
    userId: string,
    payload: SubmitResultPayload
  ): Promise<ServiceResult<ResultSubmission>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const myScore = Math.round(Number(payload.my_score));
    const oppScore = Math.round(Number(payload.opponent_score));
    if (
      !Number.isFinite(myScore) ||
      !Number.isFinite(oppScore) ||
      myScore < 0 ||
      myScore > 30 ||
      oppScore < 0 ||
      oppScore > 30
    ) {
      return { ok: false, error: 'Enter valid match scores between 0 and 30.' };
    }

    const screenshotUrl = payload.screenshot_data_url.trim();
    if (!isSafeImageUrl(screenshotUrl)) {
      return {
        ok: false,
        error: 'Please upload a valid JPG, PNG, or WEBP result screenshot.',
      };
    }

    const outcomeTag = payload.outcome === 'lost' ? 'LOST' : 'WON';
    const formattedScore = `${outcomeTag} ${myScore}-${oppScore}`;

    const { error } = await supabase.rpc('submit_match_result', {
      p_match_id: payload.tournament_id,
      p_score: formattedScore,
      p_screenshot_url: screenshotUrl,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not submit match result.',
      };
    }

    // Read back updated participant row via SELECT
    const { data: updatedRow } = await supabase
      .from('match_participants')
      .select(PARTICIPANTS_SELECT_COLUMNS)
      .eq('match_id', payload.tournament_id)
      .eq('user_id', userId)
      .maybeSingle();

    const mapped = updatedRow
      ? mapParticipantRow(updatedRow as SupabaseParticipantRow)
      : undefined;

    return {
      ok: true,
      data: mapped?.result_submission,
    };
  },

  /* ==================== ADMIN MATCH OPERATIONS ==================== */

  /**
   * Admin Create or Edit a match directly in `public.matches` using ONLY valid
   * column names and exact check-constraint values (`category`, `status`, numerics).
   */
  async adminSaveMatch(
    payload: SaveTournamentPayload,
    adminUserId?: string
  ): Promise<ServiceResult<Tournament>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const title = payload.title.trim();
    if (title.length < 3 || title.length > 120) {
      return { ok: false, error: 'Match title must be between 3 and 120 characters.' };
    }

    const rawEntryFee = Number(payload.entry_fee);
    const rawPrizePool = Number(payload.prize_pool);
    const rawMaxPlayers = Number(payload.max_slots);

    if (!Number.isFinite(rawEntryFee) || rawEntryFee < 0) {
      return { ok: false, error: 'Entry fee must be 0 or greater.' };
    }
    if (!Number.isFinite(rawPrizePool) || rawPrizePool < 0) {
      return { ok: false, error: 'Prize pool must be 0 or greater.' };
    }
    if (!Number.isFinite(rawMaxPlayers) || rawMaxPlayers < 2) {
      return { ok: false, error: 'Max players must be at least 2.' };
    }

    const entryFee = Math.max(0, Math.round(rawEntryFee));
    const prizePool = Math.max(0, Math.round(rawPrizePool));
    const maxPlayers = Math.max(2, Math.min(256, Math.round(rawMaxPlayers)));
    const matchTimeDate = new Date(payload.match_time);
    if (Number.isNaN(matchTimeDate.getTime())) {
      return { ok: false, error: 'Please select a valid match date and time.' };
    }

    const dbCategory = toSupabaseCategory(payload.category);
    const rulesText = formatRulesText(payload);
    const nowIso = new Date().toISOString();

    const baseRecord = {
      title,
      category: dbCategory,
      entry_fee: entryFee,
      prize_pool: prizePool,
      max_players: maxPlayers,
      match_time: matchTimeDate.toISOString(),
      rules: rulesText,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('matches')
        .update({
          ...baseRecord,
          updated_at: nowIso,
        })
        .eq('id', payload.id)
        .select(MATCHES_SELECT_COLUMNS)
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: error?.message || 'Could not update match in Supabase.',
        };
      }

      return {
        ok: true,
        data: mapMatchRow(data as SupabaseMatchRow),
      };
    }

    const insertPayload: Record<string, unknown> = {
      ...baseRecord,
      status: 'upcoming' as SupabaseMatchStatus,
    };
    if (adminUserId) {
      insertPayload.created_by = adminUserId;
    }

    const { data, error } = await supabase
      .from('matches')
      .insert(insertPayload)
      .select(MATCHES_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message || 'Could not create match in Supabase.',
      };
    }

    return {
      ok: true,
      data: mapMatchRow(data as SupabaseMatchRow, 0),
    };
  },

  /**
   * Admin updates match status strictly to one of the 5 allowed DB values:
   * `'upcoming' | 'live' | 'result_pending' | 'completed' | 'cancelled'`.
   */
  async adminUpdateMatchStatus(
    matchId: string,
    nextStatus: SupabaseMatchStatus
  ): Promise<ServiceResult<Tournament>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const safeStatus = toSupabaseStatus(nextStatus);
    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from('matches')
      .update({
        status: safeStatus,
        updated_at: nowIso,
      })
      .eq('id', matchId)
      .select(MATCHES_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message || 'Could not update match status in Supabase.',
      };
    }

    return {
      ok: true,
      data: mapMatchRow(data as SupabaseMatchRow),
    };
  },

  /**
   * Admin permanently deletes a match from `public.matches` (cleaning up `public.match_participants` first).
   */
  async adminDeleteMatch(matchId: string): Promise<ServiceResult<{ id: string }>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error: partDelErr } = await supabase
      .from('match_participants')
      .delete()
      .eq('match_id', matchId);

    if (partDelErr) {
      return {
        ok: false,
        error: partDelErr.message || 'Could not remove match participants.',
      };
    }

    const { error: matchDelErr } = await supabase
      .from('matches')
      .delete()
      .eq('id', matchId);

    if (matchDelErr) {
      return {
        ok: false,
        error: matchDelErr.message || 'Could not delete match from Supabase.',
      };
    }

    return { ok: true, data: { id: matchId } };
  },

  /**
   * Admin cancels a match and refunds all joined players atomically via the
   * `admin_cancel_match` Supabase RPC.
   */
  async adminCancelMatchAndRefund(
    matchId: string,
    reason = ''
  ): Promise<ServiceResult<{ refundedCount: number; totalRefunded: number }>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error } = await supabase.rpc('admin_cancel_match', {
      p_match_id: matchId,
      p_reason: reason.trim(),
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not cancel match.',
      };
    }

    return { ok: true, data: { refundedCount: 0, totalRefunded: 0 } };
  },

  /**
   * Admin kicks a player from `public.match_participants` and refunds any paid fee.
   */
  async adminKickAndRefundPlayer(
    matchId: string,
    participantId: string
  ): Promise<ServiceResult> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data: participant, error: fetchErr } = await supabase
      .from('match_participants')
      .select(PARTICIPANTS_SELECT_COLUMNS)
      .eq('id', participantId)
      .eq('match_id', matchId)
      .maybeSingle();

    if (fetchErr || !participant) {
      return {
        ok: false,
        error: fetchErr?.message || 'Participant record not found.',
      };
    }

    const row = participant as SupabaseParticipantRow;
    const { error: delErr } = await supabase
      .from('match_participants')
      .delete()
      .eq('id', participantId);

    if (delErr) {
      return {
        ok: false,
        error: delErr.message || 'Could not remove player from match.',
      };
    }

    const refDep = Math.max(0, Math.round(toSafeNumber(row.paid_from_deposit, 0)));
    const refWin = Math.max(0, Math.round(toSafeNumber(row.paid_from_winnings, 0)));
    if (refDep > 0 || refWin > 0) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('id, deposit_balance, winnings_balance')
        .eq('id', row.user_id)
        .maybeSingle();

      if (prof) {
        await supabase
          .from('profiles')
          .update({
            deposit_balance:
              Math.max(0, Math.round(toSafeNumber(prof.deposit_balance, 0))) + refDep,
            winnings_balance:
              Math.max(0, Math.round(toSafeNumber(prof.winnings_balance, 0))) + refWin,
          })
          .eq('id', row.user_id);
      }
    }

    return { ok: true };
  },

  /**
   * Admin reviews a submitted result:
   * - `'verified'`: calls `admin_declare_winner` RPC atomically.
   * - `'rejected'`: clears submitted proof fields so the player can resubmit.
   */
  async adminReviewResultSubmission(
    participantId: string,
    decision: 'verified' | 'rejected'
  ): Promise<ServiceResult<ResultSubmission>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data: participant, error: fetchErr } = await supabase
      .from('match_participants')
      .select(PARTICIPANTS_SELECT_COLUMNS)
      .eq('id', participantId)
      .maybeSingle();

    if (fetchErr || !participant) {
      return {
        ok: false,
        error: fetchErr?.message || 'Result submission record not found.',
      };
    }

    const partRow = participant as SupabaseParticipantRow;

    if (decision === 'rejected') {
      const { error: clearErr } = await supabase
        .from('match_participants')
        .update({
          result_score: null,
          result_screenshot_url: null,
          result_submitted_at: null,
          is_winner: false,
        })
        .eq('id', partRow.id);

      if (clearErr) {
        return {
          ok: false,
          error: clearErr.message || 'Could not reject result submission.',
        };
      }

      return { ok: true };
    }

    // Approve & declare winner via `admin_declare_winner` RPC
    const { error: rpcErr } = await supabase.rpc('admin_declare_winner', {
      p_match_id: partRow.match_id,
      p_winner_id: partRow.user_id,
    });

    if (rpcErr) {
      return {
        ok: false,
        error: rpcErr.message || 'Could not declare match winner.',
      };
    }

    const { data: updatedPart } = await supabase
      .from('match_participants')
      .select(PARTICIPANTS_SELECT_COLUMNS)
      .eq('id', partRow.id)
      .maybeSingle();

    const mapped = updatedPart
      ? mapParticipantRow(
          updatedPart as SupabaseParticipantRow,
          partRow.user_id
        )
      : undefined;

    return {
      ok: true,
      data: mapped?.result_submission,
    };
  },

  /**
   * Admin declares match winner and credits prize atomically via the
   * `admin_declare_winner` Supabase RPC.
   */
  async adminDeclareWinnerAndPay(
    matchId: string,
    winnerUserId: string,
    _prizeAmount?: number
  ): Promise<ServiceResult<Tournament>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error } = await supabase.rpc('admin_declare_winner', {
      p_match_id: matchId,
      p_winner_id: winnerUserId,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Could not declare match winner.',
      };
    }

    const { data: updatedMatch } = await supabase
      .from('matches')
      .select(MATCHES_SELECT_COLUMNS)
      .eq('id', matchId)
      .maybeSingle();

    return {
      ok: true,
      data: updatedMatch
        ? mapMatchRow(updatedMatch as SupabaseMatchRow)
        : undefined,
    };
  },
};
