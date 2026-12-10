import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../config/supabase';
import { arenaService, type ArenaStateSnapshot, type ServiceResult } from '../services/arenaService';
import { supabaseAdminFinanceService } from '../services/supabaseAdminFinanceService';
import {
  supabaseAdminStatsService,
  type AdminDashboardStats,
} from '../services/supabaseAdminStatsService';
import { supabaseAuthService } from '../services/supabaseAuthService';
import { supabaseChatService } from '../services/supabaseChatService';
import {
  supabaseMatchesService,
  type LiveMatchesSnapshot,
} from '../services/supabaseMatchesService';
import { supabaseNotificationsService } from '../services/supabaseNotificationsService';
import { supabaseProfilesService } from '../services/supabaseProfilesService';
import { supabaseReferralsService } from '../services/supabaseReferralsService';
import { supabaseSettingsService } from '../services/supabaseSettingsService';
import {
  supabaseWalletService,
  type LiveWalletSnapshot,
} from '../services/supabaseWalletService';
import type {
  AdminAuditLogEntry,
  AdminBalanceEntry,
  AppNotification,
  AppSettings,
  CategoryCardImages,
  DepositPayload,
  HomeBannerItem,
  JoinMatchPayload,
  LobbyChatMessage,
  LobbyRole,
  LoginPayload,
  ManualBalanceAdjustPayload,
  MatchLobby,
  MatchRegistration,
  MatchStatus,
  NotificationCategory,
  ReferredFriend,
  RegisterPayload,
  ResultSubmission,
  SaveTournamentPayload,
  SubmitResultPayload,
  SupabaseMatchStatus,
  ToastMessage,
  Tournament,
  UpdateProfilePayload,
  UserProfile,
  WalletTransaction,
  WithdrawPayload,
} from '../types';

