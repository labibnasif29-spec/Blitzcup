import { Megaphone } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AdminNoticeModalProps {
  open: boolean;
  onDismiss: () => void;
}

export function AdminNoticeModal({ open, onDismiss }: AdminNoticeModalProps) {
  const { settings } = useApp();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-notice-title"
    >
      <div className="w-full max-w-[360px] bg-white rounded-3xl shadow-2xl p-6 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 shadow-inner">
          <Megaphone className="w-7 h-7" />
        </div>

        <h2
          id="admin-notice-title"
          className="font-bangla text-xl font-bold text-slate-900 mb-4"
        >
          {settings.notice.title}
        </h2>

        <div className="space-y-3 text-left mb-6">
          {settings.notice.bullets.map((line, index) => (
            <div
              key={index}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-100 font-bangla text-[13.5px] font-medium text-slate-800 leading-relaxed"
            >
              {line}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="w-full h-12 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
        >
          {settings.notice.ctaLabel}
        </button>
      </div>
    </div>
  );
}
