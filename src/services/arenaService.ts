import { APP_CONFIG } from '../config/appConfig';
import type {
  AdminAuditLogEntry,
  AdminBalanceEntry,
  AppNotification,
  AppSettings,
  CategoryCardImages,
  DepositPayload,
  HomeBannerItem,
  JoinMatchPayload,
  LeaderboardPlayer,
  LobbyChatMessage,
  LobbyRole,
  MatchLobby,
  MatchRegistration,
  MatchStatus,
  NotificationCategory,
  ReferredFriend,
  SaveTournamentPayload,
  SubmitResultPayload,
  Tournament,
  UserProfile,
  WalletTransaction,
  WithdrawPayload,
} from '../types';

export interface ServiceResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface ArenaStateSnapshot {
  user: UserProfile | null;
  tournaments: Tournament[];
  registrations: MatchRegistration[];
  transactions: WalletTransaction[];
  notifications: AppNotification[];
  leaderboard: LeaderboardPlayer[];
  referredFriends: ReferredFriend[];
  lobbies: Record<string, MatchLobby>;
  settings: AppSettings;
  // Admin-scoped collections (allUsers is populated live from Supabase `public.profiles`)
  allUsers: UserProfile[];
  allRegistrations: MatchRegistration[];
  allTransactions: WalletTransaction[];
  allLobbies: Record<string, MatchLobby>;
  auditLogs: AdminAuditLogEntry[];
  adminBalance: number;
  adminBalanceHistory: AdminBalanceEntry[];
}

const DEFAULT_MATCH_RULES: string[] = [
  '🏆 eFootball 1v1 ম্যাচ রুলস (BlitzCup)',
  '',
  '⚙️ ম্যাচ সেটিংস (Match Settings):',
  '- Match Time: 6 Minutes',
  '- Extra Time: OFF | Penalties: ON',
  '- Injuries: OFF | Substitutions: 5',
  '- Condition: Excellent (সবুজ তীর)',
  '',
  '⚽ টিম ও রুম কোড (Team & Room Code):',
  '- Team Strength: ম্যাচ কার্ডে উল্লেখিত সীমা মেনে খেলতে হবে (সাধারণত Max 3150)',
  '- ম্যাচ শুরুর আগে My Match → Live Chat-এ প্রতিপক্ষের সাথে Room ID ও Password শেয়ার করে রুমে জয়েন করবেন।',
  '- অ্যাপে রেজিস্টার্ড IGN ছাড়া অন্য আইডি দিয়ে খেলা যাবে না।',
  '',
  '📸 রেজাল্ট ও স্ক্রিনশট (Result Proof):',
  '- ম্যাচ শেষ হওয়ার ২০ মিনিটের মধ্যে Full-Time স্কোরবোর্ডের পরিষ্কার স্ক্রিনশট Submit Result-এ জমা দিতে হবে।',
  '- নির্ধারিত সময় ড্র হলে Penalty Shootout-এর মাধ্যমে বিজয়ী নির্ধারিত হবে।',
];

function createEmptySettings(): AppSettings {
  return {
    notice: {
      active: false,
      version: 'empty',
      title: 'নোটিশ',
      bullets: [],
      ctaLabel: 'Okay',
    },
    promoBanner: {
      headline: '',
      subtext: '',
      ctaText: '',
      targetCategory: 'free-match',
    },
    homeBanners: [],
    categoryCardImages: {},
    support: {
      whatsappEnabled: false,
      whatsappNumber: '',
      liveSupportUrl: '',
      telegramSupportEnabled: false,
      telegramSupportUsername: '',
      telegramEnabled: false,
      telegramChannelName: '',
      telegramUrl: '',
      supportEmail: APP_CONFIG.support.supportEmail,
      workingHours: APP_CONFIG.support.workingHours,
    },
    payment: {
      methods: {
        bkash: {
          adminNumber: '',
          accountType: 'Personal',
        },
        nagad: {
          adminNumber: '',
          accountType: 'Personal',
        },
        rocket: {
          adminNumber: '',
          accountType: 'Personal',
        },
      },
      minDeposit: APP_CONFIG.minDepositAmount,
      maxDeposit: 25000,
      minWithdraw: APP_CONFIG.minWithdrawAmount,
      maxWithdraw: 15000,
      referAndEarnEnabled: false,
      referralBonusAmount: APP_CONFIG.referBonusAmount,
      referBonus: APP_CONFIG.referBonusAmount,
    },
    rules: {
      defaultMatchRules: [...DEFAULT_MATCH_RULES],
      appRules: [...APP_CONFIG.rulesAndPolicy.rules],
      privacyPolicy: [...APP_CONFIG.rulesAndPolicy.policy],
    },
    maintenance: {
      enabled: false,
      message:
        'অ্যাপটি আপডেট ও মেইনটেন্যান্সের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
    },
  };
}

const STEP_PENDING_MESSAGE =
  'This feature will be connected to Supabase in the next migration step.';

/**
 * Clean empty-state store for modules scheduled for Supabase Steps 2 & 3
 * (tournaments, registrations, wallet transactions, notifications, settings).
 * Contains ZERO hardcoded mock/demo data and NEVER reads or writes localStorage.
 */
