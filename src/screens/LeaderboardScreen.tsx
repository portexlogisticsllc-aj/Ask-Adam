import React, { useState } from 'react';
import { Bell, Heart, Shield, UserPlus, X } from 'lucide-react';
import { AppSettings } from '../types';

interface Props {
  settings: AppSettings;
  userHasanat: number;
  onUpdateConsent: (consent: AppSettings['leaderboardConsent']) => void;
}

const FRIENDS_BOARD = [
  { rank: 1, initials: 'JS', name: 'Janab Salih Ahmed', country: 'ARE', hasanat: '0', color: 'from-violet-500 to-amber-500' },
];

const GLOBAL_BOARD = [
  { rank: 1, initials: 'MA', name: 'Mustapha Adamu', country: 'NGA', hasanat: '1.1M', color: 'from-amber-400 to-orange-500' },
  { rank: 2, initials: 'QL', name: 'Quran Lover', country: 'AUS', hasanat: '1.0M', color: 'from-violet-400 to-purple-600' },
  { rank: 3, initials: 'MM', name: 'Maryama Mahad', country: 'SOM', hasanat: '868.0K', color: 'from-emerald-400 to-teal-600' },
  { rank: 4, initials: 'MA', name: 'Mohamed Ameen', country: 'SOM', hasanat: '844.0K', color: 'from-teal-500 to-cyan-600' },
  { rank: 5, initials: 'MM', name: 'Muhammad Mansoor', country: 'PAK', hasanat: '818.5K', color: 'from-indigo-500 to-blue-600' },
  { rank: 6, initials: 'MD', name: 'Mohamed Abdullah', country: 'SOM', hasanat: '645.5K', color: 'from-rose-500 to-pink-600' },
];

const REGION_BOARD = [
  { rank: 1, initials: 'IM', name: 'Irfan Mohammed', country: 'ARE', hasanat: '323.7K', color: 'from-emerald-400 to-teal-600' },
  { rank: 2, initials: 'QL', name: 'Quran Lover', country: 'ARE', hasanat: '309.1K', color: 'from-violet-400 to-indigo-600' },
  { rank: 3, initials: 'B', name: 'Bles', country: 'ARE', hasanat: '186.5K', color: 'from-cyan-400 to-sky-600' },
  { rank: 4, initials: 'SR', name: 'Sabiha Rehman', country: 'ARE', hasanat: '166.4K', color: 'from-purple-500 to-fuchsia-600' },
  { rank: 5, initials: 'PP', name: 'Peace Promoter', country: 'ARE', hasanat: '156.0K', color: 'from-indigo-500 to-violet-600' },
  { rank: 6, initials: 'Z', name: 'Zoff', country: 'ARE', hasanat: '152.4K', color: 'from-emerald-500 to-green-600' },
];

