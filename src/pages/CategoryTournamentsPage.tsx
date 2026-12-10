import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { BottomNav } from '../components/BottomNav';
import { JoinMatchModal } from '../components/JoinMatchModal';
import { MatchRulesModal } from '../components/MatchRulesModal';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import type { MatchStatus, Tournament } from '../types';
import { formatCurrency, formatDhakaDateTime } from '../utils/format';

const STATUS_TABS: { id: MatchStatus; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export function CategoryTournamentsPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const {
    tournaments,
    registrations,
    totalBalance,
    matchesLoading,
    matchesError,
    refreshMatches,
  } = useApp();

  useEffect(() => {
    void refreshMatches();
  }, [refreshMatches]);

  const categoryMeta =
    APP_CONFIG.categories.find((c) => c.id === categoryId) ??
    APP_CONFIG.categories[0];

  const [statusFilter, setStatusFilter] = useState<MatchStatus>('upcoming');
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(
    null
  );
  const [rulesTournament, setRulesTournament] = useState<Tournament | null>(
    null
  );

  const categoryTournaments = useMemo(
    () => tournaments.filter((t) => t.category === categoryMeta.id),
    [tournaments, categoryMeta.id]
  );

  const filtered = useMemo(
    () => categoryTournaments.filter((t) => t.status === statusFilter),
    [categoryTournaments, statusFilter]
  );

  const counts = useMemo(
    () => ({
      upcoming: categoryTournaments.filter((t) => t.status === 'upcoming').length,
      live: categoryTournaments.filter((t) => t.status === 'live').length,
      completed: categoryTournaments.filter((t) => t.status === 'completed').length,
    }),
    [categoryTournaments]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to Home"
            className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 truncate uppercase tracking-tight">
              {categoryMeta.title}
            </h1>
            <p className="text-[11px] text-slate-500 truncate">
              {categoryMeta.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/wallet')}
          className="h-9 px-3 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 flex items-center gap-1.5 text-emerald-800 font-bold text-xs tabular-nums shrink-0 cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5 text-emerald-600" />
          <span>{formatCurrency(totalBalance)}</span>
        </button>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Filter Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-2xl border border-slate-200/70 shadow-xs">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                    active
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

        {/* Tournament Cards */}
        {matchesLoading && tournaments.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <p className="text-xs font-bold text-slate-500">
              Loading live matches...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center shadow-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="text-sm font-bold text-slate-800">
              No {statusFilter} matches right now
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
              Check other tabs or switch to another eFootball mode from Home.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filtered.map((tournament) => {
              const isJoined = registrations.some(
                (r) => r.tournament_id === tournament.id
              );
              const isFull = tournament.filled_slots >= tournament.max_slots;
              const pct = Math.min(
                100,
                Math.round((tournament.filled_slots / tournament.max_slots) * 100)
              );

              return (
                <article
                  key={tournament.id}
                  className="bg-white rounded-2xl border border-slate-100 shadow-xs p-4 space-y-3.5"
                >
                  {/* Top Title + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-extrabold text-slate-900 leading-snug">
                        {tournament.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-slate-500">
                        <span className="font-semibold text-indigo-600">
                          {tournament.format}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                          {formatDhakaDateTime(tournament.match_time)}
                        </span>
                      </div>
                    </div>

                    {isJoined ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Joined
                      </span>
                    ) : tournament.status === 'live' ? (
                      <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 text-[11px] font-bold shrink-0">
                        LIVE
                      </span>
                    ) : null}
                  </div>

                  {/* Metrics Row */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Entry Fee
                      </p>
                      <p
                        className={`text-sm font-extrabold mt-0.5 tabular-nums ${
                          tournament.entry_fee === 0
                            ? 'text-emerald-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {tournament.entry_fee === 0
                          ? 'FREE'
                          : formatCurrency(tournament.entry_fee)}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                        Prize Pool
                      </p>
                      <p className="text-sm font-extrabold text-amber-900 mt-0.5 tabular-nums">
                        {formatCurrency(tournament.prize_pool)}
                      </p>
                    </div>
                  </div>

                  {/* Slots Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-600 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {tournament.filled_slots}/{tournament.max_slots} Players
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {isFull
                          ? 'Slots Full'
                          : (() => {
                              const left = tournament.max_slots - tournament.filled_slots;
                              return `${left} ${left === 1 ? 'spot' : 'spots'} left`;
                            })()}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull
                            ? 'bg-rose-500'
                            : pct >= 75
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Prize Breakdown / Winner + 2 Clear Action Buttons */}
                  <div className="space-y-2.5 pt-1 border-t border-slate-100">
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {tournament.winner_name
                        ? `Winner: ${tournament.winner_name}`
                        : tournament.prize_breakdown}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRulesTournament(tournament)}
                        className="h-11 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 active:scale-[0.98] border border-indigo-200/80 text-indigo-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <span>📋 Rules</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedTournament(tournament)}
                        className={`h-11 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isJoined
                            ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white shadow-sm shadow-emerald-600/20'
                            : tournament.status === 'upcoming' && !isFull
                              ? 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white shadow-sm shadow-blue-600/25'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <span>
                          {isJoined
                            ? '✅ Joined'
                            : tournament.status === 'upcoming' && !isFull
                              ? '🎮 Join Match'
                              : isFull && tournament.status !== 'completed'
                                ? '🔒 Full'
                                : tournament.status === 'live'
                                  ? '🟢 Live'
                                  : 'View Details'}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />

      <JoinMatchModal
        tournament={selectedTournament}
        onClose={() => setSelectedTournament(null)}
      />

      <MatchRulesModal
        tournament={rulesTournament}
        isJoined={
          rulesTournament
            ? registrations.some((r) => r.tournament_id === rulesTournament.id)
            : false
        }
        onClose={() => setRulesTournament(null)}
        onJoinClick={(t) => setSelectedTournament(t)}
      />
    </div>
  );
}
