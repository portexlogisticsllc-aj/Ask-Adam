export type ThemeMode = 'light' | 'dark' | 'auto';
export type AppLang = 'EN' | 'AR' | 'UR' | 'HI';
// Exactly 5 bottom navigation items (Settings relocated to top-right header!)
export type BottomNavTab = 'home' | 'reading' | 'ask' | 'explore' | 'leaderboard';
export type ActiveView = BottomNavTab | 'settings' | 'account' | 'admin';
export type ReadingThemeId = 'royal_purple' | 'sunset_amber' | 'rose_quartz' | 'ocean_blue' | 'fresh_leaf';
export type VibrationLevel = 'off' | 'low' | 'medium' | 'high';

export type VoiceOrbState =
  | 'ready'
  | 'listening'
  | 'understanding'
  | 'retrieving'
  | 'speaking'
  | 'muted'
  | 'paused'
  | 'reconnecting'
  | 'error';

export type SalahLogStatus =
  | 'masjid'
  | 'jamaah'
  | 'first_row'
  | 'takbeer_oula'
  | 'on_time'
  | 'not_early'
  | 'very_late'
  | 'missed'
  | 'excused';

export interface PrayerTimeItem {
  key: string;
  name: string;
  arabic: string;
  hour: number;
  minute: number;
  minutes_from_midnight: number;
  time_12h: string;
  time_24h: string;
  formatted: string;
  is_fard: boolean;
}

export interface PrayerPayload {
  date: string;
  hijri: { day: number; month: number; month_name: string; year: number; formatted: string };
  method: string;
  method_name: string;
  madhab: string;
  qibla: { bearing_deg: number; cardinal: string; distance_km: number };
  prayers: PrayerTimeItem[];
  current_prayer: PrayerTimeItem;
  next_prayer: PrayerTimeItem;
  remaining_seconds: number;
  window_progress: number;
  prayerly_zone: 'green' | 'amber' | 'red';
  prayerly_zone_label: string;
}

export interface DuaItem {
  id: number;
  category: 'daily' | 'morning' | 'evening' | 'situations';
  situation: string;
  title_en: string;
  title_ar: string;
  title_ur: string;
  arabic: string;
  transliteration: string;
  translation_en: string;
  translation_ur: string;
  reference: string;
  repeat_count: number;
}

export interface DailyVerseItem {
  id: number;
  surah_num: number;
  ayah_num: number;
  surah_name: string;
  arabic: string;
  translation_en: string;
  translation_ur: string;
  active: number;
}

export interface OriginalReferenceCard {
  type: 'quran' | 'hadith' | 'scholarly_book';
  citation: string;
  excerpt: string;
  authenticity?: string;
  author?: string;
  verification?: string;
  confidence?: string;
  surah_num?: number;
  ayah_num?: number;
}

export interface AskResponse {
  grounded: boolean;
  abstained: boolean;
  is_branch_prompt?: boolean;
  response_style?: 'concise' | 'detailed';
  language: string;
  language_note?: string;
  markdown: string;
  speech_text: string;
  sections: {
    direct_answer: string;
    quran_evidence: string;
    sunnah_evidence: string;
    scholarly_explanation: string;
    differences_of_opinion: string;
    practical_guidance: string;
  };
  quran_cards: OriginalReferenceCard[];
  hadith_cards: OriginalReferenceCard[];
  scholarly_cards: OriginalReferenceCard[];
  scholars_mentioned: string[];
  safeguards: string[];
  fabricated_alerts: { label: string; excerpt: string }[];
  verification_badge: string;
  internal_provenance_count?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  channel?: 'text' | 'voice';
  response?: AskResponse;
  streamingMarkdown?: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface VoiceSessionDescriptor {
  mode: 'gemini_live' | 'openai_realtime' | 'local_duplex';
  model?: string;
  voice?: string;
  interaction_id?: string;
  ephemeral_token?: string;
  realtime_url?: string;
  language: string;
  voice_profile?: string;
  provider_note?: string;
  fallback_reason?: string;
}

export interface ReviewFlagItem {
  id: number;
  query_text: string;
  answer_excerpt: string;
  reason: string;
  status: string;
  scholar_notes: string;
  created_at: string;
  resolved_at: string;
}

export interface AppSettings {
  userName: string;
  userEmail?: string;
  gender: 'male' | 'female' | 'skip';
  city: string;
  lat: number;
  lng: number;
  tzOffset: number;
  method: string;
  madhab: 'standard' | 'hanafi';
  use24h: boolean;
  corrections: Record<string, number>;
  dailyVerseGoal: number;
  hideHasanat: boolean;
  hideHasanatDetail?: {
    dashboardHasanat: boolean;
    friendsHasanat: boolean;
    friendsReadTime: boolean;
    friendsVerses: boolean;
  };
  alerts?: {
    primaryTime: string;
    secondReminder: boolean;
    secondTime: string;
  };
  notifications?: {
    all: boolean;
    doseOfQuran: boolean;
    friends: boolean;
    reminders: boolean;
  };
  reciterId: string;
  reciterSpeed: number;
  quranScript: 'madina' | 'indopak' | 'tajweed' | 'kitab_old' | 'wbw';
  arabicFontSize: number;
  arabicBold?: boolean;
  translationFontSize?: number;
  translationBold?: boolean;
  transliterationFontSize?: number;
  transliterationBold?: boolean;
  selectedTranslations?: string[];
  vibrationLevel?: VibrationLevel;
  readingTheme?: ReadingThemeId;
  widgetPrefs?: {
    streakStyle: 'elysia' | 'match';
    calmShow: 'both' | 'arabic' | 'meaning';
    calmCardLook: 'purple' | 'night' | 'clear';
    calmDailyRotate: boolean;
  };
  showTranslation: boolean;
  showTransliteration: boolean;
  showReadingLevels: boolean;
  showLeaderboard: boolean;
  autoplay: boolean;
  autoNext: boolean;
  periodPauseMode: boolean;
  saveAudioTranscripts: boolean;
  leaderboardConsent: {
    showName: boolean;
    showPicture: boolean;
    country: string;
  };
}