interface AppContextValue extends ArenaStateSnapshot {
  authLoading: boolean;
  passwordRecoveryPending: boolean;
  usersLoading: boolean;
  matchesLoading: boolean;
  matchesError: string | null;
  walletLoading: boolean;
  walletError: string | null;
  notificationsLoading: boolean;
  notificationsError: string | null;
  settingsLoading: boolean;
  settingsError: string | null;
  adminDashboardStats: AdminDashboardStats | null;
  adminStatsLoading: boolean;
  adminStatsError: string | null;
  adminLedgerLoading: boolean;
  adminLedgerError: string | null;
  auditLogsLoading: boolean;
  auditLogsError: string | null;
  referralsLoading: boolean;
  referralsError: string | null;
  totalBalance: number;
  unreadCount: number;
  shouldShowNotice: boolean;
  isDemoMode: boolean;
  toasts: ToastMessage[];
  supportOpen: boolean;
  setSupportOpen: (open: boolean) => void;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  login: (payload: LoginPayload) => Promise<ServiceResult<UserProfile>>;
  register: (payload: RegisterPayload) => Promise<ServiceResult<UserProfile>>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<ServiceResult<void>>;
  completePasswordRecovery: (newPassword: string) => Promise<ServiceResult<void>>;
  dismissPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  refreshUsers: () => Promise<void>;
  refreshMatches: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshAdminDashboardStats: () => Promise<void>;
  refreshAdminLedger: () => Promise<void>;
  refreshAuditLogs: () => Promise<void>;
  refreshReferrals: () => Promise<void>;
  dismissNotice: () => void;
  updateProfile: (payload: UpdateProfilePayload) => Promise<ServiceResult<UserProfile>>;
  joinTournament: (payload: JoinMatchPayload) => Promise<ServiceResult<MatchRegistration>>;
  submitMatchResult: (payload: SubmitResultPayload) => Promise<ServiceResult<ResultSubmission>>;
  submitDeposit: (payload: DepositPayload) => Promise<ServiceResult<WalletTransaction>>;
  submitWithdraw: (payload: WithdrawPayload) => Promise<ServiceResult<WalletTransaction>>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  toggleMuteCategory: (cat: NotificationCategory) => void;
  shareLobbyRoomCode: (
    tournamentId: string,
    roomId: string,
    roomPassword: string
  ) => ServiceResult<MatchLobby>;
  sendLobbyMessage: (
    tournamentId: string,
    senderRole: LobbyRole,
    text: string
  ) => Promise<ServiceResult<LobbyChatMessage>>;
  toggleLobbyReady: (
    tournamentId: string,
    role: LobbyRole
  ) => ServiceResult<MatchLobby>;
  flagLobbyDispute: (
    tournamentId: string,
    reporterRole: LobbyRole,
    reason: string
  ) => ServiceResult<MatchLobby>;
  markLobbyChatRead: (tournamentId: string) => void;
  // Admin methods
  adminSaveTournament: (payload: SaveTournamentPayload) => Promise<ServiceResult<Tournament>>;
  adminUpdateTournamentStatus: (
    tournamentId: string,
    nextStatus: SupabaseMatchStatus
  ) => Promise<ServiceResult<Tournament>>;
  adminDeleteTournament: (
    tournamentId: string
  ) => Promise<ServiceResult<{ id: string }>>;
  adminCancelTournamentAndRefund: (
    tournamentId: string,
    reason?: string
  ) => Promise<ServiceResult<{ refundedCount: number; totalRefunded: number }>>;
  adminKickAndRefundPlayer: (
    tournamentId: string,
    registrationId: string
  ) => Promise<ServiceResult>;
  adminReviewResultSubmission: (
    submissionId: string,
    decision: 'verified' | 'rejected'
  ) => Promise<ServiceResult<ResultSubmission>>;
  adminSendMatchChatMessage: (
    tournamentId: string,
    text: string
  ) => Promise<ServiceResult<LobbyChatMessage>>;
  adminDeclareWinnerAndPay: (
    tournamentId: string,
    winnerUserId: string,
    prizeAmount: number
  ) => Promise<ServiceResult<Tournament>>;
  adminSelfWithdraw: (
    amount: number,
    note?: string
  ) => Promise<ServiceResult<void>>;
  adminApproveDeposit: (txId: string) => Promise<ServiceResult<WalletTransaction>>;
  adminRejectDeposit: (
    txId: string,
    reason: string
  ) => Promise<ServiceResult<WalletTransaction>>;
  adminMarkWithdrawPaid: (
    txId: string,
    adminTrxId?: string
  ) => Promise<ServiceResult<WalletTransaction>>;
  adminRejectWithdrawAndRefund: (
    txId: string,
    reason: string
  ) => Promise<ServiceResult<WalletTransaction>>;
  adminAdjustUserBalance: (
    payload: ManualBalanceAdjustPayload
  ) => Promise<ServiceResult<void>>;
  adminToggleUserBan: (
    userId: string,
    ban: boolean,
    reason?: string
  ) => Promise<ServiceResult<void>>;
  adminSaveNoticeSettings: (
    notice: AppSettings['notice'],
    showToAllNow: boolean
  ) => Promise<ServiceResult<AppSettings>>;
  adminSendBroadcast: (
    title: string,
    message: string
  ) => Promise<ServiceResult<{ recipientCount?: number }>>;
  adminSavePaymentSettings: (
    payment: AppSettings['payment']
  ) => Promise<ServiceResult<AppSettings>>;
  adminSaveCategoryCardImages: (
    categoryCardImages: CategoryCardImages
  ) => Promise<ServiceResult<AppSettings>>;
  adminSaveBannerAndSupportSettings: (
    homeBanners: HomeBannerItem[],
    support: AppSettings['support'],
    categoryCardImages?: CategoryCardImages
  ) => Promise<ServiceResult<AppSettings>>;
  adminSaveRulesAndMaintenanceSettings: (
    rules: AppSettings['rules'],
    maintenance: AppSettings['maintenance']
  ) => Promise<ServiceResult<AppSettings>>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<ArenaStateSnapshot>(() =>
    arenaService.getEmptySnapshot()
  );
  const [authUser, setAuthUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordRecoveryPending, setPasswordRecoveryPending] = useState<boolean>(() => {
    if (!isSupabaseConfigured || typeof window === 'undefined') return false;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      hashParams.get('type') === 'recovery' ||
      searchParams.get('type') === 'recovery'
    );
  });
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [liveMatches, setLiveMatches] = useState<LiveMatchesSnapshot>({
    tournaments: [],
    registrations: [],
    allRegistrations: [],
    lobbies: {},
    allLobbies: {},
  });
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesError, setMatchesError] = useState<string | null>(null);
  const [liveWallet, setLiveWallet] = useState<LiveWalletSnapshot>({
    transactions: [],
    allTransactions: [],
  });
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [liveNotifications, setLiveNotifications] = useState<AppNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [liveSettings, setLiveSettings] = useState<AppSettings>(
    () => arenaService.getEmptySnapshot().settings
  );
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [adminDashboardStats, setAdminDashboardStats] =
    useState<AdminDashboardStats | null>(null);
  const [adminStatsLoading, setAdminStatsLoading] = useState(false);
  const [adminStatsError, setAdminStatsError] = useState<string | null>(null);
  const [liveAdminLedger, setLiveAdminLedger] = useState<AdminBalanceEntry[]>([]);
  const [adminLedgerLoading, setAdminLedgerLoading] = useState(false);
  const [adminLedgerError, setAdminLedgerError] = useState<string | null>(null);
  const [liveAuditLogs, setLiveAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogsError, setAuditLogsError] = useState<string | null>(null);
  const [liveReferrals, setLiveReferrals] = useState<ReferredFriend[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [referralsError, setReferralsError] = useState<string | null>(null);
  const [mutedCategories, setMutedCategories] = useState<NotificationCategory[]>([]);
  const [dismissedNoticeVersion, setDismissedNoticeVersion] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [supportOpen, setSupportOpen] = useState(false);

  const isDemoMode = !isSupabaseConfigured;

  const refresh = useCallback(() => {
    setSnapshot((prev) => ({ ...prev }));
  }, []);

  const syncProfile = useCallback((profile: UserProfile | null) => {
    setAuthUser(profile);
    if (!profile) {
      setAllUsers([]);
      setLiveWallet({ transactions: [], allTransactions: [] });
      setWalletError(null);
      setLiveNotifications([]);
      setNotificationsError(null);
      setAdminDashboardStats(null);
      setAdminStatsError(null);
      setLiveAdminLedger([]);
      setAdminLedgerError(null);
      setLiveAuditLogs([]);
      setAuditLogsError(null);
      setLiveReferrals([]);
      setReferralsError(null);
      setMutedCategories([]);
      setDismissedNoticeVersion(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await supabaseAuthService.getCurrentSessionProfile();
    syncProfile(profile);
  }, [syncProfile]);

  const refreshUsers = useCallback(async () => {
    if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
      setAllUsers([]);
      return;
    }
    setUsersLoading(true);
    try {
      const res = await supabaseProfilesService.fetchAllProfiles();
      if (res.ok && res.data) {
        setAllUsers(res.data);
      }
    } finally {
      setUsersLoading(false);
    }
  }, [authUser]);

  const refreshMatches = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLiveMatches({
        tournaments: [],
        registrations: [],
        allRegistrations: [],
        lobbies: {},
        allLobbies: {},
      });
      setMatchesError(null);
      return;
    }
    setMatchesLoading(true);
    try {
      const isAdmin = Boolean(
        authUser && authUser.role === 'admin' && !authUser.is_banned
      );
      const res = await supabaseMatchesService.fetchMatchesData(
        authUser?.id ?? null,
        isAdmin
      );
      if (res.ok && res.data) {
        setLiveMatches(res.data);
        setMatchesError(null);
      } else {
        setMatchesError(res.error ?? 'Could not load matches from Supabase.');
      }
    } finally {
      setMatchesLoading(false);
    }
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  const refreshWallet = useCallback(async () => {
    if (!isSupabaseConfigured || !authUser) {
      setLiveWallet({ transactions: [], allTransactions: [] });
      setWalletError(null);
      return;
    }
    setWalletLoading(true);
    try {
      const isAdmin = Boolean(authUser.role === 'admin' && !authUser.is_banned);
      const res = await supabaseWalletService.fetchWalletData(
        authUser.id,
        isAdmin
      );
      if (res.ok && res.data) {
        setLiveWallet(res.data);
        setWalletError(null);
      } else {
        setWalletError(res.error ?? 'Could not load wallet history from Supabase.');
      }
    } finally {
      setWalletLoading(false);
    }
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  const refreshSettings = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLiveSettings(arenaService.getEmptySnapshot().settings);
      setSettingsError(null);
      return;
    }
    setSettingsLoading(true);
    try {
      const res = await supabaseSettingsService.fetchAppSettings();
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
      } else {
        setSettingsError(res.error ?? 'Could not load app settings from Supabase.');
      }
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!isSupabaseConfigured || !authUser) {
      setLiveNotifications([]);
      setNotificationsError(null);
      return;
    }
    setNotificationsLoading(true);
    try {
      const res = await supabaseNotificationsService.fetchUserNotifications(
        authUser.id
      );
      if (res.ok && res.data) {
        setLiveNotifications(res.data);
        setNotificationsError(null);
      } else {
        setNotificationsError(
          res.error ?? 'Could not load notifications from Supabase.'
        );
      }
    } finally {
      setNotificationsLoading(false);
    }
  }, [authUser?.id]);

  const refreshAdminDashboardStats = useCallback(async () => {
    if (
      !isSupabaseConfigured ||
      !authUser ||
      authUser.role !== 'admin' ||
      authUser.is_banned
    ) {
      setAdminDashboardStats(null);
      setAdminStatsError(null);
      return;
    }
    setAdminStatsLoading(true);
    try {
      const res = await supabaseAdminStatsService.fetchAdminDashboardStats();
      if (res.ok && res.data) {
        setAdminDashboardStats(res.data);
        setAdminStatsError(null);
      } else {
        setAdminStatsError(
          res.error ?? 'Could not load admin dashboard stats from Supabase.'
        );
      }
    } finally {
      setAdminStatsLoading(false);
    }
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  const refreshAdminLedger = useCallback(async () => {
    if (
      !isSupabaseConfigured ||
      !authUser ||
      authUser.role !== 'admin' ||
      authUser.is_banned
    ) {
      setLiveAdminLedger([]);
      setAdminLedgerError(null);
      return;
    }
    setAdminLedgerLoading(true);
    try {
      const res = await supabaseAdminFinanceService.fetchAdminLedger();
      if (res.ok && res.data) {
        setLiveAdminLedger(res.data);
        setAdminLedgerError(null);
      } else {
        setAdminLedgerError(
          res.error ?? 'Could not load admin ledger from Supabase.'
        );
      }
    } finally {
      setAdminLedgerLoading(false);
    }
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  const refreshAuditLogs = useCallback(async () => {
    if (
      !isSupabaseConfigured ||
      !authUser ||
      authUser.role !== 'admin' ||
      authUser.is_banned
    ) {
      setLiveAuditLogs([]);
      setAuditLogsError(null);
      return;
    }
    setAuditLogsLoading(true);
    try {
      const res = await supabaseAdminFinanceService.fetchAuditLogs();
      if (res.ok && res.data) {
        setLiveAuditLogs(res.data);
        setAuditLogsError(null);
      } else {
        setAuditLogsError(
          res.error ?? 'Could not load audit logs from Supabase.'
        );
      }
    } finally {
      setAuditLogsLoading(false);
    }
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  const refreshReferrals = useCallback(async () => {
    if (!isSupabaseConfigured || !authUser) {
      setLiveReferrals([]);
      setReferralsError(null);
      return;
    }
    setReferralsLoading(true);
    try {
      const res = await supabaseReferralsService.fetchUserReferrals(authUser.id);
      if (res.ok && res.data) {
        setLiveReferrals(res.data);
        setReferralsError(null);
      } else {
        setReferralsError(
          res.error ?? 'Could not load referrals from Supabase.'
        );
      }
    } finally {
      setReferralsLoading(false);
    }
  }, [authUser?.id]);

  useEffect(() => {
    let mounted = true;
    let deferredTimer: number | undefined;

    const restoreSession = async () => {
      try {
        const profile = await supabaseAuthService.getCurrentSessionProfile();
        if (!mounted) return;
        syncProfile(profile);
      } catch {
        if (!mounted) return;
        syncProfile(null);
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    };

    void restoreSession();

    if (!isSupabaseConfigured) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryPending(true);
      }

      if (event === 'SIGNED_OUT' || !session?.user) {
        if (deferredTimer !== undefined) {
          window.clearTimeout(deferredTimer);
        }
        setPasswordRecoveryPending(false);
        syncProfile(null);
        setAuthLoading(false);
        return;
      }

      const userId = session.user.id;
      if (deferredTimer !== undefined) {
        window.clearTimeout(deferredTimer);
      }
      // Defer Supabase query outside onAuthStateChange callback to avoid auth client deadlock
      deferredTimer = window.setTimeout(async () => {
        const res = await supabaseAuthService.fetchProfileById(userId, 3, 300);
        if (!mounted) return;
        if (res.ok && res.data) {
          syncProfile(res.data);
        }
        setAuthLoading(false);
      }, 0);
    });

    return () => {
      mounted = false;
      if (deferredTimer !== undefined) {
        window.clearTimeout(deferredTimer);
      }
      subscription.unsubscribe();
    };
  }, [syncProfile]);

  // Automatically load live registered users from `public.profiles` when an Admin is signed in
  useEffect(() => {
    let active = true;
    if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
      setAllUsers([]);
      setUsersLoading(false);
      return () => {
        active = false;
      };
    }

    const loadAdminUsers = async () => {
      setUsersLoading(true);
      try {
        const res = await supabaseProfilesService.fetchAllProfiles();
        if (active && res.ok && res.data) {
          setAllUsers(res.data);
        }
      } finally {
        if (active) {
          setUsersLoading(false);
        }
      }
    };

    void loadAdminUsers();
    return () => {
      active = false;
    };
  }, [authUser?.id, authUser?.role, authUser?.is_banned]);

  // Automatically load live matches, participants & result submissions from Supabase
  useEffect(() => {
    if (authLoading) return;
    void refreshMatches();
  }, [authLoading, refreshMatches]);

  // Automatically load live deposits, withdrawals & wallet transactions from Supabase
  useEffect(() => {
    if (authLoading) return;
    void refreshWallet();
  }, [authLoading, refreshWallet]);

  // Automatically load live Admin Dashboard stats from `get_admin_dashboard_stats` RPC
  useEffect(() => {
    if (authLoading) return;
    void refreshAdminDashboardStats();
  }, [authLoading, refreshAdminDashboardStats]);

  // Automatically load live `public.admin_ledger` and `public.audit_logs` when an Admin is signed in
  useEffect(() => {
    if (authLoading) return;
    void refreshAdminLedger();
    void refreshAuditLogs();
  }, [authLoading, refreshAdminLedger, refreshAuditLogs]);

  // Automatically load live user referrals from `public.referrals`
  useEffect(() => {
    if (authLoading) return;
    void refreshReferrals();
  }, [authLoading, refreshReferrals]);

  // Automatically load live global app settings (row id=1) on startup
  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  // Automatically load & subscribe to live user notifications from Supabase
  useEffect(() => {
    if (authLoading) return;
    void refreshNotifications();
    if (!authUser?.id || !isSupabaseConfigured) return;

    const unsubscribe = supabaseNotificationsService.subscribeToUserNotifications(
      authUser.id,
      (incoming) => {
        setLiveNotifications((prev) =>
          prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
        );
      }
    );
    return unsubscribe;
  }, [authLoading, authUser?.id, refreshNotifications]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const login = useCallback(
    async (payload: LoginPayload): Promise<ServiceResult<UserProfile>> => {
      const res = await supabaseAuthService.signInWithPassword(payload);
      if (res.ok && res.data) {
        syncProfile(res.data);
        showToast(`Welcome back, ${res.data.full_name || 'Player'}!`, 'success');
      }
      return res;
    },
    [syncProfile, showToast]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<ServiceResult<UserProfile>> => {
      const res = await supabaseAuthService.signUp(payload);
      if (res.ok && res.data) {
        syncProfile(res.data);
        showToast('Account created successfully!', 'success');
      }
      return res;
    },
    [syncProfile, showToast]
  );

  const logout = useCallback(async () => {
    await supabaseAuthService.signOut();
    setPasswordRecoveryPending(false);
    syncProfile(null);
    showToast('Logged out successfully', 'info');
  }, [syncProfile, showToast]);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<ServiceResult<void>> => {
      return supabaseAuthService.requestPasswordReset(email);
    },
    []
  );

  const completePasswordRecovery = useCallback(
    async (newPassword: string): Promise<ServiceResult<void>> => {
      const res = await supabaseAuthService.updateRecoveredPassword(newPassword);
      if (res.ok) {
        setPasswordRecoveryPending(false);
        await refreshProfile();
        showToast('Password updated successfully!', 'success');
      }
      return res;
    },
    [refreshProfile, showToast]
  );

  const dismissPasswordRecovery = useCallback(() => {
    setPasswordRecoveryPending(false);
  }, []);

  const dismissNotice = useCallback(() => {
    setDismissedNoticeVersion(liveSettings.notice.version);
  }, [liveSettings.notice.version]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<ServiceResult<UserProfile>> => {
      if (!authUser) {
        return { ok: false, error: 'You must be logged in to update your profile.' };
      }
      const res = await supabaseAuthService.updateSafeProfile(
        authUser.id,
        authUser.email,
        payload
      );
      if (res.ok && res.data) {
        const updated = res.data;
        syncProfile(updated);
        setAllUsers((prev) =>
          prev.map((u) => (u.id === updated.id ? updated : u))
        );
        showToast('প্রোফাইল আপডেট হয়েছে! (Profile saved)', 'success');
      }
      return res;
    },
    [authUser, syncProfile, showToast]
  );

  const joinTournament = useCallback(
    async (payload: JoinMatchPayload): Promise<ServiceResult<MatchRegistration>> => {
      if (!authUser) {
        const res: ServiceResult<MatchRegistration> = {
          ok: false,
          error: 'Please log in to join a match.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.joinMatch(authUser.id, payload);
      if (res.ok) {
        await Promise.all([refreshMatches(), refreshWallet(), refreshProfile()]);
        showToast('Match joined! Check My Match at kickoff.', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshProfile, showToast]
  );

  const submitMatchResult = useCallback(
    async (payload: SubmitResultPayload): Promise<ServiceResult<ResultSubmission>> => {
      if (!authUser) {
        const res: ServiceResult<ResultSubmission> = {
          ok: false,
          error: 'Please log in to submit match results.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.submitMatchResult(
        authUser.id,
        payload
      );
      if (res.ok) {
        await Promise.all([refreshMatches(), refreshWallet(), refreshProfile()]);
        showToast('রেজাল্ট জমা হয়েছে! অ্যাডমিন ভেরিফাই করবেন।', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshProfile, showToast]
  );

  const submitDeposit = useCallback(
    async (payload: DepositPayload): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Please log in to submit a deposit request.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.submitDeposit(authUser.id, payload, {
        minDeposit: liveSettings.payment.minDeposit,
        maxDeposit: liveSettings.payment.maxDeposit,
        minWithdraw: liveSettings.payment.minWithdraw,
        maxWithdraw: liveSettings.payment.maxWithdraw,
      });

      if (res.ok) {
        await Promise.all([refreshWallet(), refreshProfile()]);
        showToast('Deposit request submitted (Pending approval)', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, liveSettings.payment, refreshWallet, refreshProfile, showToast]
  );

  const submitWithdraw = useCallback(
    async (payload: WithdrawPayload): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Please log in to request a withdrawal.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.submitWithdraw(authUser.id, payload, {
        minDeposit: liveSettings.payment.minDeposit,
        maxDeposit: liveSettings.payment.maxDeposit,
        minWithdraw: liveSettings.payment.minWithdraw,
        maxWithdraw: liveSettings.payment.maxWithdraw,
      });

      if (res.ok) {
        await Promise.all([refreshWallet(), refreshProfile()]);
        showToast('Withdrawal request submitted!', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, liveSettings.payment, refreshWallet, refreshProfile, showToast]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!authUser) return;
      const target = liveNotifications.find((n) => n.id === id);
      if (target?.is_read) return;

      setLiveNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );

      const res = await supabaseNotificationsService.markNotificationRead(
        authUser.id,
        id
      );
      if (!res.ok) {
        setNotificationsError(res.error ?? 'Could not mark notification as read.');
        showToast(res.error ?? 'Could not mark notification as read.', 'error');
        void refreshNotifications();
      }
    },
    [authUser, liveNotifications, refreshNotifications, showToast]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!authUser) return;
    setLiveNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

    const res = await supabaseNotificationsService.markAllNotificationsRead(
      authUser.id
    );
    if (res.ok) {
      showToast('All notifications marked as read', 'info');
    } else {
      setNotificationsError(
        res.error ?? 'Could not mark notifications as read.'
      );
      showToast(res.error ?? 'Could not mark notifications as read.', 'error');
      void refreshNotifications();
    }
  }, [authUser, refreshNotifications, showToast]);

  const toggleMuteCategory = useCallback((cat: NotificationCategory) => {
    setMutedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }, []);

  const shareLobbyRoomCode = useCallback(
    (tournamentId: string, roomId: string, roomPassword: string) => {
      const res = arenaService.shareLobbyRoomCode(tournamentId, roomId, roomPassword);
      if (res.ok) {
        refresh();
        showToast('Room code shared!', 'success');
      }
      return res;
    },
    [refresh, showToast]
  );

  const sendLobbyMessage = useCallback(
    async (
      tournamentId: string,
      _senderRole: LobbyRole,
      text: string
    ): Promise<ServiceResult<LobbyChatMessage>> => {
      if (!authUser) {
        const res: ServiceResult<LobbyChatMessage> = {
          ok: false,
          error: 'Please log in to send a message.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const hostUserId = liveMatches.allLobbies[tournamentId]?.host.user_id ?? null;
      const res = await supabaseChatService.sendMatchMessage(
        tournamentId,
        authUser.id,
        text,
        hostUserId
      );
      if (!res.ok && res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, liveMatches.allLobbies, showToast]
  );

  const toggleLobbyReady = useCallback(
    (tournamentId: string, role: LobbyRole) => {
      const res = arenaService.toggleLobbyReady(tournamentId, role);
      if (res.ok) {
        refresh();
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [refresh, showToast]
  );

  const flagLobbyDispute = useCallback(
    (tournamentId: string, reporterRole: LobbyRole, reason: string) => {
      const res = arenaService.flagLobbyDispute(tournamentId, reporterRole, reason);
      if (res.ok) {
        refresh();
        showToast('রিপোর্ট অ্যাডমিনের কাছে পাঠানো হয়েছে।', 'info');
      }
      return res;
    },
    [refresh, showToast]
  );

  const markLobbyChatRead = useCallback(
    (tournamentId: string) => {
      arenaService.markLobbyChatRead(tournamentId);
      refresh();
    },
    [refresh]
  );

  /* ==================== ADMIN ACTION WRAPPERS ==================== */

  const adminSaveTournament = useCallback(
    async (payload: SaveTournamentPayload): Promise<ServiceResult<Tournament>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<Tournament> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminSaveMatch(
        payload,
        authUser.id
      );
      if (res.ok) {
        await refreshMatches();
        showToast(
          payload.id
            ? 'Match updated in Supabase!'
            : 'New match published in Supabase!',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, showToast]
  );

  const adminUpdateTournamentStatus = useCallback(
    async (
      tournamentId: string,
      nextStatus: SupabaseMatchStatus
    ): Promise<ServiceResult<Tournament>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<Tournament> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminUpdateMatchStatus(
        tournamentId,
        nextStatus
      );
      if (res.ok) {
        await refreshMatches();
        showToast(
          `Match status updated to ${nextStatus.replace('_', ' ').toUpperCase()}`,
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, showToast]
  );

  const adminDeleteTournament = useCallback(
    async (tournamentId: string): Promise<ServiceResult<{ id: string }>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<{ id: string }> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminDeleteMatch(tournamentId);
      if (res.ok) {
        await refreshMatches();
        showToast('Match deleted from Supabase.', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, showToast]
  );

  const adminCancelTournamentAndRefund = useCallback(
    async (
      tournamentId: string,
      reason = ''
    ): Promise<ServiceResult<{ refundedCount: number; totalRefunded: number }>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<{ refundedCount: number; totalRefunded: number }> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminCancelMatchAndRefund(
        tournamentId,
        reason
      );
      if (res.ok) {
        await Promise.all([
          refreshMatches(),
          refreshWallet(),
          refreshUsers(),
          refreshProfile(),
        ]);
        showToast('Match cancelled & entry fees refunded.', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminKickAndRefundPlayer = useCallback(
    async (tournamentId: string, registrationId: string): Promise<ServiceResult> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminKickAndRefundPlayer(
        tournamentId,
        registrationId
      );
      if (res.ok) {
        await Promise.all([
          refreshMatches(),
          refreshWallet(),
          refreshUsers(),
          refreshProfile(),
        ]);
        showToast('Player removed & entry fee refunded.', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminReviewResultSubmission = useCallback(
    async (
      submissionId: string,
      decision: 'verified' | 'rejected'
    ): Promise<ServiceResult<ResultSubmission>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<ResultSubmission> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminReviewResultSubmission(
        submissionId,
        decision
      );
      if (res.ok) {
        await Promise.all([
          refreshMatches(),
          refreshWallet(),
          refreshUsers(),
          refreshProfile(),
        ]);
        showToast(
          decision === 'verified'
            ? 'Winner declared & prize credited!'
            : 'Result rejected — player can resubmit.',
          decision === 'verified' ? 'success' : 'info'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminSendMatchChatMessage = useCallback(
    async (
      tournamentId: string,
      text: string
    ): Promise<ServiceResult<LobbyChatMessage>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<LobbyChatMessage> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const hostUserId = liveMatches.allLobbies[tournamentId]?.host.user_id ?? null;
      const res = await supabaseChatService.sendMatchMessage(
        tournamentId,
        authUser.id,
        text,
        hostUserId
      );
      if (res.ok) {
        showToast('Official ADMIN message sent to match chat.', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, liveMatches.allLobbies, showToast]
  );

  const adminDeclareWinnerAndPay = useCallback(
    async (
      tournamentId: string,
      winnerUserId: string,
      prizeAmount: number
    ): Promise<ServiceResult<Tournament>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<Tournament> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseMatchesService.adminDeclareWinnerAndPay(
        tournamentId,
        winnerUserId,
        prizeAmount
      );
      if (res.ok) {
        await Promise.all([
          refreshMatches(),
          refreshWallet(),
          refreshUsers(),
          refreshProfile(),
        ]);
        showToast(
          prizeAmount > 0
            ? `Winner declared & ৳${prizeAmount} credited! Payout locked.`
            : 'Winner declared & prize credited! Payout locked.',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshMatches, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminSelfWithdraw = useCallback(
    async (amount: number, note?: string): Promise<ServiceResult<void>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<void> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseAdminFinanceService.adminWithdrawProfit(
        amount,
        note
      );
      if (res.ok) {
        await Promise.all([
          refreshAdminLedger(),
          refreshAdminDashboardStats(),
          refreshAuditLogs(),
        ]);
        showToast(
          `৳${Math.round(amount)} withdrawn from Admin Balance!`,
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [
      authUser,
      refreshAdminLedger,
      refreshAdminDashboardStats,
      refreshAuditLogs,
      showToast,
    ]
  );

  const adminApproveDeposit = useCallback(
    async (txId: string): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.adminApproveDeposit(txId);
      if (res.ok) {
        await Promise.all([refreshWallet(), refreshUsers(), refreshProfile()]);
        showToast(
          res.data?.amount
            ? `Deposit approved (+৳${res.data.amount})`
            : 'Deposit approved!',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminRejectDeposit = useCallback(
    async (
      txId: string,
      reason: string
    ): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.adminRejectDeposit(txId, reason);
      if (res.ok) {
        await Promise.all([refreshWallet(), refreshUsers(), refreshProfile()]);
        showToast('Deposit rejected.', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminMarkWithdrawPaid = useCallback(
    async (
      txId: string,
      adminTrxId?: string
    ): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.adminMarkWithdrawPaid(
        txId,
        adminTrxId
      );
      if (res.ok) {
        await Promise.all([refreshWallet(), refreshUsers(), refreshProfile()]);
        showToast(
          res.data?.amount
            ? `Withdrawal marked PAID (৳${res.data.amount})`
            : 'Withdrawal marked PAID!',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminRejectWithdrawAndRefund = useCallback(
    async (
      txId: string,
      reason: string
    ): Promise<ServiceResult<WalletTransaction>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<WalletTransaction> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseWalletService.adminRejectWithdrawAndRefund(
        txId,
        reason
      );
      if (res.ok) {
        await Promise.all([refreshWallet(), refreshUsers(), refreshProfile()]);
        showToast(
          res.data?.amount
            ? `Withdrawal rejected & ৳${res.data.amount} refunded to Winnings.`
            : 'Withdrawal rejected & refunded to Winnings.',
          'info'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshWallet, refreshUsers, refreshProfile, showToast]
  );

  const adminAdjustUserBalance = useCallback(
    async (
      payload: ManualBalanceAdjustPayload
    ): Promise<ServiceResult<void>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<void> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseProfilesService.adminAdjustUserBalance(payload);
      if (res.ok) {
        await Promise.all([
          refreshUsers(),
          refreshAdminDashboardStats(),
          refreshWallet(),
          refreshProfile(),
        ]);
        showToast('Player balance updated in Supabase.', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [
      authUser,
      refreshUsers,
      refreshAdminDashboardStats,
      refreshWallet,
      refreshProfile,
      showToast,
    ]
  );

  const adminToggleUserBan = useCallback(
    async (
      userId: string,
      ban: boolean,
      reason?: string
    ): Promise<ServiceResult<void>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<void> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseProfilesService.adminToggleUserBan(
        authUser.id,
        userId,
        ban,
        reason
      );
      if (res.ok) {
        await Promise.all([refreshUsers(), refreshAdminDashboardStats()]);
        showToast(ban ? 'User banned.' : 'User unbanned.', 'info');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshUsers, refreshAdminDashboardStats, showToast]
  );

  const adminSaveNoticeSettings = useCallback(
    async (
      notice: AppSettings['notice'],
      showToAllNow: boolean
    ): Promise<ServiceResult<AppSettings>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<AppSettings> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseSettingsService.saveNoticeSettings(
        notice,
        showToAllNow,
        liveSettings.notice.version
      );
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
        showToast(
          showToAllNow
            ? 'Daily Notice saved & pushed to all users!'
            : 'Daily Notice settings saved.',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, liveSettings.notice.version, showToast]
  );

  const adminSendBroadcast = useCallback(
    async (
      title: string,
      message: string
    ): Promise<ServiceResult<{ recipientCount?: number }>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<{ recipientCount?: number }> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseNotificationsService.adminBroadcastNotification(
        title,
        message
      );
      if (res.ok) {
        void refreshNotifications();
        showToast(
          typeof res.data?.recipientCount === 'number'
            ? `Broadcast sent to ${res.data.recipientCount} players!`
            : 'Broadcast sent to all players!',
          'success'
        );
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, refreshNotifications, showToast]
  );

  const adminSavePaymentSettings = useCallback(
    async (
      payment: AppSettings['payment']
    ): Promise<ServiceResult<AppSettings>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<AppSettings> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseSettingsService.savePaymentSettings(payment);
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
        showToast('Payment numbers & limits updated!', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, showToast]
  );

  const adminSaveCategoryCardImages = useCallback(
    async (
      categoryCardImages: CategoryCardImages
    ): Promise<ServiceResult<AppSettings>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<AppSettings> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseSettingsService.saveCategoryCardImages(
        categoryCardImages
      );
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
        showToast('ক্যাটাগরি কার্ডের ছবি সফলভাবে সেভ হয়েছে!', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, showToast]
  );

  const adminSaveBannerAndSupportSettings = useCallback(
    async (
      homeBanners: HomeBannerItem[],
      support: AppSettings['support'],
      categoryCardImages?: CategoryCardImages
    ): Promise<ServiceResult<AppSettings>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<AppSettings> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseSettingsService.saveBannerAndSupportSettings(
        homeBanners,
        support,
        categoryCardImages
      );
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
        showToast('Banners & Support settings saved!', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, showToast]
  );

  const adminSaveRulesAndMaintenanceSettings = useCallback(
    async (
      rules: AppSettings['rules'],
      maintenance: AppSettings['maintenance']
    ): Promise<ServiceResult<AppSettings>> => {
      if (!authUser || authUser.role !== 'admin' || authUser.is_banned) {
        const res: ServiceResult<AppSettings> = {
          ok: false,
          error: 'Admin access required.',
        };
        showToast(res.error!, 'error');
        return res;
      }

      const res = await supabaseSettingsService.saveRulesAndMaintenanceSettings(
        rules,
        maintenance
      );
      if (res.ok && res.data) {
        setLiveSettings(res.data);
        setSettingsError(null);
        showToast('Rules, Policy & Maintenance updated!', 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return res;
    },
    [authUser, showToast]
  );

  // Strictly derive authenticated user from Supabase `public.profiles` (`authUser`), never mock or localStorage.
  const effectiveUser = useMemo<UserProfile | null>(() => {
    if (!authUser) return null;
    return {
      ...authUser,
      muted_categories: mutedCategories,
      dismissed_notice_version: dismissedNoticeVersion,
    };
  }, [authUser, mutedCategories, dismissedNoticeVersion]);

  const totalBalance = effectiveUser
    ? effectiveUser.deposit_balance + effectiveUser.winnings_balance
    : 0;

  const unreadCount = useMemo(
    () => (effectiveUser ? liveNotifications.filter((n) => !n.is_read).length : 0),
    [effectiveUser, liveNotifications]
  );

  const shouldShowNotice = Boolean(
    effectiveUser &&
      !effectiveUser.is_banned &&
      liveSettings.notice.active &&
      liveSettings.notice.bullets.length > 0 &&
      effectiveUser.dismissed_notice_version !== liveSettings.notice.version
  );

  // Enrich registrations & lobby participant metadata from loaded `public.profiles`
  const usersLookup = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    allUsers.forEach((u) => {
      map[u.id] = u;
    });
    if (authUser) {
      map[authUser.id] = authUser;
    }
    return map;
  }, [allUsers, authUser]);

  const enrichedAllRegistrations = useMemo<MatchRegistration[]>(() => {
    return liveMatches.allRegistrations.map((reg) => {
      const prof = usersLookup[reg.user_id];
      return {
        ...reg,
        owner_id: prof?.owner_id || reg.owner_id || 'N/A',
      };
    });
  }, [liveMatches.allRegistrations, usersLookup]);

  const enrichedUserRegistrations = useMemo<MatchRegistration[]>(() => {
    if (!authUser) return [];
    return enrichedAllRegistrations.filter((r) => r.user_id === authUser.id);
  }, [enrichedAllRegistrations, authUser]);

  const enrichedAllLobbies = useMemo<Record<string, MatchLobby>>(() => {
    const out: Record<string, MatchLobby> = {};
    for (const [matchId, lobby] of Object.entries(liveMatches.allLobbies)) {
      const hostProf = usersLookup[lobby.host.user_id];
      const oppProf = lobby.opponent ? usersLookup[lobby.opponent.user_id] : undefined;
      out[matchId] = {
        ...lobby,
        host: {
          ...lobby.host,
          full_name: hostProf?.full_name || lobby.host.full_name,
          owner_id: hostProf?.owner_id || lobby.host.owner_id,
          avatarUrl: hostProf?.avatarUrl || lobby.host.avatarUrl,
        },
        opponent: lobby.opponent
          ? {
              ...lobby.opponent,
              full_name: oppProf?.full_name || lobby.opponent.full_name,
              owner_id: oppProf?.owner_id || lobby.opponent.owner_id,
              avatarUrl: oppProf?.avatarUrl || lobby.opponent.avatarUrl,
            }
          : null,
      };
    }
    return out;
  }, [liveMatches.allLobbies, usersLookup]);

  const enrichedUserLobbies = useMemo<Record<string, MatchLobby>>(() => {
    const userMatchIds = new Set(enrichedUserRegistrations.map((r) => r.tournament_id));
    const out: Record<string, MatchLobby> = {};
    for (const [matchId, lobby] of Object.entries(enrichedAllLobbies)) {
      if (userMatchIds.has(matchId)) {
        out[matchId] = lobby;
      }
    }
    return out;
  }, [enrichedUserRegistrations, enrichedAllLobbies]);

  const enrichedAuditLogs = useMemo<AdminAuditLogEntry[]>(() => {
    return liveAuditLogs.map((entry) => {
      const adminProf = entry.admin_id ? usersLookup[entry.admin_id] : undefined;
      return {
        ...entry,
        actor_name:
          adminProf?.full_name?.trim() ||
          adminProf?.efootball_ign?.trim() ||
          entry.actor_name ||
          'Admin',
      };
    });
  }, [liveAuditLogs, usersLookup]);

  const enrichedReferredFriends = useMemo<ReferredFriend[]>(() => {
    return liveReferrals.map((friend) => {
      const prof = friend.referred_user_id
        ? usersLookup[friend.referred_user_id]
        : undefined;
      if (!prof) return friend;
      return {
        ...friend,
        full_name: prof.full_name?.trim() || friend.full_name,
        efootball_ign: prof.efootball_ign?.trim() || friend.efootball_ign,
        avatarUrl: prof.avatarUrl || friend.avatarUrl,
      };
    });
  }, [liveReferrals, usersLookup]);

  const value = useMemo<AppContextValue>(
    () => ({
      ...snapshot,
      user: effectiveUser,
      allUsers,
      tournaments: liveMatches.tournaments,
      registrations: enrichedUserRegistrations,
      allRegistrations: enrichedAllRegistrations,
      transactions: liveWallet.transactions,
      allTransactions: liveWallet.allTransactions,
      notifications: liveNotifications,
      settings: liveSettings,
      referredFriends: enrichedReferredFriends,
      auditLogs: enrichedAuditLogs,
      adminBalance: adminDashboardStats?.admin_net_balance ?? snapshot.adminBalance,
      adminBalanceHistory: liveAdminLedger,
      lobbies: enrichedUserLobbies,
      allLobbies: enrichedAllLobbies,
      authLoading,
      passwordRecoveryPending,
      usersLoading,
      matchesLoading,
      matchesError,
      walletLoading,
      walletError,
      notificationsLoading,
      notificationsError,
      settingsLoading,
      settingsError,
      adminDashboardStats,
      adminStatsLoading,
      adminStatsError,
      adminLedgerLoading,
      adminLedgerError,
      auditLogsLoading,
      auditLogsError,
      referralsLoading,
      referralsError,
      totalBalance,
      unreadCount,
      shouldShowNotice,
      isDemoMode,
      toasts,
      supportOpen,
      setSupportOpen,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      requestPasswordReset,
      completePasswordRecovery,
      dismissPasswordRecovery,
      refreshProfile,
      refreshUsers,
      refreshMatches,
      refreshWallet,
      refreshNotifications,
      refreshSettings,
      refreshAdminDashboardStats,
      refreshAdminLedger,
      refreshAuditLogs,
      refreshReferrals,
      dismissNotice,
      updateProfile,
      joinTournament,
      submitMatchResult,
      submitDeposit,
      submitWithdraw,
      markNotificationRead,
      markAllNotificationsRead,
      toggleMuteCategory,
      shareLobbyRoomCode,
      sendLobbyMessage,
      toggleLobbyReady,
      flagLobbyDispute,
      markLobbyChatRead,
      adminSaveTournament,
      adminUpdateTournamentStatus,
      adminDeleteTournament,
      adminCancelTournamentAndRefund,
      adminKickAndRefundPlayer,
      adminReviewResultSubmission,
      adminSendMatchChatMessage,
      adminDeclareWinnerAndPay,
      adminSelfWithdraw,
      adminApproveDeposit,
      adminRejectDeposit,
      adminMarkWithdrawPaid,
      adminRejectWithdrawAndRefund,
      adminAdjustUserBalance,
      adminToggleUserBan,
      adminSaveNoticeSettings,
      adminSendBroadcast,
      adminSavePaymentSettings,
      adminSaveCategoryCardImages,
      adminSaveBannerAndSupportSettings,
      adminSaveRulesAndMaintenanceSettings,
    }),
    [
      snapshot,
      effectiveUser,
      allUsers,
      liveMatches,
      liveWallet,
      liveNotifications,
      liveSettings,
      liveAdminLedger,
      enrichedAuditLogs,
      enrichedReferredFriends,
      enrichedUserRegistrations,
      enrichedAllRegistrations,
      enrichedUserLobbies,
      enrichedAllLobbies,
      authLoading,
      passwordRecoveryPending,
      usersLoading,
      matchesLoading,
      matchesError,
      walletLoading,
      walletError,
      notificationsLoading,
      notificationsError,
      settingsLoading,
      settingsError,
      adminDashboardStats,
      adminStatsLoading,
      adminStatsError,
      adminLedgerLoading,
      adminLedgerError,
      auditLogsLoading,
      auditLogsError,
      referralsLoading,
      referralsError,
      totalBalance,
      unreadCount,
      shouldShowNotice,
      isDemoMode,
      toasts,
      supportOpen,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      requestPasswordReset,
      completePasswordRecovery,
      dismissPasswordRecovery,
      refreshProfile,
      refreshUsers,
      refreshMatches,
      refreshWallet,
      refreshNotifications,
      refreshSettings,
      refreshAdminDashboardStats,
      refreshAdminLedger,
      refreshAuditLogs,
      refreshReferrals,
      dismissNotice,
      updateProfile,
      joinTournament,
      submitMatchResult,
      submitDeposit,
      submitWithdraw,
      markNotificationRead,
      markAllNotificationsRead,
      toggleMuteCategory,
      shareLobbyRoomCode,
      sendLobbyMessage,
      toggleLobbyReady,
      flagLobbyDispute,
      markLobbyChatRead,
      adminSaveTournament,
      adminUpdateTournamentStatus,
      adminDeleteTournament,
      adminCancelTournamentAndRefund,
      adminKickAndRefundPlayer,
      adminReviewResultSubmission,
      adminSendMatchChatMessage,
      adminDeclareWinnerAndPay,
      adminSelfWithdraw,
      adminApproveDeposit,
      adminRejectDeposit,
      adminMarkWithdrawPaid,
      adminRejectWithdrawAndRefund,
      adminAdjustUserBalance,
      adminToggleUserBan,
      adminSaveNoticeSettings,
      adminSendBroadcast,
      adminSavePaymentSettings,
      adminSaveCategoryCardImages,
      adminSaveBannerAndSupportSettings,
      adminSaveRulesAndMaintenanceSettings,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
