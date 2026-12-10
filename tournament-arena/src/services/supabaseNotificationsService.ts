import { isSupabaseConfigured, supabase } from '../config/supabase';
import type { AppNotification, NotificationCategory } from '../types';
import type { ServiceResult } from './arenaService';

interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string | null;
  is_read: boolean | null;
  created_at: string;
}

const NOTIFICATIONS_SELECT_COLUMNS =
  'id, user_id, title, message, type, is_read, created_at';

function mapNotificationCategory(rawType: string | null | undefined): NotificationCategory {
  const normalized = String(rawType ?? '').trim().toLowerCase();
  if (
    normalized === 'wallet_update' ||
    normalized === 'wallet' ||
    normalized === 'deposit' ||
    normalized === 'withdraw' ||
    normalized === 'withdrawal' ||
    normalized === 'prize'
  ) {
    return 'wallet_update';
  }
  if (
    normalized === 'room_alert' ||
    normalized === 'room' ||
    normalized === 'chat' ||
    normalized === 'match_live'
  ) {
    return 'room_alert';
  }
  if (
    normalized === 'new_match' ||
    normalized === 'match' ||
    normalized === 'tournament' ||
    normalized === 'result'
  ) {
    return 'new_match';
  }
  return 'admin_notice';
}

function mapNotificationRow(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    user_id: row.user_id,
    category: mapNotificationCategory(row.type),
    title: row.title ?? '',
    message: row.message ?? '',
    created_at: row.created_at ?? new Date().toISOString(),
    is_read: Boolean(row.is_read),
  };
}

export const supabaseNotificationsService = {
  async fetchUserNotifications(
    userId: string
  ): Promise<ServiceResult<AppNotification[]>> {
    if (!isSupabaseConfigured) {
      return { ok: true, data: [] };
    }

    const { data, error } = await supabase
      .from('notifications')
      .select(NOTIFICATIONS_SELECT_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: true,
      data: ((data ?? []) as NotificationRow[]).map(mapNotificationRow),
    };
  },

  async markNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<ServiceResult> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  },

  async markAllNotificationsRead(userId: string): Promise<ServiceResult> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      return { ok: false, error: error.message };
    }

    return { ok: true };
  },

  async adminBroadcastNotification(
    title: string,
    message: string
  ): Promise<ServiceResult<{ recipientCount?: number }>> {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (!cleanTitle) {
      return { ok: false, error: 'Notification title is required.' };
    }
    if (!cleanMessage) {
      return { ok: false, error: 'Notification message is required.' };
    }

    const { data, error } = await supabase.rpc('admin_broadcast_notification', {
      p_title: cleanTitle,
      p_message: cleanMessage,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    const numericCount =
      typeof data === 'number'
        ? data
        : typeof data === 'object' &&
            data !== null &&
            'recipient_count' in data &&
            typeof (data as { recipient_count?: unknown }).recipient_count === 'number'
          ? (data as { recipient_count: number }).recipient_count
          : undefined;

    return {
      ok: true,
      data: { recipientCount: numericCount },
    };
  },

  subscribeToUserNotifications(
    userId: string,
    onInsert: (notification: AppNotification) => void
  ): () => void {
    if (!isSupabaseConfigured || !userId) {
      return () => {};
    }

    const channel = supabase
      .channel(`user-notifications-${userId}-${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as NotificationRow | undefined;
          if (!row?.id) return;
          onInsert(mapNotificationRow(row));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
