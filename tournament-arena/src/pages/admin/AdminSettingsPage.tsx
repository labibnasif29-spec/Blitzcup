import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Image as ImageIcon,
  Megaphone,
  Palette,
  ScrollText,
  Wrench,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import {
  AuditLogModal,
  BannerSupportModal,
  BroadcastModal,
  DailyNoticeModal,
  PaymentSettingsModal,
  RulesMaintenanceModal,
} from '../../components/admin/AdminSettingsModals';
import { CategoryCardImagesModal } from '../../components/admin/CategoryCardImagesModal';
import { APP_CONFIG } from '../../config/appConfig';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/format';

type ActiveModal =
  | null
  | 'notice'
  | 'broadcast'
  | 'payment'
  | 'banner'
  | 'categoryCards'
  | 'rules'
  | 'audit';

export function AdminSettingsPage() {
  const {
    settings,
    settingsError,
    refreshSettings,
    allUsers,
    auditLogs,
    refreshAuditLogs,
  } = useApp();
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  useEffect(() => {
    void refreshSettings();
    void refreshAuditLogs();
  }, [refreshSettings, refreshAuditLogs]);

  const maintenanceOn = settings.maintenance.enabled;
  const customCategoryCardCount = APP_CONFIG.categories.filter((cat) =>
    Boolean(
      (
        settings.categoryCardImages?.[cat.title] ||
        settings.categoryCardImages?.[cat.id] ||
        ''
      ).trim()
    )
  ).length;

  return (
    <AdminLayout
      title="Settings"
      subtitle="Notice, Broadcast, Payment Numbers, Rules & Logs"
    >
      {/* Supabase Settings Load Error Strip */}
      {settingsError && (
        <section
          role="alert"
          className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3 text-rose-700 text-xs font-bold"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span className="break-words">{settingsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshSettings()}
            className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </section>
      )}

      {/* Maintenance Alert Strip (when active) */}
      {maintenanceOn && (
        <section className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bangla text-xs font-extrabold text-rose-900">
                🚧 অ্যাপ মেইনটেন্যান্স মোড চালু আছে
              </p>
              <p className="text-[11px] text-rose-700 mt-0.5 leading-snug">
                Players see the Maintenance screen. Admin Panel remains 100% accessible.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('rules')}
            className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
          >
            Turn OFF
          </button>
        </section>
      )}

      {/* 6 Neat Tappable Control Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Card 1: Daily Notice Popup */}
        <button
          type="button"
          onClick={() => setActiveModal('notice')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                settings.notice.active
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              {settings.notice.active ? 'ON' : 'OFF'}
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              📢 ডেইলি নোটিশ পপআপ
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Edit home popup title, Bangla bullets &amp; show to all players.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span>{settings.notice.bullets.length} notice bullet(s)</span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold">
              Edit <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 2: Broadcast Notification */}
        <button
          type="button"
          onClick={() => setActiveModal('broadcast')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
              {allUsers.length} Users
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              📣 সবার কাছে মেসেজ
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Send an instant inbox announcement to every player account.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span>Push to Notification Inbox</span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold">
              Send <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 3: Payment Numbers & Limits */}
        <button
          type="button"
          onClick={() => setActiveModal('payment')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              Min {formatCurrency(settings.payment.minDeposit)}
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              💳 পেমেন্ট নাম্বার ও লিমিট
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              bKash, Nagad, Rocket numbers, deposit/withdraw limits &amp; referral bonus.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600 tabular-nums">
            <span>
              Wd Min {formatCurrency(settings.payment.minWithdraw)} · Ref{' '}
              {settings.payment.referAndEarnEnabled
                ? `ON (${formatCurrency(settings.payment.referralBonusAmount)})`
                : 'OFF'}
            </span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold">
              Edit <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 4: Home Banner & Support Links */}
        <button
          type="button"
          onClick={() => setActiveModal('banner')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-purple-50 text-purple-700 border border-purple-200 tabular-nums">
              {(settings.homeBanners ?? []).filter((b) => b.isActive).length}{' '}
              Active Banners
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              🎨 হোম ব্যানার ও সাপোর্ট লিংক
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Manage 2:1 image slider banners &amp; WhatsApp/Telegram ON/OFF switches.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span className="truncate max-w-[185px]">
              WA {settings.support.whatsappEnabled ? 'ON' : 'OFF'} · TG Inbox{' '}
              {settings.support.telegramSupportEnabled ? 'ON' : 'OFF'}
            </span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold shrink-0">
              Edit <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 5: Home Category Card Images */}
        <button
          type="button"
          onClick={() => setActiveModal('categoryCards')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold tabular-nums ${
                customCategoryCardCount > 0
                  ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              {customCategoryCardCount}/4 Custom
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              🖼️ ক্যাটাগরি কার্ডের ছবি
            </h2>
            <p className="font-bangla text-xs text-slate-500 leading-relaxed">
              হোম পেজের ৪টি ম্যাচ ক্যাটাগরির ছবি বদলান
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span>Upload or paste image URL</span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold shrink-0">
              Edit <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 5: Rules, Policy & Maintenance */}
        <button
          type="button"
          onClick={() => setActiveModal('rules')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5" />
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                maintenanceOn
                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {maintenanceOn ? 'Maintenance ON' : 'App Live'}
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              📜 রুলস, পলিসি ও মেইনটেন্যান্স
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Edit Match Rules, App Rules, Privacy Policy &amp; Maintenance toggle.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span>Match, App Rules &amp; Privacy Policy</span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold">
              Manage <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        {/* Card 6: Admin Audit Log */}
        <button
          type="button"
          onClick={() => setActiveModal('audit')}
          className="bg-white hover:bg-slate-50/70 active:scale-[0.99] rounded-3xl border border-slate-200/80 p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
              {auditLogs.length} Logs
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="font-bangla text-sm font-extrabold text-slate-900 leading-snug">
              📋 অ্যাডমিন অডিট লগ
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Read-only activity timeline of all Money, Match, User &amp; Setting actions.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
            <span>Filter by category</span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-extrabold">
              View <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      </section>

      {/* Modals */}
      <DailyNoticeModal
        open={activeModal === 'notice'}
        onClose={() => setActiveModal(null)}
      />
      <BroadcastModal
        open={activeModal === 'broadcast'}
        onClose={() => setActiveModal(null)}
      />
      <PaymentSettingsModal
        open={activeModal === 'payment'}
        onClose={() => setActiveModal(null)}
      />
      <BannerSupportModal
        open={activeModal === 'banner'}
        onClose={() => setActiveModal(null)}
      />
      <CategoryCardImagesModal
        open={activeModal === 'categoryCards'}
        onClose={() => setActiveModal(null)}
      />
      <RulesMaintenanceModal
        open={activeModal === 'rules'}
        onClose={() => setActiveModal(null)}
      />
      <AuditLogModal
        open={activeModal === 'audit'}
        onClose={() => setActiveModal(null)}
      />
    </AdminLayout>
  );
}
