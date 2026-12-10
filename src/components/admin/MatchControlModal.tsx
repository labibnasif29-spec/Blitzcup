import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  Lock,
  MessageSquare,
  Play,
  Send,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
  UserMinus,
  Users,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabaseChatService } from '../../services/supabaseChatService';
import type {
  LobbyChatMessage,
  SupabaseMatchStatus,
  Tournament,
  UserProfile,
} from '../../types';
import {
  copyToClipboard,
  formatCurrency,
  formatDhakaDateTime,
  formatDhakaTimeOnly,
} from '../../utils/format';
import { UserAvatar } from '../UserAvatar';
import { ConfirmDialog } from './ConfirmDialog';

type ControlTab = 'controls' | 'players' | 'chat' | 'results';

interface MatchControlModalProps {
  tournamentId: string | null;
  initialSubTab?: ControlTab;
  onClose: () => void;
  onEdit: (tournament: Tournament) => void;
  onDuplicate?: (tournament: Tournament) => void;
}

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'success' | 'primary';
  action: () => void | Promise<void>;
}

export function MatchControlModal({
  tournamentId,
  initialSubTab = 'controls',
  onClose,
  onEdit,
}: MatchControlModalProps) {
  const {
    tournaments,
    allUsers,
    allRegistrations,
    allLobbies,
    adminUpdateTournamentStatus,
    adminDeleteTournament,
    adminCancelTournamentAndRefund,
    adminKickAndRefundPlayer,
    adminReviewResultSubmission,
    adminSendMatchChatMessage,
    adminDeclareWinnerAndPay,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ControlTab>(initialSubTab);
  const [adminChatText, setAdminChatText] = useState('');
  const [chatMessages, setChatMessages] = useState<LobbyChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [selectedWinnerId, setSelectedWinnerId] = useState('');
  const [prizeAmountInput, setPrizeAmountInput] = useState('');
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const tournament = useMemo(
    () => tournaments.find((t) => t.id === tournamentId) ?? null,
    [tournaments, tournamentId]
  );

  const usersById = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    allUsers.forEach((u) => {
      map[u.id] = u;
    });
    return map;
  }, [allUsers]);

  const matchRegistrations = useMemo(
    () =>
      tournament
        ? allRegistrations.filter((r) => r.tournament_id === tournament.id)
        : [],
    [allRegistrations, tournament]
  );

  const lobby = tournament ? allLobbies[tournament.id] : undefined;

  const submittedRegs = useMemo(
    () => matchRegistrations.filter((r) => Boolean(r.result_submission)),
    [matchRegistrations]
  );

  // Build eligible winner candidates (registered players, plus lobby fallback if matched to real user)
  const winnerCandidates = useMemo(() => {
    if (!tournament) return [];
    const seen = new Set<string>();
    const list: Array<{
      userId: string;
      uidCode: string;
      fullName: string;
      ign: string;
      claimLabel?: string;
    }> = [];

    matchRegistrations.forEach((reg) => {
      const profile = usersById[reg.user_id];
      if (!profile || seen.has(profile.id)) return;
      seen.add(profile.id);
      const sub = reg.result_submission;
      const claimLabel = sub
        ? `${sub.outcome === 'lost' ? 'Reported Loss' : 'Claimed Win'} (${sub.my_score} - ${sub.opponent_score})`
        : undefined;
      list.push({
        userId: profile.id,
        uidCode: profile.uid_code,
        fullName: profile.full_name,
        ign: reg.efootball_ign || profile.efootball_ign,
        claimLabel,
      });
    });

    if (lobby) {
      [lobby.host, lobby.opponent].forEach((part) => {
        if (!part) return;
        const profile = usersById[part.user_id];
        if (!profile || seen.has(profile.id)) return;
        seen.add(profile.id);
        list.push({
          userId: profile.id,
          uidCode: profile.uid_code,
          fullName: profile.full_name,
          ign: part.efootball_ign || profile.efootball_ign,
        });
      });
    }

    return list;
  }, [tournament, matchRegistrations, usersById, lobby]);

  useEffect(() => {
    if (!tournament) return;
    setActiveTab(initialSubTab);
    setAdminChatText('');
    setZoomedImageUrl(null);
    setActionError(null);
    setPrizeAmountInput(String(tournament.prize_pool));
    if (winnerCandidates.length > 0) {
      const preferred =
        winnerCandidates.find((c) => c.claimLabel?.startsWith('Claimed Win')) ??
        winnerCandidates[0];
      setSelectedWinnerId(preferred.userId);
    } else {
      setSelectedWinnerId('');
    }
  }, [tournament?.id, initialSubTab]);

  // Keep winner selection valid if registrations change
  useEffect(() => {
    if (
      winnerCandidates.length > 0 &&
      !winnerCandidates.some((c) => c.userId === selectedWinnerId)
    ) {
      setSelectedWinnerId(winnerCandidates[0].userId);
    }
  }, [winnerCandidates, selectedWinnerId]);

  const chatHostUserId = lobby?.host.user_id ?? null;

  // Load & subscribe to live messages from Supabase `public.match_messages`
  useEffect(() => {
    if (!tournament?.id) {
      setChatMessages([]);
      setChatLoading(false);
      return;
    }

    let active = true;
    setChatLoading(true);

    const loadChat = async () => {
      const res = await supabaseChatService.fetchMatchMessages(
        tournament.id,
        chatHostUserId
      );
      if (!active) return;
      if (res.ok && res.data) {
        setChatMessages(res.data);
      } else if (res.error) {
        setActionError(res.error);
      }
      setChatLoading(false);
    };

    void loadChat();

    const unsubscribe = supabaseChatService.subscribeToMatchMessages(
      tournament.id,
      (incoming) => {
        if (!active) return;
        setChatMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
        );
      },
      chatHostUserId
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [tournament?.id, chatHostUserId]);

  if (!tournament) return null;

  const hasOpenDispute = Boolean(
    lobby?.dispute && lobby.dispute.status !== 'resolved'
  );
  const pendingResultCount = submittedRegs.filter(
    (r) => r.result_submission?.review_status === 'pending'
  ).length;
  const resultsBadge =
    !tournament.payout_locked && (pendingResultCount > 0 || hasOpenDispute)
      ? pendingResultCount + (hasOpenDispute ? 1 : 0)
      : 0;

  const handleStatusChange = async (nextStatus: SupabaseMatchStatus) => {
    if (busy || tournament.payout_locked) return;
    setBusy(true);
    try {
      await adminUpdateTournamentStatus(tournament.id, nextStatus);
    } finally {
      setBusy(false);
    }
  };

  const handleStartMatchLive = async () => {
    if (busy || tournament.status !== 'upcoming' || tournament.is_cancelled) return;
    setBusy(true);
    try {
      await adminUpdateTournamentStatus(tournament.id, 'live');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelMatchClick = () => {
    setActionError(null);
    setConfirmState({
      title: 'Cancel Match & Refund All?',
      description: `This will cancel "${tournament.title}" and refund paid entry fees to all ${matchRegistrations.length} joined player(s) in Supabase.`,
      confirmLabel: 'Cancel & Refund All',
      tone: 'danger',
      action: async () => {
        setConfirmState(null);
        setActionError(null);
        setBusy(true);
        try {
          const res = await adminCancelTournamentAndRefund(tournament.id, '');
          if (!res.ok) {
            setActionError(res.error ?? 'Could not cancel match.');
          }
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleDeleteMatchClick = () => {
    setActionError(null);
    setConfirmState({
      title: 'Delete Match Permanently?',
      description: `This will permanently delete "${tournament.title}" and its participant/result rows from Supabase. This action cannot be undone.`,
      confirmLabel: 'Delete Match',
      tone: 'danger',
      action: async () => {
        setConfirmState(null);
        setActionError(null);
        setBusy(true);
        try {
          const res = await adminDeleteTournament(tournament.id);
          if (res.ok) {
            onClose();
          } else {
            setActionError(res.error ?? 'Could not delete match.');
          }
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleKickClick = (regId: string, playerName: string, feePaid: number) => {
    setActionError(null);
    setConfirmState({
      title: `Kick ${playerName}?`,
      description:
        feePaid > 0
          ? `${playerName} will be removed from this match and ${formatCurrency(feePaid)} will be automatically refunded to their wallet.`
          : `${playerName} will be removed from this match slot.`,
      confirmLabel: 'Kick & Refund',
      tone: 'danger',
      action: async () => {
        setConfirmState(null);
        setActionError(null);
        setBusy(true);
        try {
          const res = await adminKickAndRefundPlayer(tournament.id, regId);
          if (!res.ok) {
            setActionError(res.error ?? 'Could not remove player.');
          }
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleReviewResult = async (
    submissionId: string | undefined,
    decision: 'verified' | 'rejected'
  ) => {
    if (!submissionId || busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await adminReviewResultSubmission(submissionId, decision);
      if (!res.ok) {
        setActionError(res.error ?? 'Could not process result submission.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendAdminMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (chatSending) return;
    const trimmed = adminChatText.trim();
    if (!trimmed) return;

    setChatSending(true);
    setActionError(null);
    try {
      const res = await adminSendMatchChatMessage(tournament.id, trimmed);
      if (res.ok && res.data) {
        const sentMsg = res.data;
        setChatMessages((prev) =>
          prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]
        );
        setAdminChatText('');
      } else {
        setActionError(res.error ?? 'Could not send chat message.');
      }
    } finally {
      setChatSending(false);
    }
  };

  const handleDeclareWinnerClick = () => {
    setActionError(null);
    const chosen = winnerCandidates.find((c) => c.userId === selectedWinnerId);
    const parsedPrize = Math.max(0, Math.round(Number(prizeAmountInput) || 0));
    if (!chosen) {
      showToast('Select a winner first.', 'error');
      return;
    }

    setConfirmState({
      title: 'Declare Winner & Pay Prize?',
      description: `Declare ${chosen.fullName} (${chosen.ign}, UID #${chosen.uidCode}) as winner and credit ${formatCurrency(parsedPrize || tournament.prize_pool)} to their Winnings Balance? This marks the match Completed and permanently locks payout so it cannot be paid twice.`,
      confirmLabel: `Declare Winner & Pay`,
      tone: 'success',
      action: async () => {
        setConfirmState(null);
        setActionError(null);
        setBusy(true);
        try {
          const res = await adminDeclareWinnerAndPay(
            tournament.id,
            chosen.userId,
            parsedPrize || tournament.prize_pool
          );
          if (!res.ok) {
            setActionError(res.error ?? 'Could not declare match winner.');
          }
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleCopyText = async (value: string, label: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      showToast(`${label} copied: ${value}`, 'success');
    }
  };

  const subTabs: Array<{
    id: ControlTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'controls', label: 'Controls', icon: Sliders },
    {
      id: 'players',
      label: `Players (${matchRegistrations.length})`,
      icon: Users,
    },
    {
      id: 'chat',
      label: 'Live Chat',
      icon: MessageSquare,
      badge: chatMessages.length ? chatMessages.length : undefined,
    },
    {
      id: 'results',
      label: 'Results',
      icon: Award,
      badge: resultsBadge || undefined,
    },
  ];

  const statusPill = tournament.is_cancelled
    ? { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
    : tournament.is_result_pending
      ? { label: 'Result Pending', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
      : tournament.status === 'live'
        ? { label: 'LIVE', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
        : tournament.status === 'completed'
          ? { label: 'Completed', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
          : { label: 'Upcoming', cls: 'bg-amber-50 text-amber-700 border-amber-200' };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Match Control Panel"
    >
      <div className="w-full max-w-xl h-[92vh] sm:h-[88vh] bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden relative">
        {/* Top Modal Header */}
        <div className="bg-white border-b border-slate-200/80 px-4 pt-4 pb-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${statusPill.cls}`}
                >
                  {statusPill.label}
                </span>
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  {tournament.filled_slots}/{tournament.max_slots} Slots
                </span>
                {tournament.payout_locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                    <Lock className="w-2.5 h-2.5" />
                    Paid
                  </span>
                )}
              </div>
              <h2 className="text-sm font-extrabold text-slate-900 mt-1.5 leading-snug truncate">
                {tournament.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close match controls"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Sub-Tabs */}
          <div className="grid grid-cols-4 gap-1.5 mt-3 bg-slate-100 p-1 rounded-2xl">
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative h-9 px-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  {tab.id === 'results' && resultsBadge > 0 && (
                    <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {resultsBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {actionError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold"
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="break-words">{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
                className="w-6 h-6 rounded-full hover:bg-rose-100 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ==================== SUB-TAB 1: CONTROLS ==================== */}
          {activeTab === 'controls' && (
            <>
              {/* Match Info Summary */}
              <div className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Entry Fee
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {tournament.entry_fee === 0
                        ? 'FREE'
                        : formatCurrency(tournament.entry_fee)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[10px] font-bold uppercase text-emerald-700">
                      Prize Pool
                    </p>
                    <p className="text-sm font-extrabold text-emerald-800 tabular-nums mt-0.5">
                      {formatCurrency(tournament.prize_pool)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                    <p className="text-[10px] font-bold uppercase text-indigo-700">
                      Format
                    </p>
                    <p className="text-xs font-extrabold text-indigo-900 mt-1 truncate">
                      {tournament.format}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                    {formatDhakaDateTime(tournament.match_time)}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {tournament.duration || '6 Min'}
                    {tournament.team_strength_rule?.trim()
                      ? ` · ${tournament.team_strength_rule.trim()}`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Start Match (Set Live) — ONLY when Upcoming */}
              {tournament.status === 'upcoming' && !tournament.is_cancelled && (
                <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Match Kickoff
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Set this match Live to immediately unlock 1v1 Live Chat for both players.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleStartMatchLive()}
                    className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 active:scale-[0.98] text-white font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{busy ? 'Updating...' : 'Start Match (Set Live)'}</span>
                  </button>
                </div>
              )}

              {/* Live Status Helper — Directs Admin to Results tab to declare winner */}
              {tournament.status === 'live' && !tournament.is_cancelled && (
                <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 space-y-2.5">
                  <p className="text-xs font-extrabold text-emerald-900">
                    🟢 Match is Live — 1v1 Live Chat is Unlocked
                  </p>
                  <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                    Matches automatically become Completed once you declare the winner &amp; pay the prize in the Results tab.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    <span>Open Results &amp; Declare Winner</span>
                  </button>
                </div>
              )}

              {/* Direct Match Status Control */}
              {!tournament.payout_locked && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    Update Match Status
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'upcoming', label: 'Upcoming' },
                        { id: 'live', label: 'Live' },
                        { id: 'result_pending', label: 'Result Pending' },
                        { id: 'completed', label: 'Completed' },
                      ] as const
                    ).map((statusOpt) => {
                      const currentDbStatus: SupabaseMatchStatus =
                        tournament.raw_status ??
                        (tournament.is_cancelled
                          ? 'cancelled'
                          : tournament.is_result_pending
                            ? 'result_pending'
                            : tournament.status);
                      const isCurrent = currentDbStatus === statusOpt.id;
                      return (
                        <button
                          key={statusOpt.id}
                          type="button"
                          disabled={busy || isCurrent}
                          onClick={() => void handleStatusChange(statusOpt.id)}
                          className={`h-10 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            isCurrent
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {statusOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Edit Match Action */}
              <button
                type="button"
                disabled={busy}
                onClick={() => onEdit(tournament)}
                className="w-full h-12 rounded-2xl bg-white hover:bg-slate-50 disabled:opacity-50 border border-slate-200 text-slate-800 font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Edit3 className="w-4 h-4 text-indigo-600" />
                <span>Edit Match</span>
              </button>

              {/* Danger Zone: Cancel & Auto-Refund All */}
              <div className="bg-rose-50/70 rounded-2xl border border-rose-200/80 p-4 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-extrabold text-rose-900">
                      Cancel Match & Auto-Refund All
                    </h4>
                    <p className="text-[11px] text-rose-700/90 mt-0.5 leading-relaxed">
                      Cancels this match and refunds every joined player&apos;s entry fee back to their exact wallet bucket.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy || tournament.is_cancelled || tournament.payout_locked}
                  onClick={handleCancelMatchClick}
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white font-extrabold text-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {tournament.is_cancelled
                    ? 'Match Already Cancelled'
                    : tournament.payout_locked
                      ? 'Cannot Cancel (Prize Already Paid)'
                      : 'Cancel Match & Auto-Refund All'}
                </button>
              </div>

              {/* Danger Zone: Delete Match Permanently */}
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteMatchClick}
                className="w-full h-11 rounded-2xl bg-white hover:bg-rose-50 disabled:opacity-50 border border-rose-200 text-rose-700 font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Match Permanently</span>
              </button>
            </>
          )}

          {/* ==================== SUB-TAB 2: PLAYERS ==================== */}
          {activeTab === 'players' && (
            <div className="space-y-3">
              {matchRegistrations.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center">
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-extrabold text-slate-800">
                    No Players Joined Yet
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Players who join this match will appear here with their UID, Phone, IGN, and Owner ID.
                  </p>
                </div>
              ) : (
                matchRegistrations.map((reg, index) => {
                  const profile = usersById[reg.user_id];
                  const feePaid = reg.deducted_deposit + reg.deducted_winnings;
                  return (
                    <div
                      key={reg.id}
                      className="bg-white rounded-2xl border border-slate-200/70 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar
                            user={
                              profile ?? {
                                full_name: reg.efootball_ign,
                                efootball_ign: reg.efootball_ign,
                              }
                            }
                            size="sm"
                            fallbackClassName="bg-indigo-50 text-indigo-700"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 tabular-nums">
                                Slot #{index + 1}
                              </span>
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 tabular-nums">
                                UID #{profile?.uid_code || '----'}
                              </span>
                            </div>
                            <p className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                              {profile?.full_name || 'Unknown Player'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={tournament.payout_locked}
                          onClick={() =>
                            handleKickClick(
                              reg.id,
                              profile?.full_name || reg.efootball_ign,
                              feePaid
                            )
                          }
                          className="h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          <span>Kick & Refund</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            eFootball IGN
                          </p>
                          <p className="font-extrabold text-slate-800 truncate">
                            {reg.efootball_ign}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            Owner ID
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyText(reg.owner_id, 'Owner ID')}
                            className="inline-flex items-center gap-1 font-extrabold text-blue-700 hover:text-blue-900 tabular-nums cursor-pointer"
                          >
                            <span>{reg.owner_id}</span>
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            Phone
                          </p>
                          <p className="font-bold text-slate-700 tabular-nums">
                            {profile?.phone || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            Entry Paid
                          </p>
                          <p className="font-extrabold text-slate-800 tabular-nums">
                            {feePaid === 0 ? 'FREE' : formatCurrency(feePaid)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ==================== SUB-TAB 3: LIVE CHAT INSPECTOR ==================== */}
          {activeTab === 'chat' && (
            <div className="flex flex-col gap-3">
              {lobby?.dispute && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-extrabold text-amber-900">
                      Issue Reported by {lobby.dispute.reported_by_name}
                    </p>
                    <p className="font-bangla text-amber-800 mt-0.5">
                      {lobby.dispute.reason}
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200/70 p-3.5 space-y-2.5 min-h-[260px]">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    1v1 Match Chat History
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                    {chatMessages.length} message(s)
                  </span>
                </div>

                {chatLoading && chatMessages.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-xs font-bold text-slate-500">
                      Loading live match messages...
                    </p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div className="py-12 text-center">
                    <MessageSquare className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-600">
                      No chat messages in this match yet.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      You can still post an official 🛡️ ADMIN message below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                    {chatMessages.map((msg) => {
                      const isAdminMsg = msg.sender_role === 'admin' || msg.is_system;
                      const isHost = msg.sender_role === 'host';

                      if (isAdminMsg) {
                        return (
                          <div
                            key={msg.id}
                            className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold">
                                {msg.is_system ? '⚙️ SYSTEM' : '🛡️ ADMIN'}
                              </span>
                              <span className="text-[10px] font-semibold text-indigo-500 tabular-nums">
                                {formatDhakaTimeOnly(msg.created_at)}
                              </span>
                            </div>
                            <p className="font-bangla text-xs font-bold text-indigo-950 leading-relaxed break-words">
                              {msg.text}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isHost ? 'items-start' : 'items-end'
                          }`}
                        >
                          <span className="text-[10px] font-bold text-slate-500 mb-0.5 px-1">
                            {msg.sender_name} ·{' '}
                            {formatDhakaTimeOnly(msg.created_at)}
                          </span>
                          <div
                            className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs font-bangla leading-snug break-words ${
                              isHost
                                ? 'bg-blue-50 border border-blue-100 text-slate-900 rounded-tl-sm'
                                : 'bg-slate-100 border border-slate-200/70 text-slate-900 rounded-tr-sm'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Send Official Admin Message */}
              <form
                onSubmit={(e) => void handleSendAdminMessage(e)}
                className="bg-white rounded-2xl border border-indigo-200/80 p-3 space-y-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-indigo-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Send Official 🛡️ ADMIN Message into Match Chat</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={400}
                    value={adminChatText}
                    disabled={chatSending}
                    onChange={(e) => setAdminChatText(e.target.value)}
                    placeholder="Write an official instruction for both players..."
                    className="font-bangla flex-1 h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={chatSending || !adminChatText.trim()}
                    className="h-10 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{chatSending ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==================== SUB-TAB 4: RESULTS & DECLARE WINNER ==================== */}
          {activeTab === 'results' && (
            <div className="space-y-4">
              {/* Locked Payout Banner */}
              {tournament.payout_locked && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                      Winner Declared · Payout Locked
                    </p>
                    <p className="text-sm font-extrabold text-emerald-950 mt-0.5">
                      🏆 {tournament.winner_name || 'Winner'} — Paid{' '}
                      {formatCurrency(
                        tournament.declared_winner_prize ?? tournament.prize_pool
                      )}
                    </p>
                    <p className="text-[11px] text-emerald-800/80 mt-0.5">
                      Payout is permanently locked so this match can never be paid twice.
                    </p>
                  </div>
                </div>
              )}

              {/* No-Show / Issue Report Banner */}
              {lobby?.dispute && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      No-Show / Issue Report
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900">
                      {lobby.dispute.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="font-bangla text-xs font-bold text-amber-900">
                    {lobby.dispute.reason}
                  </p>
                  <p className="text-[11px] text-amber-800/80">
                    Reported by {lobby.dispute.reported_by_name} ·{' '}
                    {formatDhakaDateTime(lobby.dispute.created_at)}
                  </p>
                </div>
              )}

              {/* Submitted Screenshots & Scores */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Submitted Results ({submittedRegs.length})
                </h3>

                {submittedRegs.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/70 p-6 text-center">
                    <p className="text-xs font-bold text-slate-600">
                      No screenshots submitted yet.
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      You can still declare a walkover winner below if needed.
                    </p>
                  </div>
                ) : (
                  submittedRegs.map((reg) => {
                    const sub = reg.result_submission!;
                    const profile = usersById[reg.user_id];
                    const wonClaim = sub.outcome !== 'lost';
                    return (
                      <div
                        key={reg.id}
                        className="bg-white rounded-2xl border border-slate-200/70 p-3.5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">
                              {profile?.full_name || reg.efootball_ign}{' '}
                              <span className="text-xs font-bold text-slate-400">
                                ({reg.efootball_ign})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                              UID #{profile?.uid_code || '----'} ·{' '}
                              {formatDhakaDateTime(sub.submitted_at)}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                              wonClaim
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {wonClaim ? 'Claimed WIN' : 'Reported LOSS'} ·{' '}
                            {sub.my_score} - {sub.opponent_score}
                          </span>
                        </div>

                        {sub.note && (
                          <p className="font-bangla text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                            “{sub.note}”
                          </p>
                        )}

                        {sub.screenshot_data_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomedImageUrl(sub.screenshot_data_url)
                            }
                            className="group relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 cursor-pointer block"
                          >
                            <img
                              src={sub.screenshot_data_url}
                              alt={`Result proof from ${reg.efootball_ign}`}
                              className="w-full max-h-48 object-cover group-hover:opacity-90 transition-opacity"
                            />
                            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[10.5px] font-bold">
                              <ZoomIn className="w-3 h-3" />
                              Tap to Zoom Fullscreen
                            </span>
                          </button>
                        )}

                        {/* Review Status & Approve / Reject Actions */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-wide border ${
                              sub.review_status === 'verified'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : sub.review_status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {sub.review_status === 'verified'
                              ? 'Approved'
                              : sub.review_status === 'rejected'
                                ? 'Rejected'
                                : 'Pending Review'}
                          </span>

                          {sub.id && sub.review_status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleReviewResult(sub.id, 'rejected')
                                }
                                className="h-8 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleReviewResult(sub.id, 'verified')
                                }
                                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Winner</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Declare Winner & Pay Prize Card */}
              {!tournament.payout_locked && !tournament.is_cancelled && (
                <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-3.5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        Declare Winner & Pay Prize
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Credits Winnings Balance, increments Wins, and locks payout.
                      </p>
                    </div>
                  </div>

                  {winnerCandidates.length === 0 ? (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 font-semibold">
                      No joined players found to award the prize yet.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                          Select Winner
                        </span>
                        <div className="space-y-2">
                          {winnerCandidates.map((cand) => {
                            const selected = selectedWinnerId === cand.userId;
                            return (
                              <button
                                key={cand.userId}
                                type="button"
                                onClick={() => setSelectedWinnerId(cand.userId)}
                                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                                  selected
                                    ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500/20'
                                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-extrabold text-slate-900 truncate">
                                    {cand.fullName} ({cand.ign})
                                  </p>
                                  <p className="text-[10.5px] text-slate-500 tabular-nums">
                                    UID #{cand.uidCode}
                                    {cand.claimLabel ? ` · ${cand.claimLabel}` : ''}
                                  </p>
                                </div>
                                <div
                                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                    selected
                                      ? 'border-emerald-600 bg-emerald-600 text-white'
                                      : 'border-slate-300'
                                  }`}
                                >
                                  {selected && (
                                    <span className="w-2 h-2 rounded-full bg-white" />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="winner-prize-input"
                          className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
                        >
                          Prize Amount to Credit (৳)
                        </label>
                        <input
                          id="winner-prize-input"
                          type="number"
                          min={1}
                          step={1}
                          value={prizeAmountInput}
                          onChange={(e) => setPrizeAmountInput(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDeclareWinnerClick}
                        className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-extrabold text-sm shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed"
                      >
                        {busy ? 'Processing...' : '🏆 Declare Winner & Pay Prize'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fullscreen Click-to-Zoom Screenshot Lightbox */}
        {zoomedImageUrl && (
          <div
            className="fixed inset-0 z-[90] bg-black/92 flex flex-col items-center justify-center p-4"
            onClick={() => setZoomedImageUrl(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed Result Screenshot"
          >
            <button
              type="button"
              onClick={() => setZoomedImageUrl(null)}
              aria-label="Close fullscreen screenshot"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomedImageUrl}
              alt="Full-screen match result screenshot"
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl border border-white/15"
            />
            <p className="text-xs text-white/70 mt-3 font-semibold">
              Tap anywhere outside to close
            </p>
          </div>
        )}
      </div>

      {/* Confirmation Dialog for Payouts, Refunds, Kicks, Deletions & Cancellations */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        tone={confirmState?.tone ?? 'danger'}
        onConfirm={() => {
          void confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
