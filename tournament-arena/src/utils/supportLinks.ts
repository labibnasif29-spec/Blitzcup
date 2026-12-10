import type { AppSettings } from '../types';

/**
 * Normalizes a Bangladesh WhatsApp number (stripping spaces, dashes, and leading +)
 * into a clean direct inbox URL `https://wa.me/8801XXXXXXXXX` without ever duplicating `88`.
 */
export function formatWhatsAppUrl(rawNumber?: string): string {
  const digits = (rawNumber ?? '').replace(/\D/g, '');
  if (!digits) return '';

  let normalized = digits;
  if (normalized.startsWith('00880')) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith('880')) {
    // Already starts with 880 — keep as-is without duplicating 88
  } else if (normalized.startsWith('01') && normalized.length === 11) {
    normalized = `88${normalized}`;
  } else if (normalized.startsWith('1') && normalized.length === 10) {
    normalized = `880${normalized}`;
  }

  if (normalized.length < 10) return '';
  return `https://wa.me/${normalized}`;
}

/**
 * Safely validates and normalizes external URLs (rejects javascript: or other unsafe protocols).
 */
export function sanitizeExternalUrl(rawUrl?: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.includes('.') && !trimmed.includes(' ')
      ? `https://${trimmed}`
      : '';

  if (!withProtocol) return '';

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Normalizes a Telegram username (`@username` or `username`) or `https://t.me/...` link
 * into a clean direct inbox URL `https://t.me/username`.
 */
export function formatTelegramInboxUrl(rawInput?: string): string {
  const trimmed = (rawInput ?? '').trim();
  if (!trimmed) return '';

  // Full URL or t.me/... link
  if (/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i.test(trimmed)) {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const cleanPath = parsed.pathname.replace(/\/+$/, '');
        if (!cleanPath || cleanPath === '/') return '';
        return `https://t.me${cleanPath}${parsed.search}`;
      }
      return '';
    } catch {
      return '';
    }
  }

  // @username or plain username
  const handle = trimmed.replace(/^@+/, '').trim();
  if (!handle || /\s/.test(handle)) return '';
  if (!/^[a-zA-Z0-9_]{3,64}$/.test(handle)) return '';
  return `https://t.me/${handle}`;
}

/**
 * Resolves the active WhatsApp Live Support direct inbox URL when WhatsApp Support is ON.
 */
export function resolveWhatsAppSupportUrl(
  support: AppSettings['support']
): string {
  if (!support.whatsappEnabled) return '';
  return formatWhatsAppUrl(support.whatsappNumber);
}

/**
 * Resolves the active Telegram Live Support direct inbox URL when Telegram Support is ON.
 */
export function resolveTelegramSupportUrl(
  support: AppSettings['support']
): string {
  if (!support.telegramSupportEnabled) return '';
  return formatTelegramInboxUrl(support.telegramSupportUsername);
}

/**
 * Returns true if at least one Live Support channel (WhatsApp or Telegram inbox) is ON and configured.
 */
export function hasActiveLiveSupport(support: AppSettings['support']): boolean {
  return Boolean(
    resolveWhatsAppSupportUrl(support) || resolveTelegramSupportUrl(support)
  );
}

/**
 * Returns true if WhatsApp Live Support is enabled and has a valid destination.
 */
export function isWhatsAppSupportVisible(
  support: AppSettings['support']
): boolean {
  return Boolean(resolveWhatsAppSupportUrl(support));
}

/**
 * Returns true if Official Telegram Channel is enabled AND has a valid URL.
 */
export function isTelegramChannelVisible(
  support: AppSettings['support']
): boolean {
  return Boolean(
    support.telegramEnabled && sanitizeExternalUrl(support.telegramUrl)
  );
}
