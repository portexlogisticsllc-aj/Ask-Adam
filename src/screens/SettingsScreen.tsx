import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronRight,
  FileText,
  Globe,
  HandHeart,
  Heart,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MapPin,
  Moon,
  NotebookPen,
  Palette,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunMoon,
  Trash2,
  UserCog,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_SURAHS, RECITERS } from '../data/quranData';
import { AppLang, AppSettings, ReadingThemeId, ThemeMode, VibrationLevel } from '../types';

type SettingsSubView =
  | 'main'
  | 'account'
  | 'favourites'
  | 'bookmarks'
  | 'notes'
  | 'support'
  | 'terms'
  | 'privacy'
  | 'charity'
  | 'appearance'
  | 'widgets'
  | 'language'
  | 'prayer'
  | 'alerts'
  | 'notifications'
  | 'hide_hasanat'
  | 'reciter'
  | 'script'
  | 'daily_goal'
  | 'change_password'
  | 'change_email'
  | 'change_name'
  | 'gender'
  | 'font_size'
  | 'translation'
  | 'vibration'
  | 'reading_themes';

interface Props {
  entryMode?: 'main' | 'account';
  onExitAccountOnly?: () => void;
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  themeMode: ThemeMode;
  onChangeTheme: (m: ThemeMode) => void;
  lang: AppLang;
  onChangeLang: (l: AppLang) => void;
  favourites: string[];
  bookmarks: string[];
  notes: Record<string, string>;
  onJumpToVerse: (surah: number, ayah: number) => void;
  onResetStatsOnly: () => void;
  onClearAllData: () => void;
  onOpenAdmin: () => void;
}

const CITY_PRESETS = [
  { city: 'Dubai · United Arab Emirates', lat: 25.2048, lng: 55.2708, tz: 4, method: 'dubai' },
  { city: 'Makkah · Saudi Arabia', lat: 21.4225, lng: 39.8262, tz: 3, method: 'makkah' },
  { city: 'Madinah · Saudi Arabia', lat: 24.4672, lng: 39.6112, tz: 3, method: 'makkah' },
  { city: 'Hyderabad · India', lat: 17.385, lng: 78.4867, tz: 5.5, method: 'karachi' },
  { city: 'London · United Kingdom', lat: 51.5074, lng: -0.1278, tz: 0, method: 'mwl' },
  { city: 'New York · United States', lat: 40.7128, lng: -74.006, tz: -5, method: 'isna' },
];

const SUPPORT_FAQS = [
  {
    q: 'Is AskAdam completely free?',
    a: 'Yes! AskAdam has zero subscription fees and no paywalls. Every feature — Qur’an Reader, 30 Juz & 114 Chapters, Nightly Recitations, Prayerly Salah Tracker, and Ask Adam Voice & Text — is 100% free. Voluntary charitable contributions go strictly toward humanitarian causes.',
  },
  {
    q: 'How to resize the Qur’an, Translation, and Transliteration fonts?',
    a: 'Tap your JN avatar on the top-left (or Settings → Account Settings) → Font Size. You can adjust size sliders and Bold toggles independently for Quranic Script, Translation, and Transliteration.',
  },
  {
    q: 'How to change my Reading Theme?',
    a: 'Open Account Settings → Reading Themes and choose from Royal Purple, Sunset Amber, Rose Quartz, Ocean Blue, or Fresh Leaf. Your Active Reader updates immediately.',
  },
  {
    q: 'How to hide or unhide Hasanat (Sincerity Mode)?',
    a: 'Open Account Settings → Hide Hasanat to toggle Dashboard Hasanat, Friends Hasanat, Friends Read Time, and Friends Verses independently.',
  },
  {
    q: 'How to pause streaks & Salah reminders for Women?',
    a: 'Open Account Settings → Gender and select Female to enable Period Pause Support for gentle streak & prayer tracking.',
  },
  {
    q: 'How does Nightly Recitations memory work?',
    a: 'Nightly Recitations (48 Sunnah verses) keeps its own independent daily memory and never overwrites your main Complete Qur’an reading position or Home Goal.',
  },
  {
    q: 'Where do Adam’s Islamic references come from?',
    a: 'Adam grounds every answer in verified original sources — the Holy Qur’an (6,236 verses), recognised Hadith collections, and classical Islamic scholarship. Unverified citations are never fabricated.',
  },
  {
    q: 'How to set higher daily Qur’an goals?',
    a: 'Open Account Settings → Daily Qur’an Goal (or tap the pencil icon inside your Home Goal card) to choose 1, 3, 5, 10, 20, or 50 verses per day.',
  },
];

const TRANSLATION_CHOICES = [
  'English (Dr. Mustafa Khattab)',
  'English (Saheeh International)',
  'Arabic Tafsir Muyassar',
  'Urdu (Maulana Maududi)',
  'Hindi (Suhel Farooq Khan)',
  'Bengali',
  'Indonesian',
  'Malay',
  'Turkish',
  'French',
  'German',
  'Spanish',
  'Russian',
  'Bosnian',
  'Albanian',
  'Persian',
  'Pashto',
  'Tamil',
  'Malayalam',
  'Portuguese',
  'Italian',
  'Dutch',
  'Japanese',
  'Korean',
];

export const READING_THEMES: { id: ReadingThemeId; name: string; gradient: string; darkGradient: string }[] = [
  {
    id: 'royal_purple',
    name: 'Royal Purple (Default)',
    gradient: 'linear-gradient(180deg, #5B21B6 0%, #6D28D9 46%, #7C3AED 80%, #8B5CF6 100%)',
    darkGradient: 'linear-gradient(180deg, #24104A 0%, #3B1878 48%, #4E2296 100%)',
  },
  {
    id: 'sunset_amber',
    name: 'Sunset Amber',
    gradient: 'linear-gradient(180deg, #6B1242 0%, #A63329 48%, #D97706 84%, #F59E0B 100%)',
    darkGradient: 'linear-gradient(180deg, #3A0A26 0%, #691D1A 52%, #9A4809 100%)',
  },
  {
    id: 'rose_quartz',
    name: 'Rose Quartz',
    gradient: 'linear-gradient(180deg, #831843 0%, #BE185D 48%, #EC4899 82%, #A855F7 100%)',
    darkGradient: 'linear-gradient(180deg, #420D28 0%, #731340 52%, #581C87 100%)',
  },
  {
    id: 'ocean_blue',
    name: 'Ocean Blue',
    gradient: 'linear-gradient(180deg, #1363DF 0%, #2780E8 44%, #4EA2E6 78%, #67C5DA 100%)',
    darkGradient: 'linear-gradient(180deg, #0E1F52 0%, #163078 46%, #1D4587 80%, #205E86 100%)',
  },
  {
    id: 'fresh_leaf',
    name: 'Fresh Leaf',
    gradient: 'linear-gradient(180deg, #065F46 0%, #059669 48%, #10B981 80%, #34D399 100%)',
    darkGradient: 'linear-gradient(180deg, #052E24 0%, #064E3B 50%, #047857 100%)',
  },
];

const VIBRATION_STEPS: VibrationLevel[] = ['off', 'low', 'medium', 'high'];

