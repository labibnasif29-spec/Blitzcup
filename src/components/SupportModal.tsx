import { ExternalLink, Headphones, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  resolveTelegramSupportUrl,
  resolveWhatsAppSupportUrl,
} from '../utils/supportLinks';

function WhatsAppLogoSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.77.46 3.5 1.34 5.02L2 22l5.12-1.34A9.95 9.95 0 0 0 12.03 22C17.55 22 22 17.52 22 12S17.55 2 12.03 2Zm0 18.2c-1.56 0-3.09-.42-4.43-1.22l-.32-.19-3.04.8.81-2.96-.21-.33A8.17 8.17 0 0 1 3.82 12c0-4.52 3.68-8.2 8.21-8.2 2.19 0 4.25.85 5.8 2.4a8.15 8.15 0 0 1 2.4 5.8c0 4.52-3.68 8.2-8.2 8.2Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.78.97-.14.16-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.47c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.05s.88 2.38 1.01 2.54c.12.16 1.74 2.66 4.22 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.23-.16-.48-.29Z" />
    </svg>
  );
}

function TelegramLogoSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm4.64 6.8-1.68 7.92c-.13.57-.46.71-.93.44l-2.58-1.9-1.24 1.2c-.14.14-.26.26-.53.26l.19-2.64 4.8-4.34c.21-.19-.05-.29-.32-.1l-5.94 3.74-2.56-.8c-.56-.17-.57-.56.12-.83l9.99-3.85c.46-.17.87.11.68.9Z" />
    </svg>
  );
}

export function SupportModal() {
  const { supportOpen, setSupportOpen, settings } = useApp();

  if (!supportOpen) return null;

  const { support } = settings;
  const whatsAppUrl = resolveWhatsAppSupportUrl(support);
  const telegramUrl = resolveTelegramSupportUrl(support);

  if (!whatsAppUrl && !telegramUrl) {
    return null;
  }

  return (
    <div
      onClick={() => setSupportOpen(false)}
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3 border-b border-slate-100">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="support-modal-title"
                className="font-bangla text-base font-extrabold text-slate-900 leading-snug"
              >
                লাইভ সাপোর্ট (Live Support)
              </h2>
              <p className="font-bangla text-xs text-slate-500 mt-0.5 leading-relaxed">
                সরাসরি ইনবক্সে মেসেজ করতে মাধ্যম সিলেক্ট করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSupportOpen(false)}
            aria-label="Close live support"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Direct Inbox Buttons */}
        <div className="p-5 space-y-3">
          {whatsAppUrl && (
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setSupportOpen(false)}
              className="w-full h-14 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1EBE5D] active:scale-[0.98] text-white shadow-md shadow-emerald-600/20 flex items-center justify-between gap-3 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <WhatsAppLogoSvg className="w-5 h-5 text-white" />
                </span>
                <div className="text-left min-w-0">
                  <p className="font-bangla text-sm font-extrabold leading-tight">
                    WhatsApp ইনবক্স
                  </p>
                  <p className="text-[11px] text-white/90 font-medium truncate tabular-nums">
                    {support.whatsappNumber}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-white/90 shrink-0" />
            </a>
          )}

          {telegramUrl && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setSupportOpen(false)}
              className="w-full h-14 px-4 rounded-2xl bg-[#0088CC] hover:bg-[#0077B5] active:scale-[0.98] text-white shadow-md shadow-sky-600/20 flex items-center justify-between gap-3 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <TelegramLogoSvg className="w-5 h-5 text-white" />
                </span>
                <div className="text-left min-w-0">
                  <p className="font-bangla text-sm font-extrabold leading-tight">
                    Telegram ইনবক্স
                  </p>
                  <p className="text-[11px] text-white/90 font-medium truncate">
                    {support.telegramSupportUsername}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-white/90 shrink-0" />
            </a>
          )}
        </div>

        {/* Footer Close Button */}
        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={() => setSupportOpen(false)}
            className="font-bangla w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition-colors cursor-pointer"
          >
            বন্ধ করুন (Close)
          </button>
        </div>
      </div>
    </div>
  );
}
