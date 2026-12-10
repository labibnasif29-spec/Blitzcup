import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { isSupabaseConfigured, supabase } from '../config/supabase';
import { useApp } from '../context/AppContext';
import type { Tournament } from '../types';

const MEDIA_BUCKET = 'blitzcup-media';

function resolveSafeImageExt(file: File): string {
  const fromName = file.name.split('.').pop()?.trim().toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'webp'].includes(fromName)) {
    return fromName;
  }
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

interface SubmitResultModalProps {
  tournament: Tournament | null;
  onClose: () => void;
}

export function SubmitResultModal({ tournament, onClose }: SubmitResultModalProps) {
  const { user, submitMatchResult } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [outcome, setOutcome] = useState<'won' | 'lost' | null>(null);
  const [myGoals, setMyGoals] = useState<number>(0);
  const [oppGoals, setOppGoals] = useState<number>(0);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotName, setScreenshotName] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (screenshotPreview.startsWith('blob:')) {
        URL.revokeObjectURL(screenshotPreview);
      }
    };
  }, [screenshotPreview]);

  useEffect(() => {
    if (tournament) {
      setOutcome(null);
      setMyGoals(0);
      setOppGoals(0);
      setScreenshotFile(null);
      setScreenshotName('');
      setScreenshotPreview((prev) => {
        if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return '';
      });
      setSubmitting(false);
      setError(null);
    }
  }, [tournament?.id]);

  if (!tournament) return null;

  const handleSelectOutcome = (choice: 'won' | 'lost') => {
    setOutcome(choice);
    setError(null);
    // Helpful starter goals if still at 0-0
    if (myGoals === 0 && oppGoals === 0) {
      if (choice === 'won') {
        setMyGoals(2);
        setOppGoals(1);
      } else {
        setMyGoals(1);
        setOppGoals(2);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = APP_CONFIG.allowedScreenshotTypes as readonly string[];
    if (!allowed.includes(file.type)) {
      setError('শুধুমাত্র JPG, PNG অথবা WEBP ছবি দিন।');
      e.target.value = '';
      return;
    }

    if (file.size > APP_CONFIG.maxScreenshotBytes) {
      setError('ছবির সাইজ ৫ MB এর কম হতে হবে।');
      e.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setScreenshotFile(file);
    setScreenshotName(file.name);
    setScreenshotPreview((prev) => {
      if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return objectUrl;
    });
  };

  const clearImage = () => {
    setScreenshotFile(null);
    setScreenshotName('');
    setScreenshotPreview((prev) => {
      if (prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return '';
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!outcome) {
      setError('প্রথমে সিলেক্ট করুন আপনি জিতেছেন নাকি হেরেছেন।');
      return;
    }
    if (!screenshotFile) {
      setError('দয়া করে ম্যাচের স্ক্রিনশট আপলোড করুন (JPG/PNG/WEBP, সর্বোচ্চ ৫ MB)।');
      return;
    }
    if (!isSupabaseConfigured || !user?.id) {
      setError('স্ক্রিনশট আপলোড করার জন্য লগইন থাকা প্রয়োজন।');
      return;
    }

    setSubmitting(true);
    try {
      const ext = resolveSafeImageExt(screenshotFile);
      const filePath = `${user.id}/${tournament.id}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(filePath, screenshotFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: screenshotFile.type || undefined,
        });

      if (uploadError) {
        setError(uploadError.message || 'স্ক্রিনশট আপলোড করা যায়নি, আবার চেষ্টা করুন।');
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from(MEDIA_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData?.publicUrl?.trim() || '';
      if (!publicUrl || !publicUrl.startsWith('https://')) {
        setError('আপলোড করা স্ক্রিনশটের পাবলিক লিংক পাওয়া যায়নি।');
        return;
      }

      const res = await submitMatchResult({
        tournament_id: tournament.id,
        outcome,
        my_score: myGoals,
        opponent_score: oppGoals,
        screenshot_name: screenshotName,
        screenshot_data_url: publicUrl,
      });

      if (!res.ok) {
        setError(res.error ?? 'রেজাল্ট জমা দেওয়া যায়নি।');
        return;
      }

      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-result-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-3 sm:hidden" />

        {/* Simple Header */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-slate-100">
          <div className="min-w-0">
            <h2
              id="submit-result-title"
              className="font-bangla text-base font-extrabold text-slate-900"
            >
              📸 রেজাল্ট সাবমিট করুন
            </h2>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {tournament.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {/* Step 1: Big Selectable Cards (I Won / I Lost) */}
          <div className="space-y-2">
            <p className="font-bangla text-xs font-extrabold text-slate-700">
              ১. কে জিতেছে সিলেক্ট করুন
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectOutcome('won')}
                className={`relative p-4 rounded-2xl border-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
                  outcome === 'won'
                    ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-emerald-300'
                }`}
              >
                {outcome === 'won' && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="text-2xl mb-1" aria-hidden="true">
                  🏆
                </div>
                <p className="font-bangla text-sm font-extrabold text-slate-900">
                  আমি জিতেছি
                </p>
                <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                  (I Won)
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectOutcome('lost')}
                className={`relative p-4 rounded-2xl border-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
                  outcome === 'lost'
                    ? 'bg-rose-50 border-rose-500 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-rose-300'
                }`}
              >
                {outcome === 'lost' && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <div className="text-2xl mb-1" aria-hidden="true">
                  😔
                </div>
                <p className="font-bangla text-sm font-extrabold text-slate-900">
                  হেরে গেছি
                </p>
                <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                  (I Lost)
                </p>
              </button>
            </div>
          </div>

          {/* Step 2: Big - / + Score Counters */}
          <div className="space-y-2">
            <p className="font-bangla text-xs font-extrabold text-slate-700">
              ২. ম্যাচের স্কোর দিন
            </p>
            <div className="grid grid-cols-2 gap-3">
              {/* My Goals */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2.5">
                <div>
                  <p className="font-bangla text-xs font-extrabold text-slate-900">
                    আমার গোল
                  </p>
                  <p className="text-[10.5px] font-semibold text-slate-500">
                    My Goals
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMyGoals((g) => Math.max(0, g - 1))}
                    aria-label="Decrease my goals"
                    className="w-11 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-800 shadow-2xs cursor-pointer"
                  >
                    <Minus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums min-w-[28px]">
                    {myGoals}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMyGoals((g) => Math.min(25, g + 1))}
                    aria-label="Increase my goals"
                    className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 flex items-center justify-center text-white shadow-xs cursor-pointer"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              {/* Opponent Goals */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2.5">
                <div>
                  <p className="font-bangla text-xs font-extrabold text-slate-900">
                    অপোনেন্টের গোল
                  </p>
                  <p className="text-[10.5px] font-semibold text-slate-500">
                    Opponent Goals
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setOppGoals((g) => Math.max(0, g - 1))}
                    aria-label="Decrease opponent goals"
                    className="w-11 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-800 shadow-2xs cursor-pointer"
                  >
                    <Minus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums min-w-[28px]">
                    {oppGoals}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOppGoals((g) => Math.min(25, g + 1))}
                    aria-label="Increase opponent goals"
                    className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-95 flex items-center justify-center text-white shadow-xs cursor-pointer"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Big Dashed Camera Upload Box */}
          <div className="space-y-2">
            <p className="font-bangla text-xs font-extrabold text-slate-700">
              ৩. ম্যাচের স্ক্রিনশট দিন
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {screenshotPreview ? (
              <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-300 bg-slate-50">
                <img
                  src={screenshotPreview}
                  alt="Match screenshot preview"
                  className="w-full max-h-48 object-cover"
                />
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-t border-slate-100">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-700 truncate">
                      {screenshotName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    মুছুন
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="font-bangla text-sm font-extrabold text-slate-800">
                  📷 ম্যাচের স্ক্রিনশট দিন
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  JPG, PNG বা WEBP · সর্বোচ্চ 5MB
                </p>
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bangla text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 4: Full-Width Green Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-13 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 active:scale-[0.99] text-white font-bangla font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? 'সাবমিট হচ্ছে...' : '✅ রেজাল্ট জমা দিন'}
          </button>
        </form>
      </div>
    </div>
  );
}