export const arenaService = {
  getEmptySnapshot(): ArenaStateSnapshot {
    return {
      user: null,
      tournaments: [],
      registrations: [],
      transactions: [],
      notifications: [],
      leaderboard: [],
      referredFriends: [],
      lobbies: {},
      settings: createEmptySettings(),
      allUsers: [],
      allRegistrations: [],
      allTransactions: [],
      allLobbies: {},
      auditLogs: [],
      adminBalance: 0,
      adminBalanceHistory: [],
    };
  },

  calculateFeeBreakdown(
    entryFee: number,
    depositBalance: number,
    winningsBalance: number
  ): {
    fromDeposit: number;
    fromWinnings: number;
    totalAvailable: number;
    canAfford: boolean;
    shortfall: number;
  } {
    const safeDeposit = Math.max(0, depositBalance);
    const safeWinnings = Math.max(0, winningsBalance);
    const totalAvailable = safeDeposit + safeWinnings;
    if (entryFee <= 0) {
      return {
        fromDeposit: 0,
        fromWinnings: 0,
        totalAvailable,
        canAfford: true,
        shortfall: 0,
      };
    }
    if (totalAvailable < entryFee) {
      return {
        fromDeposit: Math.min(safeDeposit, entryFee),
        fromWinnings: Math.max(
          0,
          Math.min(safeWinnings, entryFee - safeDeposit)
        ),
        totalAvailable,
        canAfford: false,
        shortfall: entryFee - totalAvailable,
      };
    }
    const fromDeposit = Math.min(safeDeposit, entryFee);
    const fromWinnings = entryFee - fromDeposit;
    return {
      fromDeposit,
      fromWinnings,
      totalAvailable,
      canAfford: true,
      shortfall: 0,
    };
  },

  // Step 2 & 3 stubs (cleanly return non-crashing responses without mock/localStorage mutations)
  joinTournament(_payload: JoinMatchPayload): ServiceResult<MatchRegistration> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  submitMatchResult(
    _payload: SubmitResultPayload
  ): ServiceResult<MatchRegistration> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  submitDeposit(_payload: DepositPayload): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  submitWithdraw(_payload: WithdrawPayload): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  markNotificationRead(_notificationId: string): void {
    // Wired in Step 3
  },

  markAllNotificationsRead(): void {
    // Wired in Step 3
  },

  toggleMuteCategory(_category: NotificationCategory): void {
    // Wired in Step 3
  },

  shareLobbyRoomCode(
    _tournamentId: string,
    _roomId: string,
    _roomPassword: string
  ): ServiceResult<MatchLobby> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  sendLobbyMessage(
    _tournamentId: string,
    _senderRole: LobbyRole,
    _text: string
  ): ServiceResult<LobbyChatMessage> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  toggleLobbyReady(
    _tournamentId: string,
    _role: LobbyRole
  ): ServiceResult<MatchLobby> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  flagLobbyDispute(
    _tournamentId: string,
    _reporterRole: LobbyRole,
    _reason: string
  ): ServiceResult<MatchLobby> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  markLobbyChatRead(_tournamentId: string): void {
    // Wired in Step 2
  },

  adminSaveTournament(
    _payload: SaveTournamentPayload
  ): ServiceResult<Tournament> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminUpdateTournamentStatus(
    _tournamentId: string,
    _nextStatus: MatchStatus
  ): ServiceResult<Tournament> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminCancelTournamentAndRefund(
    _tournamentId: string
  ): ServiceResult<{ refundedCount: number; totalRefunded: number }> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminKickAndRefundPlayer(
    _tournamentId: string,
    _registrationId: string
  ): ServiceResult {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSendMatchChatMessage(
    _tournamentId: string,
    _text: string
  ): ServiceResult<LobbyChatMessage> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminDeclareWinnerAndPay(
    _tournamentId: string,
    _winnerUserId: string,
    _prizeAmount: number
  ): ServiceResult<Tournament> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSelfWithdraw(
    _amount: number,
    _note?: string
  ): ServiceResult<AdminBalanceEntry> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminApproveDeposit(_txId: string): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminRejectDeposit(
    _txId: string,
    _reason: string
  ): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminMarkWithdrawPaid(
    _txId: string,
    _adminTrxId?: string
  ): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminRejectWithdrawAndRefund(
    _txId: string,
    _reason: string
  ): ServiceResult<WalletTransaction> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSaveNoticeSettings(
    _notice: AppSettings['notice'],
    _showToAllNow: boolean
  ): ServiceResult<AppSettings> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSendBroadcast(
    _title: string,
    _message: string
  ): ServiceResult<{ recipientCount: number }> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSavePaymentSettings(
    _payment: AppSettings['payment']
  ): ServiceResult<AppSettings> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSaveCategoryCardImages(
    _categoryCardImages: CategoryCardImages
  ): ServiceResult<AppSettings> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSaveBannerAndSupportSettings(
    _homeBanners: HomeBannerItem[],
    _support: AppSettings['support'],
    _categoryCardImages?: CategoryCardImages
  ): ServiceResult<AppSettings> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },

  adminSaveRulesAndMaintenanceSettings(
    _rules: AppSettings['rules'],
    _maintenance: AppSettings['maintenance']
  ): ServiceResult<AppSettings> {
    return { ok: false, error: STEP_PENDING_MESSAGE };
  },
};
