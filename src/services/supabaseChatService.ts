import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { LobbyChatMessage, LobbyRole } from '../types';
import type { ServiceResult } from './arenaService';

interface MatchMessageRow {
  id: string;
  match_id: string;
  sender_id: string | null;
  message: string;
  is_system: boolean | null;
  created_at: string;
}

interface SenderProfileSummary {
  id: string;
  full_name: string | null;
  efootball_ign: string | null;
  role: string | null;
}

const MATCH_MESSAGES_SELECT_COLUMNS =
  'id, match_id, sender_id, message, is_system, created_at';

function resolveSenderDisplay(
  row: MatchMessageRow,
  profilesById: Record<string, SenderProfileSummary>,
  hostUserId?: string | null
): { sender_role: LobbyRole | 'admin'; sender_name: string } {
  if (row.is_system) {
    return {
      sender_role: 'admin',
      sender_name: 'SYSTEM',
    };
  }

  const profile = row.sender_id ? profilesById[row.sender_id] : undefined;
  const isAdmin =
    String(profile?.role ?? '').trim().toLowerCase() === 'admin';

  if (isAdmin) {
    return {
      sender_role: 'admin',
      sender_name: 'ADMIN',
    };
  }

  const displayName =
    profile?.efootball_ign?.trim() ||
    profile?.full_name?.trim() ||
    'Player';

  const senderRole: LobbyRole =
    hostUserId && row.sender_id === hostUserId ? 'host' : 'opponent';

  return {
    sender_role: senderRole,
    sender_name: displayName,
  };
}

function mapMatchMessageRow(
  row: MatchMessageRow,
  profilesById: Record<string, SenderProfileSummary>,
  hostUserId?: string | null
): LobbyChatMessage {
  const { sender_role, sender_name } = resolveSenderDisplay(
    row,
    profilesById,
    hostUserId
  );

  return {
    id: row.id,
    tournament_id: row.match_id,
    sender_id: row.sender_id ?? undefined,
    sender_role,
    sender_name,
    text: row.message ?? '',
    is_system: Boolean(row.is_system),
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

async function fetchSenderProfiles(
  senderIds: string[]
): Promise<Record<string, SenderProfileSummary>> {
  const uniqueIds = Array.from(new Set(senderIds.filter(Boolean)));
  if (uniqueIds.length === 0) return {};

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, efootball_ign, role')
    .in('id', uniqueIds);

  if (error || !data) {
    return {};
  }

  const map: Record<string, SenderProfileSummary> = {};
  (data as SenderProfileSummary[]).forEach((profile) => {
    map[profile.id] = profile;
  });
  return map;
}

export const supabaseChatService = {
  async fetchMatchMessages(
    matchId: string,
    hostUserId?: string | null
  ): Promise<ServiceResult<LobbyChatMessage[]>> {
    if (!isSupabaseConfigured) {
      return { ok: true, data: [] };
    }

    const { data, error } = await supabase
      .from('match_messages')
      .select(MATCH_MESSAGES_SELECT_COLUMNS)
      .eq('match_id', matchId)
      .order('created_at', { ascending: true });

    if (error) {
      return { ok: false, error: error.message };
    }

    const rows = (data ?? []) as MatchMessageRow[];
    const senderIds = rows
      .map((r) => r.sender_id)
      .filter((id): id is string => Boolean(id));
    const profilesById = await fetchSenderProfiles(senderIds);

    return {
      ok: true,
      data: rows.map((row) =>
        mapMatchMessageRow(row, profilesById, hostUserId)
      ),
    };
  },

  async sendMatchMessage(
    matchId: string,
    senderId: string,
    message: string,
    hostUserId?: string | null
  ): Promise<ServiceResult<LobbyChatMessage>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const trimmed = message.trim();
    if (!trimmed) {
      return { ok: false, error: 'Message cannot be empty.' };
    }
    if (trimmed.length > 400) {
      return { ok: false, error: 'Message must be 400 characters or fewer.' };
    }

    const { data, error } = await supabase
      .from('match_messages')
      .insert({
        match_id: matchId,
        sender_id: senderId,
        message: trimmed,
        is_system: false,
      })
      .select(MATCH_MESSAGES_SELECT_COLUMNS)
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Could not send chat message.',
      };
    }

    const row = data as MatchMessageRow;
    const profilesById = row.sender_id
      ? await fetchSenderProfiles([row.sender_id])
      : {};

    return {
      ok: true,
      data: mapMatchMessageRow(row, profilesById, hostUserId),
    };
  },

  subscribeToMatchMessages(
    matchId: string,
    onInsert: (msg: LobbyChatMessage) => void,
    hostUserId?: string | null
  ): () => void {
    if (!isSupabaseConfigured || !matchId) {
      return () => {};
    }

    const channel = supabase
      .channel(`match-messages-${matchId}-${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'match_messages',
          filter: `match_id=eq.${matchId}`,
        },
        async (payload) => {
          const row = payload.new as MatchMessageRow | undefined;
          if (!row?.id) return;
          const profilesById = row.sender_id
            ? await fetchSenderProfiles([row.sender_id])
            : {};
          onInsert(mapMatchMessageRow(row, profilesById, hostUserId));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