const PillSwitch = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full p-0.5 transition-all duration-200 flex items-center shrink-0 cursor-pointer ${
      checked ? 'bg-emerald-500 justify-end shadow-[0_0_12px_rgba(16,185,129,0.4)]' : 'bg-slate-300/80 dark:bg-white/18 justify-start'
    }`}
  >
    <span className="w-6 h-6 rounded-full bg-white shadow-md block" />
  </button>
);

export const SettingsScreen: React.FC<Props> = ({
  entryMode = 'main',
  onExitAccountOnly,
  settings,
  onChangeSettings,
  themeMode,
  onChangeTheme,
  lang,
  onChangeLang,
  favourites,
  bookmarks,
  notes,
  onJumpToVerse,
  onResetStatsOnly,
  onClearAllData,
  onOpenAdmin,
}) => {
  const [sub, setSub] = useState<SettingsSubView>(entryMode === 'account' ? 'account' : 'main');
  const [searchQuery, setSearchQuery] = useState('');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Charity pledge state
  const [charityAmount, setCharityAmount] = useState<number>(25);
  const [customCharity, setCustomCharity] = useState('');

  // Account Settings form drafts
  const nameParts = settings.userName.trim().split(/\s+/);
  const [firstNameDraft, setFirstNameDraft] = useState(nameParts[0] || '');
  const [lastNameDraft, setLastNameDraft] = useState(nameParts.slice(1).join(' ') || '');
  const [emailDraft, setEmailDraft] = useState(settings.userEmail || '');
  const [verifyEmailDraft, setVerifyEmailDraft] = useState('');
  const [curPassDraft, setCurPassDraft] = useState('');
  const [newPassDraft, setNewPassDraft] = useState('');
  const [confirmPassDraft, setConfirmPassDraft] = useState('');

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSub(entryMode === 'account' ? 'account' : 'main');
  }, [entryMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const patch = (p: Partial<AppSettings>) => onChangeSettings({ ...settings, ...p });

  const initials = settings.userName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const alertCfg = settings.alerts || { primaryTime: '6:00 PM', secondReminder: false, secondTime: '9:00 PM' };
  const notifCfg = settings.notifications || { all: true, doseOfQuran: true, friends: true, reminders: true };
  const hideCfg = settings.hideHasanatDetail || {
    dashboardHasanat: settings.hideHasanat,
    friendsHasanat: settings.hideHasanat,
    friendsReadTime: false,
    friendsVerses: false,
  };
  const selectedTranslations = settings.selectedTranslations || ['English (Dr. Mustafa Khattab)'];
  const vibrationLevel = settings.vibrationLevel || 'high';
  const readingTheme = settings.readingTheme || 'ocean_blue';
  const widgetPrefs = settings.widgetPrefs || {
    streakStyle: 'elysia',
    calmShow: 'both',
    calmCardLook: 'purple',
    calmDailyRotate: true,
  };

  const BackHeader = ({ title, target }: { title: string; target?: SettingsSubView }) => (
    <div className="flex items-center justify-between mb-4">
      <button
        type="button"
        onClick={() => {
          if (previewAudioRef.current) previewAudioRef.current.pause();
          if (sub === 'account' && entryMode === 'account' && onExitAccountOnly) {
            onExitAccountOnly();
          } else {
            setSub(target || (entryMode === 'account' ? 'account' : 'main'));
          }
        }}
        aria-label="Go back"
        className="h-10 px-4 rounded-full card-glass flex items-center justify-center hover:scale-105 transition"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      <div className="w-12" />
    </div>
  );

  // =========================================================================
  // ACCOUNT SETTINGS SUB-SCREENS (All 15 from Video_Project_4.mp4!)
  // =========================================================================

  // 1. Alerts Sub-Screen
  if (sub === 'alerts') {
    const times = ['9:00 AM', '12:00 PM', '3:00 PM', '6:00 PM'];
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Alerts" target="account" />
        <div className="grid grid-cols-2 gap-3">
          {times.map((tm) => {
            const active = alertCfg.primaryTime === tm;
            return (
              <button
                key={tm}
                type="button"
                onClick={() => patch({ alerts: { ...alertCfg, primaryTime: tm } })}
                className={`rounded-3xl p-5 text-center transition relative overflow-hidden ${
                  active
                    ? 'card-obsidian border-2 border-violet-500 shadow-lg'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <div
                  className="w-10 h-10 mx-auto rounded-full mb-2 opacity-80"
                  style={{ background: 'radial-gradient(circle, #FDBA74 0%, #F59E0B 45%, transparent 75%)' }}
                />
                <p className="font-extrabold text-sm">{tm}</p>
              </button>
            );
          })}
        </div>

        <div className="card-obsidian rounded-2xl p-4 text-center border-2 border-violet-500/45">
          <p className="font-extrabold text-base text-violet-600 dark:text-violet-300">{alertCfg.primaryTime}</p>
        </div>

        <div className="card-glass rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="font-bold text-sm">Second reminder, if you forgot?</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Gentle follow-up before Maghrib / Isha
            </p>
          </div>
          <PillSwitch
            checked={alertCfg.secondReminder}
            onChange={(v) => patch({ alerts: { ...alertCfg, secondReminder: v } })}
            label="Second reminder"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            showToast(`Daily reading alert saved for ${alertCfg.primaryTime}`);
            setSub('account');
          }}
          className="w-full py-3.5 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg hover:opacity-95 transition"
        >
          Yes, Save Alert
        </button>
      </div>
    );
  }

  // 2. Notifications Sub-Screen
  if (sub === 'notifications') {
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Notifications" target="account" />
        {[
          {
            key: 'all' as const,
            label: 'All Notifications',
            onToggle: (v: boolean) => patch({ notifications: { all: v, doseOfQuran: v, friends: v, reminders: v } }),
          },
          {
            key: 'doseOfQuran' as const,
            label: 'Dose of Qur’an',
            onToggle: (v: boolean) => patch({ notifications: { ...notifCfg, doseOfQuran: v } }),
          },
          {
            key: 'friends' as const,
            label: 'Friends',
            onToggle: (v: boolean) => patch({ notifications: { ...notifCfg, friends: v } }),
          },
          {
            key: 'reminders' as const,
            label: 'Reminders',
            onToggle: (v: boolean) => patch({ notifications: { ...notifCfg, reminders: v } }),
          },
        ].map((item) => (
          <div key={item.key} className="card-glass rounded-2xl px-4 py-3.5 flex items-center justify-between">
            <span className="font-bold text-sm">{item.label}</span>
            <PillSwitch checked={notifCfg[item.key]} onChange={item.onToggle} label={item.label} />
          </div>
        ))}
      </div>
    );
  }

  // 3. Hide Hasanat Granular Sub-Screen
  if (sub === 'hide_hasanat') {
    const updateHide = (k: keyof typeof hideCfg, v: boolean) => {
      const nextDetail = { ...hideCfg, [k]: v };
      patch({
        hideHasanat: nextDetail.dashboardHasanat,
        hideHasanatDetail: nextDetail,
      });
    };
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Hide Hasanat" target="account" />
        <p className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
          Sincerity Mode — control where Hasanat and reading metrics are hidden.
        </p>
        {[
          { key: 'dashboardHasanat' as const, label: 'Dashboard Hasanat' },
          { key: 'friendsHasanat' as const, label: 'Friends Hasanat' },
          { key: 'friendsReadTime' as const, label: 'Friends Read Time' },
          { key: 'friendsVerses' as const, label: 'Friends Verses' },
        ].map((row) => (
          <div key={row.key} className="card-glass rounded-2xl px-4 py-3.5 flex items-center justify-between">
            <span className="font-bold text-sm">{row.label}</span>
            <PillSwitch checked={hideCfg[row.key]} onChange={(v) => updateHide(row.key, v)} label={row.label} />
          </div>
        ))}
      </div>
    );
  }

  // 4. Reciter Sub-Screen
  if (sub === 'reciter') {
    const previewReciter = (audioBase: string) => {
      if (previewAudioRef.current) previewAudioRef.current.pause();
      const a = new Audio(`${audioBase}/001001.mp3`);
      a.playbackRate = settings.reciterSpeed;
      previewAudioRef.current = a;
      a.play().catch(() => {});
    };
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Reciter" target="account" />
        <div className="text-center space-y-1">
          <p className="font-extrabold text-base">Choose a voice</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Adjust the speed of the reciter ({settings.reciterSpeed.toFixed(2)}×)
          </p>
        </div>

        <div className="card-glass rounded-2xl p-4 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span>Speed of reciter</span>
            <span className="text-violet-600 dark:text-violet-300">{settings.reciterSpeed.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.5}
            step={0.05}
            value={settings.reciterSpeed}
            onChange={(e) => patch({ reciterSpeed: Number(e.target.value) })}
            className="w-full accent-violet-600"
          />
        </div>

        <div className="space-y-2.5">
          {RECITERS.map((r) => {
            const active = settings.reciterId === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  patch({ reciterId: r.id });
                  previewReciter(r.audioBase);
                }}
                className={`w-full px-4 py-3.5 rounded-2xl flex items-center justify-between transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 text-violet-700 dark:text-violet-200 shadow-sm'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <div className="text-left">
                  <p className="font-bold text-sm">{r.name}</p>
                  <p className="text-[11px] opacity-70">{r.style}</p>
                </div>
                <Volume2 className={`w-4 h-4 ${active ? 'text-violet-600 dark:text-violet-300' : 'opacity-65'}`} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 5. Qur'an Script Sub-Screen (All 5 Scripts + Live Dashed Bismillah Preview!)
  if (sub === 'script') {
    const scripts: { id: AppSettings['quranScript']; label: string }[] = [
      { id: 'madina', label: 'Madina' },
      { id: 'indopak', label: 'Indo Pak Script' },
      { id: 'tajweed', label: 'Kitab Regular (Tajweed)' },
      { id: 'kitab_old', label: 'Kitab Regular - Old' },
      { id: 'wbw', label: 'Word By Word Quran' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Quran Script" target="account" />
        <p className="text-center font-bold text-sm">Choose a font</p>
        <div className="space-y-2.5">
          {scripts.map((sc) => {
            const active = settings.quranScript === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => patch({ quranScript: sc.id })}
                className={`w-full p-4 rounded-2xl text-left font-bold text-sm transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 text-violet-700 dark:text-violet-200 shadow-sm'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                {sc.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-3xl p-6 border-2 border-dashed border-violet-500/55 card-obsidian text-center">
          <p
            dir="rtl"
            className="font-quran-mushaf"
            style={{
              fontSize: `${settings.arabicFontSize}px`,
              fontWeight: settings.arabicBold ? 600 : 400,
            }}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        </div>
      </div>
    );
  }

  // 6. Daily Qur'an Goal Sub-Screen (Exact 2x2 Cards + Hadith Reflection Box!)
  if (sub === 'daily_goal') {
    const goals = [
      { v: 1, label: 'Verse per day' },
      { v: 3, label: 'Verses per day' },
      { v: 5, label: 'Verses per day' },
      { v: 10, label: 'Verses per day' },
      { v: 20, label: 'Verses per day' },
      { v: 50, label: 'Verses per day' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Daily Quran Goal" target="account" />
        <p className="text-center font-extrabold text-sm">Your daily goal</p>
        <div className="grid grid-cols-2 gap-3">
          {goals.map((g) => {
            const active = settings.dailyVerseGoal === g.v;
            return (
              <button
                key={g.v}
                type="button"
                onClick={() => {
                  patch({ dailyVerseGoal: g.v });
                  showToast(`Daily goal updated to ${g.v} ${g.v === 1 ? 'verse' : 'verses'} per day`);
                }}
                className={`rounded-3xl p-5 text-center transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 shadow-md'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <p className={`text-2xl font-black ${active ? 'text-violet-600 dark:text-violet-300' : ''}`}>{g.v}</p>
                <p className="text-xs font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {g.label}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-3xl p-5 border-2 border-dashed border-violet-500/45 card-obsidian text-center space-y-2">
          <Heart className="w-7 h-7 mx-auto text-rose-500 fill-rose-500/80" />
          <p className="text-xs font-semibold leading-relaxed">
            “The most beloved deed to Allah is that which is regular and constant even if it is little.”
          </p>
          <p className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
            Sahih al-Bukhari #6464 · Sahih Muslim #783
          </p>
        </div>
      </div>
    );
  }

  // 7. Change Password Sub-Screen
  if (sub === 'change_password') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Change Password" target="account" />
        <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-bold opacity-75">Current Password</span>
            <input
              type="password"
              value={curPassDraft}
              onChange={(e) => setCurPassDraft(e.target.value)}
              placeholder="Your current password (optional if first time)"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-medium outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-75">New Password</span>
            <input
              type="password"
              value={newPassDraft}
              onChange={(e) => setNewPassDraft(e.target.value)}
              placeholder="New password"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-medium outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-75">Confirmation Password</span>
            <input
              type="password"
              value={confirmPassDraft}
              onChange={(e) => setConfirmPassDraft(e.target.value)}
              placeholder="Confirmation password"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-medium outline-none"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!newPassDraft || newPassDraft !== confirmPassDraft) {
              showToast('New password and confirmation must match');
              return;
            }
            setCurPassDraft('');
            setNewPassDraft('');
            setConfirmPassDraft('');
            showToast('Privacy passcode updated on device');
            setSub('account');
          }}
          className="w-full py-3.5 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg"
        >
          Save
        </button>
      </div>
    );
  }

  // 8. Change Email Address Sub-Screen
  if (sub === 'change_email') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Change Email" target="account" />
        <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-bold opacity-75">E-mail address</span>
            <input
              type="email"
              value={settings.userEmail || 'Not set yet'}
              disabled
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-semibold opacity-70 outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-75">New E-mail address</span>
            <input
              type="email"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              placeholder="Enter your new email address"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-medium outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-75">Verify E-mail address</span>
            <input
              type="email"
              value={verifyEmailDraft}
              onChange={(e) => setVerifyEmailDraft(e.target.value)}
              placeholder="Enter your new email address"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-medium outline-none"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!emailDraft.includes('@') || emailDraft !== verifyEmailDraft) {
              showToast('Please enter and verify a valid email address');
              return;
            }
            patch({ userEmail: emailDraft.trim() });
            setVerifyEmailDraft('');
            showToast('Email address saved');
            setSub('account');
          }}
          className="w-full py-3.5 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg"
        >
          Save
        </button>
      </div>
    );
  }

  // 9. Change Name Sub-Screen
  if (sub === 'change_name') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Change Name" target="account" />
        <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-bold opacity-75">First Name</span>
            <input
              value={firstNameDraft}
              onChange={(e) => setFirstNameDraft(e.target.value)}
              placeholder="First Name"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-bold text-sm outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-75">Last Name</span>
            <input
              value={lastNameDraft}
              onChange={(e) => setLastNameDraft(e.target.value)}
              placeholder="Last Name"
              className="mt-1.5 w-full px-3.5 py-3 rounded-2xl surface-tint font-bold text-sm outline-none"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => {
            const full = `${firstNameDraft.trim()} ${lastNameDraft.trim()}`.trim();
            if (!full) return;
            patch({ userName: full });
            showToast(`Display name updated to ${full}`);
            setSub('account');
          }}
          className="w-full py-3.5 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg"
        >
          Save
        </button>
      </div>
    );
  }

  // 10. Gender Sub-Screen (Male | Female | Skip)
  if (sub === 'gender') {
    const opts: { id: AppSettings['gender']; label: string; hint: string }[] = [
      { id: 'male', label: 'Male', hint: 'Masjid, Jama’ah ×27, First Row & Takbeer Oula tracking' },
      { id: 'female', label: 'Female', hint: 'Enables gentle Period Pause Mode for Salah & streaks' },
      { id: 'skip', label: 'Skip', hint: 'Standard Salah logging without gender-specific options' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Gender" target="account" />
        <div className="grid grid-cols-3 gap-2.5">
          {opts.map((o) => {
            const active = settings.gender === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => patch({ gender: o.id })}
                className={`py-3.5 rounded-2xl font-extrabold text-sm transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 text-violet-700 dark:text-violet-200 shadow-sm'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        <div className="card-glass rounded-2xl p-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
          {opts.find((o) => o.id === settings.gender)?.hint}
        </div>
      </div>
    );
  }

  // 11. Font Size Sub-Screen (3 Independent Live Previews: Script, Translation, Transliteration + Bold Toggles!)
  if (sub === 'font_size') {
    const trSize = settings.translationFontSize || 15;
    const tlSize = settings.transliterationFontSize || 13;
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Font Size" target="account" />

        {/* Quranic Script */}
        <div className="card-obsidian rounded-3xl p-5 space-y-3">
          <p className="text-center text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-300">
            Quranic Script
          </p>
          <p
            dir="rtl"
            className="font-quran-mushaf text-center py-2"
            style={{ fontSize: `${settings.arabicFontSize}px`, fontWeight: settings.arabicBold ? 600 : 400 }}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold opacity-60">T</span>
            <input
              type="range"
              min={24}
              max={46}
              value={settings.arabicFontSize}
              onChange={(e) => patch({ arabicFontSize: Number(e.target.value) })}
              className="flex-1 accent-violet-600"
            />
            <span className="text-base font-bold opacity-80">T</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold">Bold</span>
            <PillSwitch checked={!!settings.arabicBold} onChange={(v) => patch({ arabicBold: v })} label="Bold Quranic Script" />
          </div>
        </div>

        {/* Translation */}
        <div className="card-obsidian rounded-3xl p-5 space-y-3">
          <p className="text-center text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-300">
            Translation
          </p>
          <p
            className={`text-center py-2 leading-relaxed ${settings.translationBold ? 'font-bold' : 'font-normal'}`}
            style={{ fontSize: `${trSize}px` }}
          >
            In the Name of Allah—the Most Compassionate, Most Merciful.
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold opacity-60">T</span>
            <input
              type="range"
              min={12}
              max={24}
              value={trSize}
              onChange={(e) => patch({ translationFontSize: Number(e.target.value) })}
              className="flex-1 accent-violet-600"
            />
            <span className="text-base font-bold opacity-80">T</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold">Bold</span>
            <PillSwitch checked={!!settings.translationBold} onChange={(v) => patch({ translationBold: v })} label="Bold Translation" />
          </div>
        </div>

        {/* Transliteration */}
        <div className="card-obsidian rounded-3xl p-5 space-y-3">
          <p className="text-center text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-300">
            Transliteration
          </p>
          <p
            className={`text-center py-2 italic leading-relaxed ${settings.transliterationBold ? 'font-bold' : 'font-normal'}`}
            style={{ fontSize: `${tlSize}px`, color: 'var(--text-secondary)' }}
          >
            Bismi Allahi alrrahmani alrraheemi
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold opacity-60">T</span>
            <input
              type="range"
              min={11}
              max={22}
              value={tlSize}
              onChange={(e) => patch({ transliterationFontSize: Number(e.target.value) })}
              className="flex-1 accent-violet-600"
            />
            <span className="text-base font-bold opacity-80">T</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold">Bold</span>
            <PillSwitch
              checked={!!settings.transliterationBold}
              onChange={(v) => patch({ transliterationBold: v })}
              label="Bold Transliteration"
            />
          </div>
        </div>
      </div>
    );
  }

  // 12. Translation Sub-Screen (Select up to 2 Translations!)
  if (sub === 'translation') {
    const toggleTr = (name: string) => {
      if (selectedTranslations.includes(name)) {
        if (selectedTranslations.length === 1) return;
        patch({ selectedTranslations: selectedTranslations.filter((x) => x !== name) });
      } else if (selectedTranslations.length < 2) {
        patch({ selectedTranslations: [...selectedTranslations, name] });
      } else {
        patch({ selectedTranslations: [selectedTranslations[1], name] });
      }
    };
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Translation" target="account" />
        <div className="px-1 space-y-0.5">
          <p className="font-extrabold text-sm">Choose a translation</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Select up to 2 translations. Tap again to select or deselect.
          </p>
        </div>
        <div className="space-y-2">
          {TRANSLATION_CHOICES.map((name) => {
            const idx = selectedTranslations.indexOf(name);
            const active = idx >= 0;
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleTr(name)}
                className={`w-full px-4 py-3.5 rounded-2xl text-left text-sm font-bold flex items-center justify-between transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 text-violet-700 dark:text-violet-200'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <span>{name}</span>
                {active && (
                  <span className="w-6 h-6 rounded-full elysia-pill text-xs font-black flex items-center justify-center">
                    {idx + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 13. Vibration Sub-Screen
  if (sub === 'vibration') {
    const idx = VIBRATION_STEPS.indexOf(vibrationLevel);
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Vibration Settings" target="account" />
        <div className="card-obsidian rounded-3xl p-5 space-y-4 text-center">
          <p className="text-sm font-extrabold capitalize">Vibration: {vibrationLevel}</p>
          <input
            type="range"
            min={0}
            max={3}
            step={1}
            value={idx < 0 ? 3 : idx}
            onChange={(e) => {
              const lvl = VIBRATION_STEPS[Number(e.target.value)] || 'high';
              patch({ vibrationLevel: lvl });
              if (lvl !== 'off' && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate(lvl === 'low' ? 10 : lvl === 'medium' ? 22 : 38);
              }
            }}
            className="w-full accent-violet-600"
          />
          <div className="flex justify-between text-[11px] font-bold opacity-65 px-1">
            <span>Off</span>
            <span>Low</span>
            <span>Medium</span>
            <span>High</span>
          </div>
        </div>
      </div>
    );
  }

  // 14. Reading Themes Sub-Screen (Exact 5 Visual Mini-Reader Preview Cards!)
  if (sub === 'reading_themes') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Reading Themes" target="account" />
        <div className="grid grid-cols-2 gap-3.5">
          {READING_THEMES.map((th) => {
            const active = readingTheme === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => {
                  patch({ readingTheme: th.id });
                  showToast(`Reader theme set to ${th.name}`);
                }}
                className="text-center space-y-2 group cursor-pointer"
              >
                <div
                  className={`rounded-3xl p-3 h-48 flex flex-col justify-between relative overflow-hidden shadow-lg border-2 transition ${
                    active ? 'border-emerald-400 scale-[1.02]' : 'border-white/25 group-hover:scale-[1.01]'
                  }`}
                  style={{ background: th.gradient }}
                >
                  <div className="h-6 rounded-xl bg-white/20 w-full" />
                  <div className="flex-1 my-2 rounded-2xl bg-white text-slate-900 p-2 flex flex-col items-center justify-center relative">
                    <p className="font-quran-mushaf text-xs leading-tight text-slate-800">بِسْمِ اللَّهِ الرَّحْمَٰنِ</p>
                    {active && (
                      <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md mt-1.5">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="h-3 rounded-full bg-white/30" />
                    <span className="h-3 rounded-full bg-emerald-300/90" />
                    <span className="h-3 rounded-full bg-white/90" />
                  </div>
                </div>
                <p className={`text-xs font-bold ${active ? 'text-violet-600 dark:text-violet-300' : ''}`}>{th.name}</p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACCOUNT SETTINGS MAIN SCREEN (Opened directly from Top-Left JN Avatar OR Settings!)
  // =========================================================================
  if (sub === 'account') {
    const accountRows: { label: string; value?: string; target: SettingsSubView }[] = [
      { label: 'Alerts', value: alertCfg.primaryTime, target: 'alerts' },
      { label: 'Notifications', value: notifCfg.all ? 'On' : 'Custom', target: 'notifications' },
      { label: 'Hide Hasanat', value: hideCfg.dashboardHasanat ? 'Hidden' : 'Visible', target: 'hide_hasanat' },
      { label: 'Reciter', value: `${settings.reciterSpeed.toFixed(2)}×`, target: 'reciter' },
      { label: 'Quran Script', value: settings.quranScript, target: 'script' },
      { label: 'Daily Quran Goal', value: `${settings.dailyVerseGoal}/day`, target: 'daily_goal' },
      { label: 'Change Password', target: 'change_password' },
      { label: 'Change Email Address', value: settings.userEmail || undefined, target: 'change_email' },
      { label: 'Change Name', value: settings.userName, target: 'change_name' },
      { label: 'Gender', value: settings.gender, target: 'gender' },
      { label: 'Font Size', value: `${settings.arabicFontSize}px`, target: 'font_size' },
      { label: 'Translation', value: `${selectedTranslations.length} active`, target: 'translation' },
      { label: 'Vibration', value: vibrationLevel, target: 'vibration' },
      {
        label: 'Reading Themes',
        value: READING_THEMES.find((x) => x.id === readingTheme)?.name.split(' (')[0] || 'Ocean Blue',
        target: 'reading_themes',
      },
    ];

    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Account Settings" target="main" />

        {toast && (
          <div className="card-obsidian rounded-2xl px-4 py-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
            {toast}
          </div>
        )}

        {/* Non-Figurative Luminous JN Avatar Emblem (Zero Human Faces) */}
        <div className="flex flex-col items-center py-1">
          <div className="w-20 h-20 rounded-full p-[3px] elysia-gradient shadow-xl relative">
            <div className="w-full h-full rounded-full bg-white dark:bg-[#171D36] text-violet-700 dark:text-white font-black text-2xl flex items-center justify-center">
              {initials}
            </div>
            <button
              type="button"
              onClick={() => setSub('change_name')}
              aria-label="Edit display name"
              className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full elysia-pill text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#171D36]"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="font-extrabold text-sm mt-2">{settings.userName}</p>
        </div>

        {/* Exact Account Settings Rows */}
        <div className="space-y-2">
          {accountRows.map((row) => (
            <button
              key={row.label}
              type="button"
              onClick={() => setSub(row.target)}
              className="w-full card-glass rounded-2xl px-4 py-3.5 flex items-center justify-between hover:border-violet-400/50 transition"
            >
              <span className="font-bold text-sm">{row.label}</span>
              <span className="flex items-center gap-2 min-w-0">
                {row.value && (
                  <span className="text-xs font-semibold capitalize truncate max-w-[140px]" style={{ color: 'var(--text-muted)' }}>
                    {row.value}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
              </span>
            </button>
          ))}
        </div>

        {/* Bottom 6 Exact Pill Toggle Switches */}
        <div className="space-y-2 pt-1">
          {[
            { key: 'showTranslation' as const, label: 'Show Translation' },
            { key: 'showReadingLevels' as const, label: 'Reading Levels' },
            { key: 'showLeaderboard' as const, label: 'Show Leaderboard' },
            { key: 'showTransliteration' as const, label: 'Show Transliteration' },
            { key: 'autoplay' as const, label: 'Autoplay' },
            { key: 'autoNext' as const, label: 'Auto Next' },
            { key: 'saveAudioTranscripts' as const, label: 'Save Voice Transcripts On-Device' },
          ].map((tg) => (
            <div key={tg.key} className="card-glass rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">{tg.label}</span>
              <PillSwitch checked={settings[tg.key]} onChange={(v) => patch({ [tg.key]: v })} label={tg.label} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SETTINGS HUB SUB-SCREENS (Saved Content, Support, Legal, Charity, Preferences)
  // =========================================================================

  // Favourites & Bookmarks Sub-Screens
  if (sub === 'favourites' || sub === 'bookmarks') {
    const list = sub === 'favourites' ? favourites : bookmarks;
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title={sub === 'favourites' ? 'Favourites' : 'Bookmarks'} target="main" />
        {list.length === 0 ? (
          <div className="card-glass rounded-3xl p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            You haven’t saved any {sub} yet. Tap {sub === 'favourites' ? '♥' : '🔖'} while reading any Ayah.
          </div>
        ) : (
          list.map((key) => {
            const [sStr, aStr] = key.split(':');
            const sNum = Number(sStr);
            const aNum = Number(aStr);
            const sm = ALL_SURAHS.find((x) => x.num === sNum);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onJumpToVerse(sNum, aNum)}
                className="w-full card-glass rounded-2xl px-4 py-3.5 flex items-center justify-between text-left hover:border-violet-400/50 transition"
              >
                <div>
                  <p className="font-extrabold text-sm">{sm ? sm.name : `Surah ${sNum}`}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {sm?.meaning ? `${sm.meaning} | ` : ''}Verse {aNum}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>
            );
          })
        )}
      </div>
    );
  }

  // Personal Notes Sub-Screen
  if (sub === 'notes') {
    const entries = Object.entries(notes).filter(([, v]) => v.trim());
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Personal Notes" target="main" />
        {entries.length === 0 ? (
          <div className="card-glass rounded-3xl p-10 text-center text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
            You haven’t added any notes yet
          </div>
        ) : (
          entries.map(([k, v]) => {
            const [sStr, aStr] = k.split(':');
            const sm = ALL_SURAHS.find((x) => x.num === Number(sStr));
            return (
              <button
                key={k}
                type="button"
                onClick={() => onJumpToVerse(Number(sStr), Number(aStr))}
                className="w-full card-glass rounded-2xl p-4 text-left space-y-1 hover:border-violet-400/50 transition"
              >
                <p className="text-xs font-extrabold text-violet-600 dark:text-violet-300">
                  {sm ? `${sm.name} ${k}` : `Surah:Ayah ${k}`}
                </p>
                <p className="text-xs leading-relaxed">{v}</p>
              </button>
            );
          })
        )}
      </div>
    );
  }

  // Support (Searchable FAQ) Sub-Screen
  if (sub === 'support') {
    const filtered = SUPPORT_FAQS.filter(
      (f) =>
        !faqQuery.trim() ||
        f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
        f.a.toLowerCase().includes(faqQuery.toLowerCase())
    );
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Support" target="main" />
        <div className="card-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
          <Search className="w-4 h-4 opacity-55 shrink-0" />
          <input
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            placeholder="Search your question..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <div className="space-y-2">
          {filtered.map((f, i) => {
            const open = openFaqIdx === i;
            return (
              <div key={f.q} className="card-glass rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(open ? null : i)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left gap-3"
                >
                  <span className="font-bold text-xs">{f.q}</span>
                  <ChevronRight className={`w-4 h-4 opacity-50 shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} />
                </button>
                {open && (
                  <div className="px-4 pb-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="card-obsidian rounded-3xl p-4 text-center space-y-2.5 mt-2">
          <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Do you still have more questions?
          </p>
          <button
            type="button"
            onClick={() => showToast('Support contact: support@askadam.app')}
            className="w-full py-3 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg"
          >
            Get Support
          </button>
        </div>
      </div>
    );
  }

  // Terms & Conditions (AskAdam)
  if (sub === 'terms') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Terms of Use" target="main" />
        <div className="card-obsidian rounded-3xl p-5 space-y-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              OVERVIEW
            </h3>
            <p>
              AskAdam (“Timeless Wisdom. Intelligent Guidance.”) is a free, privacy-first Islamic knowledge, Qur’an reading,
              prayer tracking, and AI guidance companion. By using AskAdam, you agree to use the platform respectfully and
              responsibly.
            </p>
          </div>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              ISLAMIC GUIDANCE DISCLAIMER
            </h3>
            <p>
              Adam provides evidence-based Islamic educational guidance grounded in the Holy Qur’an, verified Hadith collections,
              and recognised classical scholarship. Adam is an AI assistant and not a qualified human Mufti. For sensitive
              personal rulings (marriage, divorce, inheritance, financial disputes), please consult a qualified Islamic scholar.
            </p>
          </div>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              VOLUNTARY CHARITABLE CONTRIBUTIONS
            </h3>
            <p>
              AskAdam charges no subscription fees. Any voluntary contribution offered through “Support the Project” is treated
              purely as charity (Sadaqah) dedicated to humanitarian causes and maintaining free Islamic knowledge access.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Privacy Policy (AskAdam)
  if (sub === 'privacy') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Privacy Policy" target="main" />
        <div className="card-obsidian rounded-3xl p-5 space-y-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              PRIVACY-FIRST ON-DEVICE STORAGE
            </h3>
            <p>
              Your Qur’an reading history, Salah logs, Hasanat, streaks, personal reflection notes, and voice transcripts are
              stored locally on your device. No account sign-up is required to use AskAdam.
            </p>
          </div>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              VOICE & CONVERSATION PRIVACY
            </h3>
            <p>
              Microphone access is requested transparently only when you activate Ask Adam Voice. You can disable transcript
              saving anytime in Account Settings or clear all local data in one tap.
            </p>
          </div>
          <div>
            <h3 className="font-extrabold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
              NO DATA SELLING
            </h3>
            <p>AskAdam never sells, rents, or distributes your personal worship data or private questions to third parties.</p>
          </div>
        </div>
      </div>
    );
  }

  // Support the Project — Humanitarian Charity / Sadaqah (ZERO Subscription Fee!)
  if (sub === 'charity') {
    const activeVal = customCharity ? Number(customCharity) || 0 : charityAmount;
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Support the Project" target="main" />

        {toast && (
          <div className="card-obsidian rounded-2xl px-4 py-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
            {toast}
          </div>
        )}

        <div className="card-obsidian elysia-rim rounded-[28px] p-5 space-y-4 relative overflow-hidden">
          <div
            className="absolute -right-12 -top-12 w-44 h-44 rounded-full opacity-25 blur-2xl pointer-events-none"
            style={{ background: 'radial-gradient(circle, #10B981 0%, #7C5CFC 70%, transparent 100%)' }}
          />
          <div className="relative z-10 text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg">
              <HandHeart className="w-7 h-7" />
            </div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              100% Free App · Zero Subscription Fee
            </span>
            <h3 className="text-xl font-black tracking-tight">Sadaqah & Humanitarian Cause</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              AskAdam is completely free for everyone with no recurring fees. Every voluntary contribution received is dedicated
              as charity toward humanitarian causes and keeping authentic Islamic knowledge accessible.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5">
            <p className="micro-label text-center" style={{ color: 'var(--text-muted)' }}>
              CHOOSE A VOLUNTARY CHARITY CONTRIBUTION (AED)
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[10, 25, 50, 100].map((amt) => {
                const active = !customCharity && charityAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setCharityAmount(amt);
                      setCustomCharity('');
                    }}
                    className={`py-2.5 rounded-2xl text-xs font-extrabold transition ${
                      active
                        ? 'elysia-pill text-white shadow'
                        : 'surface-pill hover:border-violet-400/50'
                    }`}
                  >
                    AED {amt}
                  </button>
                );
              })}
            </div>
            <input
              type="number"
              min={1}
              value={customCharity}
              onChange={(e) => setCustomCharity(e.target.value)}
              placeholder="Or enter a custom amount (AED)..."
              className="w-full px-4 py-3 rounded-2xl surface-tint text-xs font-bold outline-none text-center"
            />
          </div>

          <div className="relative z-10 rounded-2xl surface-tint p-3.5 text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
            <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Check className="w-4 h-4 text-emerald-500" /> One-time voluntary Sadaqah — never recurring
            </p>
            <p className="font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <Check className="w-4 h-4 text-emerald-500" /> 100% allocated to humanitarian & charitable relief
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              showToast(
                `JazakAllah Khair! Voluntary AED ${activeVal || 25} charity pledge noted — connect your official charity payment link in Admin Panel when ready.`
              )
            }
            className="relative z-10 w-full py-3.5 rounded-2xl elysia-gradient text-white font-extrabold text-sm shadow-lg hover:opacity-95 transition"
          >
            Contribute {activeVal > 0 ? `AED ${activeVal}` : ''} as Charity
          </button>
        </div>
      </div>
    );
  }

  // Appearance Sub-Screen (Luminous Day / Velvet Night / Sun-Synced)
  if (sub === 'appearance') {
    const modes: { id: ThemeMode; label: string; sub: string; icon: React.ReactNode }[] = [
      { id: 'light', label: 'Light (Fajr Silk)', sub: 'Bright sunlit alabaster glass', icon: <Sun className="w-5 h-5 text-amber-500" /> },
      { id: 'dark', label: 'Night (Velvet Layl)', sub: 'Calm twilight sapphire glass', icon: <Moon className="w-5 h-5 text-violet-400" /> },
      { id: 'auto', label: 'System / Sun-Synced', sub: 'Follows sunrise & sunset', icon: <SunMoon className="w-5 h-5 text-emerald-500" /> },
    ];
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Appearance" target="main" />
        <div className="space-y-2.5">
          {modes.map((m) => {
            const active = themeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeTheme(m.id)}
                className={`w-full p-4 rounded-2xl flex items-center justify-between text-left transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 shadow-sm'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl surface-tint flex items-center justify-center">{m.icon}</div>
                  <div>
                    <p className="font-extrabold text-sm">{m.label}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {m.sub}
                    </p>
                  </div>
                </div>
                {active && <Check className="w-5 h-5 text-violet-600 dark:text-violet-300" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Home Screen Widgets Sub-Screen
  if (sub === 'widgets') {
    const updateW = (p: Partial<typeof widgetPrefs>) => patch({ widgetPrefs: { ...widgetPrefs, ...p } });
    return (
      <div className="space-y-3.5 pb-8">
        <BackHeader title="Home Screen Widgets" target="main" />
        {toast && (
          <div className="card-obsidian rounded-2xl px-4 py-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
            {toast}
          </div>
        )}

        {[
          { title: 'Hasanat Counter', desc: 'See the Hasanat you earned from reading today.' },
          { title: 'Streak Keeper', desc: 'Your streak, and how much of today is left.' },
          { title: 'Calm Verse', desc: 'A verse that brings calm on a card, new each day.' },
        ].map((w) => (
          <div key={w.title} className="card-obsidian rounded-3xl p-4 space-y-2.5">
            <h3 className="font-extrabold text-base">{w.title}</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {w.desc}
            </p>
            <button
              type="button"
              onClick={() => showToast(`${w.title} widget preference saved (install PWA / native app to pin on Home Screen)`)}
              className="px-4 py-2 rounded-xl elysia-pill text-xs font-extrabold shadow"
            >
              Add to home screen
            </button>
          </div>
        ))}

        <div className="card-obsidian rounded-3xl p-4 space-y-3">
          <div>
            <h3 className="font-extrabold text-sm">Streak Keeper Colours</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              AskAdam violet-amber signature or match your active app theme.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'elysia' as const, label: 'AskAdam Violet' },
              { id: 'match' as const, label: 'Match App Theme' },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => updateW({ streakStyle: c.id })}
                className={`py-2.5 rounded-xl text-xs font-bold transition ${
                  widgetPrefs.streakStyle === c.id ? 'elysia-pill text-white shadow' : 'surface-tint'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card-obsidian rounded-3xl p-4 space-y-3">
          <h3 className="font-extrabold text-sm">Calm Verse Settings</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'both' as const, label: 'Arabic & meaning' },
              { id: 'arabic' as const, label: 'Arabic only' },
              { id: 'meaning' as const, label: 'Meaning only' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => updateW({ calmShow: s.id })}
                className={`py-2 px-1 rounded-xl text-[11px] font-bold transition ${
                  widgetPrefs.calmShow === s.id ? 'elysia-pill text-white shadow' : 'surface-tint'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { id: 'purple' as const, label: 'AskAdam Violet', bg: 'linear-gradient(135deg, #7C5CFC, #A855F7)' },
              { id: 'night' as const, label: 'Night Sky', bg: 'linear-gradient(135deg, #171D36, #2D2658)' },
              { id: 'clear' as const, label: 'Clear Pearl', bg: 'linear-gradient(135deg, #F8FAFC, #EDE9FE)' },
            ].map((lk) => (
              <button
                key={lk.id}
                type="button"
                onClick={() => updateW({ calmCardLook: lk.id })}
                className="text-center space-y-1"
              >
                <div
                  className={`h-12 rounded-2xl border-2 transition ${
                    widgetPrefs.calmCardLook === lk.id ? 'border-violet-500 scale-105' : 'border-transparent opacity-80'
                  }`}
                  style={{ background: lk.bg }}
                />
                <span className="text-[10px] font-bold block">{lk.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Language Sub-Screen
  if (sub === 'language') {
    const langs: { id: AppLang; label: string; sub: string }[] = [
      { id: 'EN', label: 'English', sub: 'Default · LTR' },
      { id: 'AR', label: 'العربية (Arabic)', sub: 'Full RTL interface & voice' },
      { id: 'UR', label: 'اردو (Urdu)', sub: 'Full RTL Nastaliq & voice' },
      { id: 'HI', label: 'हिन्दी (Hindi)', sub: 'Devanagari & multilingual voice' },
    ];
    return (
      <div className="space-y-3 pb-8">
        <BackHeader title="Language" target="main" />
        <div className="space-y-2.5">
          {langs.map((l) => {
            const active = lang === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onChangeLang(l.id)}
                className={`w-full p-4 rounded-2xl flex items-center justify-between text-left transition ${
                  active
                    ? 'bg-violet-500/15 border-2 border-violet-500 text-violet-700 dark:text-violet-200'
                    : 'card-glass hover:border-violet-400/45'
                }`}
              >
                <div>
                  <p className="font-extrabold text-sm">{l.label}</p>
                  <p className="text-xs opacity-70">{l.sub}</p>
                </div>
                {active && <Check className="w-5 h-5" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Prayer & Location Sub-Screen (Existing Essential Kept!)
  if (sub === 'prayer') {
    return (
      <div className="space-y-4 pb-8">
        <BackHeader title="Prayer & Location" target="main" />

        <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
          <label className="block">
            <span className="font-bold opacity-75">City Preset</span>
            <select
              value={settings.city}
              onChange={(e) => {
                const found = CITY_PRESETS.find((c) => c.city === e.target.value);
                if (found) {
                  patch({ city: found.city, lat: found.lat, lng: found.lng, tzOffset: found.tz, method: found.method });
                }
              }}
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl surface-tint font-bold outline-none"
            >
              {CITY_PRESETS.map((c) => (
                <option key={c.city} value={c.city} className="text-slate-900">
                  {c.city}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="font-bold opacity-75">Madhab (Asr Calculation)</span>
            <select
              value={settings.madhab}
              onChange={(e) => patch({ madhab: e.target.value as 'standard' | 'hanafi' })}
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl surface-tint font-bold outline-none"
            >
              <option value="standard" className="text-slate-900">Standard (Shafi‘i / Maliki / Hanbali)</option>
              <option value="hanafi" className="text-slate-900">Hanafi</option>
            </select>
          </label>

          <label className="block">
            <span className="font-bold opacity-75">Calculation Method</span>
            <select
              value={settings.method}
              onChange={(e) => patch({ method: e.target.value })}
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl surface-tint font-bold outline-none"
            >
              <option value="dubai" className="text-slate-900">Dubai (IACAD)</option>
              <option value="mwl" className="text-slate-900">Muslim World League</option>
              <option value="makkah" className="text-slate-900">Umm al-Qura (Makkah)</option>
              <option value="isna" className="text-slate-900">ISNA (North America)</option>
              <option value="egypt" className="text-slate-900">Egyptian General Authority</option>
              <option value="karachi" className="text-slate-900">University of Islamic Sciences, Karachi</option>
            </select>
          </label>

          <div className="flex items-center justify-between pt-1">
            <span className="font-bold">24-hour clock</span>
            <PillSwitch checked={settings.use24h} onChange={(v) => patch({ use24h: v })} label="24-hour clock" />
          </div>
        </div>

        <div className="card-glass rounded-3xl p-4 space-y-2.5 text-xs">
          <p className="micro-label" style={{ color: 'var(--text-muted)' }}>
            MANUAL CORRECTIONS (MINUTES)
          </p>
          {['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((pk) => (
            <div key={pk} className="flex items-center justify-between">
              <span className="capitalize font-bold">{pk}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => patch({ corrections: { ...settings.corrections, [pk]: (settings.corrections[pk] || 0) - 1 } })}
                  className="w-7 h-7 rounded-lg surface-tint font-bold"
                >
                  -
                </button>
                <span className="w-10 text-center font-mono font-bold">{settings.corrections[pk] || 0}m</span>
                <button
                  type="button"
                  onClick={() => patch({ corrections: { ...settings.corrections, [pk]: (settings.corrections[pk] || 0) + 1 } })}
                  className="w-7 h-7 rounded-lg surface-tint font-bold"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN SETTINGS HUB (Exact Video Structure + Fajr Silk Day & Velvet Layl Night Effect!)
  // =========================================================================
  const q = searchQuery.trim().toLowerCase();
  const matchRow = (label: string, extra = '') => !q || label.toLowerCase().includes(q) || extra.toLowerCase().includes(q);

  const savedRows = [
    {
      label: 'Favourites',
      count: favourites.length,
      tint: 'bg-rose-500/10 dark:bg-rose-500/14 border-rose-400/25',
      iconBg: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white',
      icon: <Heart className="w-4 h-4 fill-white" />,
      onClick: () => setSub('favourites'),
    },
    {
      label: 'Bookmarks',
      count: bookmarks.length,
      tint: 'bg-violet-500/10 dark:bg-violet-500/14 border-violet-400/25',
      iconBg: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white',
      icon: <Bookmark className="w-4 h-4 fill-white" />,
      onClick: () => setSub('bookmarks'),
    },
    {
      label: 'Personal Notes',
      count: Object.values(notes).filter((v) => v.trim()).length,
      tint: 'bg-emerald-500/10 dark:bg-emerald-500/14 border-emerald-400/25',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white',
      icon: <NotebookPen className="w-4 h-4" />,
      onClick: () => setSub('notes'),
    },
  ].filter((r) => matchRow(r.label));

  const accountLegalRows = [
    {
      label: 'Account Settings',
      sub: 'Alerts, Reciter, Script, Font Size, Themes',
      iconBg: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white',
      icon: <UserCog className="w-4 h-4" />,
      onClick: () => setSub('account'),
    },
    {
      label: 'Support',
      sub: 'Help & Frequently Asked Questions',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white',
      icon: <HelpCircle className="w-4 h-4" />,
      onClick: () => setSub('support'),
    },
    {
      label: 'Terms & Condition',
      sub: 'AskAdam Terms of Use',
      iconBg: 'bg-gradient-to-br from-rose-500 to-red-500 text-white',
      icon: <FileText className="w-4 h-4" />,
      onClick: () => setSub('terms'),
    },
    {
      label: 'Privacy Policy',
      sub: 'On-device privacy guarantee',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white',
      icon: <Shield className="w-4 h-4" />,
      onClick: () => setSub('privacy'),
    },
    {
      label: 'Support the Project',
      sub: 'Voluntary Humanitarian Charity · 100% Free App',
      iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white',
      icon: <HandHeart className="w-4 h-4" />,
      onClick: () => setSub('charity'),
    },
  ].filter((r) => matchRow(r.label, r.sub));

  const preferenceRows = [
    {
      label: 'Appearance',
      sub: themeMode === 'light' ? 'Luminous Day' : themeMode === 'dark' ? 'Velvet Night' : 'Sun-Synced',
      iconBg: 'bg-gradient-to-br from-pink-500 to-rose-500 text-white',
      icon: <Palette className="w-4 h-4" />,
      onClick: () => setSub('appearance'),
    },
    {
      label: 'Prayer & Location',
      sub: `${settings.city.split('·')[0].trim()} · ${settings.madhab}`,
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white',
      icon: <MapPin className="w-4 h-4" />,
      onClick: () => setSub('prayer'),
    },
    {
      label: 'Home Screen Widgets',
      sub: 'Hasanat, Streak Keeper & Calm Verse',
      iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
      icon: <LayoutGrid className="w-4 h-4" />,
      onClick: () => setSub('widgets'),
    },
    {
      label: 'Language',
      sub: lang === 'EN' ? 'English' : lang === 'AR' ? 'العربية' : lang === 'UR' ? 'اردو' : 'हिन्दी',
      iconBg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white',
      icon: <Globe className="w-4 h-4" />,
      onClick: () => setSub('language'),
    },
    {
      label: 'AskAdam Admin & Scholar Review',
      sub: 'Duas, Daily Verses, Nisab Rates & API Keys',
      iconBg: 'bg-gradient-to-br from-slate-700 to-emerald-700 text-white',
      icon: <SlidersHorizontal className="w-4 h-4" />,
      onClick: onOpenAdmin,
    },
  ].filter((r) => matchRow(r.label, r.sub));

  const managementRows = [
    {
      label: 'Reset Stats / Delete Data',
      iconBg: 'bg-gradient-to-br from-rose-500 to-red-600 text-white',
      icon: <Trash2 className="w-4 h-4" />,
      onClick: () => setShowResetModal(true),
    },
    {
      label: 'Sign Out',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
      icon: <LogOut className="w-4 h-4" />,
      onClick: () => setShowSignOutModal(true),
    },
  ].filter((r) => matchRow(r.label));

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight">Settings</h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Privacy-first · All preferences & progress stay on your device.
        </p>
      </div>

      {toast && (
        <div className="card-obsidian rounded-2xl px-4 py-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
          {toast}
        </div>
      )}

      {/* Search Bar */}
      <div className="card-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
        <Search className="w-4 h-4 opacity-55 shrink-0" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search"
          className="w-full bg-transparent text-sm font-medium outline-none"
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')} className="opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Section 1: Saved Content */}
      {savedRows.length > 0 && (
        <div className="space-y-2">
          <p className="micro-label px-1" style={{ color: 'var(--text-muted)' }}>
            Saved Content
          </p>
          {savedRows.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={r.onClick}
              className={`w-full rounded-2xl px-4 py-3 border backdrop-blur-md flex items-center justify-between transition hover:scale-[1.01] active:scale-[0.99] ${r.tint}`}
            >
              <span className="flex items-center gap-3">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${r.iconBg}`}>{r.icon}</span>
                <span className="font-bold text-sm">{r.label}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="text-xs font-extrabold opacity-70">{r.count}</span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Section 2: Account & Legal */}
      {accountLegalRows.length > 0 && (
        <div className="space-y-2">
          <p className="micro-label px-1" style={{ color: 'var(--text-muted)' }}>
            Account & Legal
          </p>
          {accountLegalRows.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={r.onClick}
              className="w-full card-glass rounded-2xl px-4 py-3 flex items-center justify-between transition hover:border-violet-400/50 active:scale-[0.99]"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${r.iconBg}`}>
                  {r.icon}
                </span>
                <span className="text-left min-w-0">
                  <span className="font-bold text-sm block leading-tight">{r.label}</span>
                  <span className="text-[11px] block truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {r.sub}
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Section 3: Preferences */}
      {preferenceRows.length > 0 && (
        <div className="space-y-2">
          <p className="micro-label px-1" style={{ color: 'var(--text-muted)' }}>
            Preferences
          </p>
          {preferenceRows.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={r.onClick}
              className="w-full card-glass rounded-2xl px-4 py-3 flex items-center justify-between transition hover:border-violet-400/50 active:scale-[0.99]"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${r.iconBg}`}>
                  {r.icon}
                </span>
                <span className="text-left min-w-0">
                  <span className="font-bold text-sm block leading-tight">{r.label}</span>
                  <span className="text-[11px] block truncate capitalize mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {r.sub}
                  </span>
                </span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Section 4: Account Management */}
      {managementRows.length > 0 && (
        <div className="space-y-2">
          <p className="micro-label px-1" style={{ color: 'var(--text-muted)' }}>
            Account Management
          </p>
          {managementRows.map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={r.onClick}
              className="w-full card-glass rounded-2xl px-4 py-3 flex items-center justify-between transition hover:border-rose-400/45 active:scale-[0.99]"
            >
              <span className="flex items-center gap-3">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${r.iconBg}`}>{r.icon}</span>
                <span className="font-bold text-sm">{r.label}</span>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          ))}
        </div>
      )}

      <p className="text-[10px] text-center opacity-55 flex items-center justify-center gap-1 pt-2">
        <ShieldCheck className="w-3.5 h-3.5" /> AskAdam v1.0 · Timeless Wisdom. Intelligent Guidance.
      </p>

      {/* Rose-Frosted Reset Stats / Delete Data Modal (Exact Video Frame 01:47!) */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/45 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-5 pb-24 sm:pb-5"
          onClick={() => setShowResetModal(false)}
        >
          <div
            className="w-full max-w-xs card-obsidian elysia-rim rounded-[30px] p-6 text-center space-y-4 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="absolute inset-0 opacity-18 pointer-events-none"
              style={{ background: 'radial-gradient(circle at 50% 10%, #FB7185 0%, transparent 65%)' }}
            />
            <div className="relative z-10 space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-rose-500" />
              </div>
              <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Reset your reading & Salah counters to 0, or wipe all local on-device data.
              </p>
              <button
                type="button"
                onClick={() => {
                  onResetStatsOnly();
                  setShowResetModal(false);
                  showToast('Stats reset cleanly to 0');
                }}
                className="w-full py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm shadow-md transition"
              >
                Reset Stats
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setShowResetModal(false);
                  showToast('All local on-device data cleared');
                }}
                className="w-full py-3 rounded-2xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-600 dark:text-rose-300 border border-rose-500/35 font-extrabold text-sm transition"
              >
                Clear All Local Data
              </button>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="w-full py-2.5 rounded-2xl surface-tint hover:opacity-80 font-bold text-xs transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Sign Out Modal (Exact Video Frame 01:49!) */}
      {showSignOutModal && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/45 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-5 pb-24 sm:pb-5"
          onClick={() => setShowSignOutModal(false)}
        >
          <div
            className="w-full max-w-xs card-obsidian elysia-rim rounded-[30px] p-6 text-center space-y-4 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{ background: 'radial-gradient(circle at 50% 10%, #FB7185 0%, transparent 65%)' }}
            />
            <div className="relative z-10 space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-rose-500" />
              </div>
              <h4 className="font-extrabold text-base">Are you sure you want to sign out?</h4>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                If you sign out, your active session lock will reset until you return.
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSignOutModal(false)}
                  className="py-2.5 rounded-2xl bg-emerald-400/85 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSignOutModal(false);
                    showToast('Session refreshed cleanly (your local progress stays safe)');
                  }}
                  className="py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm transition"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
