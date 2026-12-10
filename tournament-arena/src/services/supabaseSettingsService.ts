import { APP_CONFIG } from '../config/appConfig';
import { isSupabaseConfigured, supabase } from '../config/supabase';
import type {
  AppSettings,
  BannerTargetType,
  CategoryCardImages,
  EditablePaymentMethodSettings,
  HomeBannerItem,
} from '../types';
import { arenaService, type ServiceResult } from './arenaService';

const APP_SETTINGS_ROW_ID = 1;

const APP_SETTINGS_SELECT_COLUMNS = [
  'id',
  'payment_numbers',
  'min_deposit',
  'max_deposit',
  'min_withdraw',
  'max_withdraw',
  'refer_and_earn_enabled',
  'referral_bonus_amount',
  'notice_title',
  'notice_lines',
  'notice_active',
  'notice_version',
  'home_banners',
  'category_card_images',
  'whatsapp_support_enabled',
  'whatsapp_support_number',
  'telegram_support_enabled',
  'telegram_support_url',
  'telegram_channel_enabled',
  'telegram_channel_url',
  'telegram_channel_handle',
  'default_match_rules',
  'app_rules_bn',
  'wallet_privacy_policy_bn',
  'maintenance_mode',
  'maintenance_message',
  'updated_at',
].join(', ');

interface AppSettingsRow {
  id: number;
  payment_numbers: unknown;
  min_deposit: number | string | null;
  max_deposit: number | string | null;
  min_withdraw: number | string | null;
  max_withdraw: number | string | null;
  refer_and_earn_enabled: boolean | null;
  referral_bonus_amount: number | string | null;
  notice_title: string | null;
  notice_lines: unknown;
  notice_active: boolean | null;
  notice_version: string | number | null;
  home_banners: unknown;
  category_card_images: unknown;
  whatsapp_support_enabled: boolean | null;
  whatsapp_support_number: string | null;
  telegram_support_enabled: boolean | null;
  telegram_support_url: string | null;
  telegram_channel_enabled: boolean | null;
  telegram_channel_url: string | null;
  telegram_channel_handle: string | null;
  default_match_rules: unknown;
  app_rules_bn: unknown;
  wallet_privacy_policy_bn: unknown;
  maintenance_mode: boolean | null;
  maintenance_message: string | null;
  updated_at: string | null;
}

// Track whether DB notice_version is stored as integer or text so updates never violate column type
let noticeVersionIsNumeric = false;

function toSafeNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function parsePaymentMethodEntry(
  raw: unknown,
  fallback: EditablePaymentMethodSettings
): EditablePaymentMethodSettings {
  if (typeof raw === 'string') {
    return {
      adminNumber: raw.trim(),
      accountType: fallback.accountType,
    };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const adminNumber = String(
      obj.adminNumber ?? obj.admin_number ?? obj.number ?? ''
    ).trim();
    const rawType = String(
      obj.accountType ?? obj.account_type ?? obj.type ?? fallback.accountType
    ).trim();
    const accountType: EditablePaymentMethodSettings['accountType'] =
      rawType === 'Agent' ? 'Agent' : 'Personal';
    return {
      adminNumber,
      accountType,
    };
  }
  return { ...fallback };
}

function parsePaymentNumbers(
  raw: unknown,
  fallback: AppSettings['payment']['methods']
): AppSettings['payment']['methods'] {
  if (!raw || typeof raw !== 'object') {
    return {
      bkash: { ...fallback.bkash },
      nagad: { ...fallback.nagad },
      rocket: { ...fallback.rocket },
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    bkash: parsePaymentMethodEntry(
      obj.bkash ?? obj.bKash ?? obj.BKASH,
      fallback.bkash
    ),
    nagad: parsePaymentMethodEntry(
      obj.nagad ?? obj.Nagad ?? obj.NAGAD,
      fallback.nagad
    ),
    rocket: parsePaymentMethodEntry(
      obj.rocket ?? obj.Rocket ?? obj.ROCKET,
      fallback.rocket
    ),
  };
}

function parseStringLines(raw: unknown, fallback: string[]): string[] {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((item) => String(item ?? ''));
    return cleaned.length > 0 ? cleaned : [...fallback];
  }
  if (typeof raw === 'string') {
    if (!raw.trim()) return [...fallback];
    return raw.split('\n');
  }
  return [...fallback];
}

function parseNoticeLines(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => String(item ?? '').trim())
      .filter((line) => line.length > 0);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }
  return [];
}

