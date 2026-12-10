import { useEffect, useState } from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface RulesPolicyModalProps {
  open: boolean;
  initialTab?: 'rules' | 'policy';
  onClose: () => void;
}

export function RulesPolicyModal({
  open,
  initialTab = 'rules',
  onClose,
}: RulesPolicyModalProps) {
  const { settings } = useApp();
  const [tab, setTab] = useState<'rules' | 'policy'>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const contentText = (
    tab === 'rules' ? settings.rules.appRules : settings.rules.privacyPolicy
  ).join('\n');

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-md h-[88vh] sm:h-auto sm:max-h-[86vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Mobile grabber */}
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 shrink-0 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-3.5 pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              {tab === 'rules' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="rules-modal-title"
                className="text-sm font-extrabold text-slate-900 truncate"
              >
                Rules, Regulations &amp; Policy
              </h2>
              <p className="font-bangla text-[11px] text-slate-500 truncate">
                অ্যাপের নিয়মাবলি এবং ওয়ালেট ও প্রাইভেসি পলিসি
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 2-Tab Switcher */}
        <div className="px-5 pt-3 pb-3 bg-white border-b border-slate-100 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`font-bangla py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                tab === 'rules'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📜 অ্যাপের নিয়ম
            </button>
            <button
              type="button"
              onClick={() => setTab('policy')}
              className={`font-bangla py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                tab === 'policy'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              💳 ওয়ালেট ও পলিসি
            </button>
          </div>
        </div>

        {/* Smooth Scrollable Formatted Bangla Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 bg-[#F8FAFC]">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-4 shadow-2xs">
            <div className="font-bangla text-[13.5px] text-slate-800 leading-relaxed whitespace-pre-line break-words">
              {contentText}
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-slate-100 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="font-bangla w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-sm font-bold transition-all cursor-pointer"
          >
            বুঝেছি (I Understand)
          </button>
        </div>
      </div>
    </div>
  );
}
