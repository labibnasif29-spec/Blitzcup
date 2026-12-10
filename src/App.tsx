import React, { useState } from 'react';
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { Headphones, LogOut, ShieldAlert } from 'lucide-react';
import { AppLogo, BrandWordmark } from './components/AppLogo';
import { DemoModeSwitcherBar } from './components/admin/DemoModeSwitcherBar';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { PasswordRecoveryModal } from './components/PasswordRecoveryModal';
import { SplashScreen } from './components/SplashScreen';
import { SupportModal } from './components/SupportModal';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminMatchesPage } from './pages/admin/AdminMatchesPage';
import { AdminMoneyPage } from './pages/admin/AdminMoneyPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AuthPage } from './pages/AuthPage';
import { CategoryTournamentsPage } from './pages/CategoryTournamentsPage';
import { HomePage } from './pages/HomePage';
import { MyMatchesPage } from './pages/MyMatchesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReferEarnPage } from './pages/ReferEarnPage';
import { WalletPage } from './pages/WalletPage';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-6 text-center">
      <AppLogo size="lg" />
      <div className="mt-4 w-7 h-7 rounded-full border-2 border-slate-200 border-t-emerald-500 animate-spin" />
      <p className="mt-3 text-xs font-semibold text-slate-500">
        Checking session...
      </p>
    </div>
  );
}

function BannedAccountScreen() {
  const { user, logout, setSupportOpen } = useApp();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-5 py-8">
      <div className="w-full bg-white rounded-3xl border border-rose-100 shadow-sm p-6 text-center space-y-5">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mb-3">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <BrandWordmark size="md" />
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            Account Suspended
          </h1>
          <p className="font-bangla text-xs font-semibold text-rose-600 mt-0.5">
            আপনার অ্যাকাউন্টটি সাসপেন্ড করা হয়েছে
          </p>
        </div>

        <div className="rounded-2xl bg-rose-50/80 border border-rose-200/80 p-4 text-left space-y-1.5">
          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-rose-700">
            Reason
          </p>
          <p className="text-xs font-semibold text-slate-800 leading-relaxed whitespace-pre-line">
            {user?.ban_reason?.trim()
              ? user.ban_reason
              : 'Your account has been suspended by an administrator for violating BlitzCup rules.'}
          </p>
        </div>

        {user?.uid_code && (
          <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
            Account UID: #{user.uid_code}
          </p>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Headphones className="w-4 h-4" />
            <span>Contact Support</span>
          </button>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm shadow-rose-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <LogOut className="w-4 h-4" />
            <span>{loggingOut ? 'Logging out...' : 'Log Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return <AuthLoadingScreen />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return <AuthLoadingScreen />;
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (user.is_banned || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return <AuthLoadingScreen />;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AppShell() {
  const location = useLocation();
  const { user, authLoading, settings } = useApp();
  const isWalletRoute = location.pathname.startsWith('/wallet');
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isBanned = Boolean(!authLoading && user && user.is_banned);
  const showMaintenance = !isAdminRoute && !isBanned && settings.maintenance.enabled;
  const useBlackCanvas = isWalletRoute && !showMaintenance && !isBanned;

  return (
    <div
      className={`min-h-screen w-full transition-colors ${
        useBlackCanvas ? 'bg-black' : 'bg-slate-200/75'
      }`}
    >
      <div
        className={`${
          isAdminRoute && !isBanned ? 'max-w-2xl' : 'max-w-md'
        } mx-auto min-h-screen overflow-x-hidden relative shadow-xl ${
          useBlackCanvas
            ? 'bg-black shadow-black'
            : 'bg-[#F8FAFC] shadow-slate-900/10'
        }`}
      >
        <DemoModeSwitcherBar />

        {isBanned ? (
          <BannedAccountScreen />
        ) : showMaintenance ? (
          <MaintenanceScreen />
        ) : (
        <Routes>
          <Route
            path="/auth"
            element={
              <PublicOnly>
                <AuthPage />
              </PublicOnly>
            }
          />
          <Route
            path="/"
            element={
              <RequireAuth>
                <HomePage />
              </RequireAuth>
            }
          />
          <Route
            path="/category/:categoryId"
            element={
              <RequireAuth>
                <CategoryTournamentsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/my-matches"
            element={
              <RequireAuth>
                <MyMatchesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/refer"
            element={
              <RequireAuth>
                <ReferEarnPage />
              </RequireAuth>
            }
          />
          <Route
            path="/wallet"
            element={
              <RequireAuth>
                <WalletPage />
              </RequireAuth>
            }
          />

          {/* Role-Protected Admin Panel Routes (Part 2A) */}
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/matches"
            element={
              <RequireAdmin>
                <AdminMatchesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/money"
            element={
              <RequireAdmin>
                <AdminMoneyPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RequireAdmin>
                <AdminUsersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RequireAdmin>
                <AdminSettingsPage />
              </RequireAdmin>
            }
          />

          <Route path="/leaderboard" element={<Navigate to="/profile" replace />} />
          <Route path="/top-players" element={<Navigate to="/profile" replace />} />
          <Route
            path="*"
            element={
              authLoading ? <AuthLoadingScreen /> : <Navigate to="/" replace />
            }
          />
        </Routes>
        )}

        <PasswordRecoveryModal />
        <ToastContainer />
        <SupportModal />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SplashScreen />
      <HashRouter>
        <AppShell />
      </HashRouter>
    </AppProvider>
  );
}
