import React, { useEffect, useState } from 'react';
import { CalendarClock, FileText, Lock, Sparkles, X } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useApp } from '../../context/AppContext';
import type { Tournament, TournamentCategory } from '../../types';

interface MatchFormModalProps {
  open: boolean;
  initialTournament: Tournament | null;
  isDuplicate?: boolean;
  onClose: () => void;
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

function isoToDhakaInputValue(iso: string): string {
  const ms = new Date(iso).getTime();
  const safeMs = Number.isNaN(ms) ? Date.now() + 2 * 60 * 60 * 1000 : ms;
  return new Date(safeMs + DHAKA_OFFSET_MS).toISOString().slice(0, 16);
}

function dhakaInputValueToIso(localValue: string): string {
  if (!localValue) {
    return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  }
  const parsed = new Date(`${localValue}:00+06:00`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  }
  return parsed.toISOString();
}

export function MatchFormModal({
  open,
  initialTournament,
  isDuplicate = false,
  onClose,
}: MatchFormModalProps) {
  const { settings, adminSaveTournament } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TournamentCategory>('regular');
  const [entryFee, setEntryFee] = useState('50');
  const [prizePool, setPrizePool] = useState('90');
  const [prizeBreakdown, setPrizeBreakdown] = useState('Winner: ৳90');
  const [maxSlots, setMaxSlots] = useState('2');
  const [format, setFormat] = useState('1v1 Knockout');
  const [duration, setDuration] = useState('6 Min');
  const [dhakaDateTime, setDhakaDateTime] = useState(() =>
    isoToDhakaInputValue(new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString())
  );
  const [rulesText, setRulesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isEditing = Boolean(initialTournament && !isDuplicate);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setSaving(false);

    if (initialTournament) {
      setTitle(
        isDuplicate
          ? `${initialTournament.title} (Copy)`
          : initialTournament.title
      );
      setCategory(initialTournament.category);
      setEntryFee(String(initialTournament.entry_fee));
      setPrizePool(String(initialTournament.prize_pool));
      setPrizeBreakdown(initialTournament.prize_breakdown || '');
      setMaxSlots(
        initialTournament.category === 'regular'
          ? '2'
          : String(initialTournament.max_slots)
      );
      setFormat(initialTournament.format || '1v1 Knockout');
      setDuration(initialTournament.duration || '6 Min');
      setDhakaDateTime(
        isoToDhakaInputValue(
          isDuplicate
            ? new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
            : initialTournament.match_time
        )
      );
      setRulesText((initialTournament.rules ?? []).join('\n'));
    } else {
      setTitle('');
      setCategory('regular');
      setEntryFee('50');
      setPrizePool('90');
      setPrizeBreakdown('Winner: ৳90');
      setMaxSlots('2');
      setFormat('1v1 Knockout');
      setDuration('6 Min');
      setDhakaDateTime(
        isoToDhakaInputValue(
          new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
        )
      );
      setRulesText(settings.rules.defaultMatchRules.join('\n'));
    }
  }, [open, initialTournament, isDuplicate, settings.rules.defaultMatchRules]);

  if (!open) return null;

  const isRegularLocked = category === 'regular';

  const handleCategoryChange = (nextCat: TournamentCategory) => {
    setCategory(nextCat);
    if (nextCat === 'regular') {
      setMaxSlots('2');
      if (!isEditing) {
        setFormat('1v1 Knockout');
      }
    } else if (nextCat === 'free-match' && !isEditing) {
      setEntryFee('0');
      if (maxSlots === '2') setMaxSlots('8');
    } else if (nextCat === 'premium' && !isEditing && maxSlots === '2') {
      setMaxSlots('8');
    } else if (nextCat === 'championship' && !isEditing && maxSlots === '2') {
      setMaxSlots('16');
    }
  };

