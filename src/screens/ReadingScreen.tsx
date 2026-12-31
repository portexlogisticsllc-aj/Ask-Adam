import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Edit3,
  Heart,
  Pause,
  Play,
  Repeat,
  Search,
  Settings as SettingsIcon,
  Share2,
  X,
} from 'lucide-react';
import {
  ALL_JUZ,
  ALL_SURAHS,
  BUILTIN_VERSES,
  POPULAR_SURAHS,
  QUICK_ACCESS_SURAH_NUMS,
  READING_LEVELS,
  RECITERS,
  getJuzProgress,
} from '../data/quranData';
import { TRANSLATIONS } from '../i18n/translations';
import { api } from '../services/api';
import { AppLang, AppSettings } from '../types';
import { READING_THEMES } from './SettingsScreen';

type ReaderSessionMode = 'daily_goal' | 'separate' | 'meaning' | 'nightly';

interface Props {
  settings: AppSettings;
  lang: AppLang;
  isDark: boolean;
  initialReaderOpen?: {
    surah: number;
    ayah: number;
    meaningMode: boolean;
    source: 'daily_goal' | 'separate' | 'meaning';
  } | null;
  onClearInitial: () => void;
  favourites: string[];
  bookmarks: string[];
  notes: Record<string, string>;
  onToggleFav: (key: string) => void;
  onToggleBookmark: (key: string) => void;
  onSaveNote: (key: string, note: string) => void;
  onVerseCompleted: (secondsElapsed: number, surah: number, ayah: number, updateDailyGoalPos?: boolean) => void;
  onSyncQuranPos: (surah: number, ayah: number) => void;
  onOpenSettings: () => void;
  onAskAboutVerse: (prompt: string) => void;
}