function parseHomeBanners(raw: unknown): HomeBannerItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx): HomeBannerItem => {
      const targetTypeRaw = String(
        item.targetType ?? item.target_type ?? item.actionType ?? item.action_type ?? 'none'
      ).trim();
      const targetType: BannerTargetType =
        targetTypeRaw === 'category'
          ? 'category'
          : targetTypeRaw === 'url' || targetTypeRaw === 'external'
            ? 'url'
            : 'none';
      const targetValue = String(
        item.targetValue ?? item.target_value ?? item.actionValue ?? item.action_value ?? ''
      ).trim();
      const imageUrl = String(item.imageUrl ?? item.image_url ?? '').trim();
      const buttonLabel = String(
        item.buttonLabel ?? item.button_label ?? ''
      ).trim();
      const isActive =
        typeof item.isActive === 'boolean'
          ? item.isActive
          : typeof item.is_active === 'boolean'
            ? item.is_active
            : true;

      return {
        id: String(item.id ?? `banner-${idx + 1}`),
        imageUrl,
        isActive,
        targetType,
        ...(targetValue ? { targetValue } : {}),
        ...(buttonLabel ? { buttonLabel } : {}),
      };
    })
    .filter((b) => Boolean(b.imageUrl));
}

function parseCategoryCardImages(raw: unknown): CategoryCardImages {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const out: CategoryCardImages = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string' && value.trim()) {
      out[key] = value.trim();
    }
  }
  return out;
}

function mapAppSettingsRow(row: AppSettingsRow | null): AppSettings {
  const defaults = arenaService.getEmptySnapshot().settings;
  if (!row) return defaults;

  noticeVersionIsNumeric = typeof row.notice_version === 'number';

  const minDeposit = toSafeNumber(row.min_deposit, defaults.payment.minDeposit);
  const maxDeposit = toSafeNumber(row.max_deposit, defaults.payment.maxDeposit);
  const minWithdraw = toSafeNumber(row.min_withdraw, defaults.payment.minWithdraw);
  const maxWithdraw = toSafeNumber(row.max_withdraw, defaults.payment.maxWithdraw);
  const referralBonusAmount = toSafeNumber(
    row.referral_bonus_amount,
    defaults.payment.referralBonusAmount
  );

  const noticeVersion =
    row.notice_version !== null && row.notice_version !== undefined
      ? String(row.notice_version)
      : defaults.notice.version;

  return {
    notice: {
      active: Boolean(row.notice_active),
      version: noticeVersion,
      title: row.notice_title?.trim() || defaults.notice.title,
      bullets: parseNoticeLines(row.notice_lines),
      ctaLabel: 'Okay',
    },
    promoBanner: { ...defaults.promoBanner },
    homeBanners: parseHomeBanners(row.home_banners),
    categoryCardImages: parseCategoryCardImages(row.category_card_images),
    support: {
      whatsappEnabled: Boolean(row.whatsapp_support_enabled),
      whatsappNumber: String(row.whatsapp_support_number ?? '').trim(),
      liveSupportUrl: '',
      telegramSupportEnabled: Boolean(row.telegram_support_enabled),
      telegramSupportUsername: String(row.telegram_support_url ?? '').trim(),
      telegramEnabled: Boolean(row.telegram_channel_enabled),
      telegramChannelName: String(row.telegram_channel_handle ?? '').trim(),
      telegramUrl: String(row.telegram_channel_url ?? '').trim(),
      supportEmail: APP_CONFIG.support.supportEmail,
      workingHours: APP_CONFIG.support.workingHours,
    },
    payment: {
      methods: parsePaymentNumbers(row.payment_numbers, defaults.payment.methods),
      minDeposit,
      maxDeposit,
      minWithdraw,
      maxWithdraw,
      referAndEarnEnabled: Boolean(row.refer_and_earn_enabled),
      referralBonusAmount,
      referBonus: referralBonusAmount,
    },
    rules: {
      defaultMatchRules: parseStringLines(
        row.default_match_rules,
        defaults.rules.defaultMatchRules
      ),
      appRules: parseStringLines(row.app_rules_bn, defaults.rules.appRules),
      privacyPolicy: parseStringLines(
        row.wallet_privacy_policy_bn,
        defaults.rules.privacyPolicy
      ),
    },
    maintenance: {
      enabled: Boolean(row.maintenance_mode),
      message:
        row.maintenance_message?.trim() || defaults.maintenance.message,
    },
  };
}

function buildNextNoticeVersion(
  currentVersion: string,
  showToAllNow: boolean
): string | number {
  const numericCurrent = Number(currentVersion);
  const isCurrentPureNumber =
    currentVersion.trim() !== '' &&
    /^\d+$/.test(currentVersion.trim()) &&
    Number.isFinite(numericCurrent);

  if (noticeVersionIsNumeric) {
    const base = isCurrentPureNumber ? numericCurrent : 1;
    return showToAllNow ? base + 1 : base;
  }

  if (showToAllNow) {
    if (isCurrentPureNumber) {
      return String(numericCurrent + 1);
    }
    return `v${Date.now()}`;
  }

  return currentVersion || '1';
}

async function updateAppSettingsRow(
  patch: Record<string, unknown>
): Promise<ServiceResult<AppSettings>> {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const payload = {
    ...patch,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('app_settings')
    .update(payload)
    .eq('id', APP_SETTINGS_ROW_ID)
    .select(APP_SETTINGS_SELECT_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Could not save settings to Supabase.',
    };
  }

  return {
    ok: true,
    data: mapAppSettingsRow(data as unknown as AppSettingsRow),
  };
}

