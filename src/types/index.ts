export type TournamentCategory =
  | 'regular'
  | 'premium'
  | 'free-match'
  | 'championship';

export type MatchStatus = 'upcoming' | 'live' | 'completed';

export type SupabaseMatchStatus =
  | 'upcoming'
  | 'live'
  | 'result_pending'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket';

export type TransactionType = 'deposit' | 'withdraw' | 'match_fee' | 'winnings';

export type TransactionStatus = 'pending' | 'approved' | 'rejected';

export type NotificationCategory =
  | 'new_match'
  | 'room_alert'
  | 'wallet_update'
  | 'admin_notice';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  uid_code: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string;
  efootball_ign: string;
  owner_id: string;
  avatarUrl?: string;
  refer_code: string;
  referred_by?: string;
  deposit_balance: number;
  winnings_balance: number;
  lifetime_winnings: number;
  matches_played: number;
  matches_won: number;
  muted_categories: NotificationCategory[];
  dismissed_notice_version: string | null;
  is_banned?: boolean;
  ban_reason?: string;
  created_at: string;
  updated_at?: string;
}

export interface Tournament {
  id: string;
  category: TournamentCategory;
  title: string;
  format: string;
  duration?: string;
  team_strength_rule?: string;
  match_time: string; // ISO string rendered in Asia/Dhaka
  entry_fee: number;
  prize_pool: number;
  prize_breakdown: string;
  max_slots: number;
  filled_slots: number;
  status: MatchStatus;
  rules: string[];
  room_id?: string;
  room_password?: string;
  room_published_at?: string;
  winner_name?: string;
  declared_winner_user_id?: string;
  declared_winner_prize?: number;
  payout_locked?: boolean;
  is_cancelled?: boolean;
  is_result_pending?: boolean;
  raw_status?: SupabaseMatchStatus;
}

export interface ResultSubmission {
  id?: string;
  outcome?: 'won' | 'lost';
  my_score: number;
  opponent_score: number;
  note?: string;
  screenshot_name: string;
  screenshot_data_url: string;
  submitted_at: string;
  review_status: 'pending' | 'verified' | 'rejected' | 'disputed';
}

export interface MatchRegistration {
  id: string;
  tournament_id: string;
  user_id: string;
  efootball_ign: string;
  owner_id: string;
  deducted_deposit: number;
  deducted_winnings: number;
  joined_at: string;
  result_submission?: ResultSubmission;
}

export interface WalletTransaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  method?: PaymentMethod;
  sender_or_receiver_number?: string;
  trx_id?: string;
  admin_note?: string;
  processed_at?: string;
  refund_applied?: boolean;
  title: string;
  subtitle?: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  is_read: boolean;
  action_route?: string;
  created_at: string;
}

export interface LeaderboardPlayer {
  rank: number;
  uid_code: string;
  full_name: string;
  efootball_ign: string;
  matches_won: number;
  matches_played: number;
  lifetime_winnings: number;
  avatarUrl?: string;
}

export interface ReferredFriend {
  id: string;
  referrer_id?: string;
  referred_user_id?: string;
  full_name: string;
  efootball_ign: string;
  avatarUrl?: string;
  joined_at: string;
  status: 'pending' | 'completed';
  raw_status?: string;
  bonus_amount: number;
}

export interface DemoGoogleAccount {
  id: string;
  name: string;
  email: string;
  initial: string;
  accentColor: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  efootball_ign?: string;
  refer_code?: string;
}

export interface LoginPayload {
  identifier: string; // email or 11-digit phone
  password: string;
}

export interface JoinMatchPayload {
  tournament_id: string;
  efootball_ign?: string;
  owner_id?: string;
}

export interface DepositPayload {
  method: PaymentMethod;
  amount: number;
  sender_number: string;
  trx_id: string;
}

export interface WithdrawPayload {
  method: PaymentMethod;
  amount: number;
  receiver_number: string;
}

export interface SubmitResultPayload {
  tournament_id: string;
  outcome?: 'won' | 'lost';
  my_score: number;
  opponent_score: number;
  note?: string;
  screenshot_name: string;
  screenshot_data_url: string;
}

