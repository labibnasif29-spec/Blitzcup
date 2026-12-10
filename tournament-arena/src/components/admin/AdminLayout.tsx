import React, { useMemo } from 'react';
import {
  LayoutDashboard,
  Settings,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { AppLogo, BrandWordmark } from '../AppLogo';

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({
  title,
  subtitle,
  headerRight,
  children,
}: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    user,
    allTransactions,
    allRegistrations,
    allLobbies,
    tournaments,
  } = useApp();
  const hasAdminSwitcher = Boolean(user && user.role === 'admin' && !user.is_banned);

  const pendingMoneyCount = useMemo(
    () =>
      allTransactions.filter(
        (tx) =>
          tx.status === 'pending' &&
          (tx.type === 'deposit' || tx.type === 'withdraw')
      ).length,
    [allTransactions]
  );

  const pendingReviewCount = useMemo(() => {
    const reviewMatchIds = new Set<string>();
    tournaments.forEach((t) => {
      if (t.payout_locked) return;
      const hasPendingResult = allRegistrations.some(
        (r) =>
          r.tournament_id === t.id &&
          r.result_submission?.review_status === 'pending'
      );
      const hasOpenDispute = Boolean(
        allLobbies[t.id]?.dispute &&
          allLobbies[t.id].dispute?.status !== 'resolved'
      );
      if (hasPendingResult || hasOpenDispute) {
        reviewMatchIds.add(t.id);
      }
    });
    return reviewMatchIds.size;
  }, [tournaments, allRegistrations, allLobbies]);

  const navTabs = [
    {
      path: '/admin',
      label: 'Dashboard',
      icon: LayoutDashboard,
      isActive: location.pathname === '/admin' || location.pathname === '/admin/',
      badge: 0,
    },
    {
      path: '/admin/matches',
      label: 'Matches',
      icon: Trophy,
      isActive: location.pathname.startsWith('/admin/matches'),
      badge: pendingReviewCount,
    },
    {
      path: '/admin/money',
      label: 'Money',
      icon: Wallet,
      isActive: location.pathname.startsWith('/admin/money'),
      badge: pendingMoneyCount,
    },
    {
      path: '/admin/users',
      label: 'Users',
      icon: Users,
      isActive: location.pathname.startsWith('/admin/users'),
      badge: 0,
    },
    {
      path: '/admin/settings',
      label: 'Settings',
      icon: Settings,
      isActive: location.pathname.startsWith('/admin/settings'),
      badge: 0,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Clean Light Admin Top Bar */}
      <header
        className={`sticky ${
          hasAdminSwitcher ? 'top-[44px]' : 'top-0'
        } z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AppLogo size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-extrabold text-slate-900 truncate leading-tight">
                  {title}
                </h1>
                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/80 inline-flex items-center shrink-0">
                  <BrandWordmark size="sm" className="text-[10px]" />
                </span>
              </div>
              {subtitle && (
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4">{children}</main>

      {/* 5 Simple Bottom Navigation Tabs */}
      <nav
        aria-label="Admin navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1.5">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => navigate(tab.path)}
                className="relative flex flex-col items-center justify-center gap-1 h-12 rounded-xl transition-colors cursor-pointer"
              >
                <div
                  className={`relative w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                    tab.isActive
                      ? 'bg-indigo-50 text-indigo-600'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] ${
                      tab.isActive ? 'stroke-[2.4]' : 'stroke-[2]'
                    }`}
                  />
                  {tab.badge > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-extrabold flex items-center justify-center border-2 border-white tabular-nums">
                      {tab.badge > 9 ? '9+' : tab.badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] leading-none tracking-tight ${
                    tab.isActive
                      ? 'font-extrabold text-indigo-700'
                      : 'font-semibold text-slate-500'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
