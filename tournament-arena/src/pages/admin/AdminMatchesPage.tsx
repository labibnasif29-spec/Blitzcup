import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  ChevronRight,
  Copy,
  Lock,
  Plus,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { APP_CONFIG } from '../../config/appConfig';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { MatchControlModal } from '../../components/admin/MatchControlModal';
import { MatchFormModal } from '../../components/admin/MatchFormModal';
import { useApp } from '../../context/AppContext';
import type { Tournament } from '../../types';
import { formatCurrency, formatDhakaDateTime } from '../../utils/format';

type MatchFilterTab = 'upcoming' | 'live' | 'review' | 'completed';

interface MatchesLocationState {
  initialTab?: MatchFilterTab;
}

export function AdminMatchesPage() {
  const location = useLocation();
  const {
    tournaments,
    allRegistrations,
    allLobbies,
    matchesLoading,
    matchesError,
    refreshMatches,
  } = useApp();

  const navState = location.state as MatchesLocationState | null;
  const [activeFilter, setActiveFilter] = useState<MatchFilterTab>(
    navState?.initialTab ?? 'live'
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(
    null
  );
  const [isDuplicateForm, setIsDuplicateForm] = useState(false);

  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [controlInitialTab, setControlInitialTab] = useState<
    'controls' | 'players' | 'chat' | 'results'
  >('controls');

  useEffect(() => {
    void refreshMatches();
  }, [refreshMatches]);

  useEffect(() => {
    if (navState?.initialTab) {
      setActiveFilter(navState.initialTab);
    }
  }, [navState?.initialTab]);

  const categoryTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    APP_CONFIG.categories.forEach((c) => {
      map[c.id] = c.title;
    });
    return map;
  }, []);

  const reviewMetaByMatchId = useMemo(() => {
    const meta: Record<
      string,
      { needsReview: boolean; pendingResults: number; hasDispute: boolean }
    > = {};

    tournaments.forEach((t) => {
      const pendingResults = allRegistrations.filter(
        (r) =>
          r.tournament_id === t.id &&
          r.result_submission?.review_status === 'pending'
      ).length;
      const hasDispute = Boolean(
        allLobbies[t.id]?.dispute &&
          allLobbies[t.id].dispute?.status !== 'resolved'
      );
      const needsReview =
        !t.payout_locked &&
        (Boolean(t.is_result_pending) || pendingResults > 0 || hasDispute);
      meta[t.id] = { needsReview, pendingResults, hasDispute };
    });

    return meta;
  }, [tournaments, allRegistrations, allLobbies]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let live = 0;
    let review = 0;
    let completed = 0;

    tournaments.forEach((t) => {
      if (reviewMetaByMatchId[t.id]?.needsReview) review += 1;
      if (t.status === 'upcoming') upcoming += 1;
      else if (t.status === 'live') live += 1;
      else if (t.status === 'completed') completed += 1;
    });

    return { upcoming, live, review, completed };
  }, [tournaments, reviewMetaByMatchId]);

  const filteredMatches = useMemo(() => {
    return tournaments
      .filter((t) => {
        if (activeFilter === 'review') {
          return reviewMetaByMatchId[t.id]?.needsReview;
        }
        return t.status === activeFilter;
      })
      .sort(
        (a, b) =>
          new Date(b.match_time).getTime() - new Date(a.match_time).getTime()
      );
  }, [tournaments, activeFilter, reviewMetaByMatchId]);

  const openCreateModal = () => {
    setEditingTournament(null);
    setIsDuplicateForm(false);
    setFormOpen(true);
  };

  const openEditModal = (t: Tournament) => {
    setSelectedMatchId(null);
    setEditingTournament(t);
    setIsDuplicateForm(false);
    setFormOpen(true);
  };

  const openDuplicateModal = (t: Tournament) => {
    setSelectedMatchId(null);
    setEditingTournament(t);
    setIsDuplicateForm(true);
    setFormOpen(true);
  };

  const openMatchControl = (t: Tournament) => {
    setControlInitialTab(activeFilter === 'review' ? 'results' : 'controls');
    setSelectedMatchId(t.id);
  };

  const filterTabs: Array<{
    id: MatchFilterTab;
    label: string;
    count: number;
    isAlert?: boolean;
  }> = [
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'live', label: 'Live', count: counts.live },
    { id: 'review', label: 'Review', count: counts.review, isAlert: true },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  return (
    <AdminLayout
      title="Matches"
      subtitle="Create, Control, Inspect Chat & Pay Winners"
      headerRight={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void refreshMatches()}
            disabled={matchesLoading}
            aria-label="Refresh matches"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${matchesLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span>Create Match</span>
          </button>
        </div>
      }
    >
      {/* 4 Filter Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-1 grid grid-cols-4 gap-1 shadow-2xs">
        {filterTabs.map((tab) => {
          const active = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`h-10 rounded-xl text-[11.5px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              {tab.isAlert && tab.count > 0 ? (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center tabular-nums ${
                    active
                      ? 'bg-rose-400 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {tab.count}
                </span>
              ) : (
                <span
                  className={`text-[10px] font-bold tabular-nums ${
                    active ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  ({tab.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {matchesError && (
        <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          {matchesError}
        </div>
      )}

      {/* Match Cards */}
      {matchesLoading && tournaments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center">
          <p className="text-xs font-bold text-slate-500">
            Loading live matches from Supabase...
          </p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/70 p-8 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-800">
            No matches in {activeFilter}
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            {activeFilter === 'review'
              ? 'All submitted results and No-Show reports are cleared!'
              : 'Tap "+ Create Match" at the top to publish a new eFootball match.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMatches.map((t) => {
            const rev = reviewMetaByMatchId[t.id];
            const statusBadge = t.is_cancelled
              ? {
                  label: 'Cancelled',
                  cls: 'bg-rose-50 text-rose-700 border-rose-200',
                }
              : t.is_result_pending
                ? {
                    label: 'Result Pending',
                    cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  }
                : t.status === 'live'
                  ? {
                      label: '● LIVE',
                      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    }
                  : t.status === 'completed'
                    ? {
                        label: 'Completed',
                        cls: 'bg-slate-100 text-slate-600 border-slate-200',
                      }
                    : {
                        label: 'Upcoming',
                        cls: 'bg-amber-50 text-amber-700 border-amber-200',
                      };

            return (
              <div
                key={t.id}
                role="button"
                tabIndex={0}
                onClick={() => openMatchControl(t)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openMatchControl(t);
                  }
                }}
                className="bg-white hover:border-indigo-300 rounded-2xl border border-slate-200/80 p-4 shadow-2xs transition-all cursor-pointer space-y-3"
              >
                {/* Top Badges */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase tracking-wide">
                      {categoryTitleMap[t.category] || t.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusBadge.cls}`}
                    >
                      {statusBadge.label}
                    </span>
                    {t.payout_locked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                        <Lock className="w-2.5 h-2.5" />
                        Paid
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDuplicateModal(t);
                    }}
                    className="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </button>
                </div>

                {/* Title & Dhaka Time */}
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                    {t.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-semibold mt-1 inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{formatDhakaDateTime(t.match_time)}</span>
                  </p>
                </div>

                {/* Review Alert Strip if pending result or No-Show report */}
                {rev?.needsReview && (
                  <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-[11px] font-extrabold text-rose-800">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>
                      {rev.pendingResults > 0
                        ? `${rev.pendingResults} result screenshot(s) waiting for review`
                        : ''}
                      {rev.pendingResults > 0 && rev.hasDispute ? ' · ' : ''}
                      {rev.hasDispute ? 'No-Show / Issue reported' : ''}
                    </span>
                  </div>
                )}

                {/* Bottom Metrics & Open Hint */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-bold text-slate-600">
                      Entry:{' '}
                      <strong className="text-slate-900">
                        {t.entry_fee === 0 ? 'FREE' : formatCurrency(t.entry_fee)}
                      </strong>
                    </span>
                    <span className="font-bold text-slate-600">
                      Prize:{' '}
                      <strong className="text-emerald-700">
                        {formatCurrency(t.prize_pool)}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="text-slate-900">
                        {t.filled_slots}/{t.max_slots}
                      </strong>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-indigo-600">
                    <span>Manage</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit / Duplicate Form Modal */}
      <MatchFormModal
        open={formOpen}
        initialTournament={editingTournament}
        isDuplicate={isDuplicateForm}
        onClose={() => setFormOpen(false)}
      />

      {/* Match Control Modal (Controls, Players, Live Chat Inspector, Results & Winner) */}
      <MatchControlModal
        tournamentId={selectedMatchId}
        initialSubTab={controlInitialTab}
        onClose={() => setSelectedMatchId(null)}
        onEdit={openEditModal}
        onDuplicate={openDuplicateModal}
      />
    </AdminLayout>
  );
}