export const LeaderboardScreen: React.FC<Props> = ({ settings, userHasanat, onUpdateConsent }) => {
  const [tab, setTab] = useState<'friends' | 'global' | 'region'>('friends');
  const [showConsent, setShowConsent] = useState(false);
  const [nudged, setNudged] = useState<string | null>(null);
  const [draft, setDraft] = useState(settings.leaderboardConsent);

  const liveFriends = [
    {
      rank: 1,
      initials: settings.userName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      name: settings.userName,
      country: 'ARE',
      hasanat: userHasanat.toLocaleString(),
      color: 'from-violet-500 to-amber-500',
    },
  ];
  const rows = tab === 'friends' ? liveFriends : tab === 'global' ? GLOBAL_BOARD : REGION_BOARD;

  return (
    <div className="space-y-4 pb-8">
      {/* Radiant Amethyst-Iris Header Banner (Bright & Uplifting in Day, Velvet Cosmic in Night) */}
      <div
        className="rounded-[28px] p-5 text-white shadow-xl space-y-3 relative overflow-hidden border border-white/20"
        style={{ background: 'linear-gradient(135deg, #7C5CFC 0%, #8B5CF6 52%, #6366F1 100%)' }}
      >
        <div
          className="absolute -right-12 -top-12 w-44 h-44 rounded-full pointer-events-none opacity-35 blur-2xl"
          style={{ background: 'radial-gradient(circle, #FDE68A 0%, #C084FC 70%, transparent 100%)' }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <h2 className="font-serif-display text-xl font-bold">Leaderboard</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowConsent(true)}
              className="w-9 h-9 rounded-full bg-white/20 border border-white/20 flex items-center justify-center hover:bg-white/30"
              title="Leaderboard privacy consent"
            >
              <Shield className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                navigator.clipboard?.writeText('Join my AskAdam Friends Circle!');
                setNudged('Invite link copied!');
                setTimeout(() => setNudged(null), 2000);
              }}
              className="w-9 h-9 rounded-full bg-white/20 border border-white/20 flex items-center justify-center hover:bg-white/30"
              title="Invite friend"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-white/85 text-center">
          Leaderboard operates on Global Time Zone & resets Daily at UTC 00:00
        </p>

        <div className="relative z-10 grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/18">
          {(['friends', 'global', 'region'] as const).map((tb) => (
            <button
              key={tb}
              onClick={() => setTab(tb)}
              className={`py-2 rounded-xl text-xs font-bold capitalize transition ${
                tab === tb ? 'bg-white text-violet-900 shadow' : 'text-white/85 hover:text-white'
              }`}
            >
              {tb}
            </button>
          ))}
        </div>

        {/* Top 3 Highlight Cards */}
        <div className="relative z-10 space-y-2 pt-1">
          {rows.slice(0, 3).map((r) => (
            <div
              key={r.rank}
              className="rounded-2xl px-3.5 py-2.5 bg-white/15 backdrop-blur-md border border-white/15 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${r.color} flex items-center justify-center font-extrabold text-xs shadow relative`}>
                  {r.initials}
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center border border-white">
                    {r.rank}
                  </span>
                </div>
                <div>
                  <p className="font-bold text-sm">{r.name}</p>
                  <p className="text-[10px] text-white/75">{r.country}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {tab === 'friends' && r.rank > 1 && (
                  <button
                    onClick={() => {
                      setNudged(`Gentle reading reminder sent to ${r.name}!`);
                      setTimeout(() => setNudged(null), 2000);
                    }}
                    className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center"
                    title="Send gentle reading reminder"
                  >
                    <Bell className="w-3.5 h-3.5" />
                  </button>
                )}
                <span className="px-2.5 py-1 rounded-full bg-black/25 text-xs font-extrabold flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-pink-300 fill-pink-300" />
                  {settings.hideHasanat ? '••••' : r.hasanat}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {nudged && (
        <div className="card-glass rounded-2xl px-4 py-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-300 text-center">
          {nudged}
        </div>
      )}

      {/* Ranks 4+ */}
      {rows.length > 3 && (
        <div className="space-y-2">
          {rows.slice(3).map((r) => (
            <div key={r.rank} className="card-glass rounded-2xl px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${r.color} text-white flex items-center justify-center font-extrabold text-xs relative`}>
                  {r.initials}
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-violet-600 text-white text-[9px] font-black flex items-center justify-center">
                    {r.rank}
                  </span>
                </div>
                <div>
                  <p className="font-bold text-sm">{r.name}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {r.country}
                  </p>
                </div>
              </div>
              <span className="font-extrabold text-xs flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500" />
                {settings.hideHasanat ? '••••' : r.hasanat}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Sticky YOU Rank Bar (Page 18 Bottom!) */}
      <div className="rounded-3xl p-4 bg-gradient-to-r from-emerald-500/20 to-violet-500/20 border border-violet-400/40 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center relative">
            Y
            <span className="absolute -bottom-1 -right-1 px-1.5 rounded-full bg-violet-700 text-white text-[9px] font-bold">
              {tab === 'region' ? '291' : tab === 'global' ? '12923' : '1'}
            </span>
          </div>
          <div>
            <p className="font-extrabold text-sm">
              {settings.leaderboardConsent.showName ? settings.userName : 'YOU (Private Alias)'}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {settings.leaderboardConsent.country}
            </p>
          </div>
        </div>
        <span className="font-extrabold text-sm flex items-center gap-1">
          <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
          {settings.hideHasanat ? '••••' : userHasanat.toLocaleString()}
        </span>
      </div>

      {/* Leaderboard Privacy Consent Modal (Page 18 Screen 4!) */}
      {showConsent && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" onClick={() => setShowConsent(false)}>
          <div
            className="w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-white/15 space-y-4"
            style={{ background: 'var(--bg-surface-solid)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base">Do you want to participate in Leaderboard?</h4>
              <button onClick={() => setShowConsent(false)} className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              This consent is specifically for the Global and Regional Leaderboard (not for Friends).
            </p>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-2xl" style={{ background: 'var(--bg-surface-muted)' }}>
                <div>
                  <p className="font-bold">Show Name</p>
                  <p className="opacity-70 text-[11px]">If disabled, a random name will be assigned</p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.showName}
                  onChange={(e) => setDraft({ ...draft, showName: e.target.checked })}
                  className="w-5 h-5 accent-violet-600"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl" style={{ background: 'var(--bg-surface-muted)' }}>
                <div>
                  <p className="font-bold">Show Picture</p>
                  <p className="opacity-70 text-[11px]">If disabled, only you see your avatar</p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.showPicture}
                  onChange={(e) => setDraft({ ...draft, showPicture: e.target.checked })}
                  className="w-5 h-5 accent-violet-600"
                />
              </label>

              <label className="block p-3 rounded-2xl" style={{ background: 'var(--bg-surface-muted)' }}>
                <span className="font-bold">Country / Region</span>
                <select
                  value={draft.country}
                  onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                  className="w-full mt-1.5 bg-transparent font-bold outline-none"
                >
                  {['United Arab Emirates', 'Saudi Arabia', 'India', 'Pakistan', 'United Kingdom', 'United States', 'Malaysia'].map((c) => (
                    <option key={c} value={c} className="text-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  onUpdateConsent(draft);
                  setShowConsent(false);
                }}
                className="py-3 rounded-2xl bg-violet-600 text-white font-bold text-xs"
              >
                Update
              </button>
              <button
                onClick={() => {
                  onUpdateConsent({ ...draft, showName: false, showPicture: false });
                  setShowConsent(false);
                }}
                className="py-3 rounded-2xl bg-rose-600 text-white font-bold text-xs"
              >
                Revoke
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
