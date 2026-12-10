import { Shield, Smartphone } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

/**
 * Slim Admin / User App switcher bar — renders strictly when the authenticated
 * profile has role === 'admin' and is not banned.
 */
export function DemoModeSwitcherBar() {
  const { user, isDemoMode } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  if (!user || user.role !== 'admin' || user.is_banned) {
    return null;
  }

  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="sticky top-0 z-50 w-full bg-slate-900 text-white border-b border-white/10 px-3 py-1.5">
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300 hidden sm:inline">
          {isDemoMode ? 'Demo Mode' : 'Admin Mode'}
        </span>
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-white/10 w-full sm:w-auto sm:min-w-[280px]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`h-8 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              !isAdminRoute
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>User App</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className={`h-8 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              isAdminRoute
                ? 'bg-indigo-500 text-white shadow-xs'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>{isDemoMode ? 'Admin Panel (Demo)' : 'Admin Panel'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
