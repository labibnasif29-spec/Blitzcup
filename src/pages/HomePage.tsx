import { useEffect } from 'react';
import { Bell, Headphones, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdminNoticeModal } from '../components/AdminNoticeModal';
import { BottomNav } from '../components/BottomNav';
import { AppLogo, BrandWordmark } from '../components/AppLogo';
import { CategoryArtwork } from '../components/CategoryArtwork';
import { HomeBannerSlider } from '../components/HomeBannerSlider';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/format';
import { hasActiveLiveSupport } from '../utils/supportLinks';

export function HomePage() {
  const navigate = useNavigate();
  const {
    tournaments,
    totalBalance,
    unreadCount,
    shouldShowNotice,
    dismissNotice,
    setSupportOpen,
    settings,
    refreshMatches,
  } = useApp();

  useEffect(() => {
    void refreshMatches();
  }, [refreshMatches]);

  const showLiveSupport = hasActiveLiveSupport(settings.support);

  const getActiveMatchCount = (categoryId: string) =>
    tournaments.filter(
      (t) =>
        t.category === categoryId &&
        (t.status === 'upcoming' || t.status === 'live')
    ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <AppLogo size="md" />
          <BrandWordmark size="md" className="truncate" />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Clickable Wallet Pill */}
          <button
            type="button"
            onClick={() => navigate('/wallet')}
            aria-label="Open Wallet"
            className="h-9 px-3 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 flex items-center gap-1.5 text-emerald-800 font-bold text-xs tabular-nums transition-colors cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{formatCurrency(totalBalance)}</span>
          </button>

          {/* Notification Bell with Red Circular Unread Badge */}
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label="Open Notifications"
            className="relative w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-5">
        {/* Top Full-Bleed Image Banner Auto-Slider */}
        <HomeBannerSlider />

        {/* Section Title: | eFootball */}
        <section aria-label="eFootball Categories">
          <div className="flex items-center gap-2.5 mb-3.5">
            <span
              className="w-1 h-5 rounded-full bg-blue-600 shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              eFootball
            </h2>
          </div>

          {/* 2x2 Category Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            {APP_CONFIG.categories.map((cat) => {
              const count = getActiveMatchCount(cat.id);
              const hasMatches = count > 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/category/${cat.id}`)}
                  className="group bg-white rounded-2xl overflow-hidden shadow-xs hover:shadow-md border border-slate-100 active:scale-[0.98] transition-all text-left flex flex-col cursor-pointer"
                >
                  <CategoryArtwork
                    artworkType={cat.artworkType}
                    gradient={cat.gradient}
                    imageUrl={
                      settings.categoryCardImages?.[cat.title] ||
                      settings.categoryCardImages?.[cat.id]
                    }
                    altText={cat.title}
                  />
                  <div className="p-3 flex flex-col flex-1 justify-between gap-2.5">
                    <h3 className="text-[12px] font-extrabold text-slate-900 tracking-tight leading-snug uppercase">
                      {cat.title}
                    </h3>
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold tabular-nums ${
                          hasMatches
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <span aria-hidden="true">•</span>
                        <span>
                          {count} {count === 1 ? 'match' : 'matches'} found
                        </span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Floating Green Support Pill Button (visible when WhatsApp or Telegram Live Support is active) */}
      {showLiveSupport && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-md pointer-events-none z-30 px-4 flex justify-end">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="pointer-events-auto h-11 px-4 rounded-full bg-emerald-500 hover:bg-emerald-600 active:scale-[0.97] text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
          >
            <Headphones className="w-4 h-4 stroke-[2.4]" />
            <span>Support</span>
          </button>
        </div>
      )}

      <BottomNav />

      {/* Admin Notice Popup on Home Load */}
      <AdminNoticeModal open={shouldShowNotice} onDismiss={dismissNotice} />
    </div>
  );
}