// Authentic Sunnah Nightly Recitations = 48 verses total:
// Ayat al-Kursi (1) + Last 2 of Al-Baqarah (2) + Surah Al-Mulk (30) + Al-Ikhlas (4) + Al-Falaq (5) + An-Nas (6) = 48
const NIGHTLY_PLAYLIST: { surah: number; ayah: number; label: string }[] = [
  { surah: 2, ayah: 255, label: 'Ayat al-Kursi' },
  { surah: 2, ayah: 285, label: 'Al-Baqarah (Last 2)' },
  { surah: 2, ayah: 286, label: 'Al-Baqarah (Last 2)' },
  ...Array.from({ length: 30 }, (_, i) => ({ surah: 67, ayah: i + 1, label: 'Surah Al-Mulk' })),
  ...Array.from({ length: 4 }, (_, i) => ({ surah: 112, ayah: i + 1, label: 'Surah Al-Ikhlas' })),
  ...Array.from({ length: 5 }, (_, i) => ({ surah: 113, ayah: i + 1, label: 'Surah Al-Falaq' })),
  ...Array.from({ length: 6 }, (_, i) => ({ surah: 114, ayah: i + 1, label: 'Surah An-Nas' })),
];

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const ReadingScreen: React.FC<Props> = ({
  settings,
  lang,
  isDark,
  initialReaderOpen,
  onClearInitial,
  favourites,
  bookmarks,
  notes,
  onToggleFav,
  onToggleBookmark,
  onSaveNote,
  onVerseCompleted,
  onSyncQuranPos,
  onOpenSettings,
  onAskAboutVerse,
}) => {
  const [subView, setSubView] = useState<'hub' | 'reader' | 'favourites' | 'bookmarks'>('hub');
  const [sessionMode, setSessionMode] = useState<ReaderSessionMode>('separate');

  // 1. ISOLATED Per-Surah Memory & Separate Reading Hub Picker Memory (Fresh start at Surah 1:1)
  const [surahMemory, setSurahMemory] = useState<Record<number, number>>(() =>
    readLocalJson<Record<number, number>>('askadam_surah_memory', {})
  );
  const [hubSurah, setHubSurah] = useState<number>(() => readLocalJson<number>('askadam_separate_surah', 1));
  const [hubAyah, setHubAyah] = useState<number>(() => {
    const savedSurah = readLocalJson<number>('askadam_separate_surah', 1);
    const mem = readLocalJson<Record<number, number>>('askadam_surah_memory', {});
    return mem[savedSurah] || 1;
  });

  // 2. ISOLATED Daily Goal Session Position (only used when opened from Home's "Read Qur'an")
  const [dailyPos, setDailyPos] = useState<{ surah: number; ayah: number }>({ surah: 1, ayah: 1 });

  // 3. ISOLATED Meaning Challenge Memory
  const [meaningPos, setMeaningPos] = useState<{ surah: number; ayah: number }>(() =>
    readLocalJson<{ surah: number; ayah: number }>('askadam_meaning_pos', { surah: 1, ayah: 1 })
  );
  const [meaningFullMushafToggle, setMeaningFullMushafToggle] = useState(false);

  // 4. ISOLATED Nightly Recitations Memory (strictly scoped to Nightly Recitations only!)
  const todayKey = new Date().toISOString().slice(0, 10);
  const nightlyStorageKey = `askadam_nightly_${todayKey}`;
  const nightlyIdxKey = `askadam_nightly_idx_${todayKey}`;
  const [nightlyCompletedKeys, setNightlyCompletedKeys] = useState<string[]>(() =>
    readLocalJson<string[]>(nightlyStorageKey, [])
  );
  const [nightlyIdx, setNightlyIdx] = useState<number>(() => {
    const saved = readLocalJson<number>(nightlyIdxKey, 0);
    return Math.max(0, Math.min(NIGHTLY_PLAYLIST.length - 1, saved));
  });

  // Active Surah & Ayah derived STRICTLY from the current isolated sessionMode!
  const activePos = useMemo(() => {
    if (sessionMode === 'nightly') {
      const item = NIGHTLY_PLAYLIST[nightlyIdx] || NIGHTLY_PLAYLIST[0];
      return { surah: item.surah, ayah: item.ayah };
    }
    if (sessionMode === 'meaning') {
      return meaningPos;
    }
    if (sessionMode === 'daily_goal') {
      return dailyPos;
    }
    return { surah: hubSurah, ayah: hubAyah };
  }, [sessionMode, nightlyIdx, meaningPos, dailyPos, hubSurah, hubAyah]);

  const activeSurah = activePos.surah;
  const activeAyah = activePos.ayah;
  const isMeaningView = sessionMode === 'meaning' && !meaningFullMushafToggle;

  const [corpusVerses, setCorpusVerses] = useState<{ ayah_num: number; translation_en: string; surah_name: string }[]>([]);
  const [liveArabic, setLiveArabic] = useState<Record<string, string>>({});
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionVerses, setSessionVerses] = useState(0);
  const [sessionHasanat, setSessionHasanat] = useState(0);
  const [levelIdx, setLevelIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopAyah, setLoopAyah] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [navSheetOpen, setNavSheetOpen] = useState(false);
  const [navSheetTab, setNavSheetTab] = useState<'juz' | 'chapter'>('chapter');
  const [chapterSearch, setChapterSearch] = useState('');
  const [pendingJump, setPendingJump] = useState<{ surah: number; ayah: number; label: string } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const saveSurahMemory = (surahNum: number, ayahNum: number) => {
    setSurahMemory((prev) => {
      const next = { ...prev, [surahNum]: ayahNum };
      localStorage.setItem('askadam_surah_memory', JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    if (initialReaderOpen) {
      if (initialReaderOpen.source === 'meaning' || initialReaderOpen.meaningMode) {
        setSessionMode('meaning');
        setMeaningFullMushafToggle(false);
      } else if (initialReaderOpen.source === 'daily_goal') {
        setDailyPos({ surah: initialReaderOpen.surah, ayah: initialReaderOpen.ayah });
        setSessionMode('daily_goal');
      } else {
        // Quick Surah jump from Home: open in separate Surah mode & save to that Surah's memory without overwriting Daily Goal!
        setHubSurah(initialReaderOpen.surah);
        setHubAyah(initialReaderOpen.ayah);
        localStorage.setItem('askadam_separate_surah', JSON.stringify(initialReaderOpen.surah));
        saveSurahMemory(initialReaderOpen.surah, initialReaderOpen.ayah);
        setSessionMode('separate');
      }
      setSubView('reader');
      onClearInitial();
    }
  }, [initialReaderOpen, onClearInitial]);

  useEffect(() => {
    api
      .getSurahVerses(activeSurah)
      .then((res) => setCorpusVerses(res.verses || []))
      .catch(() => setCorpusVerses([]));
  }, [activeSurah]);

  useEffect(() => {
    if (subView !== 'reader') return;
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [subView]);

  const hubSurahMeta = POPULAR_SURAHS.find((s) => s.num === hubSurah) || {
    num: hubSurah,
    name: `Surah ${hubSurah}`,
    arabic: '',
    meaning: '',
    verses: 286,
    juz: 1,
    revelation: 'Makki' as const,
  };

  const surahMeta = POPULAR_SURAHS.find((s) => s.num === activeSurah) || {
    num: activeSurah,
    name: corpusVerses[0]?.surah_name || `Surah ${activeSurah}`,
    arabic: '',
    meaning: '',
    verses: Math.max(corpusVerses.length, 7),
    juz: 1,
    revelation: 'Makki' as const,
  };

  const builtin = BUILTIN_VERSES.find((v) => v.surah === activeSurah && v.ayah === activeAyah);
  const fromCorpus = corpusVerses.find((v) => v.ayah_num === activeAyah);
  const ayahKey = `${activeSurah}:${activeAyah}`;

  // Fetch verified Unicode Arabic for any of the 6,236 verses not in offline BUILTIN_VERSES
  useEffect(() => {
    if (subView !== 'reader' || builtin?.arabic || liveArabic[ayahKey]) return;
    let active = true;
    fetch(`https://api.alquran.cloud/v1/ayah/${activeSurah}:${activeAyah}/quran-uthmani`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (active && j?.data?.text) {
          setLiveArabic((prev) => ({ ...prev, [ayahKey]: j.data.text }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [subView, activeSurah, activeAyah, ayahKey, builtin?.arabic, liveArabic]);

  const arabicText = builtin?.arabic || liveArabic[ayahKey] || '';
  const isFav = favourites.includes(ayahKey);
  const isBookmarked = bookmarks.includes(ayahKey);
  const activeLevel = READING_LEVELS[levelIdx] || READING_LEVELS[0];
  const levelCountdown = Math.max(0, activeLevel.minutes * 60 - sessionSeconds);

  const nightlyDoneCount = nightlyCompletedKeys.length;
  const nightlyPct = Math.min(100, Math.round((nightlyDoneCount / NIGHTLY_PLAYLIST.length) * 100));

  const versesLeftInSurah = Math.max(0, surahMeta.verses - activeAyah);
  const juzInfo = useMemo(() => getJuzProgress(activeSurah, activeAyah), [activeSurah, activeAyah]);
  const hubJuzInfo = useMemo(() => getJuzProgress(hubSurah, hubAyah), [hubSurah, hubAyah]);

  const filteredChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return ALL_SURAHS;
    return ALL_SURAHS.filter(
      (s) =>
        String(s.num) === q ||
        s.name.toLowerCase().includes(q) ||
        s.meaning.toLowerCase().includes(q) ||
        s.arabic.includes(q)
    );
  }, [chapterSearch]);

  const openNavSheet = (initialTab: 'juz' | 'chapter') => {
    setNavSheetTab(initialTab);
    setChapterSearch('');
    setPendingJump(null);
    setNavSheetOpen(true);
  };

  const executeJump = (surah: number, ayah: number) => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    if (subView === 'reader') {
      if (sessionMode === 'meaning') {
        const nextPos = { surah, ayah };
        setMeaningPos(nextPos);
        localStorage.setItem('askadam_meaning_pos', JSON.stringify(nextPos));
      } else if (sessionMode === 'daily_goal') {
        setDailyPos({ surah, ayah });
        setHubSurah(surah);
        setHubAyah(ayah);
        localStorage.setItem('askadam_separate_surah', JSON.stringify(surah));
        saveSurahMemory(surah, ayah);
        onSyncQuranPos(surah, ayah);
      } else {
        setHubSurah(surah);
        setHubAyah(ayah);
        localStorage.setItem('askadam_separate_surah', JSON.stringify(surah));
        saveSurahMemory(surah, ayah);
        onSyncQuranPos(surah, ayah);
        if (sessionMode === 'nightly') setSessionMode('separate');
      }
    } else {
      setHubSurah(surah);
      setHubAyah(ayah);
      localStorage.setItem('askadam_separate_surah', JSON.stringify(surah));
      saveSurahMemory(surah, ayah);
      onSyncQuranPos(surah, ayah);
    }
    setPendingJump(null);
    setNavSheetOpen(false);
  };

  const requestJump = (surah: number, ayah: number, label: string) => {
    if (subView === 'reader' && (surah !== activeSurah || ayah !== activeAyah)) {
      setPendingJump({ surah, ayah, label });
    } else {
      executeJump(surah, ayah);
    }
  };

  const renderJuzChapterSheet = () => {
    if (!navSheetOpen) return null;
    const currentDisplayJuz = subView === 'reader' ? juzInfo.juz : hubJuzInfo.juz;
    const currentDisplaySurah = subView === 'reader' ? activeSurah : hubSurah;

    return (
      <div
        className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-end justify-center"
        onClick={() => {
          setPendingJump(null);
          setNavSheetOpen(false);
        }}
      >
        <div
          className="w-full max-w-[480px] md:max-w-[540px] h-[82vh] rounded-t-[30px] shadow-2xl flex flex-col overflow-hidden border-t"
          style={{ background: 'var(--bg-surface-solid)', borderColor: 'var(--border-subtle)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Drag Handle + Close */}
          <div className="pt-2.5 pb-1 px-5 flex items-center justify-between">
            <div className="w-8" />
            <div className="w-11 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
            <button
              type="button"
              onClick={() => {
                setPendingJump(null);
                setNavSheetOpen(false);
              }}
              aria-label="Close Juz and Chapter selector"
              className="w-8 h-8 rounded-full surface-tint flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Two Tabs: Juz | Chapter (Exact Video Layout!) */}
          <div className="px-5 pt-1 pb-3">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl surface-tint">
              <button
                type="button"
                onClick={() => setNavSheetTab('juz')}
                className={`py-2.5 rounded-xl text-sm font-bold transition ${
                  navSheetTab === 'juz'
                    ? 'bg-violet-500/18 text-violet-700 dark:text-violet-200 border border-violet-500/35 shadow-2xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                Juz
              </button>
              <button
                type="button"
                onClick={() => setNavSheetTab('chapter')}
                className={`py-2.5 rounded-xl text-sm font-bold transition ${
                  navSheetTab === 'chapter'
                    ? 'bg-violet-500/18 text-violet-700 dark:text-violet-200 border border-violet-500/35 shadow-2xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                Chapter
              </button>
            </div>

            {navSheetTab === 'chapter' && (
              <div className="mt-3 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border border-violet-400/50 bg-transparent">
                <Search className="w-4 h-4 opacity-55 shrink-0" />
                <input
                  type="text"
                  value={chapterSearch}
                  onChange={(e) => setChapterSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent text-sm font-medium outline-none"
                />
                {chapterSearch && (
                  <button
                    type="button"
                    onClick={() => setChapterSearch('')}
                    className="opacity-60 hover:opacity-100"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable List: Juz 1..30 OR Chapter 1..114 */}
          <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-2.5">
            {navSheetTab === 'juz' ? (
              ALL_JUZ.map((j) => {
                const isActive = j.num === currentDisplayJuz;
                return (
                  <button
                    key={j.num}
                    type="button"
                    onClick={() => requestJump(j.startSurah, j.startAyah, `Juz ${j.num}`)}
                    className={`w-full px-4 py-4 rounded-2xl text-left text-sm font-bold transition flex items-center justify-between ${
                      isActive
                        ? 'bg-violet-500/12 border-2 border-violet-500/65 text-violet-700 dark:text-violet-200 shadow-xs'
                        : 'surface-tint hover:border-violet-400/45'
                    }`}
                  >
                    <span>Juz {j.num}</span>
                  </button>
                );
              })
            ) : filteredChapters.length === 0 ? (
              <p className="text-center text-xs py-8" style={{ color: 'var(--text-muted)' }}>
                No chapters matched "{chapterSearch}".
              </p>
            ) : (
              filteredChapters.map((s) => {
                const isActive = s.num === currentDisplaySurah;
                const savedAyah = surahMemory[s.num];
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => requestJump(s.num, savedAyah || 1, `${s.num}. ${s.name}`)}
                    className={`w-full px-4 py-3.5 rounded-2xl text-left transition flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-violet-500/12 border-2 border-violet-500/65 text-violet-700 dark:text-violet-200 shadow-xs'
                        : 'surface-tint hover:border-violet-400/45'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">
                        {s.num}. {s.name}
                      </p>
                      <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        {s.meaning}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold" style={{ color: isActive ? undefined : 'var(--text-secondary)' }}>
                        {s.verses} Verses
                      </p>
                      {savedAyah ? (
                        <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Saved v.{savedAyah}
                        </p>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Position Switch Reminder Confirmation Modal (Exact Video Frame 00:18!) */}
        {pendingJump && (
          <div
            className="fixed inset-0 z-[80] bg-black/45 backdrop-blur-xs flex items-center justify-center p-6"
            onClick={(e) => {
              e.stopPropagation();
              setPendingJump(null);
            }}
          >
            <div
              className="w-full max-w-xs rounded-[28px] p-6 text-center shadow-2xl border space-y-5"
              style={{ background: 'var(--bg-surface-solid)', borderColor: 'var(--border-subtle)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm font-semibold leading-relaxed">
                Reminder 💜 Please make a note of your current position in case you forget!
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPendingJump(null)}
                  className="py-2.5 rounded-2xl border border-slate-300 dark:border-white/25 font-bold text-sm hover:opacity-80 transition"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={() => executeJump(pendingJump.surah, pendingJump.ayah)}
                  className="py-2.5 rounded-2xl bg-violet-500 hover:bg-violet-600 text-white font-bold text-sm shadow-md transition"
                >
                  Yes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const startNightlyRecitations = () => {
    // Strictly resumes ONLY Nightly Recitations memory — NEVER alters hubSurah, surahMemory, or Daily Goal!
    const firstUnreadIdx = NIGHTLY_PLAYLIST.findIndex(
      (item) => !nightlyCompletedKeys.includes(`${item.surah}:${item.ayah}`)
    );
    const resumeIdx = firstUnreadIdx >= 0 ? firstUnreadIdx : nightlyIdx;
    setNightlyIdx(resumeIdx);
    localStorage.setItem(nightlyIdxKey, JSON.stringify(resumeIdx));
    setSessionMode('nightly');
    setSubView('reader');
  };

  const startMeaningChallenge = () => {
    // Strictly resumes ONLY Meaning Challenge memory!
    setMeaningFullMushafToggle(false);
    setSessionMode('meaning');
    setSubView('reader');
  };

  const playRecitation = () => {
    const reciter = RECITERS.find((r) => r.id === settings.reciterId) || RECITERS[0];
    const sPad = String(activeSurah).padStart(3, '0');
    const aPad = String(activeAyah).padStart(3, '0');
    const url = `${reciter.audioBase}/${sPad}${aPad}.mp3`;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    const audio = new Audio(url);
    audio.playbackRate = settings.reciterSpeed;
    audio.loop = loopAyah;
    audio.onended = () => {
      setIsPlaying(false);
      if (settings.autoNext && !loopAyah) handleNext();
    };
    audio.onerror = () => setIsPlaying(false);
    audioRef.current = audio;
    audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const handleNext = () => {
    const lettersEst = builtin?.arabic.length || 65;
    const earned = lettersEst * 10;
    setSessionVerses((v) => v + 1);
    setSessionHasanat((h) => h + earned);

    if (sessionMode === 'nightly') {
      // ONLY updates Nightly Recitations memory (never touches Qur'an Surah memory or Daily Goal position!)
      if (!nightlyCompletedKeys.includes(ayahKey)) {
        const nextDone = [...nightlyCompletedKeys, ayahKey];
        setNightlyCompletedKeys(nextDone);
        localStorage.setItem(nightlyStorageKey, JSON.stringify(nextDone));
      }
      onVerseCompleted(5, activeSurah, activeAyah, false);
      if (nightlyIdx + 1 < NIGHTLY_PLAYLIST.length) {
        const nextIdx = nightlyIdx + 1;
        setNightlyIdx(nextIdx);
        localStorage.setItem(nightlyIdxKey, JSON.stringify(nextIdx));
      }
    } else if (sessionMode === 'meaning') {
      // ONLY updates Meaning Challenge memory
      onVerseCompleted(5, activeSurah, activeAyah, false);
      let nextS = meaningPos.surah;
      let nextA = meaningPos.ayah;
      if (nextA < surahMeta.verses) {
        nextA += 1;
      } else if (nextS < 114) {
        nextS += 1;
        nextA = 1;
      }
      const nextPos = { surah: nextS, ayah: nextA };
      setMeaningPos(nextPos);
      localStorage.setItem('askadam_meaning_pos', JSON.stringify(nextPos));
    } else if (sessionMode === 'daily_goal') {
      // Main Daily Goal session: updates both Home Goal AND this Surah's memory!
      let nextS = dailyPos.surah;
      let nextA = dailyPos.ayah;
      if (nextA < surahMeta.verses) {
        nextA += 1;
      } else if (nextS < 114) {
        nextS += 1;
        nextA = 1;
      }
      setDailyPos({ surah: nextS, ayah: nextA });
      setHubSurah(nextS);
      setHubAyah(nextA);
      localStorage.setItem('askadam_separate_surah', JSON.stringify(nextS));
      saveSurahMemory(nextS, nextA);
      onVerseCompleted(5, nextS, nextA, true);
    } else {
      // Complete Qur'an Surah reading from Reading tab: saves to this Surah's memory AND syncs Home Goal card!
      let nextS = hubSurah;
      let nextA = hubAyah;
      if (nextA < surahMeta.verses) {
        nextA += 1;
      } else if (nextS < 114) {
        nextS += 1;
        nextA = 1;
      }
      setHubSurah(nextS);
      setHubAyah(nextA);
      localStorage.setItem('askadam_separate_surah', JSON.stringify(nextS));
      saveSurahMemory(nextS, nextA);
      onVerseCompleted(5, nextS, nextA, true);
    }

    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handlePrev = () => {
    if (sessionMode === 'nightly') {
      if (nightlyIdx > 0) {
        const prevIdx = nightlyIdx - 1;
        setNightlyIdx(prevIdx);
        localStorage.setItem(nightlyIdxKey, JSON.stringify(prevIdx));
      }
    } else if (sessionMode === 'meaning') {
      if (meaningPos.ayah > 1) {
        const nextPos = { surah: meaningPos.surah, ayah: meaningPos.ayah - 1 };
        setMeaningPos(nextPos);
        localStorage.setItem('askadam_meaning_pos', JSON.stringify(nextPos));
      }
    } else if (sessionMode === 'daily_goal') {
      if (dailyPos.ayah > 1) {
        setDailyPos({ surah: dailyPos.surah, ayah: dailyPos.ayah - 1 });
      }
    } else if (hubAyah > 1) {
      const prevA = hubAyah - 1;
      setHubAyah(prevA);
      saveSurahMemory(hubSurah, prevA);
    }

    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleFinishSession = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    // Sync Complete Qur'an position to Home Goal; keep Nightly & Meaning strictly isolated!
    if (sessionMode === 'daily_goal') {
      saveSurahMemory(dailyPos.surah, dailyPos.ayah);
      onVerseCompleted(sessionSeconds, dailyPos.surah, dailyPos.ayah, true);
    } else if (sessionMode === 'separate') {
      saveSurahMemory(hubSurah, hubAyah);
      onSyncQuranPos(hubSurah, hubAyah);
    } else if (sessionMode === 'nightly') {
      localStorage.setItem(nightlyIdxKey, JSON.stringify(nightlyIdx));
    } else if (sessionMode === 'meaning') {
      localStorage.setItem('askadam_meaning_pos', JSON.stringify(meaningPos));
    }
    setSubView('hub');
  };

  const fmtMMSS = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return [Math.floor(m / 10), m % 10, Math.floor(s / 10), s % 10];
  };

  // Favourites or Bookmarks Sub-View
  if (subView === 'favourites' || subView === 'bookmarks') {
    const list = subView === 'favourites' ? favourites : bookmarks;
    return (
      <div className="space-y-4 pb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => setSubView('hub')} className="w-10 h-10 rounded-full card-glass flex items-center justify-center">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-serif-display text-xl font-bold capitalize">{subView}</h2>
        </div>

        {list.length === 0 ? (
          <div className="card-glass rounded-3xl p-8 text-center">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
              No {subView} saved yet. Tap {subView === 'favourites' ? '♥' : '🔖'} while reading any Ayah.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {list.map((key) => {
              const [sStr, aStr] = key.split(':');
              const sNum = Number(sStr);
              const aNum = Number(aStr);
              const sm = POPULAR_SURAHS.find((x) => x.num === sNum);
              return (
                <button
                  key={key}
                  onClick={() => {
                    setHubSurah(sNum);
                    setHubAyah(aNum);
                    localStorage.setItem('askadam_separate_surah', JSON.stringify(sNum));
                    saveSurahMemory(sNum, aNum);
                    setSessionMode('separate');
                    setSubView('reader');
                  }}
                  className="w-full card-glass rounded-2xl p-4 flex items-center justify-between text-left hover:border-violet-400/50 transition"
                >
                  <div>
                    <p className="font-bold text-sm">{sm ? sm.name : `Surah ${sNum}`}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {sm?.meaning ? `${sm.meaning} | ` : ''}Verse {aNum}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 opacity-50" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ACTIVE READER SCREEN — Exact Reference Window Box, Smooth Non-Sharp Mushaf Font & Animated Graphics!
  if (subView === 'reader') {
    const digits = fmtMMSS(levelCountdown);
    const totalMins = Math.floor(sessionSeconds / 60);
    const mushafFontSize = Math.max(22, settings.arabicFontSize + 2);
    const activeReaderTheme =
      READING_THEMES.find((th) => th.id === (settings.readingTheme || 'ocean_blue')) || READING_THEMES[3];
    const hideDashboardHasanat = settings.hideHasanatDetail?.dashboardHasanat ?? settings.hideHasanat;

    return (
      <div
        className="rounded-[32px] p-4 space-y-3.5 shadow-2xl relative overflow-hidden -mx-1"
        style={{
          background: isDark ? activeReaderTheme.darkGradient : activeReaderTheme.gradient,
        }}
      >
        {/* Top Outlined Pill Header */}
        <div className="flex items-center justify-between gap-2 text-white">
          <button
            type="button"
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              setIsPlaying(false);
              setSubView('hub');
            }}
            aria-label="Back to Reading Hub"
            className="h-10 px-4 rounded-full border border-white/70 bg-white/10 hover:bg-white/20 backdrop-blur-md flex items-center justify-center transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="h-10 px-3.5 rounded-full border border-white/70 bg-white/10 backdrop-blur-md flex items-center gap-2.5 text-xs font-bold">
            <span className="flex items-center gap-1">
              <span className="text-pink-300">♥</span> {hideDashboardHasanat ? '**' : sessionHasanat}
            </span>
            <span className="opacity-45">|</span>
            <span className="flex items-center gap-1">
              <span className="text-sky-200">📖</span> {sessionVerses}
            </span>
            <span className="opacity-45">|</span>
            <span className="font-mono tracking-tight">
              {String(Math.floor(sessionSeconds / 60)).padStart(2, '0')}m : {String(sessionSeconds % 60).padStart(2, '0')}s
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Reader Settings"
            className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Mode-Specific Top Banner: Nightly Recitations | Meaning Challenge | Animated "Break the egg" Level Card */}
        {sessionMode === 'nightly' ? (
          <div
            className="rounded-[24px] p-4 text-white border border-white/20 shadow-xl relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #2B2E38 0%, #171A26 60%, #0E1019 100%)' }}
          >
            <div className="flex items-center justify-between relative z-10">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15">
                  Nightly Recitations Memory · {nightlyIdx + 1}/48
                </span>
                <p className="font-extrabold text-sm mt-1">{NIGHTLY_PLAYLIST[nightlyIdx]?.label}</p>
              </div>
              <span className="text-sm font-black text-emerald-300">{nightlyPct}%</span>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-white/20 overflow-hidden relative z-10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 transition-all duration-300"
                style={{ width: `${Math.max(4, nightlyPct)}%` }}
              />
            </div>
          </div>
        ) : sessionMode === 'meaning' ? (
          <div
            className="rounded-[24px] p-3.5 text-white border border-white/25 flex items-center justify-between shadow-lg"
            style={{ background: 'linear-gradient(135deg, #7C5CFC 0%, #5B21B6 100%)' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xl">✨</span>
              <div>
                <p className="font-bold text-sm">The Meaning Challenge</p>
                <p className="text-[11px] text-white/80">Independent reflection memory</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMeaningFullMushafToggle((v) => !v)}
              className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl font-bold"
            >
              {meaningFullMushafToggle ? 'Meaning Only' : 'Full Mushaf'}
            </button>
          </div>
        ) : (
          settings.showReadingLevels && (
            <div
              className="rounded-[24px] px-4 py-3.5 text-white shadow-xl border border-white/30 relative overflow-hidden"
              style={{ background: 'linear-gradient(125deg, #9A74FA 0%, #7B52EC 45%, #4A2490 100%)' }}
            >
              <div className="flex items-center justify-between gap-2 relative z-10">
                {/* Left Animated Faceted Shield + Drifting Clouds + Gently Wobbling 3D Egg */}
                <button
                  type="button"
                  onClick={() => setLevelIdx((i) => (i + 1) % READING_LEVELS.length)}
                  title="Tap to preview next Reading Level"
                  className="relative flex flex-col items-start shrink-0 group cursor-pointer"
                >
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm mb-1">
                    Lvl {String(activeLevel.level).padStart(2, '0')}
                  </span>
                  <div className="relative w-20 h-14 flex items-center justify-center">
                    <svg viewBox="0 0 96 68" className="w-20 h-14 overflow-visible">
                      <defs>
                        <linearGradient id="eggGrad" x1="25%" y1="15%" x2="80%" y2="90%">
                          <stop offset="0%" stopColor="#FFFFFF" />
                          <stop offset="65%" stopColor="#EDEFF7" />
                          <stop offset="100%" stopColor="#CBD5E1" />
                        </linearGradient>
                        <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.9" />
                          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0.9" />
                        </linearGradient>
                      </defs>
                      <g className="cloud-drift-rev" opacity="0.72">
                        <ellipse cx="22" cy="36" rx="14" ry="8" fill="#E2E8F0" />
                        <circle cx="19" cy="31" r="7" fill="#F1F5F9" />
                      </g>
                      <polygon
                        points="48,6 72,19 72,49 48,62 24,49 24,19"
                        fill="url(#shieldGrad)"
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="2.5"
                      />
                      {activeLevel.level === 1 ? (
                        <g className="egg-wobble">
                          <path
                            d="M48 15 C57 15, 62 29, 62 39 C62 48, 56 54, 48 54 C40 54, 34 48, 34 39 C34 29, 39 15, 48 15 Z"
                            fill="url(#eggGrad)"
                          />
                          <ellipse cx="44" cy="27" rx="3.2" ry="6" fill="#FFFFFF" opacity="0.85" transform="rotate(-14 44 27)" />
                        </g>
                      ) : (
                        <text x="48" y="42" textAnchor="middle" fontSize="24">
                          {activeLevel.icon}
                        </text>
                      )}
                      <g className="cloud-drift" opacity="0.88">
                        <ellipse cx="70" cy="46" rx="14" ry="7" fill="#E2E8F0" />
                        <circle cx="67" cy="41" r="6" fill="#FFFFFF" />
                      </g>
                    </svg>
                  </div>
                </button>

                {/* Center/Right Title + Total Pill + 4 Glass Timer Tiles */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm tracking-tight">{activeLevel.name}</p>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 whitespace-nowrap">
                      Total: {totalMins} min
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono font-extrabold text-xl">
                    <span className="w-9 h-10 rounded-xl bg-white/18 border border-white/15 flex items-center justify-center shadow-inner">
                      {digits[0]}
                    </span>
                    <span className="w-9 h-10 rounded-xl bg-white/18 border border-white/15 flex items-center justify-center shadow-inner">
                      {digits[1]}
                    </span>
                    <span className="opacity-85 px-0.5">:</span>
                    <span className="w-9 h-10 rounded-xl bg-white/18 border border-white/15 flex items-center justify-center shadow-inner">
                      {digits[2]}
                    </span>
                    <span className="w-9 h-10 rounded-xl bg-white/18 border border-white/15 flex items-center justify-center shadow-inner">
                      {digits[3]}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        )}

        {/* Mint-Emerald Goal Completion Strip */}
        <div
          className="rounded-2xl px-4 py-2.5 flex items-center justify-between text-slate-900 shadow-md"
          style={{ background: 'linear-gradient(90deg, #82E4BE 0%, #A9F2D4 100%)' }}
        >
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold text-sm">Goal</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-white/40 text-slate-900">
              +{sessionVerses}
            </span>
          </div>
          <span className="w-6 h-6 rounded-lg bg-emerald-500/80 text-white flex items-center justify-center shadow-xs">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        </div>

        {/* Centered Clickable Juz Progress Subtitle (Opens Juz Tab Directly!) */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => openNavSheet('juz')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white/95 hover:text-white px-3 py-1 rounded-full hover:bg-white/10 transition cursor-pointer"
          >
            <span>Juz {juzInfo.juz} : {juzInfo.versesLeft} Verses left</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-85" />
          </button>
        </div>

        {/* PURE-WHITE AYAH WINDOW BOX */}
        <div className="rounded-[30px] bg-white text-slate-900 p-5 shadow-2xl border border-white/80 flex flex-col justify-between min-h-[340px]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center rounded-full border border-slate-200 bg-slate-50/70 p-1 gap-1 shadow-2xs">
              <button
                type="button"
                onClick={playRecitation}
                className="w-8 h-8 rounded-full text-sky-500 hover:bg-sky-50 flex items-center justify-center transition"
                aria-label="Play ayah recitation"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-sky-500" /> : <Play className="w-4 h-4 fill-sky-500 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => setLoopAyah(!loopAyah)}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                  loopAyah ? 'bg-sky-500 text-white' : 'text-slate-700 hover:bg-slate-200/70'
                }`}
                aria-label="Loop recitation"
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>

            {/* Clickable Chapter Header (Opens Chapter | Juz Bottom Sheet!) */}
            <button
              type="button"
              onClick={() => openNavSheet('chapter')}
              aria-label="Select Chapter or Juz"
              className="text-center min-w-0 px-2 py-1 rounded-xl hover:bg-slate-100/80 transition cursor-pointer"
            >
              <p className="font-extrabold text-sm text-slate-900 truncate flex items-center justify-center gap-1">
                <span>{activeSurah}. {surahMeta.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </p>
              <p className="text-[11px] text-slate-500 font-semibold">
                {activeAyah}/{surahMeta.verses} | {versesLeftInSurah} Verses left
              </p>
            </button>

            <div className="flex items-start gap-2.5">
              <button type="button" onClick={() => onToggleFav(ayahKey)} className="flex flex-col items-center">
                <Heart className={`w-5 h-5 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-slate-800'}`} />
                <span className="text-[10px] font-bold text-slate-600 mt-0.5">{isFav ? '1' : '0'}</span>
              </button>
              <button type="button" onClick={() => onToggleBookmark(ayahKey)} className="pt-0.5">
                <Bookmark className={`w-5 h-5 ${isBookmarked ? 'text-violet-600 fill-violet-600' : 'text-slate-800'}`} />
              </button>
            </div>
          </div>

          {/* Smooth, Open, Non-Sharp Mushaf Arabic Text Area */}
          {!isMeaningView ? (
            <div key={`${sessionMode}-${ayahKey}`} className="my-6 ayah-enter flex-1 flex flex-col justify-center">
              {settings.quranScript === 'wbw' && builtin?.wbw ? (
                <div dir="rtl" className="flex flex-wrap gap-2.5 justify-center">
                  {builtin.wbw.map((w, i) => (
                    <div key={i} className="px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                      <div className="font-quran-mushaf text-3xl text-slate-900 leading-relaxed">{w.ar}</div>
                      <div className="text-[11px] font-semibold text-violet-700 mt-1" dir="ltr">
                        {w.en}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p
                  dir="rtl"
                  className="font-quran-mushaf text-center text-[#111827] px-1"
                  style={{
                    fontSize: `${mushafFontSize}px`,
                    fontWeight: settings.arabicBold ? 600 : 400,
                  }}
                >
                  {arabicText || '…'}
                </p>
              )}
            </div>
          ) : (
            <div key={`${sessionMode}-${ayahKey}`} className="my-6 ayah-enter flex-1 flex flex-col justify-center text-center">
              <p
                className={`leading-relaxed text-slate-800 ${lang === 'UR' ? 'font-urdu text-right text-xl' : ''}`}
                style={{
                  fontSize: lang === 'UR' ? undefined : `${settings.translationFontSize || 15}px`,
                  fontWeight: settings.translationBold ? 700 : 600,
                }}
              >
                {lang === 'UR' && builtin?.translation_ur
                  ? builtin.translation_ur
                  : fromCorpus?.translation_en || builtin?.translation_en}
              </p>
            </div>
          )}

          {/* Bottom Icons Inside White Ayah Window Box */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(`Qur'an ${ayahKey} — ${fromCorpus?.translation_en || builtin?.translation_en || ''}`)}
              className="w-9 h-9 rounded-full bg-sky-100 text-slate-900 hover:bg-sky-200 flex items-center justify-center transition"
              title="Share verse"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onAskAboutVerse(
                    `What is the authentic Tafsir (Ibn Kathir / As-Sa'di) and lessons of Surah ${surahMeta.name} ${activeSurah}:${activeAyah}?`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-slate-900 text-xs font-bold flex items-center gap-1.5 border border-sky-200/70 transition"
                title="Open Tafsir with Adam"
              >
                <BookOpen className="w-4 h-4 text-sky-600" />
                <span>Tafsir</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(notes[ayahKey] || '');
                  setEditingNote(!editingNote);
                }}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center transition"
                title="Personal note"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Transliteration & Translation Card */}
        {!isMeaningView && (settings.showTransliteration || settings.showTranslation) && (
          <div className="rounded-3xl p-4 bg-white/90 backdrop-blur-md text-slate-900 space-y-2 shadow-md">
            {settings.showTransliteration && builtin?.transliteration && (
              <p
                className="italic leading-relaxed text-slate-600"
                style={{
                  fontSize: `${settings.transliterationFontSize || 12}px`,
                  fontWeight: settings.transliterationBold ? 700 : 400,
                }}
              >
                {builtin.transliteration}
              </p>
            )}
            {settings.showTranslation && (
              <p
                className={`leading-relaxed text-slate-800 ${lang === 'UR' ? 'font-urdu text-right text-base' : ''}`}
                style={{
                  fontSize: lang === 'UR' ? undefined : `${settings.translationFontSize || 14}px`,
                  fontWeight: settings.translationBold ? 700 : 500,
                }}
              >
                {lang === 'UR' && builtin?.translation_ur
                  ? builtin.translation_ur
                  : fromCorpus?.translation_en ||
                    builtin?.translation_en ||
                    'Select Surah 1–114 to read verified Saheeh International translation directly from your reconciled corpus.'}
              </p>
            )}
            <p className="text-[11px] font-bold text-emerald-700">
              Source: Reconciled Saheeh International · {surahMeta.name} {ayahKey}
            </p>
          </div>
        )}

        {/* Personal Note Box */}
        {editingNote && (
          <div className="rounded-3xl p-4 bg-white/95 text-slate-900 space-y-2.5 shadow-lg">
            <p className="text-xs font-bold">Personal Reflection Note ({ayahKey})</p>
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={3}
              placeholder="Write your reflection (saved privately on your device)..."
              className="w-full rounded-2xl p-3 text-xs bg-slate-50 border border-slate-200 outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onSaveNote(ayahKey, noteDraft);
                setEditingNote(false);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              Save Note
            </button>
          </div>
        )}

        {/* Bottom Prev / I'm Done / Next Controls */}
        <div className="grid grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            onClick={handlePrev}
            className="py-3.5 rounded-2xl border border-white/75 bg-white/10 hover:bg-white/20 text-white font-bold flex items-center justify-center active:scale-95 transition"
            aria-label="Previous verse"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleFinishSession}
            className="py-3.5 rounded-2xl bg-[#7CE6BD] hover:bg-[#67DFAF] text-slate-950 font-extrabold text-sm shadow-lg active:scale-95 transition"
          >
            I'm Done
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="py-3.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-950 font-bold shadow-lg flex items-center justify-center active:scale-95 transition"
            aria-label="Next verse"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {renderJuzChapterSheet()}
      </div>
    );
  }

  const t = TRANSLATIONS[lang];

  // SEPARATE READING HUB — Every Feature Maintains Its Own Isolated Memory!
  return (
    <div className="space-y-4 pb-6">
      <div>
        <h2 className="font-serif-display text-2xl font-bold">Reading</h2>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Each Surah, Nightly Recitations, and Meaning Challenge keeps its own independent memory.
        </p>
      </div>

      {/* 1. Animated Nightly Recitations Card (Dedicated Nightly Memory Only!) */}
      <button
        type="button"
        onClick={startNightlyRecitations}
        className="w-full rounded-[26px] p-5 text-left text-white relative overflow-hidden shadow-xl active:scale-[0.99] transition border border-white/15"
        style={{ background: 'linear-gradient(125deg, #43464E 0%, #24262E 48%, #101218 100%)' }}
      >
        <svg viewBox="0 0 400 130" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
          <circle cx="155" cy="126" r="46" fill="rgba(255,255,255,0.06)" />
          <circle cx="205" cy="134" r="36" fill="rgba(255,255,255,0.05)" />
          <circle cx="318" cy="126" r="42" fill="rgba(255,255,255,0.06)" />
          <circle cx="28" cy="122" r="36" fill="rgba(255,255,255,0.05)" />
        </svg>

        <svg viewBox="0 0 150 96" className="absolute right-1 top-0 w-36 h-24 pointer-events-none overflow-visible">
          <defs>
            <linearGradient id="nightlyMoon" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="nightlyCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#B8C0CC" />
              <stop offset="100%" stopColor="#5C6370" />
            </linearGradient>
          </defs>
          <path d="M126 10 L128 14 L132 15 L128 17 L126 21 L124 17 L120 15 L124 14 Z" fill="#FFFFFF" className="star-twinkle" />
          <path
            d="M34 62 L35.5 65 L39 66 L35.5 67.5 L34 71 L32.5 67.5 L29 66 L32.5 65 Z"
            fill="#FFFFFF"
            className="star-twinkle"
            style={{ animationDelay: '1.1s' }}
          />
          <g className="cloud-drift-rev">
            <path
              d="M28 45 C22 45 18 41 18 36 C18 32 21 28 26 28 C29 20 38 17 46 21 C52 24 55 30 54 36 C58 37 60 40 60 44 C60 45 58 45 56 45 Z"
              fill="url(#nightlyCloud)"
              opacity="0.88"
            />
          </g>
          <g className="float-slow">
            <path
              d="M92 8 C74 10 61 25 61 43 C61 61 75 76 93 77 C81 69 75 56 76 42 C77 27 83 15 92 8 Z"
              fill="url(#nightlyMoon)"
            />
          </g>
          <g className="cloud-drift">
            <path
              d="M92 75 C84 75 78 69 78 62 C78 56 83 51 89 51 C94 39 109 35 121 41 C130 45 135 54 134 62 C140 63 144 68 144 73 C144 74 142 75 139 75 Z"
              fill="url(#nightlyCloud)"
              opacity="0.95"
            />
          </g>
        </svg>

        <div className="relative z-10 space-y-3">
          <div className="pr-24">
            <h3 className="text-xl font-extrabold tracking-tight text-white">Nightly Recitations</h3>
            <p className="text-xs text-slate-200/90 mt-1">Complete the challenge & earn hasanats</p>
          </div>

          <div className="h-3 rounded-full bg-[#C3CDD3] overflow-hidden shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-300"
              style={{ width: `${nightlyPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs font-extrabold text-white">
            <span>{nightlyDoneCount} / {NIGHTLY_PLAYLIST.length} verse</span>
            <span>{nightlyPct}%</span>
          </div>
        </div>
      </button>

      {/* 2. The Meaning Challenge Card (Dedicated Meaning Memory Only!) */}
      <button
        type="button"
        onClick={startMeaningChallenge}
        className="w-full rounded-[26px] p-5 text-left text-white relative overflow-hidden active:scale-[0.99] transition shadow-lg border border-white/20"
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #2A1F5D 0%, #432888 56%, #135D58 100%)'
            : 'linear-gradient(135deg, #6E52F8 0%, #8B5CF6 54%, #14967F 100%)',
        }}
      >
        <div
          className="absolute -right-12 -top-12 w-44 h-44 rounded-full pointer-events-none opacity-35 blur-2xl"
          style={{ background: 'radial-gradient(circle, #FDE68A 0%, #A855F7 70%, transparent 100%)' }}
        />
        <svg viewBox="0 0 320 50" className="absolute bottom-0 inset-x-0 w-full h-14 opacity-30 pointer-events-none">
          <defs>
            <linearGradient id="meaningWaveReading" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#6EE7B7" />
            </linearGradient>
          </defs>
          <path d="M 0 38 Q 60 12, 120 30 T 240 18 T 320 26" fill="none" stroke="url(#meaningWaveReading)" strokeWidth="2.5" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-300 text-slate-950 flex items-center gap-1 shadow-sm">
              <Clock className="w-3 h-3" /> 30-Day Challenge
            </span>
            <span className="text-[11px] font-semibold bg-white/18 border border-white/20 px-2.5 py-1 rounded-full text-white">
              Fresh Start
            </span>
          </div>
          <h3 className="font-serif-display text-lg font-bold mt-3">{t.meaningChallenge}</h3>
          <p className="text-xs text-white/90 mt-1">{t.meaningDesc}</p>
          <div className="mt-3 h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-300 transition-all duration-300"
              style={{ width: `${meaningPos.surah === 1 && meaningPos.ayah === 1 ? 0 : Math.min(100, Math.max(2, Math.round((meaningPos.surah / 114) * 100)))}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-white/85 mt-1 font-semibold">
            <span>Surah {meaningPos.surah} · Verse {meaningPos.ayah}</span>
            <span className="text-amber-200">
              {meaningPos.surah === 1 && meaningPos.ayah === 1 ? '0%' : `${Math.round((meaningPos.surah / 114) * 100)}%`}
            </span>
          </div>
        </div>
      </button>

      {/* 3. Juz (1–30) & Chapter (1–114) Pickers (Per-Surah Independent Memory!) */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => openNavSheet('juz')}
            className="card-glass rounded-2xl p-3.5 text-left hover:border-violet-400/50 transition flex items-center justify-between"
          >
            <div>
              <p className="micro-label" style={{ color: 'var(--text-muted)' }}>
                Juz (1–30)
              </p>
              <p className="font-bold text-sm mt-0.5">Juz {hubJuzInfo.juz}</p>
            </div>
            <ChevronDown className="w-4 h-4 opacity-60 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => openNavSheet('chapter')}
            className="card-glass rounded-2xl p-3.5 text-left hover:border-violet-400/50 transition flex items-center justify-between min-w-0"
          >
            <div className="min-w-0">
              <p className="micro-label" style={{ color: 'var(--text-muted)' }}>
                Chapter (1–114)
              </p>
              <p className="font-bold text-sm mt-0.5 truncate">
                {hubSurah}. {hubSurahMeta.name}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 opacity-60 shrink-0" />
          </button>
        </div>

        <div className="card-glass rounded-2xl p-4">
          <label className="micro-label" style={{ color: 'var(--text-muted)' }}>
            Select Surah (1–114)
          </label>
          <select
            value={hubSurah}
            onChange={(e) => {
              const nextS = Number(e.target.value);
              const rememberedAyah = surahMemory[nextS] || 1;
              setHubSurah(nextS);
              setHubAyah(rememberedAyah);
              localStorage.setItem('askadam_separate_surah', JSON.stringify(nextS));
            }}
            className="w-full mt-1.5 bg-transparent font-bold text-base outline-none"
          >
            {ALL_SURAHS.map((s) => (
              <option key={s.num} value={s.num} className="text-slate-900">
                {s.num}. {s.name} ({s.meaning}) · {s.verses} Verses
                {surahMemory[s.num] ? ` · Saved v.${surahMemory[s.num]}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="card-glass rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="micro-label" style={{ color: 'var(--text-muted)' }}>
              Start from Verse {surahMemory[hubSurah] ? '· Saved Memory' : ''}
            </p>
            <p className="font-bold text-base mt-0.5">
              Verse {hubAyah} of {hubSurahMeta.verses}
            </p>
          </div>
          <input
            type="number"
            min={1}
            max={hubSurahMeta.verses}
            value={hubAyah}
            onChange={(e) => {
              const nextA = Math.max(1, Math.min(hubSurahMeta.verses, Number(e.target.value) || 1));
              setHubAyah(nextA);
              saveSurahMemory(hubSurah, nextA);
            }}
            className="w-20 text-center py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold text-sm outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            saveSurahMemory(hubSurah, hubAyah);
            onSyncQuranPos(hubSurah, hubAyah);
            setSessionMode('separate');
            setSubView('reader');
          }}
          className="w-full py-4 rounded-2xl font-extrabold text-sm text-white elysia-gradient shadow-lg hover:opacity-95 transition flex items-center justify-center gap-2"
        >
          <BookOpen className="w-4 h-4" /> Start Reading {hubSurahMeta.name} (v.{hubAyah})
        </button>
      </div>

      {/* 4. Favourites & Bookmarks Cards */}
      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => setSubView('favourites')}
          className="card-obsidian rounded-3xl p-6 text-center hover:scale-[1.02] transition"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center shadow-lg mb-3">
            <Heart className="w-7 h-7 fill-white" />
          </div>
          <p className="font-bold text-sm">Favourites</p>
          <p className="text-xl font-extrabold mt-1">{favourites.length}</p>
        </button>

        <button
          type="button"
          onClick={() => setSubView('bookmarks')}
          className="card-obsidian rounded-3xl p-6 text-center hover:scale-[1.02] transition"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center shadow-lg mb-3">
            <Bookmark className="w-7 h-7 fill-white" />
          </div>
          <p className="font-bold text-sm">Bookmarks</p>
          <p className="text-xl font-extrabold mt-1">{bookmarks.length}</p>
        </button>
      </div>

      {/* 5. Quick Featured Surahs List (Each Resumes Its Own Saved Verse Memory!) */}
      <div className="space-y-2">
        <p className="micro-label px-1" style={{ color: 'var(--text-muted)' }}>
          Quick Access Surahs
        </p>
        {ALL_SURAHS.filter((s) => QUICK_ACCESS_SURAH_NUMS.includes(s.num)).map((s) => {
          const savedAyah = surahMemory[s.num];
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                const startA = savedAyah || 1;
                setHubSurah(s.num);
                setHubAyah(startA);
                localStorage.setItem('askadam_separate_surah', JSON.stringify(s.num));
                saveSurahMemory(s.num, startA);
                onSyncQuranPos(s.num, startA);
                setSessionMode('separate');
                setSubView('reader');
              }}
              className="w-full card-glass rounded-2xl px-4 py-3 flex items-center justify-between hover:border-violet-400/50 transition"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300 font-extrabold text-xs flex items-center justify-center">
                  {s.num}
                </span>
                <div className="text-left">
                  <p className="font-bold text-sm">
                    {s.name}{' '}
                    {savedAyah ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ml-1">
                        v.{savedAyah}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {s.meaning} · {s.verses} verses · {s.revelation}
                  </p>
                </div>
              </div>
              <span className="font-quran-mushaf text-xl text-violet-600 dark:text-violet-300">{s.arabic}</span>
            </button>
          );
        })}
      </div>

      {renderJuzChapterSheet()}
    </div>
  );
};
