import {
  AskResponse,
  DailyVerseItem,
  DuaItem,
  PrayerPayload,
  ReviewFlagItem,
  VoiceSessionDescriptor,
} from '../types';

const API_BASE = '/api';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getPrayerTimes(params: {
    lat: number;
    lng: number;
    tz: number;
    method: string;
    madhab: string;
    use24h: boolean;
    corrections: Record<string, number>;
  }) {
    const q = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      tz: String(params.tz),
      method: params.method,
      madhab: params.madhab,
      use_24h: String(params.use24h),
      corrections: JSON.stringify(params.corrections || {}),
    });
    return fetchJson<PrayerPayload>(`${API_BASE}/prayer?${q.toString()}`);
  },

  askAdam(query: string, language: string, history: { role: string; text: string }[] = [], category = '') {
    return fetchJson<AskResponse>(`${API_BASE}/ask`, {
      method: 'POST',
      body: JSON.stringify({ query, language, category, history }),
    });
  },

  async askAdamStream(
    query: string,
    language: string,
    history: { role: string; text: string }[],
    onChunk: (accumulated: string) => void
  ): Promise<AskResponse> {
    const res = await fetch(`${API_BASE}/ask/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, language, history }),
    });
    if (!res.ok || !res.body) {
      return api.askAdam(query, language, history);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload: AskResponse | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split('\n\n');
      buffer = frames.pop() || '';

      for (const frame of frames) {
        const lines = frame.split('\n');
        let evType = 'message';
        let dataStr = '';
        for (const l of lines) {
          if (l.startsWith('event:')) evType = l.slice(6).trim();
          if (l.startsWith('data:')) dataStr += l.slice(5).trim();
        }
        if (!dataStr) continue;
        try {
          const parsed = JSON.parse(dataStr);
          if (evType === 'chunk' && typeof parsed.accumulated === 'string') {
            onChunk(parsed.accumulated);
          } else if (evType === 'done') {
            finalPayload = parsed as AskResponse;
          }
        } catch {
          // Ignore partial JSON frame
        }
      }
    }
    if (finalPayload) return finalPayload;
    return api.askAdam(query, language, history);
  },

  getVoiceCapabilities() {
    return fetchJson<any>(`${API_BASE}/voice/capabilities`);
  },

  createVoiceSession(language: string) {
    return fetchJson<VoiceSessionDescriptor>(`${API_BASE}/voice/session`, {
      method: 'POST',
      body: JSON.stringify({ language }),
    });
  },

  exchangeGeminiWebRtc(interaction_id: string, auth_token: string, offer_sdp: string) {
    return fetchJson<{ answer_sdp: string }>(`${API_BASE}/voice/gemini-webrtc`, {
      method: 'POST',
      body: JSON.stringify({ interaction_id, auth_token, offer_sdp }),
    });
  },

  getProviderKeys() {
    return fetchJson<any>(`${API_BASE}/admin/provider-keys`);
  },

  saveProviderKeys(payload: {
    gemini_api_key?: string;
    openai_api_key?: string;
    gemini_model?: string;
    gemini_live_voice?: string;
  }) {
    return fetchJson<any>(`${API_BASE}/admin/provider-keys`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  testGeminiConnection() {
    return fetchJson<{ ok: boolean; detail: string }>(`${API_BASE}/admin/provider-keys/test-gemini`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  voiceTurn(query: string, language: string, history: { role: string; text: string }[] = []) {
    return fetchJson<AskResponse & { audio_b64?: string; audio_mime?: string; voice?: string }>(`${API_BASE}/voice/turn`, {
      method: 'POST',
      body: JSON.stringify({ query, language, history }),
    });
  },

  voiceTts(text: string, language: string) {
    return fetchJson<{ audio_b64: string; audio_mime: string; voice: string }>(`${API_BASE}/voice/tts`, {
      method: 'POST',
      body: JSON.stringify({ text, language }),
    });
  },

  voiceAudioTurn(audio_wav_b64: string, language: string, history: { role: string; text: string }[] = []) {
    return fetchJson<{
      transcript: string;
      stt_error?: string;
      response: AskResponse | null;
      audio_b64: string;
      audio_mime: string;
      voice?: string;
    }>(`${API_BASE}/voice/audio-turn`, {
      method: 'POST',
      body: JSON.stringify({ audio_wav_b64, language, history }),
    });
  },

  async voiceStream(
    endpoint: '/voice/turn-stream' | '/voice/audio-turn-stream',
    payload: Record<string, unknown>,
    handlers: {
      onTranscript?: (ev: { transcript: string; detected_language?: string; stt_engine?: string }) => void;
      onAudioChunk?: (ev: { index: number; text: string; audio_b64: string; audio_mime: string; voice?: string }) => void;
      onDone?: (ev: { transcript: string; stt_error?: string; response: AskResponse | null }) => void;
    }
  ): Promise<void> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok || !res.body) throw new Error(`Stream HTTP ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let curEvent = 'message';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          curEvent = 'message';
          continue;
        }
        if (line.startsWith('event:')) {
          curEvent = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          try {
            const data = JSON.parse(line.slice(5).trim());
            if (curEvent === 'transcript') handlers.onTranscript?.(data);
            else if (curEvent === 'audio_chunk') handlers.onAudioChunk?.(data);
            else if (curEvent === 'done') handlers.onDone?.(data);
          } catch {
            // ignore malformed frame
          }
        }
      }
    }
  },

  flagResponse(query: string, answer_excerpt: string, reason: string) {
    return fetchJson<ReviewFlagItem>(`${API_BASE}/review/flag`, {
      method: 'POST',
      body: JSON.stringify({ query, answer_excerpt, reason }),
    });
  },

  getReviewFlags() {
    return fetchJson<{ flags: ReviewFlagItem[] }>(`${API_BASE}/admin/flags`);
  },

  resolveReviewFlag(id: number, scholar_notes: string, status = 'verified_resolved') {
    return fetchJson<{ resolved: boolean }>(`${API_BASE}/admin/flags/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ scholar_notes, status }),
    });
  },

  getSurahVerses(surahNum: number) {
    return fetchJson<{
      surah_num: number;
      count: number;
      verses: { surah_num: number; ayah_num: number; surah_name: string; translation_en: string }[];
    }>(`${API_BASE}/quran/surah/${surahNum}`);
  },

  searchQuran(q: string) {
    return fetchJson<{
      query: string;
      results: { surah_num: number; ayah_num: number; surah_name: string; translation_en: string }[];
    }>(`${API_BASE}/quran/search?q=${encodeURIComponent(q)}`);
  },

  getDuas() {
    return fetchJson<{ duas: DuaItem[] }>(`${API_BASE}/admin/duas`);
  },

  createDua(payload: Partial<DuaItem>) {
    return fetchJson<DuaItem>(`${API_BASE}/admin/duas`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteDua(id: number) {
    return fetchJson<{ deleted: boolean }>(`${API_BASE}/admin/duas/${id}`, { method: 'DELETE' });
  },

  getDailyVerses() {
    return fetchJson<{ verses: DailyVerseItem[] }>(`${API_BASE}/admin/daily-verses`);
  },

  createDailyVerse(payload: Partial<DailyVerseItem>) {
    return fetchJson<DailyVerseItem>(`${API_BASE}/admin/daily-verses`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  activateDailyVerse(id: number) {
    return fetchJson<{ activated: boolean }>(`${API_BASE}/admin/daily-verses/${id}/activate`, { method: 'POST' });
  },

  getZakatRates() {
    return fetchJson<{
      gold_per_gram_usd: number;
      silver_per_gram_usd: number;
      currencies: Record<string, number>;
      updated_at: string;
    }>(`${API_BASE}/zakat/rates`);
  },

  updateZakatRates(gold_per_gram_usd: number, silver_per_gram_usd: number) {
    return fetchJson(`${API_BASE}/admin/rates`, {
      method: 'POST',
      body: JSON.stringify({ gold_per_gram_usd, silver_per_gram_usd }),
    });
  },

  findPlaces(params: { lat: number; lng: number; type: string; radius: number; q?: string }) {
    const qs = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      type: params.type,
      radius: String(params.radius),
      q: params.q || '',
    });
    return fetchJson<{
      count: number;
      places: {
        id: string;
        type: 'mosque' | 'halal';
        name: string;
        city: string;
        lat: number;
        lng: number;
        rating: number;
        open_now: boolean;
        address: string;
        distance_km: number;
        features: string[];
      }[];
    }>(`${API_BASE}/finder?${qs.toString()}`);
  },

  getCorpusStats() {
    return fetchJson<any>(`${API_BASE}/corpus/stats`);
  },
};
