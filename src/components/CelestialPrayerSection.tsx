import React, { useEffect, useState } from 'react';
import { Bell, Check, CheckCircle2, Info, MapPin, Moon, Sparkles, Sun, Users, Volume2, X } from 'lucide-react';
import { AppSettings, PrayerPayload, PrayerTimeItem, SalahLogStatus } from '../types';

interface Props {
  prayer: PrayerPayload | null;
  settings: AppSettings;
  isDark: boolean;
  todayLogs: Record<string, SalahLogStatus>;
  onLogPrayer: (prayerKey: string, status: SalahLogStatus) => void;
  alarms: Record<string, { enabled: boolean; offsetMin: number; sound: boolean }>;
  onUpdateAlarm: (prayerKey: string, cfg: { enabled: boolean; offsetMin: number; sound: boolean }) => void;
}

const BAND_CLASS: Record<string, string> = {
  fajr: 'band-fajr',
  sunrise: 'band-sunrise',
  dhuhr: 'band-dhuhr',
  asr: 'band-asr',
  maghrib: 'band-maghrib',
  isha: 'band-isha',
  tahajjud: 'band-tahajjud',
  duha: 'band-duha',
};

function formatCountdown(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return {
    hms: `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`,
    human: `${h} hrs ${m} mins`,
  };
}