  const handleLoadDefaultRules = () => {
    setRulesText(settings.rules.defaultMatchRules.join('\n'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Please enter a match title.');
      return;
    }

    const rawEntry = Number(entryFee);
    const rawPrize = Number(prizePool);
    const rawSlots = isRegularLocked ? 2 : Number(maxSlots);

    if (entryFee.trim() === '' || !Number.isFinite(rawEntry) || rawEntry < 0) {
      setFormError('Entry fee must be 0 or greater.');
      return;
    }
    if (prizePool.trim() === '' || !Number.isFinite(rawPrize) || rawPrize < 0) {
      setFormError('Prize pool must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(rawSlots) || rawSlots < 2) {
      setFormError('Max players must be at least 2.');
      return;
    }

    const parsedEntryFee = Math.max(0, Math.round(rawEntry));
    const parsedPrizePool = Math.max(0, Math.round(rawPrize));
    const parsedMaxSlots = isRegularLocked
      ? 2
      : Math.max(2, Math.round(rawSlots));

    const rawRuleLines = rulesText.split('\n').map((line) => line.trim());
    const hasRuleContent = rawRuleLines.some((line) => line.length > 0);

    setSaving(true);
    try {
      const res = await adminSaveTournament({
        id: isEditing && initialTournament ? initialTournament.id : undefined,
        title: trimmedTitle,
        category,
        entry_fee: parsedEntryFee,
        prize_pool: parsedPrizePool,
        prize_breakdown:
          prizeBreakdown.trim() || `Winner: ৳${parsedPrizePool}`,
        max_slots: parsedMaxSlots,
        format: format.trim() || '1v1 Knockout',
        duration: duration.trim() || '6 Min',
        match_time: dhakaInputValueToIso(dhakaDateTime),
        rules: hasRuleContent
          ? rawRuleLines
          : settings.rules.defaultMatchRules,
      });

      if (!res.ok) {
        setFormError(res.error ?? 'Could not save match.');
        return;
      }

      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-form-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="match-form-title"
              className="text-base font-extrabold text-slate-900"
            >
              {isEditing
                ? 'Edit Match'
                : isDuplicate
                  ? 'Duplicate Match'
                  : 'Create New Match'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isEditing
                ? 'Update match details instantly across the User App.'
                : 'Publishes live to Home & sends a New Match alert to players.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match form"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {formError}
            </div>
          )}

          {/* Title */}
          <div>
            <label
              htmlFor="match-title-input"
              className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Match Title
            </label>
            <input
              id="match-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dhaka Evening 1v1 Showdown #12"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Category Selector */}
          <div>
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
              Category
            </span>
            <div className="grid grid-cols-2 gap-2">
              {APP_CONFIG.categories.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <p className="text-[11px] font-extrabold leading-tight">
                      {cat.title}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                      {cat.id === 'regular' ? 'Strict 1v1 (2 slots)' : cat.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Entry Fee & Prize Pool */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="match-entry-fee"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Entry Fee (৳)
              </label>
              <input
                id="match-entry-fee"
                type="number"
                min={0}
                step={1}
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                placeholder="0 for Free"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">Enter 0 for Free Match</p>
            </div>

            <div>
              <label
                htmlFor="match-prize-pool"
                className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Prize Pool (৳)
              </label>
              <input
                id="match-prize-pool"
                type="number"
                min={0}
                step={1}
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                placeholder="90"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">Total winning prize</p>
            </div>
          </div>

          {/* Prize Breakdown */}
          <div>
            <label
              htmlFor="match-prize-breakdown"
              className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Prize Breakdown (Optional)
            </label>
            <input
              id="match-prize-breakdown"
              type="text"
              value={prizeBreakdown}
              onChange={(e) => setPrizeBreakdown(e.target.value)}
              placeholder="e.g. Winner: ৳90 or 1st: ৳300 • 2nd: ৳150"
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Max Slots & Start Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="match-max-slots"
                  className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
                >
                  Max Slots
                </label>
                {isRegularLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-extrabold">
                    <Lock className="w-2.5 h-2.5" />
                    1v1 Locked
                  </span>
                )}
              </div>
              <input
                id="match-max-slots"
                type="number"
                min={2}
                max={128}
                disabled={isRegularLocked}
                value={isRegularLocked ? '2' : maxSlots}
                onChange={(e) => setMaxSlots(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 tabular-nums disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="match-start-time"
                className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                <CalendarClock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Start Time (Asia/Dhaka)</span>
              </label>
              <input
                id="match-start-time"
                type="datetime-local"
                value={dhakaDateTime}
                onChange={(e) => setDhakaDateTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Match Format & Duration */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="match-format"
                className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1"
              >
                Format
              </label>
              <input
                id="match-format"
                type="text"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="1v1 Knockout"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label
                htmlFor="match-duration"
                className="block text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600 mb-1"
              >
                Duration
              </label>
              <input
                id="match-duration"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="6 Min"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Rules + Reset to Default Rules */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="match-rules"
                className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600"
              >
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Match Rules</span>
              </label>
              <button
                type="button"
                onClick={handleLoadDefaultRules}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>Reset to Default Rules</span>
              </button>
            </div>
            <textarea
              id="match-rules"
              rows={8}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              placeholder="Match rules will auto-fill from Default Match Rules..."
              className="font-bangla w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex gap-2.5 pt-2 pb-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.6] h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {saving
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Publish Match'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
