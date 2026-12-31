import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Pencil,
  Share2,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { CelestialPrayerSection } from '../components/CelestialPrayerSection';
import { POPULAR_SURAHS, QURAN_CHALLENGE_TIERS, ChallengeTier, getJuzProgress } from '../data/quranData';
import { AppLang, AppSettings, DailyVerseItem, PrayerPayload, SalahLogStatus } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface DailyActivityEntry {
  verses: number;
  seconds: number;
  hasanat: number;
  surah?: number;
  ayah?: number;
}

interface Props {
  settings: AppSettings;
  lang: AppLang;
  isDark: boolean;
  prayer: PrayerPayload | null;
  todayLogs: Record<string, SalahLogStatus>;
  allLogs: Record<string, Record<string, SalahLogStatus>>;
  dailyActivity: Record<string, DailyActivityEntry>;
  onLogPrayer: (key: string, status: SalahLogStatus) => void;
  onLogPrayerForDate: (dateKey: string, prayerKey: string, status: SalahLogStatus) => void;
  alarms: Record<string, { enabled: boolean; offsetMin: number; sound: boolean }>;
  onUpdateAlarm: (key: string, cfg: { enabled: boolean; offsetMin: number; sound: boolean }) => void;
  streakDays: number;
  versesToday: number;
  secondsToday: number;
  hasanatToday: number;
  currentSurah: number;
  currentAyah: number;
  dailyVerse: DailyVerseItem | null;
  completedChallenges: string[];
  onToggleChallenge: (id: string) => void;
  onOpenReader: (surah?: number, ayah?: number, meaningMode?: boolean) => void;
  onOpenAskAdam: (prefill?: string, startVoice?: boolean) => void;
  onUpdateGoal: (verses: number) => void;
  externalModal?: 'none' | 'streak' | 'calendar';
  onCloseExternalModal?: () => void;
}

const QUICK_SURAHS = [
  { label: 'Al Muzzammil', surah: 73, ayah: 1 },
  { label: 'Al Mulk', surah: 67, ayah: 1 },
  { label: 'Ya-sin', surah: 36, ayah: 1 },
  { label: 'Ayat al Kursi', surah: 2, ayah: 255 },
  { label: 'Ar-Rahman', surah: 55, ayah: 1 },
  { label: "Al Waqi'ah", surah: 56, ayah: 1 },
  { label: 'As-Sajdah', surah: 32, ayah: 1 },
  { label: 'Al Baqarah', surah: 2, ayah: 1 },
];

const FARD_PRAYERS = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
];

const DAY_LABELS = [
  { short: 'M', full: 'Monday' },
  { short: 'T', full: 'Tuesday' },
  { short: 'W', full: 'Wednesday' },
  { short: 'T', full: 'Thursday' },
  { short: 'F', full: 'Friday' },
  { short: 'S', full: 'Saturday' },
  { short: 'S', full: 'Sunday' },
];

