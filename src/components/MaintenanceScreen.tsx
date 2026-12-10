import { Headphones, ShieldAlert, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppLogo, BrandWordmark } from './AppLogo';
import { useApp } from '../context/AppContext';

export function MaintenanceScreen() {
  const navigate = useNavigate();
  const { settings, user, setSupportOpen } = useApp();

  return (
    <div className="min-h-[calc(100vh-44px)] bg-[#F8FAFC] flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[380px] bg-white rounded-3xl border border-slate-200/80 shadow-lg shadow-slate-900/5 p-6 text-center space-y-5">
        {/* Brand */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-100">
          <AppLogo size="xs" />
          <BrandWordmark size="sm" />
        </div>

        {/* Wrench Badge */}
        <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shadow-inner">
          <Wrench className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold">
            <ShieldAlert className="w-3.5 h-3.5" />
            Maintenance Mode Active
          </span>
          <h1 className="font-bangla text-xl font-extrabold text-slate-900 leading-snug">
            অ্যাপ মেইনটেন্যান্স চলছে
          </h1>
          <p className="font-bangla text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {settings.maintenance.message}
          </p>
        </div>

        <div className="pt-1 space-y-2.5">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Headphones className="w-4 h-4" />
            <span>Help &amp; Live Support</span>
          </button>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className="w-full h-11 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-extrabold text-xs transition-colors cursor-pointer"
            >
              Open Admin Panel Settings
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
