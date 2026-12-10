import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Trophy } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { MatchChatModal } from '../components/MatchChatModal';
import { SubmitResultModal } from '../components/SubmitResultModal';
import { UserAvatar } from '../components/UserAvatar';
import { useApp } from '../context/AppContext';
import type { MatchStatus, Tournament } from '../types';
import {
  copyToClipboard,
  formatCurrency,
  formatDhakaTimeOnly,
} from '../utils/format';

const TABS: { id: MatchStatus; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export function MyMatchesPage() {
  const navigate = useNavigate();
  const {
    user,
    tournaments,
    registrations,
    lobbies,
    matchesLoading,
    matchesError,
    refreshMatches,
    showToast,
  } = useApp();

  useEffect(() => {
    void refreshMatches();
  }, [refreshMatches]);

  const [activeTab, setActiveTab] = useState<MatchStatus>('live');
  const [chatTournamentId, setChatTournamentId] = useState<string | null>(null);
  const [resultModalTournament, setResultModalTournament] =
    useState<Tournament | null>(null);

  const joinedEntries = useMemo(() => {
    return registrations
      .map((reg) => {
        const tournament = tournaments.find((t) => t.id === reg.tournament_id);
        return tournament ? { reg, tournament } : null;
      })
      .filter(
        (
          item
        ): item is {
          reg: (typeof registrations)[number];
          tournament: Tournament;
        } => Boolean(item)
      );
  }, [registrations, tournaments]);

  const counts = useMemo(
    () => ({
      upcoming: joinedEntries.filter((e) => e.tournament.status === 'upcoming')
        .length,
      live: joinedEntries.filter((e) => e.tournament.status === 'live').length,
      completed: joinedEntries.filter((e) => e.tournament.status === 'completed')
        .length,
    }),
    [joinedEntries]
  );

  const filtered = useMemo(
    () => joinedEntries.filter((e) => e.tournament.status === activeTab),
    [joinedEntries, activeTab]
  );

  const handleCopyOpponentId = async (ownerId: string) => {
    const ok = await copyToClipboard(ownerId);
    if (ok) {
      showToast(`eFootball ID কপি হয়েছে: ${ownerId}`, 'success');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 h-14 flex items-center justify-between">
        <div>
          <h1 className="text-base font-extrabold text-slate-900">My Match</h1>
          <p className="font-bangla text-[11px] text-slate-500">
            তোমার সব জয়েন করা ম্যাচ এখানে
          </p>
        </div>
        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full tabular-nums">
          {joinedEntries.length} Matches
        </span>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* 3 Clear Tabs: Upcoming, Live, Completed */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-2xl border border-slate-200/70 shadow-xs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {matchesError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
            {matchesError}
          </div>
        )}

        {matchesLoading && joinedEntries.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <p className="text-xs font-bold text-slate-500">
              Loading your joined matches...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              No {activeTab} matches yet
            </h2>
            <p className="font-bangla text-xs text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
              হোম পেজ থেকে পছন্দের ম্যাচে জয়েন করলে এখানে দেখাবে।
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Browse Matches
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(({ reg, tournament }) => {
              const lobby = lobbies[tournament.id];
              const opponent = lobby
                ? lobby.host.user_id === user?.id
                  ? lobby.opponent ?? null
                  : lobby.host
                : null;
              const opponentName = opponent?.efootball_ign || 'অপোনেন্ট খোঁজা হচ্ছে…';
              const opponentId = opponent?.owner_id && opponent.owner_id !== 'N/A' ? opponent.owner_id : '';
              const hasUnread = (lobby?.unread_from_opponent ?? 0) > 0;
              const matchTimeStr = formatDhakaTimeOnly(tournament.match_time);
              const submission = reg.result_submission;

              const finalResultBadge = tournament.is_cancelled
                ? {
                    label: 'Cancelled · Refunded',
                    tone: 'bg-rose-50 text-rose-700 border-rose-200',
                  }
                : submission
                  ? submission.review_status === 'pending'
                    ? {
                        label: 'Pending Review',
                        tone: 'bg-amber-50 text-amber-800 border-amber-200',
                      }
                    : submission.review_status === 'rejected'
                      ? {
                          label: 'Result Rejected',
                          tone: 'bg-rose-50 text-rose-700 border-rose-200',
                        }
                      : (submission.outcome ??
                            (submission.my_score >= submission.opponent_score
                              ? 'won'
                              : 'lost')) === 'won'
                        ? {
                            label: `🏆 Won (${submission.my_score}-${submission.opponent_score})`,
                            tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                          }
                        : {
                            label: `😔 Lost (${submission.my_score}-${submission.opponent_score})`,
                            tone: 'bg-rose-50 text-rose-700 border-rose-200',
                          }
                  : {
                      label: 'Pending Review',
                      tone: 'bg-slate-100 text-slate-600 border-slate-200',
                    };

              return (
                <article
                  key={reg.id}
                  className="bg-white rounded-3xl border border-slate-100 shadow-xs p-4 space-y-3.5"
                >
                  {/* TOP ROW: Match Title + Clear Colorful Status Pill */}
                  <div className="flex items-start justify-between gap-2.5">
                    <h2 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                      {tournament.title}
                    </h2>

                    {tournament.status === 'upcoming' && (
                      <span className="font-bangla px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums">
                        ⏳ ম্যাচ শুরু হবে {matchTimeStr}
                      </span>
                    )}

                    {tournament.status === 'live' && (
                      <span className="font-bangla inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                        <span className="animate-pulse">🟢</span>
                        <span>ম্যাচ চলছে</span>
                      </span>
                    )}

                    {tournament.status === 'completed' && (
                      <span className="font-bangla px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold whitespace-nowrap shrink-0">
                        ✅ ম্যাচ শেষ
                      </span>
                    )}
                  </div>

                  {/* MIDDLE ROW: Simple Opponent Strip + Prize & Entry Badges */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {opponent ? (
                          <UserAvatar
                            user={opponent}
                            size="sm"
                            fallbackClassName="bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-500 font-extrabold text-xs flex items-center justify-center shrink-0">
                            ?
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-slate-400 leading-none">
                            Opponent
                          </p>
                          <p className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                            {opponentName}
                          </p>
                        </div>
                      </div>

                      {opponentId && (
                        <button
                          type="button"
                          onClick={() => handleCopyOpponentId(opponentId)}
                          className="h-9 px-3 rounded-full bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs active:scale-[0.97] transition-all shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy ID</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                      <span className="px-2.5 py-1 rounded-full bg-amber-100/70 text-amber-900 text-[11px] font-extrabold tabular-nums">
                        🏆 Prize: {formatCurrency(tournament.prize_pool)}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-bold tabular-nums">
                        Entry:{' '}
                        {tournament.entry_fee === 0
                          ? 'FREE'
                          : formatCurrency(tournament.entry_fee)}
                      </span>
                    </div>
                  </div>

                  {/* BOTTOM ACTION BUTTONS (Max 2 big, obvious buttons) */}
                  {tournament.status === 'upcoming' && (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `ম্যাচ শুরু হলে (${matchTimeStr}-এ) চ্যাট অটোমেটিক খুলে যাবে!`,
                          'info'
                        )
                      }
                      className="w-full h-12 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-slate-600 font-bangla font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>🔒 চ্যাট খুলবে {matchTimeStr}-এ</span>
                    </button>
                  )}

                  {tournament.status === 'live' && (
                    <div className="space-y-2.5">
                      {/* 1. Primary Big Blue Chat Button */}
                      <button
                        type="button"
                        onClick={() => setChatTournamentId(tournament.id)}
                        className="relative w-full h-12 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bangla font-extrabold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all cursor-pointer"
                      >
                        <span>💬 অপোনেন্টের সাথে চ্যাট করুন</span>
                        {hasUnread && (
                          <span
                            aria-label="New message"
                            className="w-2.5 h-2.5 rounded-full bg-rose-400 ring-2 ring-white shrink-0"
                          />
                        )}
                      </button>

                      {/* 2. Secondary Clean Green Submit Result Button */}
                      {submission && submission.review_status !== 'rejected' ? (
                        <div className="w-full h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bangla text-xs font-extrabold flex items-center justify-center gap-2">
                          <span>
                            ✅ রেজাল্ট জমা হয়েছে ({submission.my_score}-
                            {submission.opponent_score}) ·{' '}
                            {submission.review_status === 'verified'
                              ? 'Approved'
                              : 'Pending Review'}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setResultModalTournament(tournament)}
                          className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bangla font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
                        >
                          <span>
                            {submission?.review_status === 'rejected'
                              ? '📸 রেজাল্ট পুনরায় সাবমিট করুন'
                              : '📸 রেজাল্ট সাবমিট করুন'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {tournament.status === 'completed' && (
                    <div className="flex items-center justify-between gap-2.5">
                      <span
                        className={`h-11 px-3.5 rounded-2xl border text-xs font-extrabold inline-flex items-center justify-center shrink-0 ${finalResultBadge.tone}`}
                      >
                        {finalResultBadge.label}
                      </span>

                      <button
                        type="button"
                        onClick={() => setChatTournamentId(tournament.id)}
                        className="flex-1 h-11 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bangla font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>💬 চ্যাট হিস্ট্রি দেখুন</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />

      <MatchChatModal
        tournament={
          chatTournamentId
            ? tournaments.find((t) => t.id === chatTournamentId) ?? null
            : null
        }
        onClose={() => setChatTournamentId(null)}
      />

      <SubmitResultModal
        tournament={resultModalTournament}
        onClose={() => setResultModalTournament(null)}
      />
    </div>
  );
}
