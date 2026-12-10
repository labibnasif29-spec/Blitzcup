import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { HomeBannerItem } from '../types';
import { sanitizeExternalUrl } from '../utils/supportLinks';
import { AppLogo } from './AppLogo';

const AUTO_SLIDE_MS = 4000;
const SWIPE_THRESHOLD_PX = 40;

export function HomeBannerSlider() {
  const navigate = useNavigate();
  const { settings } = useApp();

  const activeBanners = useMemo(
    () =>
      (settings.homeBanners ?? []).filter(
        (b) => b.isActive && b.imageUrl.trim().length > 0
      ),
    [settings.homeBanners]
  );

  const count = activeBanners.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);
  const didSwipeRef = useRef<boolean>(false);

  // Keep index valid whenever admin toggles/deletes banners
  useEffect(() => {
    if (count === 0) {
      setActiveIndex(0);
    } else if (activeIndex >= count) {
      setActiveIndex(0);
    }
  }, [count, activeIndex]);

  // Auto-slide every 4 seconds when 2 or more active banners exist
  useEffect(() => {
    if (count < 2 || isDragging) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [count, isDragging, activeIndex]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (count < 2) return;
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || count < 2) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
    if (Math.abs(touchDeltaX.current) > 10) {
      didSwipeRef.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || count < 2) {
      setIsDragging(false);
      return;
    }
    const delta = touchDeltaX.current;
    if (delta <= -SWIPE_THRESHOLD_PX) {
      setActiveIndex((prev) => (prev + 1) % count);
    } else if (delta >= SWIPE_THRESHOLD_PX) {
      setActiveIndex((prev) => (prev - 1 + count) % count);
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
    setIsDragging(false);
  };

  const openExternalSafely = (url: string) => {
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) return;
    const link = document.createElement('a');
    link.href = safeUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBannerTap = (banner: HomeBannerItem) => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (banner.targetType === 'category' && banner.targetValue) {
      navigate(`/category/${banner.targetValue}`);
      return;
    }
    if (banner.targetType === 'url' && banner.targetValue) {
      openExternalSafely(banner.targetValue);
    }
  };

  // 0 active banners -> Clean Default Welcome Banner Graphic
  if (count === 0) {
    return (
      <section
        aria-label="Welcome Banner"
        className="relative aspect-[2/1] w-full rounded-2xl overflow-hidden shadow-sm bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 flex items-center justify-between px-5 text-white"
      >
        <svg
          viewBox="0 0 360 180"
          fill="none"
          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="305" cy="90" r="70" stroke="white" strokeWidth="2" />
          <circle cx="305" cy="90" r="34" stroke="white" strokeWidth="1.5" />
          <path
            d="M0 148 C 90 112, 180 165, 360 112"
            stroke="white"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 max-w-[70%] space-y-1.5">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">
            BlitzCup Official
          </span>
          <h2 className="text-lg font-extrabold leading-tight tracking-tight">
            BlitzCup eFootball 1v1
          </h2>
          <p className="font-bangla text-xs text-slate-200 leading-snug">
            ম্যাচ জয়েন করুন, খেলুন এবং প্রাইজ জিতে নিন।
          </p>
        </div>

        <div className="relative z-10 shrink-0">
          <AppLogo size="lg" className="ring-2 ring-white/20" />
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Featured Banners" className="relative w-full">
      <div
        className="relative aspect-[2/1] w-full rounded-2xl overflow-hidden shadow-sm bg-slate-100 select-none touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex h-full w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {activeBanners.map((banner, idx) => {
            const isInteractive =
              (banner.targetType === 'category' && Boolean(banner.targetValue)) ||
              (banner.targetType === 'url' &&
                Boolean(sanitizeExternalUrl(banner.targetValue)));
            const optionalBtnLabel = banner.buttonLabel?.trim() ?? '';

            return (
              <div
                key={banner.id}
                role={isInteractive ? 'button' : undefined}
                tabIndex={isInteractive ? 0 : undefined}
                onClick={
                  isInteractive ? () => handleBannerTap(banner) : undefined
                }
                onKeyDown={
                  isInteractive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleBannerTap(banner);
                        }
                      }
                    : undefined
                }
                aria-label={
                  isInteractive
                    ? optionalBtnLabel || `Open featured banner ${idx + 1}`
                    : `Featured banner ${idx + 1}`
                }
                className={`relative w-full h-full shrink-0 ${
                  isInteractive ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {/* Full-bleed banner artwork — zero forced text or dark overlay */}
                <img
                  src={banner.imageUrl}
                  alt={`Featured banner ${idx + 1}`}
                  draggable={false}
                  className="w-full h-full object-cover block"
                />

                {/* Strictly Optional Pill Button at bottom-right ONLY if buttonLabel is non-empty */}
                {optionalBtnLabel.length > 0 && (
                  <span className="absolute bottom-3 right-3 h-8 px-3.5 rounded-full bg-white/95 text-slate-900 font-bangla text-[11px] font-extrabold inline-flex items-center justify-center shadow-md pointer-events-none">
                    {optionalBtnLabel}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Minimal Pagination Dots ONLY when 2 or more active banners exist */}
        {count >= 2 && (
          <div
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-xs"
            role="tablist"
            aria-label="Banner slides"
          >
            {activeBanners.map((banner, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Slide ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    isCurrent
                      ? 'w-5 bg-white shadow-xs'
                      : 'w-1.5 bg-white/55 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
