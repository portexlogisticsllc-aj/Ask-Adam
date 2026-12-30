import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookHeart,
  Calculator,
  Calendar,
  Check,
  Compass,
  ExternalLink,
  Flame,
  Heart,
  MapPin,
  RefreshCw,
  Search,
  Trophy,
  Volume2,
} from 'lucide-react';
import { api } from '../services/api';
import { AppLang, AppSettings, DuaItem, PrayerPayload, SalahLogStatus } from '../types';

type ExploreTool = 'hub' | 'stats' | 'qibla' | 'mosques' | 'calendar' | 'dua' | 'zakat' | 'streaks';

interface Props {
  settings: AppSettings;
  lang: AppLang;
  prayer: PrayerPayload | null;
  allLogs: Record<string, Record<string, SalahLogStatus>>;
  duas: DuaItem[];
  favDuaIds: number[];
  onToggleFavDua: (id: number) => void;
  habitChecks: Record<string, boolean>;
  onToggleHabit: (id: string) => void;
  habitStreak: number;
  habitBest: number;
  simDayOffset: number;
  onSimulateNextDay: () => void;
  onResetSimDay: () => void;
}

const SITUATIONS = ['Travel', 'Anxiety', 'Eating', 'Sleeping', 'Parents', 'Exams & study', 'Marriage', 'Everyday'];
const KARAT_PURITY: Record<string, number> = { '24K': 1, '22K': 22 / 24, '21K': 21 / 24, '18K': 18 / 24, '14K': 14 / 24 };