export const CelestialPrayerSection: React.FC<Props> = ({
  prayer,
  settings,
  isDark,
  todayLogs,
  onLogPrayer,
  alarms,
  onUpdateAlarm,
}) => {
  const [tickSec, setTickSec] = useState(0);
  const [loggerPrayer, setLoggerPrayer] = useState<PrayerTimeItem | null>(null);
  const [alarmPrayer, setAlarmPrayer] = useState<PrayerTimeItem | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    setTickSec(0);
    const id = setInterval(() => setTickSec((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [prayer?.remaining_seconds]);

  if (!prayer) {
    return (
      <div className="card-glass rounded-3xl p-5 animate-pulse">
        <div className="h-36 rounded-2xl bg-black/10 dark:bg-white/10" />
      </div>
    );
  }

  const remaining = Math.max(0, prayer.remaining_seconds - tickSec);
  const cd = formatCountdown(remaining);
  const pct = Math.min(98, Math.max(6, Math.round(prayer.window_progress * 100)));
  const zoneColor =
    prayer.prayerly_zone === 'green'
      ? '#22C55E'
      : prayer.prayerly_zone === 'amber'
      ? '#F59E0B'
      : '#EF4444';

  const statusBadge = (st?: SalahLogStatus) => {
    if (!st) return null;
    const map: Record<SalahLogStatus, { bg: string; label: string }> = {
      masjid: { bg: '#EAB308', label: 'Masjid' },
      jamaah: { bg: '#10B981', label: '×27' },
      first_row: { bg: '#6366F1', label: 'Row 1' },
      takbeer_oula: { bg: '#8B5CF6', label: 'Takbeer' },
      on_time: { bg: '#22C55E', label: 'On time' },
      not_early: { bg: '#F97316', label: 'Late' },
      very_late: { bg: '#F43F5E', label: 'Very late' },
      missed: { bg: '#64748B', label: 'Qada' },
      excused: { bg: '#EC4899', label: 'Paused' },
    };
    return map[st];
  };

  return (
    <section className="rounded-[28px] overflow-hidden shadow-xl border border-white/15 relative">
      {/* Dynamic Celestial Day/Night Sky Hero (Prayerly Signature Elevated) */}
      <div
        className="relative px-5 pt-5 pb-6 overflow-hidden transition-all duration-700"
        style={{ background: 'var(--sky-gradient)' }}
      >
        {/* Twinkling Stars in Night Mode / Soft Sunbeams in Day Mode */}
        {isDark ? (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { top: '14%', left: '12%', d: '0s' },
              { top: '22%', left: '78%', d: '0.8s' },
              { top: '38%', left: '26%', d: '1.4s' },
              { top: '18%', left: '48%', d: '2.1s' },
              { top: '42%', left: '88%', d: '0.4s' },
              { top: '55%', left: '15%', d: '1.9s' },
              { top: '30%', left: '64%', d: '2.6s' },
            ].map((s, idx) => (
              <span
                key={idx}
                className="star-twinkle absolute w-1 h-1 rounded-full bg-white"
                style={{ top: s.top, left: s.left, animationDelay: s.d }}
              />
            ))}
          </div>
        ) : (
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full opacity-40 blur-2xl"
            style={{ background: 'radial-gradient(circle, #FFF7CC 0%, #FDBA74 55%, transparent 72%)' }}
          />
        )}

        {/* Top Location & Info Row */}
        <div className="relative z-10 flex items-center justify-between text-white">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15">
            <MapPin className="w-3.5 h-3.5 text-emerald-300" />
            <span>{settings.city}</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-violet-300" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium bg-black/20 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
              {prayer.hijri.formatted}
            </span>
            <button
              onClick={() => setShowInfo(!showInfo)}
              aria-label="Prayer calculation info"
              className="w-7 h-7 rounded-full bg-black/25 backdrop-blur-md flex items-center justify-center border border-white/15 hover:bg-black/40"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {showInfo && (
          <div className="relative z-10 mt-3 p-3 rounded-2xl bg-black/45 backdrop-blur-md text-white/90 text-xs border border-white/15">
            Method: <strong>{prayer.method_name}</strong> · Madhab: <strong className="capitalize">{prayer.madhab}</strong> · Qibla:{' '}
            <strong>
              {prayer.qibla.bearing_deg}° {prayer.qibla.cardinal}
            </strong>{' '}
            ({prayer.qibla.distance_km} km to Makkah)
          </div>
        )}

        {/* Active Prayer Pill + Live Countdown + Celestial Orb */}
        <div className="relative z-10 mt-5 text-center text-white">
          <div className="inline-flex items-center gap-2 bg-black/30 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-2">
            <Check className="w-4 h-4 text-emerald-300" />
            <span className="font-semibold text-sm">
              {prayer.current_prayer.name} {prayer.current_prayer.formatted}
            </span>
            <span
              className="w-2.5 h-2.5 rounded-full shadow"
              style={{ backgroundColor: zoneColor }}
              title={prayer.prayerly_zone_label}
            />
          </div>

          <h3 className="mt-3 text-xl font-bold tracking-tight drop-shadow-sm">
            {cd.human} until {prayer.next_prayer.name}
          </h3>

          {/* Floating Sun (Day) or Crescent Moon (Night) */}
          <div className="my-4 flex justify-center">
            {isDark ? (
              <div className="float-slow relative w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br from-indigo-200/20 to-violet-400/10 border border-white/15 shadow-[0_0_40px_rgba(167,139,250,0.35)]">
                <Moon className="w-9 h-9 text-indigo-100 fill-indigo-100/90" />
              </div>
            ) : (
              <div className="float-slow relative w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br from-amber-200 to-orange-300 border border-white/60 shadow-[0_0_45px_rgba(251,191,36,0.65)]">
                <Sun className="w-9 h-9 text-amber-700" />
              </div>
            )}
          </div>

          <p className="text-[11px] uppercase tracking-[0.2em] text-white/80 font-semibold">Today</p>

          {/* Prayerly On-Time Salah Timer Bar (Green -> Amber -> Red) */}
          <div className="mt-2.5 bg-white/95 dark:bg-[#111528]/95 text-slate-900 dark:text-white rounded-2xl px-3.5 py-2.5 flex items-center gap-3 shadow-lg border border-white/20">
            <span className="font-mono text-xs font-bold tabular-nums min-w-[54px] text-left">
              {cd.hms}
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, #22C55E 0%, ${zoneColor} 100%)`,
                }}
              />
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-white/90 font-medium">{prayer.prayerly_zone_label}</p>
        </div>
      </div>

      {/* Adaptive Prayer Bands — Airy Sunlit Silk in Day Mode, Velvet Twilight in Night Mode */}
      <div className="divide-y divide-violet-500/10 dark:divide-white/8">
        {prayer.prayers.map((p) => {
          const logged = todayLogs[p.key];
          const badge = statusBadge(logged);
          const isCurrent = prayer.current_prayer.key === p.key;
          const alarmCfg = alarms[p.key];
          return (
            <div
              key={p.key}
              className={`${BAND_CLASS[p.key] || 'band-dhuhr'} px-5 py-3.5 flex items-center justify-between transition-all active:scale-[0.99]`}
            >
              <button
                onClick={() => setAlarmPrayer(p)}
                className="text-left flex items-center gap-3 group"
              >
                <span className="text-[11px] font-mono font-bold opacity-75 min-w-[60px]">
                  {p.formatted}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[14px]">{p.name}</span>
                    <span className="font-arabic text-sm opacity-80">{p.arabic}</span>
                    {isCurrent && (
                      <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full elysia-pill text-white shadow-sm">
                        Now
                      </span>
                    )}
                    {alarmCfg?.enabled && <Bell className="w-3 h-3 inline text-amber-500 dark:text-amber-300" />}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                {badge && (
                  <span
                    className="text-[10px] font-bold px-2.5 py-0.5 rounded-full text-white shadow-sm"
                    style={{ backgroundColor: badge.bg }}
                  >
                    {badge.label}
                  </span>
                )}
                <button
                  onClick={() => setLoggerPrayer(p)}
                  aria-label={`Log ${p.name}`}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all border ${
                    logged
                      ? 'elysia-gradient text-white border-white/50 shadow-[0_4px_14px_rgba(124,92,252,0.45)] scale-105'
                      : isDark
                      ? 'bg-white/10 text-slate-200 border-white/20 hover:bg-white/20'
                      : 'bg-white/75 text-slate-700 border-violet-500/20 hover:bg-white shadow-xs'
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[2.6]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Prayerly Granular Salah Logger Modal (Exact Screen 4 on Page 2 of Attached PDF!) */}
      {loggerPrayer && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setLoggerPrayer(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-white/15"
            style={{ background: 'var(--bg-surface-solid)', color: 'var(--text-primary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="font-bold text-lg">
                  Log {loggerPrayer.name} <span className="font-arabic opacity-70">{loggerPrayer.arabic}</span>
                </h4>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {loggerPrayer.formatted} · Select how you offered this Salah
                </p>
              </div>
              <button
                onClick={() => setLoggerPrayer(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-black/5 dark:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {settings.gender === 'male' && (
                <>
                  <button
                    onClick={() => {
                      onLogPrayer(loggerPrayer.key, 'masjid');
                      setLoggerPrayer(null);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-left transition"
                  >
                    <span className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold">
                      🕌
                    </span>
                    <span className="font-semibold text-sm text-amber-600 dark:text-amber-300">Prayed in Masjid</span>
                  </button>
                  <button
                    onClick={() => {
                      onLogPrayer(loggerPrayer.key, 'jamaah');
                      setLoggerPrayer(null);
                    }}
                    className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-left transition"
                  >
                    <span className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center text-xs font-extrabold">
                      ×27
                    </span>
                    <span className="font-semibold text-sm text-emerald-600 dark:text-emerald-300">Prayed with Jama'ah</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        onLogPrayer(loggerPrayer.key, 'first_row');
                        setLoggerPrayer(null);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-xs font-semibold"
                    >
                      <Users className="w-4 h-4" /> First Row (×3)
                    </button>
                    <button
                      onClick={() => {
                        onLogPrayer(loggerPrayer.key, 'takbeer_oula');
                        setLoggerPrayer(null);
                      }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-xs font-semibold"
                    >
                      <Sparkles className="w-4 h-4" /> Takbeer Oula
                    </button>
                  </div>
                </>
              )}

              <button
                onClick={() => {
                  onLogPrayer(loggerPrayer.key, 'on_time');
                  setLoggerPrayer(null);
                }}
                className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-green-500/30 bg-green-500/10 hover:bg-green-500/20 text-left transition"
              >
                <span className="w-9 h-9 rounded-full bg-green-500 text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </span>
                <span className="font-semibold text-sm text-green-600 dark:text-green-400">Salah on time!</span>
              </button>

              <button
                onClick={() => {
                  onLogPrayer(loggerPrayer.key, 'not_early');
                  setLoggerPrayer(null);
                }}
                className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-left transition"
              >
                <span className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </span>
                <span className="font-semibold text-sm text-orange-600 dark:text-orange-400">Not Praying early!</span>
              </button>

              <button
                onClick={() => {
                  onLogPrayer(loggerPrayer.key, 'very_late');
                  setLoggerPrayer(null);
                }}
                className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-left transition"
              >
                <span className="w-9 h-9 rounded-full bg-rose-500 text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </span>
                <span className="font-semibold text-sm text-rose-600 dark:text-rose-400">Praying Salah very late!</span>
              </button>

              {settings.gender === 'female' && (
                <button
                  onClick={() => {
                    onLogPrayer(loggerPrayer.key, 'excused');
                    setLoggerPrayer(null);
                  }}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl border border-pink-500/30 bg-pink-500/10 text-left transition"
                >
                  <span className="w-9 h-9 rounded-full bg-pink-500/20 text-pink-500 flex items-center justify-center">🌸</span>
                  <span className="font-semibold text-sm text-pink-600 dark:text-pink-300">Excused / Period Pause (Streak Protected)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ask Adam / Islam-way Prayer Alarm & Reminder Sheet */}
      {alarmPrayer && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setAlarmPrayer(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-5 shadow-2xl border border-white/15"
            style={{ background: 'var(--bg-surface-solid)', color: 'var(--text-primary)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="font-serif-display text-xl font-bold">
                  {alarmPrayer.name} <span className="font-arabic font-normal text-base opacity-75">{alarmPrayer.arabic}</span>
                </h4>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Today at {alarmPrayer.formatted}</p>
              </div>
              <button onClick={() => setAlarmPrayer(null)} className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const cur = alarms[alarmPrayer.key] || { enabled: true, offsetMin: 10, sound: true };
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3.5 rounded-2xl" style={{ background: 'var(--bg-surface-muted)' }}>
                    <div>
                      <p className="font-semibold text-sm">Alarm / reminder</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Repeats every day</p>
                    </div>
                    <button
                      onClick={() => onUpdateAlarm(alarmPrayer.key, { ...cur, enabled: !cur.enabled })}
                      className={`w-12 h-7 rounded-full p-1 transition ${cur.enabled ? 'bg-emerald-500' : 'bg-slate-400/50'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${cur.enabled ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                      Remind me
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[0, 5, 10, 15, 30].map((m) => (
                        <button
                          key={m}
                          onClick={() => onUpdateAlarm(alarmPrayer.key, { ...cur, offsetMin: m })}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            cur.offsetMin === m
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'border-slate-300/40 dark:border-white/15'
                          }`}
                        >
                          {m === 0 ? 'At time' : `${m} min before`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-2xl" style={{ background: 'var(--bg-surface-muted)' }}>
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-emerald-500" />
                      <span className="font-semibold text-sm">Play soft Adhan tone</span>
                    </div>
                    <button
                      onClick={() => onUpdateAlarm(alarmPrayer.key, { ...cur, sound: !cur.sound })}
                      className={`w-12 h-7 rounded-full p-1 transition ${cur.sound ? 'bg-emerald-500' : 'bg-slate-400/50'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${cur.sound ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>

                  <button
                    onClick={() => setAlarmPrayer(null)}
                    className="w-full py-3 rounded-2xl font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 transition"
                  >
                    Done
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
};
