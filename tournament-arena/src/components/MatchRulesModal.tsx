import { CheckCircle2, ClipboardList, Lock, Trophy, X } from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import type { Tournament } from '../types';
import { formatCurrency } from '../utils/format';

interface MatchRulesModalProps {
  tournament: Tournament | null;
  isJoined: boolean;
  onClose: () => void;
  onJoinClick: (tournament: Tournament) => void;
}

export function MatchRulesModal({
  tournament,
  isJoined,
  onClose,
  onJoinClick,
}: MatchRulesModalProps) {
  const { settings } = useApp();

  if (!tournament) return null;

  const categoryMeta = APP_CONFIG.categories.find(
    (c) => c.id === tournament.category
  );
  const isFull = tournament.filled_slots >= tournament.max_slots;
  const canJoin = !isJoined && tournament.status === 'upcoming' && !isFull;

  const hasCustomRules =
    Array.isArray(tournament.rules) &&
    tournament.rules.some((line) => line.trim().length > 0);

  const resolvedRulesText = (
    hasCustomRules ? tournament.rules : settings.rules.defaultMatchRules
  ).join('\n');

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-rules-modal-title"
    >
      <div className="w-full max-w-md h-[88vh] sm:h-auto sm:max-h-[88vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Grabber handle on mobile */}
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 shrink-0 sm:hidden" />

        {/* Header */}
        <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="match-rules-modal-title"
                  className="text-base font-extrabold text-slate-900 leading-tight"
                >
                  Match Rules
                </h2>
                {categoryMeta && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase tracking-wide truncate max-w-[140px]">
                    {categoryMeta.title}
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-600 mt-0.5 truncate">
                {tournament.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Match Rules"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Match Specs Strip */}
        <div className="px-5 py-2.5 bg-slate-50/90 border-b border-slate-100 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600 shrink-0 tabular-nums">
          <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-800">
            Entry:{' '}
            <strong
              className={
                tournament.entry_fee === 0
                  ? 'text-emerald-600'
                  : 'text-slate-900'
              }
            >
              {tournament.entry_fee === 0
                ? 'FREE'
                : formatCurrency(tournament.entry_fee)}
            </strong>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-900 inline-flex items-center gap-1">
            <Trophy className="w-3 h-3 text-amber-600" />
            Prize: {formatCurrency(tournament.prize_pool)}
          </span>
          {tournament.duration && (
            <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-700">
              {tournament.duration}
            </span>
          )}
          {tournament.team_strength_rule?.trim() && (
            <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-700">
              {tournament.team_strength_rule.trim()}
            </span>
          )}
        </div>

        {/* Scrollable Formatted Rules Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 bg-[#F8FAFC]">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 shadow-2xs">
            <div className="font-bangla text-[13.5px] text-slate-800 leading-relaxed whitespace-pre-line break-words">
              {resolvedRulesText}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Action Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-white shrink-0">
          {canJoin ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-12 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer shrink-0"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJoinClick(tournament);
                }}
                className="flex-1 h-12 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-extrabold text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
              >
                🎮 Join This Match
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {isJoined && (
                <span className="h-11 px-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  Joined
                </span>
              )}
              {!isJoined && isFull && tournament.status === 'upcoming' && (
                <span className="h-11 px-3.5 rounded-2xl bg-slate-100 text-slate-600 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  Slots Full
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
