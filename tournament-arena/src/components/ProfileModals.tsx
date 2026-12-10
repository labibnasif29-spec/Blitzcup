import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Camera,
  Check,
  Copy,
  Eye,
  EyeOff,
  Gamepad2,
  Gift,
  Info,
  Link2,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
  User,
  UserPen,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { useApp } from '../context/AppContext';
import { compressAvatarFile } from '../utils/avatarImage';
import { copyToClipboard, formatCurrency } from '../utils/format';
import { sanitizeExternalUrl } from '../utils/supportLinks';
import { AppLogo, BrandWordmark } from './AppLogo';
import {
  getPresetIdFromAvatarUrl,
  PRESET_AVATARS,
  PRESET_PREFIX,
  PresetAvatarSvg,
  UserAvatar,
} from './UserAvatar';

/* ---------------- Edit Profile Modal ---------------- */
export function EditProfileModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, updateProfile, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [ign, setIgn] = useState(user?.efootball_ign ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && user) {
      const initialAvatar = user.avatarUrl ?? '';
      setFullName(user.full_name);
      setIgn(user.efootball_ign);
      setAvatarUrl(initialAvatar);
      setCustomUrlInput(
        initialAvatar.startsWith('http://') || initialAvatar.startsWith('https://')
          ? initialAvatar
          : ''
      );
      setCurrentPassword('');
      setNewPassword('');
      setShowCurrentPwd(false);
      setShowNewPwd(false);
      setError(null);
    }
  }, [open, user]);

  if (!open || !user) return null;

  const selectedPresetId = getPresetIdFromAvatarUrl(avatarUrl);

  const handleGalleryFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
      setCustomUrlInput('');
      showToast('ছবি সিলেক্ট হয়েছে — সেভ করতে Save Changes চাপুন।', 'info');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSelectPreset = (presetId: string) => {
    setAvatarUrl(`${PRESET_PREFIX}${presetId}`);
    setCustomUrlInput('');
    setError(null);
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
    setCustomUrlInput('');
    setError(null);
  };

  const handleCustomUrlChange = (val: string) => {
    setCustomUrlInput(val);
    const trimmed = val.trim();
    if (trimmed) {
      setAvatarUrl(trimmed);
    } else if (!selectedPresetId && !avatarUrl.startsWith('data:image/')) {
      setAvatarUrl('');
    }
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!ign.trim()) {
      setError('Please enter your In-Game Username (eFootball).');
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({
        full_name: fullName,
        efootball_ign: ign,
        avatarUrl,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not save changes.');
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
    >
      <div className="w-full max-w-md max-h-[92vh] bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="bg-white border-b border-slate-100 px-5 pt-3 pb-3.5 shrink-0">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mb-2.5 sm:hidden" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserPen className="w-4 h-4" />
              </div>
              <div>
                <h2
                  id="edit-profile-title"
                  className="text-base font-extrabold text-slate-900 leading-tight"
                >
                  Edit Profile
                </h2>
                <p className="font-bangla text-[11px] text-slate-500">
                  প্রোফাইল তথ্য, ছবি ও পাসওয়ার্ড আপডেট করুন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close edit profile"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* 1. EMAIL ADDRESS (Read-only) */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                EMAIL ADDRESS
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={user.email}
                  readOnly
                  tabIndex={-1}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500 font-medium cursor-not-allowed select-none"
                />
              </div>
            </div>

            {/* 2. BLITZCUP USERNAME */}
            <div>
              <label
                htmlFor="edit-username"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                BLITZCUP USERNAME
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="edit-username"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your BlitzCup username"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* 3. IN-GAME USERNAME (EFOOTBALL) — REQUIRED */}
            <div>
              <label
                htmlFor="edit-ign"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                IN-GAME USERNAME (EFOOTBALL) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Gamepad2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="edit-ign"
                  type="text"
                  required
                  value={ign}
                  onChange={(e) => setIgn(e.target.value)}
                  placeholder="e.g. ARIFUL_FC"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* 4. PROFILE PICTURE Section */}
            <div className="space-y-2.5">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                PROFILE PICTURE
              </span>

              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-4 shadow-2xs">
                {/* Top Row: Avatar Preview + Stacked Upload / Remove Buttons */}
                <div className="flex items-center gap-4">
                  <UserAvatar
                    user={{ full_name: fullName || user.full_name, efootball_ign: ign }}
                    avatarUrl={avatarUrl}
                    size="xl"
                    className="ring-2 ring-emerald-500/30 shadow-xs"
                  />

                  <div className="flex-1 flex flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleGalleryFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 active:scale-[0.98] text-white font-bangla font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {uploadingPhoto ? 'প্রসেস হচ্ছে...' : '📷 গ্যালারি থেকে ছবি নিন'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!avatarUrl}
                      onClick={handleRemoveAvatar}
                      className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-45 border border-rose-200/80 text-rose-600 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>🗑️ Remove</span>
                    </button>
                  </div>
                </div>

                {/* Preset Avatar Picker (4-col grid of 8 unique offline SVG avatars) */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5">
                  <p className="font-bangla text-xs font-bold text-slate-600">
                    অথবা অবতার সিলেক্ট করুন
                  </p>
                  <div className="grid grid-cols-4 gap-2.5">
                    {PRESET_AVATARS.map((preset) => {
                      const isSelected = selectedPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.id)}
                          aria-label={preset.label}
                          title={preset.label}
                          className={`group relative flex flex-col items-center gap-1 p-1.5 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/25'
                              : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                          }`}
                        >
                          <div className="relative w-12 h-12 rounded-full overflow-hidden shadow-2xs">
                            <PresetAvatarSvg presetId={preset.id} />
                            {isSelected && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-emerald-500 text-white border-2 border-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[9.5px] font-bold leading-tight truncate max-w-full ${
                              isSelected ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {preset.label.split(' ')[1] || preset.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Optional Image URL Input right below the card */}
              <div className="relative">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => handleCustomUrlChange(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>

            {/* 6. OPTIONAL PASSWORD CHANGE SECTION */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3 shadow-2xs">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  Change Password (Optional)
                </span>
              </div>

              <div>
                <label
                  htmlFor="edit-current-password"
                  className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
                >
                  CURRENT PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="edit-current-password"
                    type={showCurrentPwd ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((v) => !v)}
                    aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showCurrentPwd ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-new-password"
                  className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1"
                >
                  NEW PASSWORD
                </label>
                <div className="relative">
                  <input
                    id="edit-new-password"
                    type={showNewPwd ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 chars)"
                    autoComplete="new-password"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((v) => !v)}
                    aria-label={showNewPwd ? 'Hide new password' : 'Show new password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPwd ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* 7. Full-width Save Changes Footer */}
          <div className="bg-white border-t border-slate-100 p-4 shrink-0">
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="w-full h-12 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 active:scale-[0.99] text-white text-sm font-extrabold shadow-md shadow-blue-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Top Players Leaderboard Modal ---------------- */
export function TopPlayersModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { leaderboard, user } = useApp();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 id="leaderboard-title" className="text-base font-bold text-slate-900">
                Top Players
              </h2>
              <p className="text-[11px] text-slate-500">
                Ranked by lifetime tournament earnings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-2">
          {leaderboard.map((player) => {
            const isMe = user?.uid_code === player.uid_code;
            const rankStyle =
              player.rank === 1
                ? 'bg-amber-400 text-amber-950'
                : player.rank === 2
                  ? 'bg-slate-300 text-slate-900'
                  : player.rank === 3
                    ? 'bg-orange-300 text-orange-950'
                    : 'bg-slate-100 text-slate-600';

            return (
              <div
                key={player.uid_code}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${
                  isMe
                    ? 'bg-blue-50/70 border-blue-200'
                    : 'bg-slate-50/70 border-slate-100'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-xl font-extrabold text-[11px] flex items-center justify-center shrink-0 tabular-nums ${rankStyle}`}
                >
                  #{player.rank}
                </div>
                <UserAvatar user={player} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {player.full_name}
                    </p>
                    {isMe && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                        YOU
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {player.efootball_ign} · {player.matches_won}W / {player.matches_played}M
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-extrabold text-emerald-700 tabular-nums">
                    {formatCurrency(player.lifetime_winnings)}
                  </p>
                  <p className="text-[10px] text-slate-400">Earned</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Refer & Earn Modal ---------------- */
export function ReferEarnModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, settings, showToast } = useApp();
  if (!open || !user) return null;

  const inviteLink = `${window.location.origin}/#/auth?ref=${user.refer_code}`;

  const handleCopy = async (val: string, label: string) => {
    const ok = await copyToClipboard(val);
    if (ok) showToast(`${label} copied!`, 'success');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refer-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <h2 id="refer-title" className="text-base font-bold text-slate-900">
              Refer & Earn
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close refer modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white text-center">
            <Award className="w-8 h-8 mx-auto mb-1.5 text-white/95" />
            <p className="text-sm font-extrabold">
              Earn {formatCurrency(settings.payment.referBonus)} per active referral
            </p>
            <p className="text-xs text-white/85 mt-1 leading-relaxed">
              Share your code with eFootball friends. Bonus unlocks once they join their first paid tournament.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Your Refer Code
            </p>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-base font-extrabold tracking-widest text-slate-900 tabular-nums">
                {user.refer_code}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(user.refer_code, 'Refer code')}
                className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Code
              </button>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Shareable Invite Link
            </p>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-600 truncate flex-1 pl-1">
                {inviteLink}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(inviteLink, 'Invite link')}
                className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                Copy Link
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Telegram Channel Modal ---------------- */
export function TelegramModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, showToast } = useApp();
  const safeTelegramUrl = sanitizeExternalUrl(settings.support.telegramUrl);
  if (!open || !safeTelegramUrl) return null;

  const displayHandle =
    settings.support.telegramChannelName.trim() || 'our Official Telegram';

  const handleCopy = async () => {
    const ok = await copyToClipboard(safeTelegramUrl);
    if (ok) showToast('Telegram channel link copied!', 'success');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tg-modal-title"
    >
      <div className="w-full max-w-[360px] bg-white rounded-3xl shadow-2xl p-5 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center">
          <Send className="w-7 h-7" />
        </div>
        <div>
          <h2 id="tg-modal-title" className="text-base font-extrabold text-slate-900">
            Official Telegram Channel
          </h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Join <strong className="text-sky-600">{displayHandle}</strong> for instant Room ID announcements, free match drops, and winner highlights.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <a
            href={safeTelegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            Open Telegram Channel
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Channel Link
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 py-1 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- About BlitzCup Modal ---------------- */
export function AboutModal({
  open,
  onClose,
  onOpenRules,
}: {
  open: boolean;
  onClose: () => void;
  onOpenRules: (tab: 'rules' | 'policy') => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-emerald-600" />
            <h2 id="about-title" className="text-base font-bold text-slate-900">
              About BlitzCup
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <AppLogo size="lg" />
            <div>
              <p className="leading-none">
                <BrandWordmark size="md" />
              </p>
              <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                {APP_CONFIG.version}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            BlitzCup is a mobile-first eFootball competition platform designed for fair 1v1 knockout cups, free community matches, transparent prize payouts, and instant MFS wallet tracking.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRules('rules');
              }}
              className="h-11 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Rules & Regulations
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRules('policy');
              }}
              className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
