import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CalendarDays, Compass, Flame, Home, Moon, Settings as SettingsIcon, Sun, Users } from 'lucide-react';
import { HomeScreen } from './screens/HomeScreen';
import { ReadingScreen } from './screens/ReadingScreen';
import { AskAdamScreen } from './screens/AskAdamScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AdminPanelScreen } from './screens/AdminPanelScreen';
import { api } from './services/api';
import { TRANSLATIONS } from './i18n/translations';
import {
  ActiveView,
  AppLang,
  AppSettings,
  BottomNavTab,
  ChatMessage,
  Conversation,
  DailyVerseItem,
  DuaItem,
  PrayerPayload,
  SalahLogStatus,
  ThemeMode,
} from './types';

const DEFAULT_SETTINGS: AppSettings = {
  userName: 'Jaan Nisar Ahmed',
  userEmail: 'jaannisar@askadam.app',
  gender: 'male',
  city: 'Dubai · United Arab Emirates',
  lat: 25.2048,
  lng: 55.2708,
  tzOffset: 4,
  method: 'dubai',
  madhab: 'standard',
  use24h: false,
  corrections: {},
  dailyVerseGoal: 5,
  hideHasanat: false,
  hideHasanatDetail: {
    dashboardHasanat: false,
    friendsHasanat: false,
    friendsReadTime: false,
    friendsVerses: false,
  },
  alerts: {
    primaryTime: '08:00',
    secondReminder: false,
    secondTime: '20:30',
  },
  notifications: {
    all: true,
    doseOfQuran: true,
    friends: true,
    reminders: true,
  },
  reciterId: 'Alafasy_128kbps',
  reciterSpeed: 1.0,
  quranScript: 'indopak',
  arabicFontSize: 30,
  arabicBold: false,
  translationFontSize: 14,
  translationBold: false,
  transliterationFontSize: 12,
  transliterationBold: false,
  selectedTranslations: ['English (Saheeh International)'],
  vibrationLevel: 'medium',
  readingTheme: 'ocean_blue',
  showTranslation: true,
  showTransliteration: true,
  showReadingLevels: true,
  showLeaderboard: true,
  autoplay: true,
  autoNext: false,
  periodPauseMode: false,
  saveAudioTranscripts: true,
  widgetPrefs: {
    streakStyle: 'elysia',
    calmShow: 'both',
    calmCardLook: 'purple',
    calmDailyRotate: true,
  },
  leaderboardConsent: { showName: true, showPicture: true, country: 'United Arab Emirates' },
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

// One-time clean Fresh Beginning reset (clears prior demo/test stats while keeping theme & language)
(function ensureFreshStartOnce() {
  try {
    if (!localStorage.getItem('askadam_fresh_start_v1')) {
      const keepTheme = localStorage.getItem('askadam_theme');
      const keepLang = localStorage.getItem('askadam_lang');
      localStorage.clear();
      if (keepTheme) localStorage.setItem('askadam_theme', keepTheme);
      if (keepLang) localStorage.setItem('askadam_lang', keepLang);
      localStorage.setItem('askadam_fresh_start_v1', '1');
    }
  } catch {
    // ignore storage access errors
  }
})();

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadJson<ThemeMode>('askadam_theme', 'light'));
  const [lang, setLang] = useState<AppLang>(() => loadJson<AppLang>('askadam_lang', 'EN'));
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadJson<AppSettings>('askadam_settings', DEFAULT_SETTINGS);
    if (loaded.userName === 'Janab Salih Ahmed') {
      const fixed = { ...loaded, userName: 'Jaan Nisar Ahmed' };
      localStorage.setItem('askadam_settings', JSON.stringify(fixed));
      return fixed;
    }
    return loaded;
  });
  const [headerModal, setHeaderModal] = useState<'none' | 'streak' | 'calendar'>('none');

  const [prayer, setPrayer] = useState<PrayerPayload | null>(null);
  const [duas, setDuas] = useState<DuaItem[]>([]);
  const [dailyVerses, setDailyVerses] = useState<DailyVerseItem[]>([]);

  const [streakDays, setStreakDays] = useState<number>(() => loadJson('askadam_streak', 0));
  const [versesToday, setVersesToday] = useState<number>(() => loadJson('askadam_verses_today', 0));
  const [secondsToday, setSecondsToday] = useState<number>(() => loadJson('askadam_sec_today', 0));
  const [hasanatToday, setHasanatToday] = useState<number>(() => loadJson('askadam_hasanat_today', 0));
  const [currentSurah, setCurrentSurah] = useState<number>(() => loadJson<number>('askadam_cur_surah', 1));
  const [currentAyah, setCurrentAyah] = useState<number>(() => loadJson<number>('askadam_cur_ayah', 1));
  const [completedChallenges, setCompletedChallenges] = useState<string[]>(() => loadJson('askadam_challenges', []));
  const [favourites, setFavourites] = useState<string[]>(() => loadJson('askadam_favs', []));
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadJson('askadam_bookmarks', []));
  const [notes, setNotes] = useState<Record<string, string>>(() => loadJson('askadam_notes', {}));
  const [favDuaIds, setFavDuaIds] = useState<number[]>(() => loadJson('askadam_fav_duas', []));

  const todayKey = new Date().toISOString().slice(0, 10);
  const [allLogs, setAllLogs] = useState<Record<string, Record<string, SalahLogStatus>>>(() =>
    loadJson<Record<string, Record<string, SalahLogStatus>>>('askadam_salah_logs', {})
  );
  const [dailyActivity, setDailyActivity] = useState<
    Record<string, { verses: number; seconds: number; hasanat: number; surah?: number; ayah?: number }>
  >(() => loadJson('askadam_daily_activity', {}));
  const [alarms, setAlarms] = useState<Record<string, { enabled: boolean; offsetMin: number; sound: boolean }>>(() =>
    loadJson('askadam_alarms', {})
  );

  const [habitChecks, setHabitChecks] = useState<Record<string, boolean>>(() =>
    loadJson('askadam_habits', {})
  );
  const [habitStreak, setHabitStreak] = useState<number>(() => loadJson('askadam_habit_streak', 0));
  const [habitBest, setHabitBest] = useState<number>(() => loadJson('askadam_habit_best', 0));
  const [simDayOffset, setSimDayOffset] = useState(0);

  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadJson<Conversation[]>('askadam_convs', [
      { id: 'c_default', title: 'New Conversation with Adam', updatedAt: new Date().toISOString(), messages: [] },
    ])
  );
  const [activeConvId, setActiveConvId] = useState<string>(conversations[0]?.id || 'c_default');
  const [prefillPrompt, setPrefillPrompt] = useState<string | undefined>(undefined);
  const [autoOpenVoice, setAutoOpenVoice] = useState(false);
  const [readerJump, setReaderJump] = useState<{
    surah: number;
    ayah: number;
    meaningMode: boolean;
    source: 'daily_goal' | 'separate' | 'meaning';
  } | null>(null);

  const hourNow = new Date().getHours();
  const isDark = themeMode === 'dark' || (themeMode === 'auto' && (hourNow >= 18 || hourNow < 6));
  const isRtl = lang === 'AR' || lang === 'UR';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    localStorage.setItem('askadam_theme', JSON.stringify(themeMode));
    localStorage.setItem('askadam_lang', JSON.stringify(lang));
  }, [isDark, isRtl, themeMode, lang]);

  useEffect(() => {
    localStorage.setItem('askadam_settings', JSON.stringify(settings));
  }, [settings]);

  const refreshPrayer = useCallback(() => {
    api
      .getPrayerTimes({
        lat: settings.lat,
        lng: settings.lng,
        tz: settings.tzOffset,
        method: settings.method,
        madhab: settings.madhab,
        use24h: settings.use24h,
        corrections: settings.corrections,
      })
      .then(setPrayer)
      .catch(() => {});
  }, [settings.lat, settings.lng, settings.tzOffset, settings.method, settings.madhab, settings.use24h, settings.corrections]);

  const refreshContent = useCallback(() => {
    api.getDuas().then((r) => setDuas(r.duas || [])).catch(() => {});
    api.getDailyVerses().then((r) => setDailyVerses(r.verses || [])).catch(() => {});
  }, []);

  useEffect(() => {
    refreshPrayer();
    refreshContent();
  }, [refreshPrayer, refreshContent]);

  const handleLogPrayerForDate = (dateKey: string, key: string, status: SalahLogStatus) => {
    const next = { ...allLogs, [dateKey]: { ...(allLogs[dateKey] || {}), [key]: status } };
    setAllLogs(next);
    localStorage.setItem('askadam_salah_logs', JSON.stringify(next));
  };

  const handleLogPrayer = (key: string, status: SalahLogStatus) => {
    handleLogPrayerForDate(todayKey, key, status);
  };

  const handleUpdateAlarm = (key: string, cfg: { enabled: boolean; offsetMin: number; sound: boolean }) => {
    const next = { ...alarms, [key]: cfg };
    setAlarms(next);
    localStorage.setItem('askadam_alarms', JSON.stringify(next));
  };

  const handleAppendMessage = (convId: string, msg: ChatMessage) => {
    setConversations((prev) => {
      const next = prev.map((c) => {
        if (c.id !== convId) return c;
        const nextTitle = c.messages.length === 0 && msg.role === 'user' ? msg.text.slice(0, 42) : c.title;
        return { ...c, title: nextTitle, updatedAt: new Date().toISOString(), messages: [...c.messages, msg] };
      });
      if (settings.saveAudioTranscripts || msg.channel !== 'voice') {
        localStorage.setItem('askadam_convs', JSON.stringify(next));
      }
      return next;
    });
  };

  const handleUpdateMessage = (convId: string, msgId: string, patch: Partial<ChatMessage>) => {
    setConversations((prev) => {
      const next = prev.map((c) => {
        if (c.id !== convId) return c;
        return {
          ...c,
          messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
        };
      });
      localStorage.setItem('askadam_convs', JSON.stringify(next));
      return next;
    });
  };

  const handleToggleHabit = (id: string) => {
    const next = { ...habitChecks, [id]: !habitChecks[id] };
    setHabitChecks(next);
    localStorage.setItem('askadam_habits', JSON.stringify(next));
    const done = ['prayers5', 'daily_verse', 'dhikr', 'istighfar100'].filter((k) => next[k]).length;
    if (done === 4) {
      const ns = habitStreak + 1;
      setHabitStreak(ns);
      localStorage.setItem('askadam_habit_streak', JSON.stringify(ns));
      if (ns > habitBest) {
        setHabitBest(ns);
        localStorage.setItem('askadam_habit_best', JSON.stringify(ns));
      }
    }
  };

  const handleResetStatsOnly = () => {
    const statKeys = [
      'askadam_streak',
      'askadam_verses_today',
      'askadam_sec_today',
      'askadam_hasanat_today',
      'askadam_cur_surah',
      'askadam_cur_ayah',
      'askadam_challenges',
      'askadam_salah_logs',
      'askadam_daily_activity',
      'askadam_habits',
      'askadam_habit_streak',
      'askadam_habit_best',
      'askadam_meaning_pos',
      'askadam_surah_memory',
      'askadam_separate_surah',
    ];
    statKeys.forEach((k) => localStorage.removeItem(k));
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith('askadam_nightly_')) localStorage.removeItem(k);
    });
    setVersesToday(0);
    setSecondsToday(0);
    setHasanatToday(0);
    setStreakDays(0);
    setCurrentSurah(1);
    setCurrentAyah(1);
    setCompletedChallenges([]);
    setAllLogs({});
    setDailyActivity({});
    setHabitChecks({});
    setHabitStreak(0);
    setHabitBest(0);
  };

  const handleClearAll = () => {
    localStorage.clear();
    localStorage.setItem('askadam_fresh_start_v1', '1');
    setSettings(DEFAULT_SETTINGS);
    setConversations([{ id: 'c_fresh', title: 'New Conversation with Adam', updatedAt: new Date().toISOString(), messages: [] }]);
    setActiveConvId('c_fresh');
    setVersesToday(0);
    setSecondsToday(0);
    setHasanatToday(0);
    setStreakDays(0);
    setCurrentSurah(1);
    setCurrentAyah(1);
    setCompletedChallenges([]);
    setFavourites([]);
    setBookmarks([]);
    setFavDuaIds([]);
    setAllLogs({});
    setDailyActivity({});
    setHabitChecks({});
    setHabitStreak(0);
    setHabitBest(0);
    setNotes({});
  };

  const activeDailyVerse = dailyVerses.find((v) => v.active === 1) || dailyVerses[0] || null;
  const t = TRANSLATIONS[lang];

  // Section 04: EXACTLY FIVE bottom navigation items with Ask Adam as the 3rd & central elevated 4-point star emblem!
  const FourPointStar = ({ className = 'w-6 h-6' }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
    </svg>
  );

  const bottomNavItems: { id: BottomNavTab; label: string; icon: React.ReactNode; isCenter?: boolean }[] = [
    { id: 'home', label: t.navHome, icon: <Home className="w-[19px] h-[19px]" /> },
    { id: 'reading', label: t.navReading, icon: <BookOpen className="w-[19px] h-[19px]" /> },
    { id: 'ask', label: t.navAsk, icon: <FourPointStar className="w-6 h-6" />, isCenter: true },
    { id: 'explore', label: t.navExplore, icon: <Compass className="w-[19px] h-[19px]" /> },
    { id: 'leaderboard', label: t.navLeaderboard, icon: <Users className="w-[19px] h-[19px]" /> },
  ];

  const handleNavClick = (id: BottomNavTab) => {
    const vibLevel = settings.vibrationLevel || 'medium';
    const vibMs =
      vibLevel === 'off' ? 0 : vibLevel === 'low' ? 6 : vibLevel === 'high' ? 18 : 11;
    if (vibMs > 0 && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(id === 'ask' ? vibMs + 4 : vibMs);
    }
    setView(id);
  };

  const cycleLang = () => {
    const order: AppLang[] = ['EN', 'AR', 'UR', 'HI'];
    setLang(order[(order.indexOf(lang) + 1) % order.length]);
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-start relative">
      {/* Subtle Elysia Ambient Violet-Amber Dawn/Night Aura */}
      <div
        className="fixed inset-0 pointer-events-none opacity-65"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 18% 0%, rgba(124, 92, 252, 0.22), transparent 46%), radial-gradient(circle at 86% 18%, rgba(245, 158, 11, 0.14), transparent 44%)'
            : 'radial-gradient(circle at 14% 0%, rgba(124, 92, 252, 0.10), transparent 48%), radial-gradient(circle at 88% 12%, rgba(245, 158, 11, 0.10), transparent 45%)',
        }}
      />

      {/* Unified Top Header — Clickable JN Avatar (Opens Account Settings) + Greeting on Left + Utilities & Settings on Right */}
      <header className="w-full max-w-[480px] md:max-w-[540px] px-4 pt-3.5 pb-2 flex items-center justify-between gap-2 relative z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setView(view === 'account' ? 'home' : 'account')}
            aria-label="Account Settings"
            title="Account Settings"
            className={`w-10 h-10 rounded-full p-[2px] elysia-gradient shrink-0 hover:scale-105 active:scale-95 transition cursor-pointer ${
              view === 'account'
                ? 'ring-2 ring-violet-500 ring-offset-2 ring-offset-transparent shadow-[0_8px_20px_-4px_rgba(124,92,252,0.65)]'
                : 'shadow-[0_6px_16px_-4px_rgba(124,92,252,0.45)]'
            }`}
          >
            <div className="w-full h-full rounded-full bg-white dark:bg-[#171D36] text-violet-700 dark:text-white font-extrabold text-xs flex items-center justify-center">
              {settings.userName
                .split(' ')
                .filter(Boolean)
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setView('home')}
            className="text-left min-w-0 cursor-pointer"
          >
            <span className="text-[10px] font-semibold block leading-tight truncate" style={{ color: 'var(--text-muted)' }}>
              {lang === 'EN' ? 'Assalamu Alaikum' : t.greeting}
            </span>
            <span className="font-extrabold text-sm tracking-tight block leading-tight truncate">
              {settings.userName}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setView('home');
              setHeaderModal('calendar');
            }}
            aria-label="My Qur'an Journey Calendar"
            title="Journey Calendar"
            className="w-8 h-8 rounded-full card-glass flex items-center justify-center hover:scale-105 active:scale-95 transition"
          >
            <CalendarDays className="w-4 h-4 text-violet-600 dark:text-violet-300" />
          </button>

          <button
            type="button"
            onClick={() => {
              setView('home');
              setHeaderModal('streak');
            }}
            aria-label="Daily Streak Insights"
            title="Daily Streak"
            className="h-8 px-2.5 rounded-full card-glass border border-amber-500/30 flex items-center gap-1 hover:scale-105 active:scale-95 transition"
          >
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="font-extrabold text-[11px]">{streakDays}</span>
          </button>

          <button
            type="button"
            onClick={() => setThemeMode(isDark ? 'light' : 'dark')}
            aria-label="Toggle Day or Night Mode"
            title={isDark ? t.dayMode : t.nightMode}
            className="w-8 h-8 rounded-full card-glass flex items-center justify-center hover:scale-105 transition"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
          </button>

          <button
            type="button"
            onClick={cycleLang}
            className="h-8 px-2 rounded-full card-glass text-[10px] font-extrabold hover:scale-105 transition"
            title="Switch English / Arabic / Urdu / Hindi"
          >
            {lang}
          </button>

          {/* Relocated Minimal Settings Icon (Top-Right Corner — Section 04!) */}
          <button
            type="button"
            onClick={() => setView(view === 'settings' ? 'home' : 'settings')}
            aria-label="Settings"
            title="Settings"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              view === 'settings' || view === 'admin'
                ? 'elysia-gradient text-white shadow-md'
                : 'card-glass hover:scale-105'
            }`}
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Responsive App Viewport */}
      <main className="w-full max-w-[480px] md:max-w-[540px] flex-1 px-4 pt-2 pb-28 relative z-10">
        {view === 'admin' ? (
          <AdminPanelScreen
            onClose={() => setView('settings')}
            duas={duas}
            dailyVerses={dailyVerses}
            onRefreshContent={refreshContent}
          />
        ) : view === 'settings' || view === 'account' ? (
          <SettingsScreen
            key={view === 'account' ? 'account-only' : 'settings-hub'}
            entryMode={view === 'account' ? 'account' : 'main'}
            onExitAccountOnly={() => setView('home')}
            settings={settings}
            onChangeSettings={setSettings}
            themeMode={themeMode}
            onChangeTheme={setThemeMode}
            lang={lang}
            onChangeLang={setLang}
            favourites={favourites}
            bookmarks={bookmarks}
            notes={notes}
            onJumpToVerse={(surah, ayah) => {
              setReaderJump({ surah, ayah, meaningMode: false, source: 'separate' });
              setView('reading');
            }}
            onResetStatsOnly={handleResetStatsOnly}
            onClearAllData={handleClearAll}
            onOpenAdmin={() => setView('admin')}
          />
        ) : view === 'home' ? (
          <HomeScreen
            settings={settings}
            lang={lang}
            isDark={isDark}
            prayer={prayer}
            todayLogs={allLogs[todayKey] || {}}
            allLogs={allLogs}
            dailyActivity={dailyActivity}
            onLogPrayer={handleLogPrayer}
            onLogPrayerForDate={handleLogPrayerForDate}
            alarms={alarms}
            onUpdateAlarm={handleUpdateAlarm}
            streakDays={streakDays}
            versesToday={versesToday}
            secondsToday={secondsToday}
            hasanatToday={hasanatToday}
            currentSurah={currentSurah}
            currentAyah={currentAyah}
            dailyVerse={activeDailyVerse}
            completedChallenges={completedChallenges}
            onToggleChallenge={(id) => {
              const next = completedChallenges.includes(id)
                ? completedChallenges.filter((x) => x !== id)
                : [...completedChallenges, id];
              setCompletedChallenges(next);
              localStorage.setItem('askadam_challenges', JSON.stringify(next));
            }}
            onOpenReader={(surah = currentSurah, ayah = currentAyah, meaningMode = false) => {
              const isDailyGoal = !meaningMode && surah === currentSurah && ayah === currentAyah;
              setReaderJump({
                surah,
                ayah,
                meaningMode,
                source: meaningMode ? 'meaning' : isDailyGoal ? 'daily_goal' : 'separate',
              });
              setView('reading');
            }}
            onOpenAskAdam={(prefill, startVoice = false) => {
              if (prefill) setPrefillPrompt(prefill);
              if (startVoice) setAutoOpenVoice(true);
              setView('ask');
            }}
            onUpdateGoal={(g) => setSettings({ ...settings, dailyVerseGoal: g })}
            externalModal={headerModal}
            onCloseExternalModal={() => setHeaderModal('none')}
          />
        ) : view === 'reading' ? (
          <ReadingScreen
            settings={settings}
            lang={lang}
            isDark={isDark}
            initialReaderOpen={readerJump}
            onClearInitial={() => setReaderJump(null)}
            favourites={favourites}
            bookmarks={bookmarks}
            notes={notes}
            onToggleFav={(k) => {
              const next = favourites.includes(k) ? favourites.filter((x) => x !== k) : [...favourites, k];
              setFavourites(next);
              localStorage.setItem('askadam_favs', JSON.stringify(next));
            }}
            onToggleBookmark={(k) => {
              const next = bookmarks.includes(k) ? bookmarks.filter((x) => x !== k) : [...bookmarks, k];
              setBookmarks(next);
              localStorage.setItem('askadam_bookmarks', JSON.stringify(next));
            }}
            onSaveNote={(k, n) => {
              const next = { ...notes, [k]: n };
              setNotes(next);
              localStorage.setItem('askadam_notes', JSON.stringify(next));
            }}
            onVerseCompleted={(sec, s, a, updateDailyGoalPos = false) => {
              const nv = versesToday + 1;
              const ns = secondsToday + Math.max(3, sec);
              const nh = hasanatToday + 450;
              setVersesToday(nv);
              setSecondsToday(ns);
              setHasanatToday(nh);
              if (streakDays === 0) {
                setStreakDays(1);
                localStorage.setItem('askadam_streak', '1');
              }
              if (updateDailyGoalPos) {
                setCurrentSurah(s);
                setCurrentAyah(a);
                localStorage.setItem('askadam_cur_surah', JSON.stringify(s));
                localStorage.setItem('askadam_cur_ayah', JSON.stringify(a));
              }
              setDailyActivity((prev) => {
                const updated = {
                  ...prev,
                  [todayKey]: {
                    verses: nv,
                    seconds: ns,
                    hasanat: nh,
                    surah: updateDailyGoalPos ? s : currentSurah,
                    ayah: updateDailyGoalPos ? a : currentAyah,
                  },
                };
                localStorage.setItem('askadam_daily_activity', JSON.stringify(updated));
                return updated;
              });
              localStorage.setItem('askadam_verses_today', JSON.stringify(nv));
              localStorage.setItem('askadam_sec_today', JSON.stringify(ns));
              localStorage.setItem('askadam_hasanat_today', JSON.stringify(nh));
            }}
            onSyncQuranPos={(s, a) => {
              setCurrentSurah(s);
              setCurrentAyah(a);
              localStorage.setItem('askadam_cur_surah', JSON.stringify(s));
              localStorage.setItem('askadam_cur_ayah', JSON.stringify(a));
            }}
            onOpenSettings={() => setView('settings')}
            onAskAboutVerse={(prompt) => {
              setPrefillPrompt(prompt);
              setView('ask');
            }}
          />
        ) : view === 'ask' ? (
          <AskAdamScreen
            lang={lang}
            onChangeLang={setLang}
            conversations={conversations}
            activeConvId={activeConvId}
            onSelectConv={setActiveConvId}
            onNewConv={() => {
              const nc: Conversation = {
                id: `c_${Date.now()}`,
                title: 'New Conversation with Adam',
                updatedAt: new Date().toISOString(),
                messages: [],
              };
              const next = [nc, ...conversations];
              setConversations(next);
              setActiveConvId(nc.id);
              localStorage.setItem('askadam_convs', JSON.stringify(next));
            }}
            onDeleteConv={(id) => {
              const next = conversations.filter((c) => c.id !== id);
              setConversations(next);
              if (activeConvId === id && next[0]) setActiveConvId(next[0].id);
              localStorage.setItem('askadam_convs', JSON.stringify(next));
            }}
            onAppendMessage={handleAppendMessage}
            onUpdateMessage={handleUpdateMessage}
            prefillPrompt={prefillPrompt}
            onConsumePrefill={() => setPrefillPrompt(undefined)}
            autoOpenVoice={autoOpenVoice}
            onConsumeAutoVoice={() => setAutoOpenVoice(false)}
          />
        ) : view === 'explore' ? (
          <ExploreScreen
            settings={settings}
            lang={lang}
            prayer={prayer}
            allLogs={allLogs}
            duas={duas}
            favDuaIds={favDuaIds}
            onToggleFavDua={(id) => {
              const next = favDuaIds.includes(id) ? favDuaIds.filter((x) => x !== id) : [...favDuaIds, id];
              setFavDuaIds(next);
              localStorage.setItem('askadam_fav_duas', JSON.stringify(next));
            }}
            habitChecks={habitChecks}
            onToggleHabit={handleToggleHabit}
            habitStreak={habitStreak}
            habitBest={habitBest}
            simDayOffset={simDayOffset}
            onSimulateNextDay={() => {
              setSimDayOffset((o) => o + 1);
              setHabitChecks({});
            }}
            onResetSimDay={() => setSimDayOffset(0)}
          />
        ) : (
          <LeaderboardScreen
            settings={settings}
            userHasanat={hasanatToday}
            onUpdateConsent={(c) => setSettings({ ...settings, leaderboardConsent: c })}
          />
        )}
      </main>

      {/* Redesigned 5-Item Bottom Navigation Bar (Home | Reading | ASK ADAM [Elevated Center] | Explore | Board) */}
      <nav
        aria-label="Primary Navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex justify-center px-3 pb-3 pt-1 pointer-events-none"
      >
        <div
          className="pointer-events-auto w-full max-w-[464px] md:max-w-[520px] rounded-[28px] px-2.5 py-2 grid grid-cols-5 items-end shadow-2xl border"
          style={{
            background: 'var(--nav-bg)',
            borderColor: 'var(--border-subtle)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          {bottomNavItems.map((item) => {
            const active = view === item.id;
            if (item.isCenter) {
              // Central Ask Adam 4-Point Star Emblem: ~30% larger, elevated above baseline, Elysia violet-amber signature glow
              return (
                <div key={item.id} className="flex flex-col items-center -mt-6">
                  <button
                    onClick={() => handleNavClick(item.id)}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 border-2 active:scale-95 elysia-gradient text-white ${
                      active
                        ? 'scale-105 border-amber-200/90 shadow-[0_10px_28px_-4px_rgba(124,92,252,0.65)]'
                        : 'border-white/85 dark:border-[#13182B] shadow-[0_8px_22px_-4px_rgba(124,92,252,0.45)] hover:scale-105'
                    }`}
                  >
                    {item.icon}
                  </button>
                  <span
                    className={`text-[10px] font-extrabold mt-1 tracking-tight leading-none ${
                      active ? 'text-violet-600 dark:text-violet-300' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all duration-150 active:scale-95 ${
                  active ? 'text-violet-600 dark:text-violet-400' : 'opacity-55 hover:opacity-100'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-bold mt-1 leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
