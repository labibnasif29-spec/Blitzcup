import { useEffect, useState } from 'react';
import { getInitials } from '../utils/format';

export interface PresetAvatarMeta {
  id: string;
  label: string;
}

export const PRESET_AVATARS: readonly PresetAvatarMeta[] = [
  { id: 'striker', label: 'Cyber Striker' },
  { id: 'lion', label: 'Royal Lion' },
  { id: 'ninja', label: 'Shadow Ninja' },
  { id: 'captain', label: 'Gold Captain' },
  { id: 'wolf', label: 'Blitz Wolf' },
  { id: 'phoenix', label: 'Fire Phoenix' },
  { id: 'gamer', label: 'Pro Gamer' },
  { id: 'knight', label: 'Cyber Knight' },
] as const;

export const PRESET_PREFIX = 'preset:';

export function getPresetIdFromAvatarUrl(avatarUrl?: string): string | null {
  if (!avatarUrl || !avatarUrl.startsWith(PRESET_PREFIX)) return null;
  const id = avatarUrl.slice(PRESET_PREFIX.length).trim();
  return PRESET_AVATARS.some((p) => p.id === id) ? id : null;
}

export function PresetAvatarSvg({
  presetId,
  className = 'w-full h-full block',
}: {
  presetId: string;
  className?: string;
}) {
  switch (presetId) {
    case 'striker':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-st-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-st-bg)" />
          <path d="M12 64C14 51 22 46 32 46C42 46 50 51 52 64H12Z" fill="#1E293B" />
          <path d="M25 47L32 54L39 47" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 30C18 19 24 14 32 14C40 14 46 19 46 30V37C46 43 40 47 32 47C24 47 18 43 18 37V30Z" fill="#334155" />
          <path d="M18 27C23 25 41 25 46 27L44 35C39 36.8 25 36.8 20 35L18 27Z" fill="#10B981" />
          <path d="M22 30H33" stroke="#D1FAE5" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'lion':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-li-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id="pa-li-gold" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-li-bg)" />
          <path d="M32 9L38 15L46 14L47 22L53 28L49 36L51 44L43 47L38 54L32 51L26 54L21 47L13 44L15 36L11 28L17 22L18 14L26 15L32 9Z" fill="url(#pa-li-gold)" />
          <path d="M21 25L26 19H38L43 25L40 41L32 46L24 41L21 25Z" fill="#0F172A" />
          <path d="M25 29L30 31L26 33Z" fill="#FDE047" />
          <path d="M39 29L34 31L38 33Z" fill="#FDE047" />
          <polygon points="32,33 35,37 29,37" fill="#F59E0B" />
        </svg>
      );

    case 'ninja':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect width="64" height="64" fill="#020617" />
          <path d="M44 42L56 37L53 45L58 49L45 50Z" fill="#06B6D4" />
          <path d="M12 64C14 51 21 45 32 45C43 45 50 51 52 64H12Z" fill="#0F172A" />
          <path d="M16 32C16 19 23 13 32 13C41 13 48 19 48 32L46 46H18L16 32Z" fill="#1E293B" />
          <rect x="17" y="23.5" width="30" height="4.5" fill="#0E7490" />
          <rect x="21" y="29" width="22" height="9" rx="4.5" fill="#020617" />
          <path d="M24 33L29.5 34.5L25 36Z" fill="#22D3EE" />
          <path d="M40 33L34.5 34.5L39 36Z" fill="#22D3EE" />
        </svg>
      );

    case 'captain':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-ca-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-ca-bg)" />
          <circle cx="32" cy="34" r="24" stroke="#FBBF24" strokeWidth="2.6" />
          <path d="M21 21L24 12L29 17L32 10L35 17L40 12L43 21H21Z" fill="#FDE047" />
          <circle cx="32" cy="30" r="8.5" fill="#F8FAFC" />
          <path d="M16 56C18 45.5 23.5 41 32 41C40.5 41 46 45.5 48 56H16Z" fill="#F8FAFC" />
          <path d="M26 42L32 47L38 42" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'wolf':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-wo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#134E4A" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-wo-bg)" />
          <path d="M15 14L25 22H39L49 14L51 31L46 44L32 54L18 44L13 31L15 14Z" fill="#2DD4BF" />
          <path d="M19 25L26 28L32 23L38 28L45 25L43 40L32 49L21 40L19 25Z" fill="#0F172A" />
          <polygon points="32,20 35,27 32,33 29,27" fill="#99F6E4" />
          <polygon points="22,32 28,34 24,36" fill="#2DD4BF" />
          <polygon points="42,32 36,34 40,36" fill="#2DD4BF" />
          <polygon points="32,37 36,41 28,41" fill="#CCFBF1" />
        </svg>
      );

    case 'phoenix':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-ph-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#450A0A" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
            <linearGradient id="pa-ph-fl" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-ph-bg)" />
          <path d="M8 22C15 21 22 25 26 32L14 44C10 38 7 30 8 22Z" fill="url(#pa-ph-fl)" />
          <path d="M56 22C49 21 42 25 38 32L50 44C54 38 57 30 56 22Z" fill="url(#pa-ph-fl)" />
          <path d="M32 9L37 19L42 15L40 27L46 39L32 55L18 39L24 27L22 15L27 19L32 9Z" fill="url(#pa-ph-fl)" />
          <path d="M25 27L32 22L39 27L36 42L32 47L28 42L25 27Z" fill="#7F1D1D" />
          <polygon points="32,33 35.5,38.5 32,43 28.5,38.5" fill="#FDE047" />
        </svg>
      );

    case 'gamer':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-ga-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#581C87" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-ga-bg)" />
          <path d="M12 64C14 50 22 45 32 45C42 45 50 50 52 64H12Z" fill="#0F172A" />
          <path d="M16 32C16 20 22.5 13 32 13C41.5 13 48 20 48 32" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="31" r="12" fill="#FDE68A" />
          <path d="M20 28C21 20 26 17 32 17C38 17 43 20 44 28C40 24 36 23 32 23C28 23 24 24 20 28Z" fill="#1E293B" />
          <rect x="22.5" y="28" width="8.5" height="5" rx="2" fill="#0F172A" />
          <rect x="33" y="28" width="8.5" height="5" rx="2" fill="#0F172A" />
          <rect x="11" y="26" width="6" height="13" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.8" />
          <rect x="47" y="26" width="6" height="13" rx="3" fill="#0F172A" stroke="#C084FC" strokeWidth="1.8" />
        </svg>
      );

    case 'knight':
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="pa-kn-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#022C22" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>
            <linearGradient id="pa-kn-he" x1="16" y1="12" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" fill="url(#pa-kn-bg)" />
          <path d="M32 7C37 9 40 13 40 18H24C24 13 27 9 32 7Z" fill="#34D399" />
          <path d="M16 26C16 17 23 13 32 13C41 13 48 17 48 26V42L32 54L16 42V26Z" fill="url(#pa-kn-he)" stroke="#D1FAE5" strokeWidth="1.4" />
          <path d="M21 29H43L40 34H34.5V47H29.5V34H24L21 29Z" fill="#022C22" />
          <path d="M24 31.2H40" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

export interface AvatarUserLike {
  full_name?: string;
  efootball_ign?: string;
  avatarUrl?: string;
}

interface UserAvatarProps {
  user?: AvatarUserLike | null;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  fallbackClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-16 h-16 text-xl',
};

function isValidImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith(PRESET_PREFIX)) return false;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function UserAvatar({
  user,
  avatarUrl,
  size = 'md',
  className = '',
  fallbackClassName = 'bg-gradient-to-br from-slate-700 to-slate-900 text-white',
}: UserAvatarProps) {
  const resolvedUrl = (avatarUrl ?? user?.avatarUrl ?? '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  const sizeCls = SIZE_CLASSES[size];
  const label = user?.full_name || user?.efootball_ign || 'Player';
  const presetId = getPresetIdFromAvatarUrl(resolvedUrl);

  if (presetId) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden shrink-0 bg-slate-900 ${className}`}
        aria-label={label}
      >
        <PresetAvatarSvg presetId={presetId} />
      </div>
    );
  }

  if (isValidImageUrl(resolvedUrl) && !imgFailed) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden shrink-0 bg-slate-100 ${className}`}
      >
        <img
          src={resolvedUrl}
          alt={label}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeCls} rounded-full ${fallbackClassName} font-extrabold flex items-center justify-center shrink-0 select-none ${className}`}
      aria-label={label}
    >
      {getInitials(label)}
    </div>
  );
}