export const supabaseSettingsService = {
  async fetchAppSettings(): Promise<ServiceResult<AppSettings>> {
    if (!isSupabaseConfigured) {
      return { ok: true, data: arenaService.getEmptySnapshot().settings };
    }

    const { data, error } = await supabase
      .from('app_settings')
      .select(APP_SETTINGS_SELECT_COLUMNS)
      .eq('id', APP_SETTINGS_ROW_ID)
      .maybeSingle();

    if (error) {
      return { ok: false, error: error.message };
    }

    return {
      ok: true,
      data: mapAppSettingsRow((data as unknown as AppSettingsRow) ?? null),
    };
  },

  async saveNoticeSettings(
    notice: AppSettings['notice'],
    showToAllNow: boolean,
    currentVersion: string
  ): Promise<ServiceResult<AppSettings>> {
    const cleanBullets = notice.bullets
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    return updateAppSettingsRow({
      notice_title: notice.title.trim() || 'নোটিশ',
      notice_lines: cleanBullets,
      notice_active: Boolean(notice.active),
      notice_version: buildNextNoticeVersion(currentVersion, showToAllNow),
    });
  },

  async savePaymentSettings(
    payment: AppSettings['payment']
  ): Promise<ServiceResult<AppSettings>> {
    const minDeposit = Math.max(0, Math.round(Number(payment.minDeposit) || 0));
    const maxDeposit = Math.max(minDeposit, Math.round(Number(payment.maxDeposit) || 0));
    const minWithdraw = Math.max(0, Math.round(Number(payment.minWithdraw) || 0));
    const maxWithdraw = Math.max(minWithdraw, Math.round(Number(payment.maxWithdraw) || 0));
    const referralBonusAmount = Math.max(
      0,
      Math.round(Number(payment.referralBonusAmount ?? payment.referBonus) || 0)
    );

    return updateAppSettingsRow({
      payment_numbers: {
        bkash: {
          adminNumber: payment.methods.bkash.adminNumber.trim(),
          accountType: payment.methods.bkash.accountType,
        },
        nagad: {
          adminNumber: payment.methods.nagad.adminNumber.trim(),
          accountType: payment.methods.nagad.accountType,
        },
        rocket: {
          adminNumber: payment.methods.rocket.adminNumber.trim(),
          accountType: payment.methods.rocket.accountType,
        },
      },
      min_deposit: minDeposit,
      max_deposit: maxDeposit,
      min_withdraw: minWithdraw,
      max_withdraw: maxWithdraw,
      refer_and_earn_enabled: Boolean(payment.referAndEarnEnabled),
      referral_bonus_amount: referralBonusAmount,
    });
  },

  async saveCategoryCardImages(
    categoryCardImages: CategoryCardImages
  ): Promise<ServiceResult<AppSettings>> {
    const cleaned: CategoryCardImages = {};
    for (const [key, val] of Object.entries(categoryCardImages)) {
      if (typeof val === 'string' && val.trim()) {
        cleaned[key] = val.trim();
      }
    }

    return updateAppSettingsRow({
      category_card_images: cleaned,
    });
  },

  async saveBannerAndSupportSettings(
    homeBanners: HomeBannerItem[],
    support: AppSettings['support'],
    categoryCardImages?: CategoryCardImages
  ): Promise<ServiceResult<AppSettings>> {
    const patch: Record<string, unknown> = {
      home_banners: homeBanners,
      whatsapp_support_enabled: Boolean(support.whatsappEnabled),
      whatsapp_support_number: (support.whatsappNumber ?? '').trim(),
      telegram_support_enabled: Boolean(support.telegramSupportEnabled),
      telegram_support_url: (support.telegramSupportUsername ?? '').trim(),
      telegram_channel_enabled: Boolean(support.telegramEnabled),
      telegram_channel_url: (support.telegramUrl ?? '').trim(),
      telegram_channel_handle: (support.telegramChannelName ?? '').trim(),
    };

    if (categoryCardImages !== undefined) {
      const cleaned: CategoryCardImages = {};
      for (const [key, val] of Object.entries(categoryCardImages)) {
        if (typeof val === 'string' && val.trim()) {
          cleaned[key] = val.trim();
        }
      }
      patch.category_card_images = cleaned;
    }

    return updateAppSettingsRow(patch);
  },

  async saveRulesAndMaintenanceSettings(
    rules: AppSettings['rules'],
    maintenance: AppSettings['maintenance']
  ): Promise<ServiceResult<AppSettings>> {
    return updateAppSettingsRow({
      default_match_rules: rules.defaultMatchRules.join('\n'),
      app_rules_bn: rules.appRules.join('\n'),
      wallet_privacy_policy_bn: rules.privacyPolicy.join('\n'),
      maintenance_mode: Boolean(maintenance.enabled),
      maintenance_message:
        maintenance.message.trim() ||
        'অ্যাপ আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।',
    });
  },
};
