import { useEffect, useState } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { AppLogo } from './AppLogo';

/**
 * Full-screen dark esports Splash Screen played once on initial app launch (~2.2s total),
 * then fades out smoothly with opacity-0 without re-triggering on route navigation.
 */
export function SplashScreen() {
  const [fadingOut, setFadingOut] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1800);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 2200);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-label="BlitzCup Loading"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-10 bg-gradient-to-b from-[#0B1120] via-[#0F172A] to-[#131C31] text-white overflow-hidden select-none transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Blurred Ambient Mint-Emerald Glow Blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 w-64 h-64 rounded-full bg-sky-400/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-80 h-60 rounded-full bg-emerald-500/12 blur-3xl"
      />

      {/* Top Spacer for optical centering */}
      <div className="h-6 shrink-0" aria-hidden="true" />

      {/* Center Animated Logo + Wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center animate-splash-pop">
        {/* Circular Dark Glass Container + Rotating Glowing Dual-Tone Ring */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Outer Soft Ambient Halo */}
          <div
            aria-hidden="true"
            className="absolute inset-1 rounded-full bg-gradient-to-tr from-emerald-500/30 via-teal-400/15 to-sky-400/30 blur-xl"
          />

          {/* Smooth Rotating Dual-Tone SVG Arc */}
          <svg
            viewBox="0 0 128 128"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full animate-splash-ring drop-shadow-[0_0_10px_rgba(16,185,129,0.55)]"
          >
            <defs>
              <linearGradient
                id="splash-ring-grad"
                x1="12"
                y1="12"
                x2="116"
                y2="116"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="64"
              cy="64"
              r="58"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="2.5"
            />
            <circle
              cx="64"
              cy="64"
              r="58"
              stroke="url(#splash-ring-grad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="245 120"
            />
          </svg>

          {/* Inner Dark Glass Disc */}
          <div className="relative w-24 h-24 rounded-full bg-[#111A2E]/90 backdrop-blur-md border border-white/10 shadow-inner flex items-center justify-center">
            <AppLogo size="xl" className="shadow-lg shadow-black/40" />
          </div>
        </div>

        {/* App Name & Version */}
        <div className="mt-6 space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight leading-none">
            <span className="text-white">BLITZ</span>
            <span className="text-[#10B981]">CUP</span>
          </h1>
          <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
            {APP_CONFIG.version}
          </p>
        </div>
      </div>

      {/* Bottom Loading Bar + Pulsing Dots + Developer Credit */}
      <div className="relative z-10 w-full max-w-[260px] flex flex-col items-center gap-6">
        <div className="w-full flex flex-col items-center gap-2.5">
          <span className="text-[11px] font-semibold tracking-wider text-slate-300/90 uppercase">
            Loading...
          </span>

          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden p-[1px]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-teal-300 to-[#38BDF8] animate-splash-progress shadow-[0_0_10px_rgba(16,185,129,0.7)]" />
          </div>

          <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-splash-dot-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-teal-300 animate-splash-dot-2" />
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-splash-dot-3" />
          </div>
        </div>

        <p className="text-xs tracking-wide text-slate-400">
          Developed by{' '}
          <span className="font-semibold text-emerald-300/95">Labib Nasif</span>
        </p>
      </div>
    </div>
  );
}
