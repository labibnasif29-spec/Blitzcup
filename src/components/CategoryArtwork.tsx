import { useEffect, useState } from 'react';
import { Award, Crown, Flame, Gamepad2 } from 'lucide-react';
import type { CategoryMeta } from '../config/appConfig';

interface CategoryArtworkProps {
  artworkType: CategoryMeta['artworkType'];
  gradient: string;
  imageUrl?: string;
  altText?: string;
}

export function CategoryArtwork({
  artworkType,
  gradient,
  imageUrl,
  altText,
}: CategoryArtworkProps) {
  const cleanImg = (imageUrl ?? '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cleanImg]);

  if (cleanImg && !imgFailed) {
    return (
      <div className="relative h-28 w-full overflow-hidden bg-slate-100">
        <img
          src={cleanImg}
          alt={altText ?? 'Category artwork'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      </div>
    );
  }

  const Icon =
    artworkType === 'regular'
      ? Gamepad2
      : artworkType === 'premium'
        ? Crown
        : artworkType === 'free'
          ? Flame
          : Award;

  const tagLabel =
    artworkType === 'regular'
      ? '1v1 ARENA'
      : artworkType === 'premium'
        ? 'GOLD CUP'
        : artworkType === 'free'
          ? 'FREE ENTRY'
          : 'GRAND CUP';

  return (
    <div
      className={`relative h-28 w-full bg-gradient-to-br ${gradient} overflow-hidden flex items-center justify-center`}
    >
      {/* Original crisp geometric pitch lines SVG */}
      <svg
        viewBox="0 0 200 120"
        fill="none"
        className="absolute inset-0 w-full h-full opacity-20"
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="180"
          height="100"
          rx="8"
          stroke="white"
          strokeWidth="1.5"
        />
        <line x1="100" y1="10" x2="100" y2="110" stroke="white" strokeWidth="1.5" />
        <circle cx="100" cy="60" r="22" stroke="white" strokeWidth="1.5" />
        <circle cx="100" cy="60" r="3" fill="white" />
        <rect x="10" y="34" width="24" height="52" stroke="white" strokeWidth="1.5" />
        <rect x="166" y="34" width="24" height="52" stroke="white" strokeWidth="1.5" />
      </svg>

      {/* Soft diagonal sheen */}
      <div
        className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15 blur-xl"
        aria-hidden="true"
      />
      <div
        className="absolute -left-6 -bottom-10 w-24 h-24 rounded-full bg-black/15 blur-xl"
        aria-hidden="true"
      />

      {/* Center crisp icon emblem */}
      <div className="relative z-10 flex flex-col items-center gap-1.5">
        <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-sm">
          <Icon className="w-6 h-6 stroke-[2.2]" />
        </div>
        <span className="text-[10px] font-bold tracking-widest text-white/90 uppercase">
          {tagLabel}
        </span>
      </div>
    </div>
  );
}
