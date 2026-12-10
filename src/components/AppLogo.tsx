import { useState } from 'react';

interface AppLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppLogoProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-lg',
  sm: 'w-8 h-8 rounded-xl',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
  xl: 'w-16 h-16 rounded-2xl',
};

/**
 * Reusable BlitzCup app icon.
 * Automatically renders `/blitzcup-logo.png` when placed in `public/blitzcup-logo.png`,
 * and cleanly falls back to a crisp inline SVG matching the BlitzCup trophy-ribbon & emerald ball emblem.
 */
export function AppLogo({ size = 'md', className = '' }: AppLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];

  if (!imgFailed) {
    return (
      <div
        className={`${sizeCls} overflow-hidden shrink-0 shadow-sm shadow-slate-900/20 bg-[#262F3B] ${className}`}
      >
        <img
          src="/blitzcup-logo.png"
          alt="BlitzCup"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeCls} overflow-hidden shrink-0 shadow-sm shadow-slate-900/25 ${className}`}
      aria-label="BlitzCup Logo"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="bc-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#323E4E" />
            <stop offset="55%" stopColor="#262F3B" />
            <stop offset="100%" stopColor="#1B222C" />
          </linearGradient>
          <linearGradient id="bc-border" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#475569" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#7CE0C3" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="bc-mint-ribbon" x1="12" y1="12" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="45%" stopColor="#7CE0C3" />
            <stop offset="100%" stopColor="#1D6F5B" />
          </linearGradient>
          <linearGradient id="bc-deep-mint" x1="16" y1="24" x2="48" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#155E4B" />
          </linearGradient>
          <radialGradient id="bc-ball-shade" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#E6F9F2" />
            <stop offset="100%" stopColor="#99E6CF" />
          </radialGradient>
        </defs>

        {/* Charcoal Rounded Tile with Subtle Metallic Border */}
        <rect x="1" y="1" width="62" height="62" rx="14" fill="url(#bc-bg)" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="13.5"
          stroke="url(#bc-border)"
          strokeWidth="1.5"
        />

        {/* Subtle Inner Glow Behind Trophy */}
        <circle cx="32" cy="27" r="18" fill="#10B981" fillOpacity="0.12" />

        {/* Left & Right Sweeping Ribbon Handles */}
        <path
          d="M17 17C10.5 17 9.5 25.5 14.2 31.2C17.2 34.8 21.8 36.4 25.5 38.2"
          stroke="url(#bc-mint-ribbon)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M47 17C53.5 17 54.5 25.5 49.8 31.2C46.8 34.8 42.2 36.4 38.5 38.2"
          stroke="url(#bc-mint-ribbon)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* Flowing Mint-Emerald & White Cup Ribbon Arms */}
        <path
          d="M15.5 15.5C15.5 30.5 22.8 39.2 32 42.2C41.2 39.2 48.5 30.5 48.5 15.5"
          stroke="url(#bc-deep-mint)"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.2 15.5C17.6 29.2 24 37.2 32 40C40 37.2 46.4 29.2 46.8 15.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />

        {/* Dynamic Ribbon Swirl Into Stem & Pedestal Base */}
        <path
          d="M27.8 41.2L32 45.2L36.2 41.2L34.5 49.2H29.5L27.8 41.2Z"
          fill="url(#bc-mint-ribbon)"
        />
        <path
          d="M21.5 52.5C21.5 50.6 23 49.2 24.9 49.2H39.1C41 49.2 42.5 50.6 42.5 52.5V53.4C42.5 54.2 41.8 54.8 41 54.8H23C22.2 54.8 21.5 54.2 21.5 53.4V52.5Z"
          fill="url(#bc-mint-ribbon)"
        />
        <rect x="24" y="51.2" width="16" height="1.5" rx="0.75" fill="#FFFFFF" fillOpacity="0.7" />

        {/* Detailed Emerald-and-White Soccer Ball Centered Inside the Cup */}
        <g>
          <circle
            cx="32"
            cy="24.5"
            r="10.8"
            fill="url(#bc-ball-shade)"
            stroke="#1D6F5B"
            strokeWidth="1.4"
          />
          {/* Center Emerald Pentagon */}
          <polygon
            points="32,20.2 35.8,23 34.4,27.5 29.6,27.5 28.2,23"
            fill="#1D6F5B"
          />
          {/* Perimeter Emerald Patches */}
          <polygon points="32,14 34.5,16.4 29.5,16.4" fill="#1D6F5B" />
          <polygon points="41.8,21.5 39.2,23.5 39.6,19.4" fill="#1D6F5B" />
          <polygon points="22.2,21.5 24.8,23.5 24.4,19.4" fill="#1D6F5B" />
          <polygon points="38.2,32.8 36,30.2 39.8,29.5" fill="#1D6F5B" />
          <polygon points="25.8,32.8 28,30.2 24.2,29.5" fill="#1D6F5B" />
          {/* Crisp Seam Connectors */}
          <path
            d="M32 20.2V16.4M35.8 23L39.2 22.2M28.2 23L24.8 22.2M34.4 27.5L36.8 30.8M29.6 27.5L27.2 30.8"
            stroke="#1D6F5B"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Specular Ball Gloss */}
          <ellipse
            cx="28.5"
            cy="19.2"
            rx="2.3"
            ry="1.1"
            transform="rotate(-24 28.5 19.2)"
            fill="#FFFFFF"
            fillOpacity="0.7"
          />
        </g>
      </svg>
    </div>
  );
}

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Two-tone BlitzCup bold wordmark: BLITZ in dark slate (#1E293B) + CUP in mint-emerald (#10B981).
 */
export function BrandWordmark({
  size = 'md',
  className = '',
}: BrandWordmarkProps) {
  const textSize =
    size === 'sm'
      ? 'text-xs'
      : size === 'lg'
        ? 'text-xl'
        : 'text-[16px]';

  return (
    <span
      className={`${textSize} font-extrabold tracking-tight leading-none select-none ${className}`}
    >
      <span className="text-[#1E293B]">BLITZ</span>
      <span className="text-[#10B981]">CUP</span>
    </span>
  );
}
