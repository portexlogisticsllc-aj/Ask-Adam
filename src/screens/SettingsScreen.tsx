import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Globe,
  MapPin,
  Moon,
  NotebookPen,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  SunMoon,
  Trash2,
  Volume2,
} from 'lucide-react';
import { RECITERS } from '../data/quranData';
import { AppLang, AppSettings, ThemeMode } from '../types';

interface Props {
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  themeMode: ThemeMode;
  onChangeTheme: (m: ThemeMode) => void;
  lang: AppLang;
  onChangeLang: (l: AppLang) => void;
  notes: Record<string, string>;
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

export const SettingsScreen: React.FC<Props> = ({
  settings,
  onChangeSettings,
  themeMode,
  onChangeTheme,
  lang,
  onChangeLang,
  notes,
  onClearAllData,
  onOpenAdmin,
}) => {
  const [sub, setSub] = useState<'main' | 'script' | 'reciter' | 'prayer' | 'notes'>('main');

  const patch = (p: Partial<AppSettings>) => onChangeSettings({ ...settings, ...p });

  const Back = ({ title }: { title: string }) => (
    <div className="flex items-center gap-3 mb-4">
      <button onClick={() => setSub('main')} className="w-10 h-10 rounded-full card-glass flex items-center justify-center">
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h2 className="font-serif-display text-xl font-bold">{title}</h2>
    </div>
  );

  // Qur'an Script Sub-Screen (Page 4 Screen 4!)
  if (sub === 'script') {
    const scripts: { id: AppSettings['quranScript']; label: string }[] = [
      { id: 'madina', label: 'Madina (Uthmani)' },
      { id: 'indopak', label: 'Indo Pak Script' },
      { id: 'tajweed', label: 'Kitab Regular (Tajweed)' },
      { id: 'wbw', label: 'Word By Word Quran' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <Back title="Qur’an Script" />
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Choose a font & script mode
        </p>
        <div className="space-y-2.5">
          {scripts.map((sc) => (
            <button
              key={sc.id}
              onClick={() => patch({ quranScript: sc.id })}
              className={`w-full p-4 rounded-2xl text-left font-bold text-sm border transition ${
                settings.quranScript === sc.id
                  ? 'bg-violet-600/20 border-violet-500 text-violet-600 dark:text-violet-300'
                  : 'card-glass'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <div className="rounded-3xl p-6 border-2 border-dashed border-violet-500/50 text-center space-y-2">
          <p dir="rtl" className="font-arabic" style={{ fontSize: `${settings.arabicFontSize}px` }}>
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <div className="pt-2 flex items-center gap-3 text-xs">
            <span className="opacity-70">Size: {settings.arabicFontSize}px</span>
            <input
              type="range"
              min={22}
              max={42}
              value={settings.arabicFontSize}
              onChange={(e) => patch({ arabicFontSize: Number(e.target.value) })}
              className="flex-1 accent-violet-600"
            />
          </div>
        </div>
      </div>
    );
  }

  // Reciter Sub-Screen (Page 4 Screen 5!)
  if (sub === 'reciter') {
    return (
      <div className="space-y-4 pb-8">
        <Back title="Reciter" />
        <div className="card-glass rounded-3xl p-4 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span>Speed of reciter</span>
            <span className="text-violet-500">{settings.reciterSpeed.toFixed(2)}×</span>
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
          {RECITERS.map((r) => (
            <button
              key={r.id}
              onClick={() => patch({ reciterId: r.id })}
              className={`w-full p-4 rounded-2xl flex items-center justify-between border transition ${
                settings.reciterId === r.id
                  ? 'bg-violet-600 text-white border-violet-500 shadow-lg'
                  : 'card-glass'
              }`}
            >
              <div className="text-left">
                <p className="font-bold text-sm">{r.name}</p>
                <p className={`text-[11px] ${settings.reciterId === r.id ? 'text-white/80' : 'opacity-65'}`}>{r.style}</p>
              </div>
              <Volume2 className="w-4 h-4" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Prayer & Location Settings Sub-Screen (Page 20 Screen 2!)
  if (sub === 'prayer') {
    return (
      <div className="space-y-4 pb-8">
        <Back title="Prayer & Location" />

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
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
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
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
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
              className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
            >
              <option value="dubai" className="text-slate-900">Dubai (IACAD)</option>
              <option value="mwl" className="text-slate-900">Muslim World League</option>
              <option value="makkah" className="text-slate-900">Umm al-Qura (Makkah)</option>
              <option value="isna" className="text-slate-900">ISNA (North America)</option>
              <option value="egypt" className="text-slate-900">Egyptian General Authority</option>
              <option value="karachi" className="text-slate-900">University of Islamic Sciences, Karachi</option>
            </select>
          </label>

          <label className="flex items-center justify-between pt-1">
            <span className="font-bold">24-hour clock</span>
            <input
              type="checkbox"
              checked={settings.use24h}
              onChange={(e) => patch({ use24h: e.target.checked })}
              className="w-5 h-5 accent-emerald-600"
            />
          </label>
        </div>

        {/* Prayerly Manual Corrections */}
        <div className="card-glass rounded-3xl p-4 space-y-2.5 text-xs">
          <p className="font-extrabold uppercase tracking-wider opacity-70">Manual Corrections (minutes)</p>
          {['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((pk) => (
            <div key={pk} className="flex items-center justify-between">
              <span className="capitalize font-bold">{pk}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => patch({ corrections: { ...settings.corrections, [pk]: (settings.corrections[pk] || 0) - 1 } })}
                  className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 font-bold"
                >
                  -
                </button>
                <span className="w-10 text-center font-mono font-bold">{settings.corrections[pk] || 0}m</span>
                <button
                  onClick={() => patch({ corrections: { ...settings.corrections, [pk]: (settings.corrections[pk] || 0) + 1 } })}
                  className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 font-bold"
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

  // Personal Notes Sub-Screen (Page 20 Screen 1!)
  if (sub === 'notes') {
    const entries = Object.entries(notes).filter(([, v]) => v.trim());
    return (
      <div className="space-y-4 pb-8">
        <Back title="Personal Notes" />
        {entries.length === 0 ? (
          <div className="card-glass rounded-3xl p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            No Qur’an reflections saved yet. Tap the edit icon while reading any Ayah to save private notes on your device.
          </div>
        ) : (
          entries.map(([k, v]) => (
            <div key={k} className="card-glass rounded-2xl p-4 space-y-1">
              <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">Surah:Ayah {k}</p>
              <p className="text-xs leading-relaxed">{v}</p>
            </div>
          ))
        )}
      </div>
    );
  }

  // MAIN SETTINGS SCREEN (Page 4, 6, 20 Merged!)
  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="font-serif-display text-2xl font-bold">Settings</h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Privacy-first: everything stays on this device — no account required.
        </p>
      </div>

      {/* Day / Night / Auto Theme Switcher (User's Core Visual Request!) */}
      <div className="card-glass rounded-3xl p-4 space-y-2.5">
        <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Appearance · Day & Night Effect
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'light' as ThemeMode, label: 'Luminous Day', icon: <Sun className="w-4 h-4 text-amber-500" /> },
            { id: 'dark' as ThemeMode, label: 'Celestial Night', icon: <Moon className="w-4 h-4 text-violet-400" /> },
            { id: 'auto' as ThemeMode, label: 'Sun-Synced', icon: <SunMoon className="w-4 h-4 text-emerald-500" /> },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => onChangeTheme(m.id)}
              className={`p-3 rounded-2xl flex flex-col items-center gap-1.5 text-[11px] font-bold border transition ${
                themeMode === m.id
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow'
                  : 'border-slate-300/30 dark:border-white/10'
              }`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Multilingual EN / AR (RTL) / UR (RTL) / HI */}
      <div className="card-glass rounded-3xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          <Globe className="w-3.5 h-3.5" /> Language (Full RTL & Voice Support)
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[
            { id: 'EN' as AppLang, label: 'English' },
            { id: 'AR' as AppLang, label: 'العربية' },
            { id: 'UR' as AppLang, label: 'اردو' },
            { id: 'HI' as AppLang, label: 'हिन्दी' },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => onChangeLang(l.id)}
              className={`py-2.5 rounded-2xl text-xs font-bold border transition ${
                lang === l.id ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'border-slate-300/30 dark:border-white/10'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Personal Notes & Profile */}
      <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="font-bold opacity-70">Display Name</span>
            <input
              value={settings.userName}
              onChange={(e) => patch({ userName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
            />
          </label>
          <label className="block">
            <span className="font-bold opacity-70">Gender (Prayerly Mode)</span>
            <select
              value={settings.gender}
              onChange={(e) => patch({ gender: e.target.value as 'male' | 'female' })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
            >
              <option value="male" className="text-slate-900">Male (Masjid/Row/Takbeer)</option>
              <option value="female" className="text-slate-900">Female (Period Pause Support)</option>
            </select>
          </label>
        </div>

        <button onClick={() => setSub('notes')} className="w-full p-3 rounded-2xl bg-emerald-500/12 flex items-center justify-between font-bold">
          <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <NotebookPen className="w-4 h-4" /> Personal Notes ({Object.keys(notes).length})
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Rows (Quranly + Prayerly Settings) */}
      <div className="card-glass rounded-3xl divide-y divide-slate-300/20 dark:divide-white/10 overflow-hidden text-sm font-semibold">
        {[
          { label: 'Qur’an Script & Font Size', sub: settings.quranScript, icon: '📖', onClick: () => setSub('script') },
          { label: 'Reciter & Playback Speed', sub: `${settings.reciterSpeed}×`, icon: '🎙️', onClick: () => setSub('reciter') },
          { label: 'Prayer Location, Madhab & Corrections', sub: settings.city.split('·')[0], icon: '🕌', onClick: () => setSub('prayer') },
        ].map((row) => (
          <button key={row.label} onClick={row.onClick} className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition">
            <span className="flex items-center gap-3">
              <span>{row.icon}</span>
              <span className="text-left">
                <span className="block text-xs font-bold">{row.label}</span>
                <span className="block text-[11px] opacity-60 capitalize">{row.sub}</span>
              </span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
        ))}
      </div>

      {/* Quranly Toggles (Page 4 & 6 Exact!) */}
      <div className="card-glass rounded-3xl p-4 space-y-3 text-xs">
        <p className="font-extrabold uppercase tracking-wider opacity-70">Reading & Habit Preferences</p>
        {[
          { key: 'hideHasanat' as const, label: 'Hide Hasanat (Sincerity Mode)' },
          { key: 'showTranslation' as const, label: 'Show Translation' },
          { key: 'showTransliteration' as const, label: 'Show Transliteration' },
          { key: 'showReadingLevels' as const, label: 'Reading Levels (Break the Egg → Beast Mode)' },
          { key: 'showLeaderboard' as const, label: 'Show Leaderboard' },
          { key: 'autoplay' as const, label: 'Autoplay Audio' },
          { key: 'autoNext' as const, label: 'Auto Next Verse' },
          { key: 'saveAudioTranscripts' as const, label: 'Save Voice Transcripts On-Device' },
        ].map((tg) => (
          <label key={tg.key} className="flex items-center justify-between cursor-pointer">
            <span className="font-semibold">{tg.label}</span>
            <input
              type="checkbox"
              checked={settings[tg.key]}
              onChange={(e) => patch({ [tg.key]: e.target.checked })}
              className="w-5 h-5 accent-emerald-500"
            />
          </label>
        ))}
      </div>

      {/* Admin Content Panel Launcher */}
      <button
        onClick={onOpenAdmin}
        className="w-full p-4 rounded-3xl bg-gradient-to-r from-slate-900 to-emerald-950 text-white flex items-center justify-between shadow-lg border border-emerald-500/30"
      >
        <div className="flex items-center gap-3">
          <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
          <div className="text-left">
            <p className="font-bold text-sm">AskAdam Admin Panel & Scholar Review</p>
            <p className="text-[11px] text-white/70">Manage Duas, Daily Verses, Nisab Rates, Flagged Answers & Corpus Audit</p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Clear All Local Data (Privacy-first!) */}
      <button
        onClick={onClearAllData}
        className="w-full py-3.5 rounded-2xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-600 dark:text-rose-400 border border-rose-500/35 font-bold text-xs flex items-center justify-center gap-2 transition"
      >
        <Trash2 className="w-4 h-4" /> Clear All Local On-Device Data
      </button>

      <p className="text-[10px] text-center opacity-50 flex items-center justify-center gap-1">
        <ShieldCheck className="w-3.5 h-3.5" /> AskAdam · Timeless Wisdom. Intelligent Guidance.
      </p>
    </div>
  );
};