const STATUS_META: Record<SalahLogStatus, { label: string; short: string; color: string }> = {
  masjid: { label: 'Masjid', short: 'Masjid', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35' },
  jamaah: { label: 'Jama’ah ×27', short: 'Jama’ah', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' },
  first_row: { label: 'First Row', short: 'Row 1', color: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/35' },
  takbeer_oula: { label: 'Takbeer Oula', short: 'Takbeer', color: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35' },
  on_time: { label: 'On Time', short: 'On Time', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35' },
  not_early: { label: 'Late', short: 'Late', color: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35' },
  very_late: { label: 'Very Late', short: 'V. Late', color: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35' },
  missed: { label: 'Qada', short: 'Qada', color: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-400/30' },
  excused: { label: 'Paused', short: 'Paused', color: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/35' },
};

export const HomeScreen: React.FC<Props> = ({
  settings,
  lang,
  isDark,
  prayer,
  todayLogs,
  allLogs,
  dailyActivity,
  onLogPrayer,
  onLogPrayerForDate,
  alarms,
  onUpdateAlarm,
  streakDays,
  versesToday,
  secondsToday,
  hasanatToday,
  currentSurah,
  currentAyah,
  dailyVerse,
  completedChallenges,
  onToggleChallenge,
  onOpenReader,
  onOpenAskAdam,
  onUpdateGoal,
  externalModal = 'none',
  onCloseExternalModal,
}) => {
  const t = TRANSLATIONS[lang];
  const [metricRange, setMetricRange] = useState<'today' | 'week' | 'all'>('today');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [localStreakOpen, setLocalStreakOpen] = useState(false);
  const [localCalendarOpen, setLocalCalendarOpen] = useState(false);
  const [showChallenges, setShowChallenges] = useState(false);
  const [activeTier, setActiveTier] = useState<ChallengeTier | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const showStreakModal = localStreakOpen || externalModal === 'streak';
  const showCalendarModal = localCalendarOpen || externalModal === 'calendar';
  const setShowStreakModal = (open: boolean) => {
    setLocalStreakOpen(open);
    if (!open) onCloseExternalModal?.();
  };
  const setShowCalendarModal = (open: boolean) => {
    setLocalCalendarOpen(open);
    if (!open) onCloseExternalModal?.();
  };

  const goalCompleted = versesToday >= settings.dailyVerseGoal;
  const currentSurahMeta = POPULAR_SURAHS.find((s) => s.num === currentSurah) || {
    num: currentSurah,
    name: `Surah ${currentSurah}`,
    verses: 286,
  };

  // Build real Mon..Sun current calendar week with real per-day activity & Salah logs
  const weekDays = useMemo(() => {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    // JS getDay(): Sun=0, Mon=1..Sat=6 -> Mon=0..Sun=6
    const monOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - monOffset);

    return DAY_LABELS.map((meta, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const dateKey = d.toISOString().slice(0, 10);
      const isToday = dateKey === todayIso;
      const isFuture = dateKey > todayIso;
      const logs = isToday ? todayLogs : allLogs[dateKey] || {};
      const act = isToday
        ? { verses: versesToday, seconds: secondsToday, hasanat: hasanatToday, surah: currentSurah, ayah: currentAyah }
        : dailyActivity[dateKey] || { verses: 0, seconds: 0, hasanat: 0 };

      const fardDone = FARD_PRAYERS.filter((p) => logs[p.key] && logs[p.key] !== 'missed').length;
      const quranPct = Math.min(1, act.verses / Math.max(1, settings.dailyVerseGoal));
      const salahPct = fardDone / 5;
      const scorePct = isFuture ? 0 : Math.round((quranPct * 0.45 + salahPct * 0.55) * 100);
      const hasActivity = !isFuture && (act.verses > 0 || fardDone > 0);
      const niceDate = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const dayNum = d.getDate();

      return {
        idx,
        short: meta.short,
        full: meta.full,
        dateKey,
        niceDate,
        dayNum,
        isToday,
        isFuture,
        logs,
        act,
        fardDone,
        scorePct,
        hasActivity,
      };
    });
  }, [allLogs, todayLogs, dailyActivity, versesToday, secondsToday, hasanatToday, currentSurah, currentAyah, settings.dailyVerseGoal]);

  const selectedDay = selectedDayIdx !== null ? weekDays[selectedDayIdx] : null;
  const activeWeekCount = weekDays.filter((d) => d.hasActivity).length;
  const longestStreak = streakDays;
  const goalPct = Math.min(100, Math.round((versesToday / Math.max(1, settings.dailyVerseGoal)) * 100));

  // 14-day journey calendar data (clickable!)
  const recent14Days = useMemo(() => {
    const out = [];
    const now = new Date();
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      const isToday = offset === 0;
      const logs = isToday ? todayLogs : allLogs[key] || {};
      const act = isToday ? { verses: versesToday, hasanat: hasanatToday } : dailyActivity[key] || { verses: 0, hasanat: 0 };
      const fardDone = FARD_PRAYERS.filter((p) => logs[p.key] && logs[p.key] !== 'missed').length;
      out.push({
        key,
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday,
        verses: act.verses,
        fardDone,
        active: act.verses > 0 || fardDone > 0,
      });
    }
    return out;
  }, [allLogs, todayLogs, dailyActivity, versesToday, hasanatToday]);

  const weekTotals = useMemo(() => {
    return weekDays.reduce(
      (acc, d) => ({
        hasanat: acc.hasanat + d.act.hasanat,
        verses: acc.verses + d.act.verses,
        seconds: acc.seconds + d.act.seconds,
      }),
      { hasanat: 0, verses: 0, seconds: 0 }
    );
  }, [weekDays]);

  const allTotals = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    let h = hasanatToday;
    let v = versesToday;
    let s = secondsToday;
    for (const [k, val] of Object.entries(dailyActivity)) {
      if (k === todayIso) continue;
      h += val.hasanat || 0;
      v += val.verses || 0;
      s += val.seconds || 0;
    }
    return { hasanat: h, verses: v, seconds: s };
  }, [dailyActivity, hasanatToday, versesToday, secondsToday]);

  const displayHasanat = metricRange === 'today' ? hasanatToday : metricRange === 'week' ? weekTotals.hasanat : allTotals.hasanat;
  const displayVerses = metricRange === 'today' ? versesToday : metricRange === 'week' ? weekTotals.verses : allTotals.verses;
  const displaySeconds = metricRange === 'today' ? secondsToday : metricRange === 'week' ? weekTotals.seconds : allTotals.seconds;
  const displayPages = Math.floor(displayVerses / 15);

  const fmtDuration = (s: number) => {
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    return m < 60 ? `${m}m ${s % 60}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
  };

  const cyclePrayerStatusForDay = (dateKey: string, prayerKey: string, current?: SalahLogStatus) => {
    const order: SalahLogStatus[] = ['on_time', 'masjid', 'jamaah', 'not_early'];
    const nextIdx = current ? (order.indexOf(current) + 1) % order.length : 0;
    onLogPrayerForDate(dateKey, prayerKey, order[nextIdx]);
  };

  // Challenge sub-view
  if (showChallenges) {
    return (
      <div className="space-y-4 pb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (activeTier ? setActiveTier(null) : setShowChallenges(false))}
            className="w-10 h-10 rounded-full card-glass flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-serif-display text-xl font-bold">
              {activeTier ? activeTier.name : t.quranChallenges}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {activeTier
                ? 'Complete the challenges below to unlock your badges!'
                : '4 tiers · 32 Qur’an habit milestones'}
            </p>
          </div>
        </div>

        {!activeTier ? (
          <div className="space-y-3.5">
            {QURAN_CHALLENGE_TIERS.map((tier) => {
              const done = tier.items.filter((i) => completedChallenges.includes(i.id)).length;
              return (
                <button
                  key={tier.id}
                  onClick={() => setActiveTier(tier)}
                  className="w-full rounded-[26px] p-5 text-left text-white relative overflow-hidden shadow-lg transition-transform active:scale-[0.98] border border-white/10"
                  style={{ background: tier.gradient }}
                >
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-14 h-14 hex-badge bg-white/20 backdrop-blur-md flex items-center justify-center font-arabic text-3xl font-bold shadow-inner">
                      {tier.arabicLetter}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-extrabold">{tier.name}</h3>
                        <span className="text-xs font-bold bg-black/25 px-2.5 py-1 rounded-full">
                          {done}/{tier.items.length}
                        </span>
                      </div>
                      <p className="text-xs text-white/90 mt-1">
                        Complete the challenges below to unlock your badges!
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeTier.items.map((item) => {
              const done = completedChallenges.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="card-glass rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm ${
                        done ? 'bg-emerald-500 text-white' : 'bg-black/5 dark:bg-white/10'
                      }`}
                    >
                      {done ? <Check className="w-5 h-5" /> : item.num}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{item.title}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {item.targetDesc}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleChallenge(item.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                      done
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40'
                        : 'border-slate-300/50 dark:border-white/15 hover:border-violet-400'
                    }`}
                  >
                    {done ? 'Completed ✓' : 'Mark done'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-6">
      {/* 1. Interactive Clickable Mon–Sun Weekly Streak Ribbon + Expandable Day Activity Panel */}
      <div className="space-y-3">
        <div className="grid grid-cols-7 gap-2" role="group" aria-label="Weekly Activity Days">
          {weekDays.map((day) => {
            const isSelected = selectedDayIdx === day.idx;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDayIdx(isSelected ? null : day.idx)}
                aria-label={`${day.full}, ${day.niceDate}${day.isToday ? ' (Today)' : ''}`}
                aria-pressed={isSelected}
                className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold transition-all duration-200 relative ${
                    isSelected
                      ? 'elysia-gradient text-white shadow-[0_8px_22px_-3px_rgba(124,92,252,0.7)] ring-2 ring-amber-300 scale-110'
                      : day.isToday
                      ? 'elysia-gradient text-white shadow-lg ring-2 ring-violet-400/45 scale-105'
                      : day.hasActivity
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40 group-hover:scale-105'
                      : 'card-glass text-slate-400 group-hover:border-violet-400/50 group-hover:scale-105'
                  }`}
                >
                  {day.short}
                  {day.hasActivity && !day.isToday && !isSelected && (
                    <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </div>
                <span
                  className={`text-[9px] font-bold transition ${
                    isSelected || day.isToday
                      ? 'text-violet-600 dark:text-violet-300'
                      : 'opacity-50 group-hover:opacity-90'
                  }`}
                >
                  {day.dayNum}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Day Activity Detail Panel (Airy Pearl-Silk in Day, Velvet Twilight in Night!) */}
        {selectedDay && (
          <div className="card-obsidian elysia-rim rounded-[26px] p-4 space-y-3.5 relative overflow-hidden">
            <div
              className="absolute -right-10 -top-10 w-36 h-36 rounded-full opacity-20 blur-2xl pointer-events-none"
              style={{ background: 'radial-gradient(circle, #7C5CFC 0%, #F59E0B 75%, transparent 100%)' }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="micro-label text-violet-600 dark:text-amber-300">DAY ACTIVITY</span>
                  {selectedDay.isToday && (
                    <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full elysia-pill uppercase">
                      Today
                    </span>
                  )}
                  {selectedDay.isFuture && (
                    <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full surface-tint uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Upcoming
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold mt-0.5">
                  {selectedDay.full} · {selectedDay.niceDate}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDayIdx(null)}
                aria-label="Close day details"
                className="w-8 h-8 rounded-full surface-tint hover:scale-105 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Elysia Glowing Progress Donut + Qur'an Summary */}
            <div className="relative z-10 flex items-center gap-4 surface-tint rounded-2xl p-3.5">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 80 80" className="w-16 h-16 -rotate-90">
                  <defs>
                    <linearGradient id="dayRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7C5CFC" />
                      <stop offset="55%" stopColor="#C068E8" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(124,92,252,0.14)'}
                    strokeWidth="7"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="url(#dayRingGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray="201"
                    strokeDashoffset={Math.round(201 * (1 - selectedDay.scorePct / 100))}
                  />
                </svg>
                <span className="absolute text-xs font-black">{selectedDay.scorePct}%</span>
              </div>

              <div className="flex-1 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Verses
                  </p>
                  <p className="text-sm font-extrabold mt-0.5">{selectedDay.act.verses}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Salah
                  </p>
                  <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">{selectedDay.fardDone}/5</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Hasanat
                  </p>
                  <p className="text-sm font-extrabold text-amber-600 dark:text-amber-300 mt-0.5">
                    {settings.hideHasanat ? '••' : selectedDay.act.hasanat.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* 5 Daily Prayers Breakdown for the Selected Day (Interactive!) */}
            <div className="relative z-10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="micro-label" style={{ color: 'var(--text-muted)' }}>
                  SALAH LOGGED ({selectedDay.full.toUpperCase()})
                </span>
                {!selectedDay.isFuture && (
                  <span className="text-[10px] text-violet-600 dark:text-violet-300 font-semibold">Tap any Salah to update</span>
                )}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FARD_PRAYERS.map((p) => {
                  const st = selectedDay.logs[p.key];
                  const meta = st ? STATUS_META[st] : null;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      disabled={selectedDay.isFuture}
                      onClick={() => cyclePrayerStatusForDay(selectedDay.dateKey, p.key, st)}
                      className={`rounded-xl py-2 px-1 text-center border transition ${
                        selectedDay.isFuture
                          ? 'surface-tint opacity-50 cursor-default'
                          : meta
                          ? `${meta.color} active:scale-95`
                          : 'surface-pill hover:border-violet-400/50 active:scale-95'
                      }`}
                    >
                      <p className="text-[10px] font-extrabold">{p.label}</p>
                      <p className="text-[9px] font-semibold mt-0.5 truncate">
                        {selectedDay.isFuture ? 'Soon' : meta ? meta.short : 'Log +'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedDay.isToday && (
              <button
                type="button"
                onClick={() => onOpenReader(currentSurah, currentAyah, false)}
                className="relative z-10 w-full py-2.5 rounded-xl elysia-pill text-xs font-extrabold text-white shadow flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" /> Continue Today’s Qur’an Session
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. Daily Goal Hero Card — Sunlit Frosted Dawn Horizon in Day Mode, Starlit Twilight in Night Mode */}
      <div className="rounded-[28px] overflow-hidden relative shadow-xl border border-violet-500/15 dark:border-white/10">
        <img
          src={isDark ? '/art/hero-night.jpg' : '/art/hero-dawn.jpg'}
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(16, 21, 44, 0.50) 0%, rgba(18, 24, 48, 0.68) 54%, rgba(16, 21, 42, 0.90) 100%)'
              : 'linear-gradient(180deg, rgba(255, 255, 255, 0.66) 0%, rgba(247, 244, 255, 0.42) 52%, rgba(255, 250, 244, 0.72) 100%)',
          }}
        />
        <div className="relative z-10 p-5 space-y-4">
          {/* Luminous Atmospheric Upper Area */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2
                  className={`text-2xl font-black tracking-tight ${
                    isDark ? 'text-white' : 'text-[#171B34]'
                  }`}
                >
                  Goal
                </h2>
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm ${
                    goalCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'elysia-pill text-white'
                  }`}
                >
                  {goalCompleted ? t.goalCompleted : t.goalInProgress}
                </span>
              </div>
              <p
                className={`text-xs font-bold mt-0.5 ${
                  isDark ? 'text-slate-200' : 'text-[#363E62]'
                }`}
              >
                {t.perDayVerses}
              </p>
              <div
                className={`flex items-center gap-1.5 mt-1 font-black text-base ${
                  isDark ? 'text-white' : 'text-[#171B34]'
                }`}
              >
                <span>
                  {versesToday}/{settings.dailyVerseGoal}
                </span>
                {goalCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                {versesToday > settings.dailyVerseGoal && (
                  <span className="text-xs bg-violet-600 text-white px-1.5 py-0.5 rounded-md">
                    +{versesToday - settings.dailyVerseGoal}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 surface-dock px-3 py-1.5 rounded-full text-xs font-bold shadow-sm">
              <Users className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
              <span>{versesToday > 0 ? 1 : 0} {t.readingLive}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>

          {/* Adaptive Frosted Goal Control Dock — Bright Frosted Alabaster in Day, Velvet Glass in Night */}
          <div className="surface-dock rounded-2xl p-3.5 space-y-2.5 shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold">
              <div className="flex items-center gap-2">
                <span>
                  {currentSurah} {currentSurahMeta.name} | {currentAyah}/{currentSurahMeta.verses}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingGoal(!editingGoal)}
                  className="w-6 h-6 rounded-full surface-tint flex items-center justify-center hover:scale-105 transition"
                  aria-label="Edit daily verse goal"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
              <span className="text-violet-600 dark:text-amber-300 font-extrabold">{goalPct}%</span>
            </div>

            {editingGoal && (
              <div className="flex items-center gap-2 surface-tint p-2 rounded-xl">
                <span className="text-xs font-bold pl-1">Daily goal:</span>
                {[1, 5, 10, 20, 50].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      onUpdateGoal(g);
                      setEditingGoal(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      settings.dailyVerseGoal === g
                        ? 'elysia-pill text-white shadow'
                        : 'surface-pill hover:border-violet-400/50'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            <div className="h-2 rounded-full bg-violet-500/15 dark:bg-white/12 overflow-hidden">
              <div className="h-full rounded-full elysia-pill transition-all duration-300" style={{ width: `${goalPct}%` }} />
            </div>

            <div className="flex justify-between items-center text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <span>{getJuzProgress(currentSurah, currentAyah).juz}/30 Juz</span>
              <button
                type="button"
                onClick={() => setShowStreakModal(true)}
                className="text-amber-600 dark:text-amber-300 hover:underline underline-offset-2 flex items-center gap-1 cursor-pointer font-bold"
              >
                <Flame className="w-3 h-3 fill-amber-500 text-amber-500" /> Keep your {streakDays}d streak alive →
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenReader(currentSurah, currentAyah, false)}
              className="w-full py-3 rounded-xl elysia-gradient text-white font-extrabold text-sm tracking-wide shadow-[0_8px_22px_-4px_rgba(124,92,252,0.52)] hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              {t.readQuran}
            </button>
          </div>
        </div>
      </div>

      {/* 4. MERGED PRAYERLY LIVE CELESTIAL SKY & SALAH TRACKER */}
      <CelestialPrayerSection
        prayer={prayer}
        settings={settings}
        isDark={isDark}
        todayLogs={todayLogs}
        onLogPrayer={onLogPrayer}
        alarms={alarms}
        onUpdateAlarm={onUpdateAlarm}
      />

      {/* 7. Today / Week / All Segmented Control + 2x2 Airy Pearl / Velvet Twilight Metrics Grid */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl card-glass">
          {(['today', 'week', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMetricRange(r)}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                metricRange === r
                  ? 'elysia-pill text-white shadow'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {r === 'today' ? t.today : r === 'week' ? t.week : t.all}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="card-obsidian elysia-rim rounded-3xl p-4 text-center relative overflow-hidden">
            <div
              className="absolute -top-8 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full opacity-20 blur-xl pointer-events-none"
              style={{ background: '#8B5CF6' }}
            />
            <div className="relative z-10 w-11 h-11 mx-auto rounded-2xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center mb-2">
              <Heart className="w-5 h-5 text-violet-600 dark:text-violet-300 fill-violet-500/75" />
            </div>
            <p className="relative z-10 micro-label" style={{ color: 'var(--text-muted)' }}>
              {t.hasanat}
            </p>
            <p className="relative z-10 text-xl font-extrabold mt-1">
              {settings.hideHasanat ? '••••' : displayHasanat.toLocaleString()}
            </p>
          </div>

          <div className="card-obsidian elysia-rim rounded-3xl p-4 text-center relative overflow-hidden">
            <div
              className="absolute -top-8 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full opacity-20 blur-xl pointer-events-none"
              style={{ background: '#38BDF8' }}
            />
            <div className="relative z-10 w-11 h-11 mx-auto rounded-2xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center mb-2">
              <BookOpen className="w-5 h-5 text-sky-600 dark:text-sky-300" />
            </div>
            <p className="relative z-10 micro-label" style={{ color: 'var(--text-muted)' }}>
              {t.verses}
            </p>
            <p className="relative z-10 text-xl font-extrabold mt-1">{String(displayVerses).padStart(2, '0')}</p>
          </div>

          <div className="card-obsidian elysia-rim rounded-3xl p-4 text-center relative overflow-hidden">
            <div
              className="absolute -top-8 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full opacity-20 blur-xl pointer-events-none"
              style={{ background: '#F59E0B' }}
            />
            <div className="relative z-10 w-11 h-11 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center mb-2">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-300" />
            </div>
            <p className="relative z-10 micro-label" style={{ color: 'var(--text-muted)' }}>
              {t.time}
            </p>
            <p className="relative z-10 text-xl font-extrabold mt-1">{fmtDuration(displaySeconds)}</p>
          </div>

          <div className="card-obsidian elysia-rim rounded-3xl p-4 text-center relative overflow-hidden">
            <div
              className="absolute -top-8 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full opacity-20 blur-xl pointer-events-none"
              style={{ background: '#10B981' }}
            />
            <div className="relative z-10 w-11 h-11 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center mb-2">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
            </div>
            <p className="relative z-10 micro-label" style={{ color: 'var(--text-muted)' }}>
              {t.pages}
            </p>
            <p className="relative z-10 text-xl font-extrabold mt-1">{displayPages}</p>
          </div>
        </div>
      </div>

      {/* 8. Quick Surah Chips Card — Soft Sunlit Lavender Silk in Day, Starry Twilight in Night */}
      <div
        className="rounded-3xl p-4 relative overflow-hidden shadow-md border border-violet-500/15 dark:border-white/10"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #21254A 0%, #31265C 60%, #262348 100%)'
            : 'linear-gradient(135deg, #EEEAFF 0%, #E6ECFF 54%, #FFF2E0 100%)',
        }}
      >
        <div className="grid grid-cols-4 gap-2 relative z-10">
          {QUICK_SURAHS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => onOpenReader(q.surah, q.ayah, false)}
              className="py-2 px-1.5 rounded-xl surface-pill hover:border-violet-400/60 text-[11px] font-bold backdrop-blur-md transition truncate shadow-xs"
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* 9. Ayah of the Day Card — Bright Botanical Pearl Dome + Golden Orbital Rings in Day, Starlit Twilight in Night */}
      <div className="card-obsidian elysia-rim rounded-3xl p-5 relative overflow-hidden">
        <img
          src="/art/iman-garden.jpg"
          alt=""
          className={`absolute right-0 top-0 h-full w-44 object-cover pointer-events-none ${
            isDark ? 'opacity-28' : 'opacity-22'
          }`}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(95deg, #161C38 45%, rgba(22,28,56,0.75) 75%, rgba(22,28,56,0.42) 100%)'
              : 'linear-gradient(95deg, rgba(255,255,255,0.96) 44%, rgba(248,245,255,0.80) 76%, rgba(255,249,240,0.52) 100%)',
          }}
        />
        <div className="absolute -right-8 -top-8 w-36 h-36 opacity-40 pointer-events-none">
          <div className="w-full h-full rounded-full border border-amber-500/45 orbit-slow relative">
            <span className="absolute top-1 left-1/2 w-2 h-2 rounded-full bg-amber-400 shadow" />
          </div>
          <div className="absolute inset-5 rounded-full border border-violet-500/45 orbit-reverse" />
          <div className="absolute inset-11 rounded-full bg-gradient-to-br from-amber-300 to-orange-400 opacity-85 shadow-lg" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <span className="micro-label text-violet-600 dark:text-amber-300">{t.ayahOfDay}</span>
            <span className="text-[11px] font-bold surface-pill px-2.5 py-0.5 rounded-full backdrop-blur-md">
              [{dailyVerse ? `${dailyVerse.surah_name} ${dailyVerse.surah_num}:${dailyVerse.ayah_num}` : 'Al-Baqarah 2:273'}]
            </span>
          </div>
          {dailyVerse?.arabic && (
            <p className="font-arabic text-right text-lg mb-2 leading-loose">{dailyVerse.arabic}</p>
          )}
          <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {dailyVerse
              ? lang === 'UR' && dailyVerse.translation_ur
                ? dailyVerse.translation_ur
                : dailyVerse.translation_en
              : '[Charity is] for the poor who have been restricted for the cause of Allah, unable to move about in the land...'}
          </p>
          <div className="mt-3.5 flex gap-2">
            <button
              type="button"
              onClick={() =>
                onOpenAskAdam(
                  `Explain the tafsir and lessons of Surah ${dailyVerse?.surah_name || 'Al-Baqarah'} ${
                    dailyVerse?.surah_num || 2
                  }:${dailyVerse?.ayah_num || 273}`
                )
              }
              className="px-3.5 py-2 rounded-xl elysia-pill text-white text-xs font-bold shadow"
            >
              Ask Adam about this Ayah
            </button>
          </div>
        </div>
      </div>

      {/* 10. Quran Challenges Launcher Card — Bright Pearl Glass Showcase for 3D Hexagonal Jeweled Badges */}
      <button
        type="button"
        onClick={() => setShowChallenges(true)}
        className="w-full card-obsidian elysia-rim rounded-3xl p-5 text-left shadow-md transition active:scale-[0.99] relative overflow-hidden space-y-3.5"
      >
        <div
          className="absolute inset-0 opacity-12 dark:opacity-25 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, #7C5CFC 0%, transparent 55%, #F59E0B 100%)' }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <span className="micro-label text-violet-600 dark:text-amber-300">ACHIEVEMENT BADGES</span>
            <h3 className="font-extrabold text-base mt-0.5">{t.quranChallenges}</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {t.howFar}
            </p>
          </div>
          <span className="text-[11px] font-extrabold elysia-pill px-3 py-1 rounded-full shadow">
            {completedChallenges.length}/32
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-4 gap-2 pt-0.5">
          {[
            { icon: '✦', label: 'Alif', grad: 'linear-gradient(135deg, #7C3AED 0%, #4338CA 100%)' },
            { icon: '☀', label: 'Ba', grad: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)' },
            { icon: '☪', label: 'Ta', grad: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' },
            { icon: '◈', label: 'Tha', grad: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)' },
          ].map((b) => (
            <div key={b.label} className="flex flex-col items-center">
              <div
                className="w-11 h-12 hex-badge flex items-center justify-center text-white text-base font-black shadow-md"
                style={{ background: b.grad }}
              >
                {b.icon}
              </div>
              <span className="text-[9px] font-bold mt-1" style={{ color: 'var(--text-secondary)' }}>
                {b.label} Tier
              </span>
            </div>
          ))}
        </div>
      </button>

      {/* 11. Invite to AskAdam + Bonus Hasanat + Live Counters */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText('Join me on AskAdam — Timeless Wisdom. Intelligent Guidance.');
            setShareCopied(true);
            setTimeout(() => setShareCopied(false), 2000);
          }}
          className="w-full card-glass rounded-3xl p-4 text-left flex items-center justify-between border border-amber-500/25"
        >
          <div>
            <h4 className="font-bold text-sm">Invite to AskAdam</h4>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {shareCopied ? 'Invite link copied — earn ongoing Sadaqah Jariyah!' : 'Share this link and inspire family & friends'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <Share2 className="w-4 h-4" />
          </div>
        </button>

        <div className="card-glass rounded-3xl p-4 flex items-center justify-between">
          <div>
            <p className="micro-label" style={{ color: 'var(--text-muted)' }}>
              Bonus Hasanat
            </p>
            <p className="text-lg font-extrabold mt-0.5">
              {settings.hideHasanat ? '••••' : (completedChallenges.length * 1000).toLocaleString()}
            </p>
          </div>
          <Star className="w-8 h-8 text-amber-400 fill-amber-400" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="card-glass rounded-3xl p-4 text-center">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Verses Read in a day
            </p>
            <p className="text-2xl font-extrabold text-emerald-500 mt-1">{versesToday}</p>
          </div>
          <div className="card-glass rounded-3xl p-4 text-center">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              People Reading Right now
            </p>
            <p className="text-2xl font-extrabold text-violet-500 mt-1">{versesToday > 0 ? 1 : 0}</p>
          </div>
        </div>
      </div>

      {/* INTERACTIVE STREAK & WEEKLY ANALYTICS SHEET (Bright Pearl in Day, Velvet Twilight in Night!) */}
      {showStreakModal && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/45 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-4 pb-24 sm:pb-4 overflow-y-auto"
          onClick={() => setShowStreakModal(false)}
        >
          <div
            className="w-full max-w-sm card-obsidian elysia-rim rounded-[30px] p-5 space-y-4 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-20 blur-2xl pointer-events-none"
              style={{ background: 'radial-gradient(circle, #F59E0B 0%, #7C5CFC 75%, transparent 100%)' }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                  <Flame className="w-6 h-6 text-amber-500 fill-amber-500" />
                </div>
                <div>
                  <span className="micro-label text-amber-600 dark:text-amber-300">WORSHIP STREAK</span>
                  <h4 className="font-extrabold text-lg leading-tight">
                    {streakDays} Day{streakDays === 1 ? '' : 's'} Active
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStreakModal(false)}
                aria-label="Close streak modal"
                className="w-8 h-8 rounded-full surface-tint flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Quick Streak KPIs */}
            <div className="relative z-10 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl surface-tint p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Current
                </p>
                <p className="text-lg font-black text-amber-600 dark:text-amber-300 mt-0.5">{streakDays}d</p>
              </div>
              <div className="rounded-2xl surface-tint p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Best
                </p>
                <p className="text-lg font-black text-violet-600 dark:text-violet-300 mt-0.5">{longestStreak}d</p>
              </div>
              <div className="rounded-2xl surface-tint p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  This Week
                </p>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{activeWeekCount}/7</p>
              </div>
            </div>

            {/* Elysia "FOCUS STREAK" 7-Day Gradient Bar Chart (Clickable Bars!) */}
            <div className="relative z-10 rounded-2xl surface-tint p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="micro-label" style={{ color: 'var(--text-secondary)' }}>
                  THIS WEEK (TAP ANY DAY)
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Consistent
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
                {weekDays.map((d) => {
                  const barPct = d.isFuture ? 14 : Math.max(20, d.scorePct);
                  return (
                    <button
                      key={d.dateKey}
                      type="button"
                      onClick={() => {
                        setSelectedDayIdx(d.idx);
                        setShowStreakModal(false);
                      }}
                      className="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
                    >
                      <div className="w-full max-w-[18px] h-16 rounded-full bg-violet-500/10 dark:bg-white/10 flex items-end overflow-hidden p-[2px]">
                        <div
                          className="w-full rounded-full transition-all duration-300"
                          style={{
                            height: `${barPct}%`,
                            background: d.hasActivity
                              ? 'linear-gradient(180deg, #F59E0B 0%, #C068E8 52%, #7C5CFC 100%)'
                              : 'rgba(148,163,184,0.28)',
                          }}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-extrabold ${
                          d.isToday
                            ? 'w-5 h-5 rounded-full elysia-pill flex items-center justify-center text-white'
                            : 'opacity-65 group-hover:opacity-100'
                        }`}
                      >
                        {d.short}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Today's Requirement Status */}
            <div className="relative z-10 rounded-2xl surface-tint p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Today’s Qur’an Goal</span>
                <span className={`font-extrabold ${goalCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-300'}`}>
                  {versesToday}/{settings.dailyVerseGoal} verses {goalCompleted ? '✓' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Today’s Prayers Logged</span>
                <span className="font-extrabold text-violet-600 dark:text-violet-300">
                  {FARD_PRAYERS.filter((p) => todayLogs[p.key] && todayLogs[p.key] !== 'missed').length}/5 Salah
                </span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowStreakModal(false);
                  onOpenReader(currentSurah, currentAyah, false);
                }}
                className="py-2.5 rounded-2xl elysia-gradient text-white font-extrabold text-xs shadow-lg"
              >
                Read Qur’an
              </button>
              <button
                type="button"
                onClick={() => setShowStreakModal(false)}
                className="py-2.5 rounded-2xl surface-pill font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE 14-DAY JOURNEY CALENDAR MODAL */}
      {showCalendarModal && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/45 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-4 pb-24 sm:pb-4 overflow-y-auto"
          onClick={() => setShowCalendarModal(false)}
        >
          <div
            className="w-full max-w-sm card-obsidian elysia-rim rounded-[30px] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                  <CalendarDays className="w-5 h-5 text-violet-600 dark:text-violet-300" />
                </div>
                <div>
                  <span className="micro-label text-violet-600 dark:text-violet-300">QUR’AN & SALAH JOURNEY</span>
                  <h4 className="font-extrabold text-base">Last 14 Days Activity</h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCalendarModal(false)}
                aria-label="Close calendar"
                className="w-8 h-8 rounded-full surface-tint flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {recent14Days.map((d) => {
                const weekMatch = weekDays.find((w) => w.dateKey === d.key);
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => {
                      if (weekMatch) {
                        setSelectedDayIdx(weekMatch.idx);
                        setShowCalendarModal(false);
                      }
                    }}
                    className={`rounded-2xl py-2 px-1 flex flex-col items-center border transition ${
                      d.isToday
                        ? 'elysia-gradient border-amber-300 text-white shadow'
                        : d.active
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-200'
                        : 'surface-tint opacity-75'
                    }`}
                  >
                    <span className="text-[9px] font-bold opacity-80">{d.weekday.slice(0, 2)}</span>
                    <span className="text-xs font-black mt-0.5">{d.dayNum}</span>
                    <span className="text-[8px] font-bold mt-0.5 opacity-90">
                      {d.fardDone > 0 ? `${d.fardDone}/5` : d.verses > 0 ? `${d.verses}v` : '·'}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-center" style={{ color: 'var(--text-secondary)' }}>
              Tap any day from this week to view or update its Salah & Qur’an log.
            </p>

            <button
              type="button"
              onClick={() => setShowCalendarModal(false)}
              className="w-full py-2.5 rounded-2xl elysia-pill text-white font-bold text-xs"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
