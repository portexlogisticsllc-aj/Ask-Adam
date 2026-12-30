import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  BookMarked,
  Check,
  Copy,
  Flag,
  History,
  Mic,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AdamVoiceOverlay } from '../components/AdamVoiceOverlay';
import { AQSAM_BRANCHES } from '../data/quranData';
import { api } from '../services/api';
import { AppLang, AskResponse, ChatMessage, Conversation } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface Props {
  lang: AppLang;
  onChangeLang: (l: AppLang) => void;
  conversations: Conversation[];
  activeConvId: string;
  onSelectConv: (id: string) => void;
  onNewConv: () => void;
  onDeleteConv: (id: string) => void;
  onAppendMessage: (convId: string, msg: ChatMessage) => void;
  onUpdateMessage: (convId: string, msgId: string, patch: Partial<ChatMessage>) => void;
  prefillPrompt?: string;
  onConsumePrefill: () => void;
  autoOpenVoice?: boolean;
  onConsumeAutoVoice?: () => void;
}

function renderInline(text: string): React.ReactNode {
  // Handle balanced bold/italic safely even during mid-stream partial chunks
  const safe = text.split('**').length % 2 === 0 ? text.replace(/\*\*(?!.*\*\*)/, '') : text;
  const parts = safe.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic opacity-90">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function MarkdownRenderer({ markdown }: { markdown?: string }) {
  const blocks = (markdown || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed">
      {blocks.map((block, i) => {
        if (block.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 pt-1"
            >
              {block.replace(/^###\s+/, '')}
            </h4>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h3 key={i} className="font-serif-display font-bold text-sm pt-1">
              {block.replace(/^##\s+/, '')}
            </h3>
          );
        }
        const lines = block.split('\n').filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^[-•*]\s+/.test(l.trim()));
        if (isList) {
          return (
            <ul key={i} className="list-disc pl-4 space-y-1">
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.trim().replace(/^[-•*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}

export const AskAdamScreen: React.FC<Props> = ({
  lang,
  onChangeLang,
  conversations,
  activeConvId,
  onSelectConv,
  onNewConv,
  onDeleteConv,
  onAppendMessage,
  onUpdateMessage,
  prefillPrompt,
  onConsumePrefill,
  autoOpenVoice,
  onConsumeAutoVoice,
}) => {
  const t = TRANSLATIONS[lang];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [flaggedMsgIds, setFlaggedMsgIds] = useState<Record<string, boolean>>({});
  const [flaggingMsg, setFlaggingMsg] = useState<{ id: string; query: string; excerpt: string } | null>(null);
  const [flagReason, setFlagReason] = useState('Citation needs scholarly review');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0];

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onConsumePrefill();
    }
  }, [prefillPrompt, onConsumePrefill]);

  useEffect(() => {
    if (autoOpenVoice) {
      setVoiceOpen(true);
      onConsumeAutoVoice?.();
    }
  }, [autoOpenVoice, onConsumeAutoVoice]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, loading]);

  const sendQuery = async (textOverride?: string) => {
    const q = (textOverride ?? input).trim();
    if (!q || loading || !activeConv) return;
    if (!textOverride) setInput('');

    const recentHistory = activeConv.messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q,
      channel: 'text',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    onAppendMessage(activeConv.id, userMsg);

    const botMsgId = `a_${Date.now() + 1}`;
    onAppendMessage(activeConv.id, {
      id: botMsgId,
      role: 'assistant',
      text: '',
      channel: 'text',
      streamingMarkdown: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    setLoading(true);
    try {
      const res = await api.askAdamStream(q, lang, recentHistory, (acc) => {
        onUpdateMessage(activeConv.id, botMsgId, { streamingMarkdown: acc });
      });
      onUpdateMessage(activeConv.id, botMsgId, {
        text: res.sections.direct_answer,
        response: res,
        streamingMarkdown: undefined,
      });
    } catch {
      onUpdateMessage(activeConv.id, botMsgId, {
        text: 'Could not reach the AskAdam knowledge server. Please verify the backend service is running on port 8787.',
        streamingMarkdown: undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceTurnCommit = (userText: string, response: AskResponse) => {
    if (!activeConv) return;
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onAppendMessage(activeConv.id, {
      id: `vu_${Date.now()}`,
      role: 'user',
      text: userText,
      channel: 'voice',
      timestamp: ts,
    });
    onAppendMessage(activeConv.id, {
      id: `va_${Date.now() + 1}`,
      role: 'assistant',
      text: response.sections.direct_answer,
      channel: 'voice',
      response,
      timestamp: ts,
    });
  };

  const submitFlag = async () => {
    if (!flaggingMsg) return;
    try {
      await api.flagResponse(flaggingMsg.query, flaggingMsg.excerpt, flagReason);
      setFlaggedMsgIds((prev) => ({ ...prev, [flaggingMsg.id]: true }));
    } finally {
      setFlaggingMsg(null);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-158px)] min-h-[540px] relative">
      {/* Real-Time Voice Overlay (Unified Intelligence & Shared Context!) */}
      <AdamVoiceOverlay
        open={voiceOpen}
        lang={lang}
        onChangeLang={onChangeLang}
        history={activeConv?.messages || []}
        onCommitTurn={handleVoiceTurnCommit}
        onCloseToText={() => setVoiceOpen(false)}
      />

      {/* Clean Minimal Ask Adam Adaptive Header (Bright Pearl Glass in Day, Velvet Twilight in Night) */}
      <div className="card-obsidian rounded-[26px] p-3.5 mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowDrawer(!showDrawer)}
            className="w-9 h-9 rounded-2xl surface-tint text-violet-600 dark:text-violet-300 flex items-center justify-center hover:scale-105 transition"
            title="Conversation history"
          >
            <History className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-serif-display font-bold text-base">Adam</h2>
              <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            </div>
            <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Qur’an, Authentic Sunnah & Recognised Scholarship
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setVoiceOpen(true)}
            className="h-9 px-3.5 rounded-full elysia-gradient text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md hover:scale-105 transition"
            title="Start real-time voice conversation with Adam"
          >
            <AudioWaveform className="w-3.5 h-3.5" />
            <span>Voice</span>
          </button>

          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value as AppLang)}
            className="text-xs font-bold px-2 py-1.5 rounded-xl surface-tint outline-none"
            aria-label="Conversation language"
          >
            <option value="EN" className="text-slate-900">EN</option>
            <option value="AR" className="text-slate-900">AR</option>
            <option value="UR" className="text-slate-900">UR</option>
            <option value="HI" className="text-slate-900">HI</option>
          </select>

          <button
            onClick={onNewConv}
            className="w-9 h-9 rounded-2xl surface-tint flex items-center justify-center hover:scale-105 transition"
            title="New conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Saved Conversations Drawer */}
      {showDrawer && (
        <div className="card-glass rounded-3xl p-4 mb-3 space-y-2.5 border border-emerald-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider">Saved Conversations (On Device)</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(
                  'AskAdam — Adam Guidance Policy: Ground every answer in verified original Qur’an, recognised Hadith collections, and classical Islamic scholarship. Never fabricate verses, Hadith, or rulings.'
                );
                setCopiedPrompt(true);
                setTimeout(() => setCopiedPrompt(false), 1800);
              }}
              className="text-[11px] font-bold flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPrompt ? 'Copied' : 'Copy policy'}
            </button>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1.5">
            {conversations.map((c) => (
              <div
                key={c.id}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer ${
                  c.id === activeConv?.id
                    ? 'bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300'
                    : 'hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                onClick={() => {
                  onSelectConv(c.id);
                  setShowDrawer(false);
                }}
              >
                <span className="truncate flex-1">{c.title}</span>
                {conversations.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteConv(c.id);
                    }}
                    className="p-1 opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Feed OR Welcome + Primary Voice CTA + Aqsam al-as'ilah */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 pr-0.5 pb-4">
        {!activeConv || activeConv.messages.length === 0 ? (
          <div className="space-y-4 pt-1">
            <div className="card-glass rounded-3xl p-5 text-center islamic-pattern">
              <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-lg mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-serif-display text-xl font-bold">Ask Adam</h3>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mt-0.5">
                {t.tagline}
              </p>
              <p className="text-xs mt-2 leading-relaxed max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
                Speak naturally or write your question. Adam provides calm, evidence-based Islamic guidance grounded in the Holy Qur’an, authentic Hadith, and recognised classical scholarship.
              </p>

              {/* Primary Voice Conversation Launch Card (Section 13 Priority!) */}
              <button
                onClick={() => setVoiceOpen(true)}
                className="mt-4 w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:opacity-95 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2.5 transition active:scale-[0.99]"
              >
                <Mic className="w-4 h-4" />
                <span>{t.talkToAdam} (Real-Time Voice)</span>
              </button>

              <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                {['Wudu while wounded?', 'Zakat nisab on gold?', 'Virtue of Surah Al-Mulk?', 'Shortening prayer while traveling?'].map(
                  (ex) => (
                    <button
                      key={ex}
                      onClick={() => sendQuery(ex)}
                      className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20"
                    >
                      {ex}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider px-1 mb-2" style={{ color: 'var(--text-muted)' }}>
                Aqsam al-as’ilah · Explore a Knowledge Branch
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {AQSAM_BRANCHES.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => sendQuery(`I have a question in the category: ${b.title} (${b.subtitle}).`)}
                    className="card-glass rounded-2xl p-3.5 text-left hover:border-emerald-500/45 transition active:scale-[0.98]"
                  >
                    <span className="text-lg">{b.icon}</span>
                    <p className="font-bold text-xs mt-1.5 leading-snug">{b.title}</p>
                    <p className="text-[10px] mt-0.5 leading-tight" style={{ color: 'var(--text-muted)' }}>
                      {b.subtitle}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          activeConv.messages.map((m, idx) => {
            const prevUserQuery =
              m.role === 'assistant'
                ? [...activeConv.messages.slice(0, idx)].reverse().find((x) => x.role === 'user')?.text || ''
                : '';

            return (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                {m.role === 'user' ? (
                  <div className="max-w-[85%] rounded-3xl rounded-br-md px-4 py-3 bg-gradient-to-br from-emerald-600 to-teal-700 text-white text-sm font-medium shadow">
                    {m.channel === 'voice' && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-80 mb-1 block">
                        <Mic className="w-3 h-3" /> Spoken
                      </span>
                    )}
                    {m.text}
                  </div>
                ) : m.streamingMarkdown !== undefined && !m.response ? (
                  <div className="w-full card-glass rounded-3xl p-4">
                    {m.streamingMarkdown ? (
                      <MarkdownRenderer markdown={m.streamingMarkdown} />
                    ) : (
                      <div className="inline-flex items-center gap-2 text-xs font-semibold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                        Consulting verified Qur’an, Hadith & classical scholarship…
                      </div>
                    )}
                  </div>
                ) : m.response ? (
                  <div className="w-full space-y-3">
                    {/* Verification Status Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                          m.response.abstained
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                        }`}
                      >
                        {m.response.abstained ? <ShieldAlert className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                        {m.response.verification_badge}
                      </div>

                      {!m.response.is_branch_prompt && (
                        <button
                          onClick={() =>
                            setFlaggingMsg({
                              id: m.id,
                              query: prevUserQuery,
                              excerpt: m.response?.sections.direct_answer || m.text,
                            })
                          }
                          disabled={!!flaggedMsgIds[m.id]}
                          className="text-[11px] font-semibold opacity-65 hover:opacity-100 flex items-center gap-1"
                          title="Flag for qualified scholarly review"
                        >
                          <Flag className="w-3 h-3" />
                          {flaggedMsgIds[m.id] ? 'Flagged for Scholar Review' : 'Report accuracy'}
                        </button>
                      )}
                    </div>

                    {/* Sensitive Topic Safeguard Banner */}
                    {(m.response.safeguards || []).length > 0 && (
                      <div className="rounded-2xl p-3.5 bg-amber-500/12 border border-amber-500/35 text-xs flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-amber-700 dark:text-amber-300">
                            Qualified Scholar Consultation Advised ({(m.response.safeguards || []).join(', ')})
                          </p>
                          <p className="mt-0.5 opacity-90">
                            Adam provides general Islamic principles only. Please consult a qualified human Mufti for binding personal rulings.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Fabricated Hadith Alert */}
                    {(m.response.fabricated_alerts || []).length > 0 && (
                      <div className="rounded-2xl p-3.5 bg-rose-500/12 border border-rose-500/35 text-xs flex items-start gap-2.5">
                        <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-extrabold text-rose-700 dark:text-rose-300">Fabricated Narration Warning</p>
                          <p className="mt-0.5 opacity-90">{(m.response.fabricated_alerts || [])[0]?.excerpt}</p>
                        </div>
                      </div>
                    )}

                    {/* Clean Formatted Markdown Response Body */}
                    <div className="card-glass rounded-3xl p-4 space-y-3">
                      {m.channel === 'voice' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          <AudioWaveform className="w-3 h-3" /> Voice Conversation Transcript & Evidence
                        </span>
                      )}
                      {m.response.language_note && (
                        <p
                          dir={m.response.language === 'AR' || m.response.language === 'UR' ? 'rtl' : 'ltr'}
                          className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs font-semibold"
                        >
                          {m.response.language_note}
                        </p>
                      )}
                      <MarkdownRenderer markdown={m.response.markdown || m.response.sections?.direct_answer || m.text || ''} />

                      {(m.response.scholars_mentioned || []).length > 0 && (
                        <div className="pt-2 border-t border-slate-300/20 dark:border-white/10 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-60">Scholars:</span>
                          {(m.response.scholars_mentioned || []).map((sc) => (
                            <span
                              key={sc}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10"
                            >
                              {sc}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* VERIFIED ORIGINAL RELIGIOUS REFERENCES ONLY (Qur'an, Authentic Hadith, Classical Scholarship — ZERO IslamQA!) */}
                    {((m.response.quran_cards || []).length > 0 ||
                      (m.response.hadith_cards || []).length > 0 ||
                      (m.response.scholarly_cards || []).length > 0) && (
                      <div className="space-y-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider px-1" style={{ color: 'var(--text-muted)' }}>
                          Original Islamic References
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {(m.response.quran_cards || []).map((c, cidx) => (
                            <div key={`q-${cidx}`} className="card-glass rounded-2xl p-3 border-l-4 border-l-emerald-500 text-xs">
                              <div className="flex items-center gap-1.5 font-extrabold text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                <BookMarked className="w-3.5 h-3.5" /> {c.citation || (c as any).label}
                              </div>
                              <p className="mt-1.5 opacity-90 leading-relaxed">{c.excerpt}</p>
                            </div>
                          ))}
                          {(m.response.hadith_cards || []).map((c, cidx) => (
                            <div key={`h-${cidx}`} className="card-glass rounded-2xl p-3 border-l-4 border-l-amber-500 text-xs">
                              <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5 font-extrabold text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                  <BookMarked className="w-3.5 h-3.5" /> {c.citation || (c as any).label}
                                </span>
                                {c.authenticity && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
                                    {c.authenticity}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 opacity-90 leading-relaxed">{c.excerpt}</p>
                            </div>
                          ))}
                          {(m.response.scholarly_cards || []).map((c, cidx) => (
                            <div key={`s-${cidx}`} className="card-glass rounded-2xl p-3 border-l-4 border-l-indigo-500 text-xs">
                              <div className="flex items-center gap-1.5 font-extrabold text-[10px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                <BookMarked className="w-3.5 h-3.5" /> {c.citation || (c as any).label}
                              </div>
                              <p className="mt-1.5 opacity-90 leading-relaxed">{c.excerpt}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="card-glass rounded-3xl p-4 text-xs">{m.text}</div>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Flag for Scholarly Review Modal (Section 18) */}
      {flaggingMsg && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setFlaggingMsg(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-5 space-y-3 shadow-2xl border border-white/15"
            style={{ background: 'var(--bg-surface-solid)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-serif-display font-bold text-base">Flag for Scholarly Review</h4>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Flagged answers are queued in AskAdam’s Scholar Review workflow so qualified Islamic scholars can audit the citation and improve the knowledge base.
            </p>
            <select
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 text-xs font-semibold outline-none"
            >
              <option value="Citation needs scholarly verification" className="text-slate-900">Citation needs scholarly verification</option>
              <option value="Missing difference of scholarly opinion" className="text-slate-900">Missing difference of scholarly opinion</option>
              <option value="Hadith authenticity classification concern" className="text-slate-900">Hadith authenticity classification concern</option>
              <option value="Translation or religious wording nuance" className="text-slate-900">Translation or religious wording nuance</option>
            </select>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={() => setFlaggingMsg(null)} className="py-2.5 rounded-xl card-glass text-xs font-bold">
                Cancel
              </button>
              <button onClick={submitFlag} className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                Submit Flag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unified Text + Voice Composer */}
      <div className="pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery();
          }}
          className="card-glass rounded-2xl p-2 flex items-center gap-2 border border-emerald-500/25"
        >
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            aria-label="Open Real-Time Voice with Adam"
            className="w-10 h-10 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 flex items-center justify-center transition shrink-0"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.askPlaceholder}
            className="flex-1 bg-transparent px-1.5 py-2 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center shadow transition shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[10px] text-center mt-1.5 px-2 leading-tight" style={{ color: 'var(--text-muted)' }}>
          {t.askDisclaimer}
        </p>
      </div>
    </div>
  );
};
