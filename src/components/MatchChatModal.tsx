import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  HelpCircle,
  Lock,
  Send,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import { supabaseChatService } from '../services/supabaseChatService';
import type { LobbyChatMessage, Tournament } from '../types';
import { copyToClipboard, formatDhakaTimeOnly } from '../utils/format';
import { UserAvatar } from './UserAvatar';

interface MatchChatModalProps {
  tournament: Tournament | null;
  onClose: () => void;
}

const REPORT_REASONS = [
  'অপোনেন্ট ম্যাচে আসেনি (No-Show)',
  'অপোনেন্ট রুম কোড দিচ্ছে না বা জয়েন করছে না',
  'অপোনেন্ট ম্যাচ ছেড়ে চলে গেছে',
  'অন্যান্য সমস্যা',
] as const;

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((new Date(targetIso).getTime() - nowMs) / 1000)
  );
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}ঘ ${String(mins).padStart(2, '0')}মি ${String(secs).padStart(2, '0')}সে`;
  }
  return `${mins}মি ${String(secs).padStart(2, '0')}সে`;
}

export function MatchChatModal({ tournament, onClose }: MatchChatModalProps) {
  const {
    user,
    lobbies,
    sendLobbyMessage,
    markLobbyChatRead,
    flagLobbyDispute,
    showToast,
  } = useApp();

  const [messages, setMessages] = useState<LobbyChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [chatText, setChatText] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const lobby = tournament ? lobbies[tournament.id] : undefined;
  const hostUserId = lobby?.host.user_id ?? null;

  // Load & subscribe to live messages from Supabase `public.match_messages`
  useEffect(() => {
    if (!tournament?.id) {
      setMessages([]);
      setChatError(null);
      setLoadingMessages(false);
      return;
    }

    let active = true;
    setLoadingMessages(true);
    setChatError(null);

    const loadMessages = async () => {
      const res = await supabaseChatService.fetchMatchMessages(
        tournament.id,
        hostUserId
      );
      if (!active) return;
      if (res.ok && res.data) {
        setMessages(res.data);
        setChatError(null);
      } else {
        setChatError(res.error ?? 'Could not load match messages.');
      }
      setLoadingMessages(false);
    };

    void loadMessages();

    const unsubscribe = supabaseChatService.subscribeToMatchMessages(
      tournament.id,
      (incoming) => {
        if (!active) return;
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
        );
      },
      hostUserId
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [tournament?.id, hostUserId]);

  // Mark unread messages as read when chat opens
  useEffect(() => {
    if (tournament && lobby && (lobby.unread_from_opponent ?? 0) > 0) {
      markLobbyChatRead(tournament.id);
    }
  }, [tournament?.id, lobby?.unread_from_opponent, markLobbyChatRead]);

  // Countdown tick for upcoming matches
  useEffect(() => {
    if (!tournament || tournament.status !== 'upcoming') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [tournament?.id, tournament?.status]);

  // Auto-scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!tournament || !lobby) return null;

  const isCurrentUserHost = Boolean(user && lobby.host.user_id === user.id);
  const myRole = isCurrentUserHost ? 'host' : 'opponent';
  const opponent = isCurrentUserHost ? lobby.opponent : lobby.host;
  const opponentName = opponent?.efootball_ign || opponent?.full_name || 'Opponent';
  const opponentId = opponent?.owner_id && opponent.owner_id !== 'N/A' ? opponent.owner_id : '';
  const isUpcoming = tournament.status === 'upcoming';
  const isLive = tournament.status === 'live';
  const isCompleted = tournament.status === 'completed';

  const handleCopyId = async () => {
    if (!opponentId) return;
    const ok = await copyToClipboard(opponentId);
    if (ok) {
      showToast(`eFootball ID কপি হয়েছে: ${opponentId}`, 'success');
    }
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedMsgId(msgId);
      showToast('মেসেজ কপি হয়েছে!', 'success');
      window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 1500);
    }
  };

  const handleSend = async (textToSend: string) => {
    if (!isLive || sending) return;
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    setSending(true);
    setChatError(null);
    try {
      const res = await sendLobbyMessage(tournament.id, myRole, trimmed);
      if (res.ok && res.data) {
        const sentMsg = res.data;
        setMessages((prev) =>
          prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]
        );
        setChatText('');
      } else {
        setChatError(res.error ?? 'Could not send message.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend(chatText);
  };

  const handleSubmitReport = () => {
    const res = flagLobbyDispute(tournament.id, myRole, selectedReason);
    if (res.ok) {
      setHelpModalOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Live Match Chat"
    >
      <div className="w-full max-w-md h-full bg-[#F8FAFC] flex flex-col overflow-hidden shadow-2xl relative">
        {/* Clean Messenger Header */}
        <header className="bg-white border-b border-slate-200/80 px-3 h-16 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to My Match"
              className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <UserAvatar
              user={opponent ?? { full_name: opponentName }}
              size="sm"
              className="shadow-xs"
              fallbackClassName="bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
            />

            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate leading-tight">
                {opponentName}
              </p>
              {opponentId ? (
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer tabular-nums"
                >
                  <span className="truncate">ID: {opponentId}</span>
                  <Copy className="w-3 h-3 shrink-0" />
                </button>
              ) : (
                <p className="text-[11px] text-slate-500 font-bangla">
                  অপোনেন্টের জন্য অপেক্ষা চলছে…
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            aria-label="Help and report issue"
            className="h-9 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Help</span>
          </button>
        </header>

        {/* 1-Line Friendly Tip Bar */}
        <div className="bg-blue-50 border-b border-blue-100 px-3.5 py-2 shrink-0">
          <p className="font-bangla text-xs font-semibold text-blue-800 text-center leading-snug">
            💡 এখানে কথা বলে eFootball রুম কোড শেয়ার করে খেলা শুরু করুন।
          </p>
        </div>

        {/* Already Reported Status Strip (only if user reported an issue) */}
        {lobby.dispute && (
          <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 flex items-center justify-center gap-1.5 shrink-0">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <p className="font-bangla text-[11.5px] font-bold text-amber-900">
              সমস্যা রিপোর্ট করা হয়েছে — অ্যাডমিন চেক করছেন।
            </p>
          </div>
        )}

        {/* Chat Error Strip */}
        {chatError && (
          <div
            role="alert"
            className="bg-rose-50 border-b border-rose-200 px-3.5 py-2 flex items-center justify-between gap-2 shrink-0"
          >
            <p className="text-[11.5px] font-bold text-rose-700 break-words">
              {chatError}
            </p>
            <button
              type="button"
              onClick={() => setChatError(null)}
              aria-label="Dismiss chat error"
              className="w-6 h-6 rounded-full hover:bg-rose-100 flex items-center justify-center text-rose-600 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 bg-[#F8FAFC]">
          {isUpcoming ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-5">
              <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-3.5 shadow-xs">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="font-bangla text-base font-extrabold text-slate-900">
                চ্যাট এখনো লক আছে
              </h3>
              <p className="font-bangla text-xs text-slate-600 mt-1.5 leading-relaxed">
                ম্যাচ শুরু হওয়ার সময় ({formatDhakaTimeOnly(tournament.match_time)}) চ্যাট অটোমেটিক খুলে যাবে।
              </p>
              <div className="mt-4 px-4 py-2 rounded-2xl bg-amber-100/80 text-amber-900 font-bangla text-sm font-extrabold tabular-nums">
                ⏳ বাকি: {formatCountdown(tournament.match_time, nowMs)}
              </div>
            </div>
          ) : loadingMessages && messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
              <p className="text-xs font-bold text-slate-500">
                Loading live match messages...
              </p>
            </div>
          ) : (
            <>
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
                  <p className="font-bangla text-sm font-bold text-slate-700">
                    কথা বলা শুরু করুন!
                  </p>
                  <p className="font-bangla text-xs text-slate-500 mt-1">
                    নিচের বাটনগুলোতে ট্যাপ করে দ্রুত মেসেজ পাঠাতে পারেন।
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.sender_role === 'admin' || msg.is_system) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="w-full max-w-[92%] px-3.5 py-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 shadow-2xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold tracking-wide">
                              {msg.is_system ? '⚙️ SYSTEM' : '🛡️ ADMIN'}
                            </span>
                            <span className="text-[10px] font-semibold text-indigo-500 tabular-nums">
                              {formatDhakaTimeOnly(msg.created_at)}
                            </span>
                          </div>
                          <p className="font-bangla text-[13px] font-bold text-indigo-950 leading-snug break-words">
                            {msg.text}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  const isMine = user
                    ? msg.sender_id === user.id
                    : msg.sender_role === 'host';
                  const isCopied = copiedMsgId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-1.5 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl shadow-2xs ${
                          isMine
                            ? 'bg-blue-600 text-white rounded-br-sm'
                            : 'bg-slate-200/85 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        {!isMine && msg.sender_name && (
                          <p className="text-[10px] font-extrabold text-slate-500 mb-0.5">
                            {msg.sender_name}
                          </p>
                        )}
                        <p className="font-bangla text-[14px] leading-snug break-words">
                          {msg.text}
                        </p>
                        <p
                          className={`text-[10px] mt-1 text-right tabular-nums ${
                            isMine ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {formatDhakaTimeOnly(msg.created_at)}
                        </p>
                      </div>

                      {/* Tiny 1-Tap Copy Icon beside every Opponent message */}
                      {!isMine && (
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.text)}
                          aria-label="Copy message"
                          title="Copy message"
                          className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                              : 'bg-white border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200'
                          }`}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })
              )}

              <div ref={chatEndRef} />
            </>
          )}
        </div>

        {/* Bottom Area: Locked / Read-only / Live Quick Replies + Composer */}
        {isUpcoming ? (
          <div className="bg-white border-t border-slate-200 p-4 text-center shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-600 font-bangla text-xs font-bold">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                চ্যাট খুলবে {formatDhakaTimeOnly(tournament.match_time)}-এ
              </span>
            </div>
          </div>
        ) : isCompleted ? (
          <div className="bg-slate-100 border-t border-slate-200 px-4 py-3.5 text-center shrink-0">
            <p className="font-bangla text-xs font-bold text-slate-600">
              ম্যাচ শেষ — শুধু পুরনো মেসেজ দেখা যাবে
            </p>
          </div>
        ) : (
          <div className="bg-white border-t border-slate-200 px-3 pt-2.5 pb-3.5 shrink-0 space-y-2.5">
            {/* Big Tappable Quick-Reply Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {APP_CONFIG.lobbyQuickReplies.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(chip)}
                  className="font-bangla h-9 px-3.5 rounded-full bg-blue-50 hover:bg-blue-100 disabled:opacity-50 active:scale-[0.97] border border-blue-200/80 text-blue-800 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Text-Only Chat Input */}
            <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
              <input
                type="text"
                maxLength={300}
                value={chatText}
                disabled={sending}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="মেসেজ লিখুন বা রুম কোড দিন..."
                className="font-bangla flex-1 h-11 px-4 rounded-full bg-slate-100 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !chatText.trim()}
                aria-label="Send message"
                className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white disabled:text-slate-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Simple "? Help" Report No-Show Modal (tucked away from accidental taps) */}
        {helpModalOpen && (
          <div
            className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-report-title"
          >
            <div className="w-full max-w-[360px] bg-white rounded-3xl shadow-2xl overflow-hidden">
              <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
                <h3
                  id="help-report-title"
                  className="font-bangla text-base font-extrabold text-slate-900"
                >
                  সমস্যা রিপোর্ট করুন
                </h3>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  aria-label="Close help modal"
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                {lobby.dispute ? (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1">
                    <p className="font-bangla text-sm font-extrabold text-amber-900">
                      রিপোর্ট ইতিমধ্যে জমা দেওয়া হয়েছে
                    </p>
                    <p className="font-bangla text-xs text-amber-800">
                      কারণ: {lobby.dispute.reason}
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="font-bangla text-xs text-slate-600 leading-relaxed">
                      অপোনেন্ট ম্যাচে না আসলে বা কোনো সমস্যা হলে নিচ থেকে কারণ সিলেক্ট করে অ্যাডমিনকে জানান:
                    </p>
                    <div className="space-y-2">
                      {REPORT_REASONS.map((reason) => {
                        const active = selectedReason === reason;
                        return (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setSelectedReason(reason)}
                            className={`font-bangla w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-rose-50 border-rose-500 text-rose-800'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {reason}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(false)}
                    className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bangla text-xs font-bold cursor-pointer"
                  >
                    বন্ধ করুন
                  </button>
                  {!lobby.dispute && (
                    <button
                      type="button"
                      onClick={handleSubmitReport}
                      className="flex-1 h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bangla text-xs font-extrabold cursor-pointer"
                    >
                      রিপোর্ট পাঠান
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
