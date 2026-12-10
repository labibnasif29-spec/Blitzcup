import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Shield,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { arenaService } from '../services/arenaService';
import type { Tournament } from '../types';
import { formatCurrency, formatDhakaDateTime } from '../utils/format';

interface JoinMatchModalProps {
  tournament: Tournament | null;
  onClose: () => void;
}

export function JoinMatchModal({ tournament, onClose }: JoinMatchModalProps) {
  const navigate = useNavigate();
  const { user, registrations, joinTournament } = useApp();

  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tournament && user) {
      setJoining(false);
      setError(null);
    }
  }, [tournament, user]);

  if (!tournament || !user) return null;

  const isJoined = registrations.some((r) => r.tournament_id === tournament.id);
  const isFull = tournament.filled_slots >= tournament.max_slots;
  const isOpen = tournament.status === 'upcoming';
  const savedIgn = (user.efootball_ign || '').trim();
  const missingIgn = savedIgn.length === 0;

  const breakdown = arenaService.calculateFeeBreakdown(
    tournament.entry_fee,
    user.deposit_balance,
    user.winnings_balance
  );

  const handleConfirmJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (joining) return;
    setError(null);

    if (missingIgn) {
      setError(
        'Please set your In-Game Username (eFootball) in Edit Profile before joining a match.'
      );
      return;
    }

    setJoining(true);
    try {
      const res = await joinTournament({
        tournament_id: tournament.id,
      });

      if (!res.ok) {
        setError(res.error ?? 'Could not join match.');
        return;
      }
      onClose();
    } finally {
      setJoining(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-slate-100">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              {tournament.format}
            </p>
            <h2
              id="join-modal-title"
              className="text-base font-extrabold text-slate-900 leading-snug mt-0.5"
            >
              {tournament.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match details"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <form onSubmit={handleConfirmJoin} className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Quick Match Facts */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Entry Fee</p>
              <p
                className={`text-sm font-extrabold mt-0.5 tabular-nums ${
                  tournament.entry_fee === 0 ? 'text-emerald-600' : 'text-slate-900'
                }`}
              >
                {tournament.entry_fee === 0
                  ? 'FREE'
                  : formatCurrency(tournament.entry_fee)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100 text-center">
              <p className="text-[10px] font-bold text-amber-700 uppercase">Prize Pool</p>
              <p className="text-sm font-extrabold text-amber-900 mt-0.5 tabular-nums">
                {formatCurrency(tournament.prize_pool)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <p className="text-[10px] font-bold text-slate-500 uppercase">Slots</p>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                {tournament.filled_slots}/{tournament.max_slots}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 text-xs text-slate-600 bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Kickoff:{' '}
                <strong className="text-slate-900">
                  {formatDhakaDateTime(tournament.match_time)} (Dhaka)
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{tournament.prize_breakdown}</span>
            </div>
            {tournament.winner_name && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Champion: <strong className="text-emerald-700">{tournament.winner_name}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Rules */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-indigo-600" />
              Match Rules
            </p>
            <ul className="space-y-1.5">
              {tournament.rules.map((rule, i) => (
                <li
                  key={i}
                  className="text-xs text-slate-600 flex items-start gap-2 leading-relaxed"
                >
                  <span className="text-indigo-500 font-bold">•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {isJoined ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-bold text-emerald-900">Already Registered!</p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Open My Match to see your Room ID, Password & result submission.
                </p>
              </div>
            </div>
          ) : !isOpen ? (
            <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-center">
              <p className="text-xs font-semibold text-slate-600">
                {tournament.status === 'live'
                  ? 'This match is currently Live. Registration is closed.'
                  : 'This tournament has been completed.'}
              </p>
            </div>
          ) : isFull ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center">
              <p className="text-xs font-semibold text-rose-700">
                All {tournament.max_slots} slots are filled for this match.
              </p>
            </div>
          ) : (
            <>
              {/* Missing Saved In-Game Username Warning (Legacy Account Edge Case) */}
              {missingIgn && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2.5 text-xs text-amber-900">
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span className="font-semibold leading-snug">
                      Please set your In-Game Username (eFootball) in Edit Profile before joining.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate('/profile', { state: { openEditProfile: true } });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Edit Profile
                  </button>
                </div>
              )}

              {/* Wallet Deduction Breakdown */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-indigo-600" />
                    Deduction Breakdown
                  </span>
                  <span className="text-xs font-bold text-slate-900 tabular-nums">
                    Total Fee:{' '}
                    {tournament.entry_fee === 0
                      ? 'FREE'
                      : formatCurrency(tournament.entry_fee)}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600 pt-1 border-t border-slate-200/70">
                  <div className="flex items-center justify-between">
                    <span>From Deposit Balance ({formatCurrency(user.deposit_balance)})</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      -{formatCurrency(breakdown.fromDeposit)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>From Winnings Balance ({formatCurrency(user.winnings_balance)})</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      -{formatCurrency(breakdown.fromWinnings)}
                    </span>
                  </div>
                </div>

                {!breakdown.canAfford && (
                  <div className="pt-2 border-t border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-700">
                    <span className="font-semibold">
                      Short by {formatCurrency(breakdown.shortfall)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/wallet');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer whitespace-nowrap"
                    >
                      + Add Money
                    </button>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-medium">{error}</span>
                </div>
              )}
            </>
          )}

          {/* Action Buttons */}
          <div className="pt-2 pb-1 flex gap-2.5">
            {isJoined ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/my-matches');
                }}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Go to My Match
              </button>
            ) : isOpen && !isFull ? (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!breakdown.canAfford || missingIgn || joining}
                  className={`flex-1 h-12 rounded-xl font-bold text-sm transition-all ${
                    breakdown.canAfford && !missingIgn && !joining
                      ? 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white shadow-md shadow-indigo-600/20 cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {joining
                    ? 'Joining...'
                    : tournament.entry_fee === 0
                      ? 'Confirm Free Join'
                      : `Pay ${formatCurrency(tournament.entry_fee)} & Join`}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 rounded-xl bg-slate-900 text-white font-bold text-sm cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