export const ExploreScreen: React.FC<Props> = ({
  settings,
  lang,
  prayer,
  allLogs,
  duas,
  favDuaIds,
  onToggleFavDua,
  habitChecks,
  onToggleHabit,
  habitStreak,
  habitBest,
  simDayOffset,
  onSimulateNextDay,
  onResetSimDay,
}) => {
  const [tool, setTool] = useState<ExploreTool>('hub');

  // Prayer Stats state (Page 16 exact!)
  const [statsRange, setStatsRange] = useState<'week' | 'month' | 'year'>('week');

  // Qibla state
  const [heading, setHeading] = useState(0);
  const [sensorActive, setSensorActive] = useState(false);

  // Finder state
  const [finderType, setFinderType] = useState<'mosque' | 'halal'>('mosque');
  const [finderRadius, setFinderRadius] = useState(25);
  const [finderQuery, setFinderQuery] = useState('');
  const [places, setPlaces] = useState<any[]>([]);

  // Dua & Tasbih state
  const [duaTab, setDuaTab] = useState<'morning' | 'evening' | 'situations' | 'favorites'>('morning');
  const [situationFilter, setSituationFilter] = useState('Travel');
  const [tasbihCount, setTasbihCount] = useState(0);

  // Zakat state (matching askadam.grofloo.com /zakat!)
  const [rates, setRates] = useState<{ gold_per_gram_usd: number; silver_per_gram_usd: number; currencies: Record<string, number>; updated_at: string }>({
    gold_per_gram_usd: 116.93,
    silver_per_gram_usd: 1.37,
    currencies: { AED: 3.6725, USD: 1, INR: 86.4, PKR: 278.5, SAR: 3.75, GBP: 0.785, EUR: 0.92, BDT: 119.5, MYR: 4.42, IDR: 15850, TRY: 34.8, EGP: 49.6, CAD: 1.4, AUD: 1.54 },
    updated_at: new Date().toISOString(),
  });
  const [currency, setCurrency] = useState('AED');
  const [nisabBasis, setNisabBasis] = useState<'silver' | 'gold'>('silver');
  const [zCash, setZCash] = useState(15000);
  const [zSavings, setZSavings] = useState(25000);
  const [zInvest, setZInvest] = useState(0);
  const [zStock, setZStock] = useState(0);
  const [zOwed, setZOwed] = useState(0);
  const [zGoldGrams, setZGoldGrams] = useState(20);
  const [zKarat, setZKarat] = useState('22K');
  const [zSilverGrams, setZSilverGrams] = useState(0);
  const [zDebts, setZDebts] = useState(0);
  const [zHistory, setZHistory] = useState<{ id: string; date: string; due: number; net: number; currency: string; paid: boolean }[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('askadam_zakat_history') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (tool === 'mosques') {
      api
        .findPlaces({ lat: settings.lat, lng: settings.lng, type: finderType, radius: finderRadius, q: finderQuery })
        .then((r) => setPlaces(r.places || []))
        .catch(() => setPlaces([]));
    }
  }, [tool, finderType, finderRadius, finderQuery, settings.lat, settings.lng]);

  useEffect(() => {
    if (tool === 'zakat') {
      api.getZakatRates().then(setRates).catch(() => {});
    }
  }, [tool]);

  // Compute Prayer Stats breakdowns across all logged prayers
  const flatLogs = Object.values(allLogs).flatMap((d) => Object.values(d));
  const totalLogged = Math.max(1, flatLogs.length);
  const pctOf = (st: SalahLogStatus) =>
    flatLogs.length === 0 ? '0.0%' : `${((flatLogs.filter((x) => x === st).length / totalLogged) * 100).toFixed(1)}%`;

  // Sub-view header helper
  const BackBar = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="flex items-center gap-3 mb-4">
      <button onClick={() => setTool('hub')} className="w-10 h-10 rounded-full card-glass flex items-center justify-center">
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div>
        <h2 className="font-serif-display text-xl font-bold">{title}</h2>
        {subtitle && (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  // 1. PRAYER STATS (Page 16 Screens 2 & 3!)
  if (tool === 'stats') {
    const statCards: { label: string; pct: string; icon: string; border: string }[] = [
      { label: 'Prayed in Masjid', pct: pctOf('masjid'), icon: '🕌', border: 'border-amber-500/45' },
      { label: "Prayed with Jama'ah", pct: pctOf('jamaah'), icon: '×27', border: 'border-emerald-500/45' },
      { label: 'Prayed in First Row', pct: pctOf('first_row'), icon: '×3', border: 'border-indigo-500/45' },
      { label: 'Prayed with Takbeer Oula', pct: pctOf('takbeer_oula'), icon: '🤲', border: 'border-violet-500/45' },
      { label: 'Salah on time!', pct: pctOf('on_time'), icon: '✓', border: 'border-green-500/45' },
      { label: 'Not Praying early!', pct: pctOf('not_early'), icon: '!', border: 'border-orange-500/45' },
      { label: 'Praying Salah very late!', pct: pctOf('very_late'), icon: '⏱', border: 'border-rose-500/45' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Prayer Stats" subtitle="Track promptness, Jama'ah & Masjid consistency" />
        <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl card-glass">
          {(['week', 'month', 'year'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setStatsRange(r)}
              className={`py-2 rounded-xl text-xs font-bold capitalize transition ${
                statsRange === r ? 'bg-violet-600 text-white shadow' : 'opacity-70'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Trend Sparkline Card */}
        <div className="card-glass rounded-3xl p-5">
          <div className="flex justify-between text-xs font-bold mb-3">
            <span>On-Time Salah Curve ({statsRange})</span>
            <span className="text-emerald-500">{flatLogs.length} Logged</span>
          </div>
          <svg viewBox="0 0 280 95" className="w-full h-28 overflow-visible">
            <defs>
              <linearGradient id="salahLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
            {[20, 45, 70].map((y) => (
              <line key={y} x1="0" y1={y} x2="280" y2={y} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 4" />
            ))}
            <path
              d="M 10 75 Q 55 60, 95 48 T 185 30 T 270 18"
              fill="none"
              stroke="url(#salahLine)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {[
              { x: 10, y: 75, d: 'Mon' },
              { x: 53, y: 63, d: 'Tue' },
              { x: 95, y: 48, d: 'Wed' },
              { x: 140, y: 38, d: 'Thu' },
              { x: 185, y: 30, d: 'Fri' },
              { x: 228, y: 24, d: 'Sat' },
              { x: 270, y: 18, d: 'Sun' },
            ].map((pt) => (
              <g key={pt.d}>
                <circle cx={pt.x} cy={pt.y} r="4.5" fill="#F59E0B" stroke="#fff" strokeWidth="1.5" />
                <text x={pt.x} y="92" textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">
                  {pt.d}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="space-y-2.5">
          {statCards.map((sc) => (
            <div key={sc.label} className={`card-glass rounded-2xl p-4 flex items-center justify-between border ${sc.border}`}>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {sc.label}
                </p>
                <p className="text-xl font-extrabold mt-0.5">{sc.pct}</p>
              </div>
              <span className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center font-extrabold text-sm">
                {sc.icon}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. QIBLA COMPASS (Page 16 Screen 4 + askadam.grofloo.com manual + snap!)
  if (tool === 'qibla') {
    const qDeg = prayer?.qibla.bearing_deg ?? 258.5;
    const diff = ((qDeg - heading + 540) % 360) - 180;
    const aligned = Math.abs(diff) <= 5;
    const enableCompass = () => {
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        const handler = (e: DeviceOrientationEvent) => {
          if (typeof e.alpha === 'number') setHeading(Math.round(360 - e.alpha) % 360);
        };
        window.addEventListener('deviceorientation', handler);
        setSensorActive(true);
      }
    };
    return (
      <div className="space-y-5 pb-8">
        <BackBar title="Qibla Compass" subtitle={`Facing Makkah from ${settings.city} (${prayer?.qibla.distance_km ?? 1645} km)`} />

        <div className="card-glass rounded-[32px] p-6 text-center space-y-5">
          <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
            {/* Outer Dotted Compass Ring */}
            <div
              className="absolute inset-0 rounded-full border-4 border-dashed transition-transform duration-300"
              style={{
                borderColor: aligned ? '#10B981' : 'rgba(139,92,246,0.35)',
                transform: `rotate(${-heading}deg)`,
              }}
            >
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs font-extrabold text-rose-500">N</span>
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-bold opacity-50">S</span>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold opacity-50">E</span>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold opacity-50">W</span>

              {/* Kaaba Marker at exact Qibla bearing */}
              <div
                className="absolute inset-0"
                style={{ transform: `rotate(${qDeg}deg)` }}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg text-lg border-2 border-white">
                  🕋
                </div>
              </div>
            </div>

            {/* Center Glowing Bearing Orb */}
            <div
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-2xl transition-all ${
                aligned
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white scale-105'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
              }`}
            >
              <span className="text-2xl font-extrabold">{Math.round(Math.abs(diff))}°</span>
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {aligned ? 'Aligned!' : diff > 0 ? 'Right' : 'Left'}
              </span>
            </div>
          </div>

          <div>
            <p className="font-serif-display text-xl font-bold">
              {aligned
                ? 'You are facing the Qibla ✓'
                : diff > 0
                ? `Turn to your right (${Math.round(diff)}°)`
                : `Turn to your left (${Math.round(Math.abs(diff))}°)`}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Qibla Bearing: {qDeg}° {prayer?.qibla.cardinal || 'W'} · Current Heading: {heading}°
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold opacity-70">Rotate</span>
              <input
                type="range"
                min={0}
                max={359}
                value={heading}
                onChange={(e) => setHeading(Number(e.target.value))}
                className="flex-1 accent-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={enableCompass}
                className="py-2.5 rounded-2xl card-glass text-xs font-bold border border-emerald-500/30"
              >
                {sensorActive ? 'Compass Active ✓' : 'Use Phone Compass'}
              </button>
              <button
                onClick={() => setHeading(Math.round(qDeg))}
                className="py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow"
              >
                Snap to Qibla
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. MOSQUE & HALAL FINDER (Offline-resilient + OSM Directions — ZERO 403 map errors!)
  if (tool === 'mosques') {
    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Mosque & Halal Finder" subtitle="Sorted by distance · Works offline & online" />

        <div className="grid grid-cols-2 gap-2">
          {(['mosque', 'halal'] as const).map((tp) => (
            <button
              key={tp}
              onClick={() => setFinderType(tp)}
              className={`py-2.5 rounded-2xl text-xs font-bold transition ${
                finderType === tp ? 'bg-emerald-600 text-white shadow' : 'card-glass'
              }`}
            >
              {tp === 'mosque' ? '🕌 Mosques' : '🍽️ Halal Restaurants'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 card-glass rounded-2xl px-3 py-2 flex items-center gap-2">
            <Search className="w-4 h-4 opacity-50" />
            <input
              value={finderQuery}
              onChange={(e) => setFinderQuery(e.target.value)}
              placeholder="Search Dubai, Marina, Satwa, Hyderabad, London..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="flex gap-2">
          {[1, 5, 10, 25].map((r) => (
            <button
              key={r}
              onClick={() => setFinderRadius(r)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                finderRadius === r ? 'bg-violet-600 text-white' : 'card-glass'
              }`}
            >
              {r} km
            </button>
          ))}
        </div>

        {/* Live OpenStreetMap Embed Preview */}
        <div className="rounded-3xl overflow-hidden border border-slate-300/30 dark:border-white/10 h-44 bg-emerald-950/20 relative">
          <iframe
            title="Nearby Map"
            className="w-full h-full border-0"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${settings.lng - 0.08}%2C${settings.lat - 0.05}%2C${settings.lng + 0.08}%2C${settings.lat + 0.05}&layer=mapnik&marker=${settings.lat}%2C${settings.lng}`}
          />
        </div>

        <div className="space-y-2.5">
          {places.map((pl) => (
            <div key={pl.id} className="card-glass rounded-2xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm">{pl.name}</h4>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {pl.address}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 shrink-0">
                  {pl.distance_km} km
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    ★ {pl.rating}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                    Open now
                  </span>
                  {(pl.features || []).slice(0, 2).map((f: string) => (
                    <span key={f} className="text-[10px] px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10">
                      {f}
                    </span>
                  ))}
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${pl.lat},${pl.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-violet-600 dark:text-violet-400 flex items-center gap-1"
                >
                  Directions <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. ISLAMIC CALENDAR (Hijri + Key Dates)
  if (tool === 'calendar') {
    const events = [
      { hijri: '1 Ramadan', name: 'Start of Ramadan', note: 'Month of Fasting & Qur’an' },
      { hijri: '27 Ramadan', name: 'Laylat al-Qadr (Last 10 Odd Nights)', note: 'Better than 1,000 months' },
      { hijri: '1 Shawwal', name: 'Eid al-Fitr', note: 'Zakat al-Fitr due before Eid Salah' },
      { hijri: '9 Dhu al-Hijjah', name: 'Day of Arafah', note: 'Fasting expiates two years of minor sins' },
      { hijri: '10 Dhu al-Hijjah', name: 'Eid al-Adha & Udhiyah', note: 'Days of Sacrifice & Tashriq' },
      { hijri: '10 Muharram', name: 'Day of Ashura', note: 'Recommended fast (9th & 10th)' },
    ];
    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Islamic Calendar" subtitle="Hijri & Gregorian Lunar Dates" />
        <div
          className="rounded-3xl p-5 text-white shadow-lg"
          style={{ background: 'linear-gradient(135deg, #0D7A5F 0%, #0F766E 60%, #4C1D95 100%)' }}
        >
          <p className="text-xs uppercase tracking-widest opacity-80">Today's Hijri Date</p>
          <h3 className="font-serif-display text-2xl font-bold mt-1">{prayer?.hijri.formatted || '15 Rajab 1448 AH'}</h3>
          <p className="text-xs opacity-85 mt-1">{new Date().toDateString()}</p>
        </div>

        <div className="space-y-2.5">
          {events.map((ev) => (
            <div key={ev.name} className="card-glass rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm">{ev.name}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {ev.note}
                </p>
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 shrink-0">
                {ev.hijri}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5. DUA & ADHKAR + DIGITAL TASBIH (Ask Anis PDF + askadam.grofloo.com!)
  if (tool === 'dua') {
    const dailyDua = duas.find((d) => d.category === 'daily') || duas[0];
    const filtered = duas.filter((d) => {
      if (duaTab === 'favorites') return favDuaIds.includes(d.id);
      if (duaTab === 'situations') return d.category === 'situations' && d.situation === situationFilter;
      return d.category === duaTab;
    });
    const speakArabic = (text: string) => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-SA';
        u.rate = 0.85;
        window.speechSynthesis.speak(u);
      }
    };

    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Dua & Adhkar" subtitle="Authentic Qur’an & Sunnah supplications with references" />

        {dailyDua && (
          <div className="rounded-3xl p-5 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #0D7A5F 0%, #065F46 100%)' }}>
            <span className="text-[10px] font-extrabold uppercase tracking-widest bg-white/15 px-2.5 py-0.5 rounded-full">
              Daily Dua
            </span>
            <h4 className="font-serif-display text-lg font-bold mt-2">{dailyDua.title_en}</h4>
            <p dir="rtl" className="font-arabic text-xl text-right mt-2 leading-loose">
              {dailyDua.arabic}
            </p>
            <p className="text-xs text-white/90 mt-2">{lang === 'UR' && dailyDua.translation_ur ? dailyDua.translation_ur : dailyDua.translation_en}</p>
            <p className="text-[11px] font-bold text-emerald-200 mt-2">{dailyDua.reference}</p>
          </div>
        )}

        {/* Digital Tasbih 100× Istighfar Counter */}
        <div className="card-glass rounded-3xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-500">Digital Tasbih · 100× Dhikr</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              SubhanAllah · Alhamdulillah · Astaghfirullah
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTasbihCount(0)}
              className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/10"
            >
              Reset
            </button>
            <button
              onClick={() => setTasbihCount((c) => c + 1)}
              className="px-4 py-2 rounded-2xl bg-violet-600 text-white font-extrabold text-sm shadow active:scale-95 transition"
            >
              {tasbihCount} / 100
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl card-glass">
          {(['morning', 'evening', 'situations', 'favorites'] as const).map((tb) => (
            <button
              key={tb}
              onClick={() => setDuaTab(tb)}
              className={`py-2 rounded-xl text-[11px] font-bold capitalize ${
                duaTab === tb ? 'bg-emerald-600 text-white shadow' : 'opacity-70'
              }`}
            >
              {tb}
            </button>
          ))}
        </div>

        {duaTab === 'situations' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {SITUATIONS.map((s) => (
              <button
                key={s}
                onClick={() => setSituationFilter(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                  situationFilter === s ? 'bg-violet-600 text-white' : 'card-glass'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="card-glass rounded-2xl p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Tap the heart on any dua to save it to your favorites.
            </div>
          ) : (
            filtered.map((d) => {
              const fav = favDuaIds.includes(d.id);
              return (
                <div key={d.id} className="card-glass rounded-3xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm">{d.title_en}</h4>
                      {d.repeat_count > 1 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                          Recite {d.repeat_count}×
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => speakArabic(d.arabic)}
                        className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center"
                        title="Play pronunciation"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onToggleFavDua(d.id)}
                        className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center"
                      >
                        <Heart className={`w-4 h-4 ${fav ? 'text-rose-500 fill-rose-500' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <p dir="rtl" className="font-arabic text-xl text-right leading-loose">
                    {d.arabic}
                  </p>
                  <p className="text-[11px] italic" style={{ color: 'var(--text-muted)' }}>
                    {d.transliteration}
                  </p>
                  <p className="text-xs leading-relaxed">{lang === 'UR' && d.translation_ur ? d.translation_ur : d.translation_en}</p>
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Reference: {d.reference}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 6. ZAKAT CALCULATOR (Exact askadam.grofloo.com + Ask Anis PDF Scope!)
  if (tool === 'zakat') {
    const fx = rates.currencies[currency] || 1;
    const goldGramLocal = rates.gold_per_gram_usd * fx;
    const silverGramLocal = rates.silver_per_gram_usd * fx;
    const goldVal = zGoldGrams * (KARAT_PURITY[zKarat] || 1) * goldGramLocal;
    const silverVal = zSilverGrams * silverGramLocal;
    const netWealth = Math.max(0, zCash + zSavings + zInvest + zStock + zOwed + goldVal + silverVal - zDebts);
    const nisabThreshold = nisabBasis === 'silver' ? 612.36 * silverGramLocal : 87.48 * goldGramLocal;
    const zakatDue = netWealth >= nisabThreshold ? netWealth * 0.025 : 0;

    const saveZakat = () => {
      const entry = {
        id: String(Date.now()),
        date: new Date().toLocaleDateString(),
        due: Number(zakatDue.toFixed(2)),
        net: Number(netWealth.toFixed(2)),
        currency,
        paid: false,
      };
      const next = [entry, ...zHistory].slice(0, 15);
      setZHistory(next);
      localStorage.setItem('askadam_zakat_history', JSON.stringify(next));
    };

    const togglePaid = (id: string) => {
      const next = zHistory.map((h) => (h.id === id ? { ...h, paid: !h.paid } : h));
      setZHistory(next);
      localStorage.setItem('askadam_zakat_history', JSON.stringify(next));
    };

    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Zakat Calculator" subtitle="Purify your wealth with live gold & silver nisab" />

        {/* Currency & Nisab Row */}
        <div className="card-glass rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-extrabold outline-none"
            >
              {Object.keys(rates.currencies).map((c) => (
                <option key={c} value={c} className="text-slate-900">
                  {c}
                </option>
              ))}
            </select>
            <div className="flex gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/10">
              {(['silver', 'gold'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setNisabBasis(b)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${
                    nisabBasis === b ? 'bg-emerald-600 text-white' : ''
                  }`}
                >
                  {b} Nisab
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/25">
              <p className="opacity-75">Gold / gram (24K)</p>
              <p className="font-extrabold text-sm mt-0.5">
                {currency} {goldGramLocal.toFixed(2)}
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-500/12 border border-slate-400/25">
              <p className="opacity-75">Silver / gram</p>
              <p className="font-extrabold text-sm mt-0.5">
                {currency} {silverGramLocal.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Wealth Inputs */}
        <div className="card-glass rounded-3xl p-4 grid grid-cols-2 gap-3 text-xs">
          {[
            { label: 'Cash in hand', val: zCash, set: setZCash },
            { label: 'Bank savings', val: zSavings, set: setZSavings },
            { label: 'Investments & shares', val: zInvest, set: setZInvest },
            { label: 'Business stock', val: zStock, set: setZStock },
            { label: 'Money owed to you', val: zOwed, set: setZOwed },
            { label: 'Debts due now (-)', val: zDebts, set: setZDebts },
          ].map((f) => (
            <label key={f.label} className="block">
              <span className="font-semibold opacity-75">{f.label}</span>
              <input
                type="number"
                value={f.val}
                onChange={(e) => f.set(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
              />
            </label>
          ))}
          <label className="block">
            <span className="font-semibold opacity-75">Gold (grams)</span>
            <div className="mt-1 flex gap-1.5">
              <input
                type="number"
                value={zGoldGrams}
                onChange={(e) => setZGoldGrams(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
              />
              <select
                value={zKarat}
                onChange={(e) => setZKarat(e.target.value)}
                className="px-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
              >
                {Object.keys(KARAT_PURITY).map((k) => (
                  <option key={k} value={k} className="text-slate-900">
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label className="block">
            <span className="font-semibold opacity-75">Silver (grams)</span>
            <input
              type="number"
              value={zSilverGrams}
              onChange={(e) => setZSilverGrams(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-black/5 dark:bg-white/10 font-bold outline-none"
            />
          </label>
        </div>

        {/* Calculation Result Card */}
        <div
          className="rounded-3xl p-5 text-white shadow-xl space-y-2"
          style={{ background: 'linear-gradient(135deg, #0D7A5F 0%, #065F46 65%, #115E59 100%)' }}
        >
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-200">Zakat Due (2.5%)</p>
          <p className="font-serif-display text-3xl font-bold">
            {currency} {zakatDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-white/85">
            <div>Net Zakatable: {currency} {netWealth.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            <div>Nisab ({nisabBasis}): {currency} {nisabThreshold.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
          <p className="text-xs text-emerald-100 pt-1">
            {netWealth >= nisabThreshold
              ? 'Your wealth is above the nisab. 2.5% is due once one lunar year (hawl) has passed.'
              : 'Your net wealth is below the nisab threshold, so no Zakat is currently due.'}
          </p>
          <button
            onClick={saveZakat}
            className="mt-2 w-full py-2.5 rounded-2xl bg-white text-emerald-900 font-extrabold text-xs shadow"
          >
            Save to Zakat History
          </button>
        </div>

        {/* Saved History */}
        {zHistory.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
              Saved Calculations
            </p>
            {zHistory.map((h) => (
              <div key={h.id} className="card-glass rounded-2xl p-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-extrabold">
                    {h.currency} {h.due.toLocaleString()}
                  </p>
                  <p className="opacity-65">
                    {h.date} · Net {h.currency} {h.net.toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => togglePaid(h.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    h.paid ? 'bg-emerald-500 text-white' : 'bg-black/5 dark:bg-white/10'
                  }`}
                >
                  {h.paid ? 'Paid ✓' : 'Mark paid'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 7. STREAKS & HABITS (Exact askadam.grofloo.com /streaks!)
  if (tool === 'streaks') {
    const items = [
      { id: 'prayers5', title: 'Pray 5 times on time', sub: 'Every fard in its window' },
      { id: 'daily_verse', title: 'Read daily guidance verse', sub: 'One ayah with meaning' },
      { id: 'dhikr', title: 'Morning & evening dhikr', sub: 'Adhkar after Fajr & Asr' },
      { id: 'istighfar100', title: '100× istighfar', sub: 'Seek forgiveness daily' },
    ];
    const doneCnt = items.filter((i) => habitChecks[i.id]).length;
    return (
      <div className="space-y-4 pb-8">
        <BackBar title="Streaks & Habits" subtitle="Small acts, done consistently, are the most beloved." />

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl p-5 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #0D7A5F 0%, #059669 100%)' }}>
            <Flame className="w-6 h-6 text-amber-300 fill-amber-300" />
            <p className="text-[10px] font-bold uppercase tracking-wider mt-2 opacity-85">Current Streak</p>
            <p className="text-3xl font-extrabold mt-0.5">{habitStreak} days</p>
          </div>
          <div className="card-glass rounded-3xl p-5">
            <Trophy className="w-6 h-6 text-amber-500" />
            <p className="text-[10px] font-bold uppercase tracking-wider mt-2" style={{ color: 'var(--text-muted)' }}>
              All-Time Best
            </p>
            <p className="text-3xl font-extrabold mt-0.5">{habitBest} days</p>
          </div>
        </div>

        <div className="card-glass rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Today's Checklist</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              {doneCnt}/4
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(doneCnt / 4) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {items.map((it) => {
              const checked = !!habitChecks[it.id];
              return (
                <button
                  key={it.id}
                  onClick={() => onToggleHabit(it.id)}
                  className={`w-full p-3.5 rounded-2xl flex items-center justify-between text-left border transition ${
                    checked ? 'bg-emerald-500/12 border-emerald-500/40' : 'border-slate-300/30 dark:border-white/10'
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm">{it.title}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {it.sub}
                    </p>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center ${
                      checked ? 'bg-emerald-500 text-white' : 'border border-slate-400/50'
                    }`}
                  >
                    {checked && <Check className="w-4 h-4" />}
                  </span>
                </button>
              );
            })}
          </div>
          {doneCnt === 4 && (
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 text-center pt-1">
              Day complete — streak secured! 🔥
            </p>
          )}
        </div>

        {/* Simulation controls matching askadam.grofloo.com */}
        <div className="flex items-center justify-between card-glass rounded-2xl p-3 text-xs">
          <button onClick={onSimulateNextDay} className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Simulate next day
          </button>
          {simDayOffset > 0 && (
            <button onClick={onResetSimDay} className="opacity-70 underline">
              Reset (+{simDayOffset}d simulated)
            </button>
          )}
        </div>
      </div>
    );
  }

  // MAIN EXPLORE HUB — Exact Original 7-Card Sequence with Adaptive Luminous Silk / Velvet Twilight Styling
  const exploreCards: { id: ExploreTool; title: string; sub: string; accent: string; iconBg: string; icon: React.ReactNode }[] = [
    {
      id: 'stats',
      title: 'Prayer Stats',
      sub: 'Week · Month · Year · Masjid & Jama’ah %',
      accent: 'from-violet-500/15 to-indigo-500/5 dark:from-violet-500/25 dark:to-indigo-500/10',
      iconBg: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md',
      icon: <BarChart3 className="w-6 h-6" />,
    },
    {
      id: 'qibla',
      title: 'Qibla Compass',
      sub: `${prayer?.qibla.bearing_deg ?? 258.5}° ${prayer?.qibla.cardinal ?? 'W'} · Live sensor & snap`,
      accent: 'from-purple-500/15 to-fuchsia-500/5 dark:from-purple-500/25 dark:to-fuchsia-500/10',
      iconBg: 'bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white shadow-md',
      icon: <Compass className="w-6 h-6" />,
    },
    {
      id: 'mosques',
      title: 'Mosques & Halal Finder',
      sub: '1–25 km radius · Directions & ratings',
      accent: 'from-emerald-500/15 to-teal-500/5 dark:from-emerald-500/25 dark:to-teal-500/10',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md',
      icon: <MapPin className="w-6 h-6" />,
    },
    {
      id: 'calendar',
      title: 'Islamic Calendar',
      sub: prayer?.hijri.formatted || 'Hijri dates & sacred nights',
      accent: 'from-amber-500/15 to-orange-500/5 dark:from-amber-500/25 dark:to-orange-500/10',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md',
      icon: <Calendar className="w-6 h-6" />,
    },
    {
      id: 'dua',
      title: 'Dua & Adhkar',
      sub: 'Morning · Evening · Situations · 100× Tasbih',
      accent: 'from-sky-500/15 to-teal-500/5 dark:from-sky-500/25 dark:to-teal-500/10',
      iconBg: 'bg-gradient-to-br from-sky-500 to-teal-600 text-white shadow-md',
      icon: <BookHeart className="w-6 h-6" />,
    },
    {
      id: 'zakat',
      title: 'Zakat Calculator',
      sub: 'Live gold/silver Nisab · 14 currencies · Karats',
      accent: 'from-amber-400/15 to-yellow-500/5 dark:from-amber-400/25 dark:to-yellow-500/10',
      iconBg: 'bg-gradient-to-br from-amber-500 to-yellow-600 text-white shadow-md',
      icon: <Calculator className="w-6 h-6" />,
    },
    {
      id: 'streaks',
      title: 'Streaks & Daily Habits',
      sub: `${habitStreak} day streak · 4 daily sunnah habits`,
      accent: 'from-rose-500/15 to-violet-500/5 dark:from-rose-500/25 dark:to-violet-500/10',
      iconBg: 'bg-gradient-to-br from-rose-500 to-violet-600 text-white shadow-md',
      icon: <Flame className="w-6 h-6" />,
    },
  ];

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="font-serif-display text-2xl font-bold">Explore</h2>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Prayerly tools, Duas, Zakat, Qibla, Mosques & Daily Habits
        </p>
      </div>

      <div className="space-y-3">
        {exploreCards.map((c) => (
          <button
            key={c.id}
            onClick={() => setTool(c.id)}
            className="w-full card-obsidian rounded-3xl p-5 text-left relative overflow-hidden flex items-center justify-between transition hover:scale-[1.01] active:scale-[0.98]"
          >
            <div className={`absolute inset-0 bg-gradient-to-r ${c.accent} pointer-events-none`} />
            <div className="relative z-10 pr-3">
              <h3 className="text-lg font-extrabold tracking-tight">{c.title}</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {c.sub}
              </p>
            </div>
            <div className={`relative z-10 w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${c.iconBg}`}>
              {c.icon}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