export interface UpdateProfilePayload {
  full_name: string;
  phone?: string;
  efootball_ign: string;
  owner_id?: string;
  avatarUrl?: string;
  current_password?: string;
  new_password?: string;
}

export type LobbyRole = 'host' | 'opponent';
export type ChatSenderRole = LobbyRole | 'admin';

export interface LobbyParticipant {
  user_id: string;
  role: LobbyRole;
  full_name: string;
  efootball_ign: string;
  owner_id: string;
  avatarUrl?: string;
  is_ready: boolean;
  ready_at?: string;
}

export interface LobbyChatMessage {
  id: string;
  tournament_id: string;
  sender_id?: string;
  sender_role: ChatSenderRole;
  sender_name: string;
  text: string;
  is_system?: boolean;
  created_at: string;
}

export interface LobbyDispute {
  id: string;
  reported_by_role: LobbyRole;
  reported_by_name: string;
  reason: string;
  created_at: string;
  status: 'open' | 'under_review' | 'resolved';
}

export interface MatchLobby {
  tournament_id: string;
  host: LobbyParticipant;
  opponent: LobbyParticipant | null;
  room_id: string;
  room_password: string;
  room_shared_at?: string;
  room_shared_by?: string;
  messages: LobbyChatMessage[];
  unread_from_opponent?: number;
  dispute?: LobbyDispute;
}

export interface EditablePaymentMethodSettings {
  adminNumber: string;
  accountType: 'Personal' | 'Agent';
}

export type BannerTargetType = 'none' | 'category' | 'url';

export interface HomeBannerItem {
  id: string;
  imageUrl: string;
  isActive: boolean;
  targetType: BannerTargetType;
  targetValue?: string;
  buttonLabel?: string;
}

export type CategoryCardImages = Record<string, string>;

export interface AppSettings {
  notice: {
    active: boolean;
    version: string;
    title: string;
    bullets: string[];
    ctaLabel: string;
  };
  promoBanner: {
    headline: string;
    subtext: string;
    ctaText: string;
    targetCategory: TournamentCategory;
  };
  homeBanners: HomeBannerItem[];
  categoryCardImages?: CategoryCardImages;
  support: {
    whatsappEnabled: boolean;
    whatsappNumber: string;
    liveSupportUrl?: string;
    telegramSupportEnabled: boolean;
    telegramSupportUsername: string;
    telegramEnabled: boolean;
    telegramChannelName: string;
    telegramUrl: string;
    supportEmail: string;
    workingHours: string;
  };
  payment: {
    methods: Record<PaymentMethod, EditablePaymentMethodSettings>;
    minDeposit: number;
    maxDeposit: number;
    minWithdraw: number;
    maxWithdraw: number;
    referAndEarnEnabled: boolean;
    referralBonusAmount: number;
    referBonus: number;
  };
  rules: {
    defaultMatchRules: string[];
    appRules: string[];
    privacyPolicy: string[];
  };
  maintenance: {
    enabled: boolean;
    message: string;
  };
}

export interface AdminAuditLogEntry {
  id: string;
  admin_id?: string | null;
  category?: string;
  action: string;
  actor_name: string;
  summary: string;
  details?: string;
  created_at: string;
}

export type AdminBalanceEntryType =
  | 'match_entry'
  | 'prize_paid'
  | 'match_refund'
  | 'admin_withdraw'
  | 'profit_withdraw';

export interface AdminBalanceEntry {
  id: string;
  type: AdminBalanceEntryType | string;
  raw_type?: string;
  amount: number; // positive = inflow, negative = outflow
  balance_after?: number;
  title: string;
  note?: string;
  reference_id?: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface SaveTournamentPayload {
  id?: string;
  title: string;
  category: TournamentCategory;
  entry_fee: number;
  prize_pool: number;
  prize_breakdown: string;
  max_slots: number;
  format: string;
  duration: string;
  team_strength_rule?: string;
  match_time: string;
  rules: string[];
}

export interface ManualBalanceAdjustPayload {
  user_id: string;
  wallet_bucket: 'deposit' | 'winnings';
  operation: 'add' | 'deduct';
  amount: number;
  reason: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
