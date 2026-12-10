import React, { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, RotateCcw, X } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useApp } from '../../context/AppContext';
import { sanitizeExternalUrl } from '../../utils/supportLinks';

const MAX_WIDTH_PX = 640;
const JPEG_QUALITY = 0.8;
const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10MB raw before compression

function compressCardFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('শুধুমাত্র সঠিক ছবি ফাইল সিলেক্ট করুন।'));
      return;
    }
    if (file.size > MAX_RAW_BYTES) {
      reject(new Error('ছবির সাইজ ১০MB এর কম হতে হবে।'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবিটি পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('ছবিটি প্রসেস করা যায়নি।'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('ছবিটি লোড করা যায়নি।'));
      img.onload = () => {
        try {
          const scale = img.width > MAX_WIDTH_PX ? MAX_WIDTH_PX / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('ব্রাউজার ক্যানভাস সাপোর্ট করেনি।'));
            return;
          }

          ctx.fillStyle = '#0F172A';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, targetW, targetH);

          resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
        } catch {
          reject(new Error('ছবি কম্প্রেস করতে সমস্যা হয়েছে।'));
        }
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}

export function CategoryCardImagesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { settings, adminSaveCategoryCardImages, showToast } = useApp();

  const [draft, setDraft] = useState<Record<string, string>>({});
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [brokenKeys, setBrokenKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!open) return;
    const saved = settings.categoryCardImages ?? {};
    const nextDraft: Record<string, string> = {};
    const nextUrls: Record<string, string> = {};

    APP_CONFIG.categories.forEach((cat) => {
      const existing = (saved[cat.title] || saved[cat.id] || '').trim();
      nextDraft[cat.title] = existing;
      nextUrls[cat.title] = existing.startsWith('data:image/') ? '' : existing;
    });

    setDraft(nextDraft);
    setUrlInputs(nextUrls);
    setBrokenKeys({});
    setUploadingKey(null);
    setSaving(false);
    setSaveError(null);
  }, [open, settings.categoryCardImages]);

  if (!open) return null;

  const handleFileChange = async (
    categoryTitle: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingKey(categoryTitle);
    try {
      const compressed = await compressCardFile(file);
      setDraft((prev) => ({ ...prev, [categoryTitle]: compressed }));
      setUrlInputs((prev) => ({ ...prev, [categoryTitle]: '' }));
      setBrokenKeys((prev) => ({ ...prev, [categoryTitle]: false }));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'ছবি আপলোড করতে সমস্যা হয়েছে।';
      showToast(msg, 'error');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleUrlChange = (categoryTitle: string, value: string) => {
    setUrlInputs((prev) => ({ ...prev, [categoryTitle]: value }));
    const trimmed = value.trim();
    if (trimmed) {
      setDraft((prev) => ({ ...prev, [categoryTitle]: trimmed }));
      setBrokenKeys((prev) => ({ ...prev, [categoryTitle]: false }));
    } else if (!(draft[categoryTitle] ?? '').startsWith('data:image/')) {
      setDraft((prev) => ({ ...prev, [categoryTitle]: '' }));
      setBrokenKeys((prev) => ({ ...prev, [categoryTitle]: false }));
    }
  };

  const handleReset = (categoryTitle: string) => {
    setDraft((prev) => ({ ...prev, [categoryTitle]: '' }));
    setUrlInputs((prev) => ({ ...prev, [categoryTitle]: '' }));
    setBrokenKeys((prev) => ({ ...prev, [categoryTitle]: false }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaveError(null);
    const payload: Record<string, string> = {};

    for (const cat of APP_CONFIG.categories) {
      const val = (draft[cat.title] ?? '').trim();
      if (!val) continue;
      if (val.startsWith('data:image/')) {
        payload[cat.title] = val;
      } else {
        const safeUrl = sanitizeExternalUrl(val);
        if (!safeUrl) {
          showToast(
            `${cat.title}-এর জন্য সঠিক http(s) ছবির লিংক দিন অথবা ছবি আপলোড করুন।`,
            'error'
          );
          return;
        }
        payload[cat.title] = safeUrl;
      }
    }

    setSaving(true);
    try {
      const res = await adminSaveCategoryCardImages(payload);
      if (res.ok) {
        onClose();
      } else {
        setSaveError(res.error ?? 'Could not save category card images.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-card-images-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="category-card-images-title"
                className="font-bangla text-sm font-extrabold text-slate-900 truncate"
              >
                🖼️ ক্যাটাগরি কার্ডের ছবি (Category Cards)
              </h2>
              <p className="font-bangla text-[11px] text-slate-500">
                হোম পেজের ৪টি ম্যাচ ক্যাটাগরির কাস্টম ছবি সেট করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close category card images modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSave}
          className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-slate-50/70"
        >
          {APP_CONFIG.categories.map((cat) => {
            const currentImg = (draft[cat.title] ?? '').trim();
            const hasCustom = currentImg.length > 0;
            const showPreviewImg = hasCustom && !brokenKeys[cat.title];
            const isUploading = uploadingKey === cat.title;

            return (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs space-y-3"
              >
                <div className="flex items-center gap-3">
                  {/* Small Rounded Thumbnail Preview */}
                  <div className="w-24 h-16 rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100 shrink-0 flex items-center justify-center">
                    {showPreviewImg ? (
                      <img
                        src={currentImg}
                        alt={cat.title}
                        onError={() =>
                          setBrokenKeys((prev) => ({
                            ...prev,
                            [cat.title]: true,
                          }))
                        }
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-0.5 text-slate-400 px-1 text-center">
                        <ImageIcon className="w-4 h-4 opacity-70" />
                        <span className="text-[9.5px] font-bold uppercase tracking-wide">
                          Default
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Category Name & Upload/Reset Controls */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 truncate uppercase">
                        {cat.title}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {hasCustom
                          ? currentImg.startsWith('data:image/')
                            ? 'Uploaded image ready'
                            : 'Custom URL set'
                          : 'Using default gradient artwork'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={(el) => {
                          fileInputsRef.current[cat.title] = el;
                        }}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileChange(cat.title, e)}
                        className="hidden"
                      />

                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => fileInputsRef.current[cat.title]?.click()}
                        className="font-bangla h-8 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Camera className="w-3.5 h-3.5 shrink-0" />
                        <span>{isUploading ? 'প্রসেস হচ্ছে...' : '📷 ছবি আপলোড'}</span>
                      </button>

                      {hasCustom && (
                        <button
                          type="button"
                          onClick={() => handleReset(cat.title)}
                          className="font-bangla h-8 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 shrink-0" />
                          <span>🔄 রিসেট</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Compact Optional URL Input */}
                <input
                  type="text"
                  value={urlInputs[cat.title] ?? ''}
                  onChange={(e) => handleUrlChange(cat.title, e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            );
          })}

          {saveError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"
            >
              {saveError}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingKey !== null}
              className="flex-[1.5] h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 cursor-pointer disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
