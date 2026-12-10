import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellOff,
  CheckCheck,
  KeyRound,
  Megaphone,
  SlidersHorizontal,
  Trophy,
  Wallet,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import type { NotificationCategory } from '../types';
import { formatRelativeTime } from '../utils/format';

export function NotificationsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialSettingsOpen =
    (location.state as { openSettings?: boolean } | null)?.openSettings ?? false;

  const {
    user,
    notifications,
    notificationsLoading,
    notificationsError,
    refreshNotifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    toggleMuteCategory,
  } = useApp();

  const [showMuteSettings, setShowMuteSettings] = useState(initialSettingsOpen);

  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  if (!user) return null;

  const getCategoryIcon = (cat: NotificationCategory) => {
    switch (cat) {
      case 'room_alert':
        return { Icon: KeyRound, tone: 'bg-indigo-50 text-indigo-600' };
      case 'new_match':
        return { Icon: Trophy, tone: 'bg-emerald-50 text-emerald-600' };
      case 'wallet_update':
        return { Icon: Wallet, tone: 'bg-amber-50 text-amber-600' };
      default:
        return { Icon: Megaphone, tone: 'bg-blue-50 text-blue-600' };
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-extrabold text-slate-900 truncate">
              Notifications
            </h1>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="h-9 px-3 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMuteSettings((prev) => !prev)}
            aria-label="Toggle notification mute settings"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              showMuteSettings
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Category Mute Settings Card */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMuteSettings((prev) => !prev)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                {user.muted_categories.length > 0 ? (
                  <BellOff className="w-4 h-4 text-rose-600" />
                ) : (
                  <Bell className="w-4 h-4 text-blue-600" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Mute Category Preferences
                </p>
                <p className="text-[11px] text-slate-500">
                  {user.muted_categories.length === 0
                    ? 'All alert categories active'
                    : `${user.muted_categories.length} category muted`}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-600">
              {showMuteSettings ? 'Hide' : 'Manage'}
            </span>
          </button>

          {showMuteSettings && (
            <div className="px-4 pb-4 pt-1 border-t border-slate-100 divide-y divide-slate-100">
              {APP_CONFIG.notificationCategories.map((cat) => {
                const isMuted = user.muted_categories.includes(cat.id);
                return (
                  <div
                    key={cat.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">
                        {cat.label}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {cat.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!isMuted}
                      aria-label={`Toggle ${cat.label}`}
                      onClick={() => toggleMuteCategory(cat.id)}
                      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                        !isMuted ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          !isMuted ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Supabase Error Banner */}
        {notificationsError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2.5 text-rose-700 text-xs font-bold"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="break-words">{notificationsError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshNotifications()}
              className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Inbox List */}
        {notificationsLoading && notifications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <p className="text-xs font-bold text-slate-500">
              Loading notifications...
            </p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <Bell className="w-6 h-6" />
            </div>
            <h2 className="text-sm font-bold text-slate-800">No notifications yet</h2>
            <p className="text-xs text-slate-500 mt-1">
              Room IDs, match openings, and wallet updates will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item) => {
              const { Icon, tone } = getCategoryIcon(item.category);
              const isMuted = user.muted_categories.includes(item.category);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    void markNotificationRead(item.id);
                    if (item.action_route) {
                      navigate(item.action_route);
                    }
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                    item.is_read
                      ? 'bg-white border-slate-100 hover:bg-slate-50/60'
                      : 'bg-blue-50/45 border-blue-100 shadow-xs'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!item.is_read && (
                          <span
                            className="w-2.5 h-2.5 rounded-full bg-blue-600"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.message}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-[10.5px] text-slate-400 font-medium">
                      <span>{formatRelativeTime(item.created_at)}</span>
                      {isMuted && (
                        <>
                          <span>·</span>
                          <span className="text-rose-500 font-semibold">Muted category</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
