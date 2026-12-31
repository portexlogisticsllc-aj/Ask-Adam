export interface SurahMeta {
  num: number;
  name: string;
  arabic: string;
  meaning: string;
  verses: number;
  juz: number;
  revelation: 'Makki' | 'Madani';
}

export interface JuzMeta {
  num: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
}

export interface SampleVerse {
  surah: number;
  ayah: number;
  arabic: string;
  transliteration: string;
  translation_en: string;
  translation_ur: string;
  likes: string;
  wbw?: { ar: string; en: string }[];
}

// Complete authentic 114 Chapters (Surahs) of the Holy Qur'an — 6,236 verses total
export const ALL_SURAHS: SurahMeta[] = [
  { num: 1, name: 'Al-Fatiha', arabic: 'الفاتحة', meaning: 'The Opening', verses: 7, juz: 1, revelation: 'Makki' },
  { num: 2, name: 'Al-Baqara', arabic: 'البقرة', meaning: 'The Cow', verses: 286, juz: 1, revelation: 'Madani' },
  { num: 3, name: 'Aal-e-Imran', arabic: 'آل عمران', meaning: 'The Family Of Imran', verses: 200, juz: 3, revelation: 'Madani' },
  { num: 4, name: 'An-Nisa', arabic: 'النساء', meaning: 'The Women', verses: 176, juz: 4, revelation: 'Madani' },
  { num: 5, name: 'Al-Maeda', arabic: 'المائدة', meaning: 'The Table Spread', verses: 120, juz: 6, revelation: 'Madani' },
  { num: 6, name: 'Al-Anaam', arabic: 'الأنعام', meaning: 'The Cattle', verses: 165, juz: 7, revelation: 'Makki' },
  { num: 7, name: 'Al-Araf', arabic: 'الأعراف', meaning: 'The Heights', verses: 206, juz: 8, revelation: 'Makki' },
  { num: 8, name: 'Al-Anfal', arabic: 'الأنفال', meaning: 'Spoils Of War, Booty', verses: 75, juz: 9, revelation: 'Madani' },
  { num: 9, name: 'At-Taubah', arabic: 'التوبة', meaning: 'Repentance', verses: 129, juz: 10, revelation: 'Madani' },
  { num: 10, name: 'Yunus', arabic: 'يونس', meaning: 'Jonah', verses: 109, juz: 11, revelation: 'Makki' },
  { num: 11, name: 'Hud', arabic: 'هود', meaning: 'Hud', verses: 123, juz: 11, revelation: 'Makki' },
  { num: 12, name: 'Yusuf', arabic: 'يوسف', meaning: 'Joseph', verses: 111, juz: 12, revelation: 'Makki' },
  { num: 13, name: 'Ar-Rad', arabic: 'الرعد', meaning: 'The Thunder', verses: 43, juz: 13, revelation: 'Madani' },
  { num: 14, name: 'Ibrahim', arabic: 'إبراهيم', meaning: 'Abraham', verses: 52, juz: 13, revelation: 'Makki' },
  { num: 15, name: 'Al-Hijr', arabic: 'الحجر', meaning: 'Stoneland, Rock City, Al-hijr Valley', verses: 99, juz: 14, revelation: 'Makki' },
  { num: 16, name: 'An-Nahl', arabic: 'النحل', meaning: 'The Bee', verses: 128, juz: 14, revelation: 'Makki' },
  { num: 17, name: 'Al-Isra', arabic: 'الإسراء', meaning: 'The Night Journey', verses: 111, juz: 15, revelation: 'Makki' },
  { num: 18, name: 'Al-Kahf', arabic: 'الكهف', meaning: 'The Cave', verses: 110, juz: 15, revelation: 'Makki' },
  { num: 19, name: 'Maryam', arabic: 'مريم', meaning: 'Mary', verses: 98, juz: 16, revelation: 'Makki' },
  { num: 20, name: 'Taha', arabic: 'طه', meaning: 'Taha', verses: 135, juz: 16, revelation: 'Makki' },
  { num: 21, name: 'Al-Anbiya', arabic: 'الأنبياء', meaning: 'The Prophets', verses: 112, juz: 17, revelation: 'Makki' },
  { num: 22, name: 'Al-Hajj', arabic: 'الحج', meaning: 'The Pilgrimage', verses: 78, juz: 17, revelation: 'Madani' },
  { num: 23, name: 'Al-Mumenoon', arabic: 'المؤمنون', meaning: 'The Believers', verses: 118, juz: 18, revelation: 'Makki' },
  { num: 24, name: 'An-Noor', arabic: 'النور', meaning: 'The Light', verses: 64, juz: 18, revelation: 'Madani' },
  { num: 25, name: 'Al-Furqan', arabic: 'الفرقان', meaning: 'The Standard', verses: 77, juz: 18, revelation: 'Makki' },
  { num: 26, name: 'Ash-Shuara', arabic: 'الشعراء', meaning: 'The Poets', verses: 227, juz: 19, revelation: 'Makki' },
  { num: 27, name: 'An-Naml', arabic: 'النمل', meaning: 'The Ant', verses: 93, juz: 19, revelation: 'Makki' },
  { num: 28, name: 'Al-Qasas', arabic: 'القصص', meaning: 'The Story', verses: 88, juz: 20, revelation: 'Makki' },
  { num: 29, name: 'Al-Ankaboot', arabic: 'العنكبوت', meaning: 'The Spider', verses: 69, juz: 20, revelation: 'Makki' },
  { num: 30, name: 'Ar-Room', arabic: 'الروم', meaning: 'The Romans', verses: 60, juz: 21, revelation: 'Makki' },
  { num: 31, name: 'Luqman', arabic: 'لقمان', meaning: 'Luqman', verses: 34, juz: 21, revelation: 'Makki' },
  { num: 32, name: 'As-Sajda', arabic: 'السجدة', meaning: 'The Prostration', verses: 30, juz: 21, revelation: 'Makki' },
  { num: 33, name: 'Al-Ahzab', arabic: 'الأحزاب', meaning: 'The Coalition', verses: 73, juz: 21, revelation: 'Madani' },
  { num: 34, name: 'Saba', arabic: 'سبأ', meaning: 'Saba', verses: 54, juz: 22, revelation: 'Makki' },
  { num: 35, name: 'Fatir', arabic: 'فاطر', meaning: 'Originator', verses: 45, juz: 22, revelation: 'Makki' },
  { num: 36, name: 'Ya Seen', arabic: 'يس', meaning: 'Ya Seen', verses: 83, juz: 22, revelation: 'Makki' },
  { num: 37, name: 'As-Saaffat', arabic: 'الصافات', meaning: 'Those Who Set The Ranks', verses: 182, juz: 23, revelation: 'Makki' },
  { num: 38, name: 'Sad', arabic: 'ص', meaning: 'Sad', verses: 88, juz: 23, revelation: 'Makki' },
  { num: 39, name: 'Az-Zumar', arabic: 'الزمر', meaning: 'The Troops', verses: 75, juz: 23, revelation: 'Makki' },
  { num: 40, name: 'Ghafir', arabic: 'غافر', meaning: 'The Forgiver', verses: 85, juz: 24, revelation: 'Makki' },
  { num: 41, name: 'Fussilat', arabic: 'فصلت', meaning: 'Explained In Detail', verses: 54, juz: 24, revelation: 'Makki' },
  { num: 42, name: 'Ash-Shura', arabic: 'الشورى', meaning: 'Council, Consultation', verses: 53, juz: 25, revelation: 'Makki' },
  { num: 43, name: 'Az-Zukhruf', arabic: 'الزخرف', meaning: 'Ornaments Of Gold', verses: 89, juz: 25, revelation: 'Makki' },
  { num: 44, name: 'Ad-Dukhan', arabic: 'الدخان', meaning: 'The Smoke', verses: 59, juz: 25, revelation: 'Makki' },
  { num: 45, name: 'Al-Jathiya', arabic: 'الجاثية', meaning: 'Crouching', verses: 37, juz: 25, revelation: 'Makki' },
  { num: 46, name: 'Al-Ahqaf', arabic: 'الأحقاف', meaning: 'The Wind-curved Sandhills', verses: 35, juz: 26, revelation: 'Makki' },
  { num: 47, name: 'Muhammad', arabic: 'محمد', meaning: 'Muhammad', verses: 38, juz: 26, revelation: 'Madani' },
  { num: 48, name: 'Al-Fath', arabic: 'الفتح', meaning: 'The Victory', verses: 29, juz: 26, revelation: 'Madani' },
  { num: 49, name: 'Al-Hujraat', arabic: 'الحجرات', meaning: 'The Private Apartments', verses: 18, juz: 26, revelation: 'Madani' },
  { num: 50, name: 'Qaf', arabic: 'ق', meaning: 'Qaf', verses: 45, juz: 26, revelation: 'Makki' },
  { num: 51, name: 'Adh-Dhariyat', arabic: 'الذاريات', meaning: 'The Winnowing Winds', verses: 60, juz: 26, revelation: 'Makki' },
  { num: 52, name: 'At-Tur', arabic: 'الطور', meaning: 'Mount Sinai', verses: 49, juz: 27, revelation: 'Makki' },
  { num: 53, name: 'An-Najm', arabic: 'النجم', meaning: 'The Star', verses: 62, juz: 27, revelation: 'Makki' },
  { num: 54, name: 'Al-Qamar', arabic: 'القمر', meaning: 'The Moon', verses: 55, juz: 27, revelation: 'Makki' },
  { num: 55, name: 'Al-Rahman', arabic: 'الرحمن', meaning: 'The Beneficent', verses: 78, juz: 27, revelation: 'Madani' },
  { num: 56, name: 'Al-Waqia', arabic: 'الواقعة', meaning: 'The Event, The Inevitable', verses: 96, juz: 27, revelation: 'Makki' },
  { num: 57, name: 'Al-Hadid', arabic: 'الحديد', meaning: 'The Iron', verses: 29, juz: 27, revelation: 'Madani' },
  { num: 58, name: 'Al-Mujadila', arabic: 'المجادلة', meaning: 'She That Disputes', verses: 22, juz: 28, revelation: 'Madani' },
  { num: 59, name: 'Al-Hashr', arabic: 'الحشر', meaning: 'Exile', verses: 24, juz: 28, revelation: 'Madani' },
  { num: 60, name: 'Al-Mumtahina', arabic: 'الممتحنة', meaning: 'She That Is To Be Examined', verses: 13, juz: 28, revelation: 'Madani' },
  { num: 61, name: 'As-Saff', arabic: 'الصف', meaning: 'The Ranks', verses: 14, juz: 28, revelation: 'Madani' },
  { num: 62, name: 'Al-Jumua', arabic: 'الجمعة', meaning: 'The Congregation, Friday', verses: 11, juz: 28, revelation: 'Madani' },
  { num: 63, name: 'Al-Munafiqoon', arabic: 'المنافقون', meaning: 'The Hypocrites', verses: 11, juz: 28, revelation: 'Madani' },
  { num: 64, name: 'At-Taghabun', arabic: 'التغابن', meaning: 'Mutual Disillusion', verses: 18, juz: 28, revelation: 'Madani' },
  { num: 65, name: 'At-Talaq', arabic: 'الطلاق', meaning: 'Divorce', verses: 12, juz: 28, revelation: 'Madani' },
  { num: 66, name: 'At-Tahrim', arabic: 'التحريم', meaning: 'Banning', verses: 12, juz: 28, revelation: 'Madani' },
  { num: 67, name: 'Al-Mulk', arabic: 'الملك', meaning: 'The Sovereignty', verses: 30, juz: 29, revelation: 'Makki' },
  { num: 68, name: 'Al-Qalam', arabic: 'القلم', meaning: 'The Pen', verses: 52, juz: 29, revelation: 'Makki' },
  { num: 69, name: 'Al-Haaqqa', arabic: 'الحاقة', meaning: 'The Reality', verses: 52, juz: 29, revelation: 'Makki' },
  { num: 70, name: 'Al-Maarij', arabic: 'المعارج', meaning: 'The Ascending Stairways', verses: 44, juz: 29, revelation: 'Makki' },
  { num: 71, name: 'Nooh', arabic: 'نوح', meaning: 'Nooh', verses: 28, juz: 29, revelation: 'Makki' },
  { num: 72, name: 'Al-Jinn', arabic: 'الجن', meaning: 'The Jinn', verses: 28, juz: 29, revelation: 'Makki' },
  { num: 73, name: 'Al-Muzzammil', arabic: 'المزمل', meaning: 'The Enshrouded One', verses: 20, juz: 29, revelation: 'Makki' },
  { num: 74, name: 'Al-Muddathir', arabic: 'المدثر', meaning: 'The Cloaked One', verses: 56, juz: 29, revelation: 'Makki' },
  { num: 75, name: 'Al-Qiyama', arabic: 'القيامة', meaning: 'The Rising Of The Dead', verses: 40, juz: 29, revelation: 'Makki' },
  { num: 76, name: 'Al-Insan', arabic: 'الإنسان', meaning: 'The Man', verses: 31, juz: 29, revelation: 'Madani' },
  { num: 77, name: 'Al-Mursalat', arabic: 'المرسلات', meaning: 'The Emissaries', verses: 50, juz: 29, revelation: 'Makki' },
  { num: 78, name: 'An-Naba', arabic: 'النبأ', meaning: 'The Tidings', verses: 40, juz: 30, revelation: 'Makki' },
  { num: 79, name: 'An-Naziat', arabic: 'النازعات', meaning: 'Those Who Drag Forth', verses: 46, juz: 30, revelation: 'Makki' },
  { num: 80, name: 'Abasa', arabic: 'عبس', meaning: 'He Frowned', verses: 42, juz: 30, revelation: 'Makki' },
  { num: 81, name: 'At-Takwir', arabic: 'التكوير', meaning: 'The Overthrowing', verses: 29, juz: 30, revelation: 'Makki' },
  { num: 82, name: 'Al-Infitar', arabic: 'الانفطار', meaning: 'The Cleaving', verses: 19, juz: 30, revelation: 'Makki' },
  { num: 83, name: 'Al-Mutaffifin', arabic: 'المطففين', meaning: 'Defrauding', verses: 36, juz: 30, revelation: 'Makki' },
  { num: 84, name: 'Al-Inshiqaq', arabic: 'الانشقاق', meaning: 'The Sundering, Splitting Open', verses: 25, juz: 30, revelation: 'Makki' },
  { num: 85, name: 'Al-Burooj', arabic: 'البروج', meaning: 'The Mansions Of The Stars', verses: 22, juz: 30, revelation: 'Makki' },
  { num: 86, name: 'At-Tariq', arabic: 'الطارق', meaning: 'The Morning Star', verses: 17, juz: 30, revelation: 'Makki' },
  { num: 87, name: 'Al-Ala', arabic: 'الأعلى', meaning: 'The Most High', verses: 19, juz: 30, revelation: 'Makki' },
  { num: 88, name: 'Al-Ghashiya', arabic: 'الغاشية', meaning: 'The Overwhelming', verses: 26, juz: 30, revelation: 'Makki' },
  { num: 89, name: 'Al-Fajr', arabic: 'الفجر', meaning: 'The Dawn', verses: 30, juz: 30, revelation: 'Makki' },
  { num: 90, name: 'Al-Balad', arabic: 'البلد', meaning: 'The City', verses: 20, juz: 30, revelation: 'Makki' },
  { num: 91, name: 'Ash-Shams', arabic: 'الشمس', meaning: 'The Sun', verses: 15, juz: 30, revelation: 'Makki' },
  { num: 92, name: 'Al-Lail', arabic: 'الليل', meaning: 'The Night', verses: 21, juz: 30, revelation: 'Makki' },
  { num: 93, name: 'Ad-Dhuha', arabic: 'الضحى', meaning: 'The Morning Hours', verses: 11, juz: 30, revelation: 'Makki' },
  { num: 94, name: 'Al-Inshirah', arabic: 'الشرح', meaning: 'Solace', verses: 8, juz: 30, revelation: 'Makki' },
  { num: 95, name: 'At-Tin', arabic: 'التين', meaning: 'The Fig', verses: 8, juz: 30, revelation: 'Makki' },
  { num: 96, name: 'Al-Alaq', arabic: 'العلق', meaning: 'The Clot', verses: 19, juz: 30, revelation: 'Makki' },
  { num: 97, name: 'Al-Qadr', arabic: 'القدر', meaning: 'The Power', verses: 5, juz: 30, revelation: 'Makki' },
  { num: 98, name: 'Al-Bayyina', arabic: 'البينة', meaning: 'The Clear Proof', verses: 8, juz: 30, revelation: 'Madani' },
  { num: 99, name: 'Al-Zalzala', arabic: 'الزلزلة', meaning: 'The Earthquake', verses: 8, juz: 30, revelation: 'Madani' },
  { num: 100, name: 'Al-Adiyat', arabic: 'العاديات', meaning: 'The Chargers', verses: 11, juz: 30, revelation: 'Makki' },
  { num: 101, name: 'Al-Qaria', arabic: 'القارعة', meaning: 'The Calamity', verses: 11, juz: 30, revelation: 'Makki' },
  { num: 102, name: 'At-Takathur', arabic: 'التكاثر', meaning: 'Competition', verses: 8, juz: 30, revelation: 'Makki' },
  { num: 103, name: 'Al-Asr', arabic: 'العصر', meaning: 'The Declining Day', verses: 3, juz: 30, revelation: 'Makki' },
  { num: 104, name: 'Al-Humaza', arabic: 'الهمزة', meaning: 'The Traducer', verses: 9, juz: 30, revelation: 'Makki' },
  { num: 105, name: 'Al-Fil', arabic: 'الفيل', meaning: 'The Elephant', verses: 5, juz: 30, revelation: 'Makki' },
  { num: 106, name: 'Quraish', arabic: 'قريش', meaning: 'Quraish', verses: 4, juz: 30, revelation: 'Makki' },
  { num: 107, name: 'Al-Maun', arabic: 'الماعون', meaning: 'Alms Giving', verses: 7, juz: 30, revelation: 'Makki' },
  { num: 108, name: 'Al-Kauther', arabic: 'الكوثر', meaning: 'Abundance', verses: 3, juz: 30, revelation: 'Makki' },
  { num: 109, name: 'Al-Kafiroon', arabic: 'الكافرون', meaning: 'The Disbelievers', verses: 6, juz: 30, revelation: 'Makki' },
  { num: 110, name: 'An-Nasr', arabic: 'النصر', meaning: 'The Succour', verses: 3, juz: 30, revelation: 'Madani' },
  { num: 111, name: 'Al-Masadd', arabic: 'المسد', meaning: 'The Flame', verses: 5, juz: 30, revelation: 'Makki' },
  { num: 112, name: 'Al-Ikhlas', arabic: 'الإخلاص', meaning: 'Absoluteness', verses: 4, juz: 30, revelation: 'Makki' },
  { num: 113, name: 'Al-Falaq', arabic: 'الفلق', meaning: 'The Day Break', verses: 5, juz: 30, revelation: 'Makki' },
  { num: 114, name: 'An-Nas', arabic: 'الناس', meaning: 'The Mankind', verses: 6, juz: 30, revelation: 'Makki' },
];

// Keep POPULAR_SURAHS referencing all 114 Surahs so every screen resolves all 114 names & verse counts
export const POPULAR_SURAHS: SurahMeta[] = ALL_SURAHS;

export const QUICK_ACCESS_SURAH_NUMS = [1, 2, 18, 36, 55, 56, 67, 78];

// Authentic 30 Juz boundaries of the Holy Qur'an (Hafs Mushaf)
export const ALL_JUZ: JuzMeta[] = [
  { num: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141 },
  { num: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252 },
  { num: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92 },
  { num: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23 },
  { num: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147 },
  { num: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81 },
  { num: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110 },
  { num: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87 },
  { num: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40 },
  { num: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92 },
  { num: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5 },
  { num: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52 },
  { num: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52 },
  { num: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128 },
  { num: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74 },
  { num: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135 },
  { num: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78 },
  { num: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20 },
  { num: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55 },
  { num: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45 },
  { num: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30 },
  { num: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27 },
  { num: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31 },
  { num: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46 },
  { num: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37 },
  { num: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30 },
  { num: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29 },
  { num: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12 },
  { num: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50 },
  { num: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6 },
];

// Global 1-based verse index (1..6236) for exact Juz lookup & remaining-verses math
const SURAH_CUMULATIVE_START: number[] = (() => {
  const starts: number[] = [0];
  let acc = 0;
  for (const s of ALL_SURAHS) {
    starts.push(acc);
    acc += s.verses;
  }
  return starts;
})();

export function getGlobalVerseIndex(surah: number, ayah: number): number {
  const s = Math.max(1, Math.min(114, surah));
  return (SURAH_CUMULATIVE_START[s] || 0) + Math.max(1, ayah);
}

export function getJuzProgress(surah: number, ayah: number): { juz: number; versesLeft: number; totalInJuz: number } {
  const gIdx = getGlobalVerseIndex(surah, ayah);
  for (const j of ALL_JUZ) {
    const startIdx = getGlobalVerseIndex(j.startSurah, j.startAyah);
    const endIdx = getGlobalVerseIndex(j.endSurah, j.endAyah);
    if (gIdx >= startIdx && gIdx <= endIdx) {
      return {
        juz: j.num,
        versesLeft: Math.max(1, endIdx - gIdx + 1),
        totalInJuz: endIdx - startIdx + 1,
      };
    }
  }
  return { juz: 1, versesLeft: 148, totalInJuz: 148 };
}

// Authentic Unicode Uthmani Arabic verses for instant offline rendering (additional verses loaded live from CORPUS_INDEX.sqlite!)
export const BUILTIN_VERSES: SampleVerse[] = [
  {
    surah: 1, ayah: 1,
    arabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    transliteration: 'Bismillahir-Rahmanir-Rahim',
    translation_en: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
    translation_ur: 'شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔',
    likes: '48.2K',
    wbw: [{ ar: 'بِسْمِ', en: 'In the name' }, { ar: 'اللَّهِ', en: 'of Allah' }, { ar: 'الرَّحْمَٰنِ', en: 'the Most Gracious' }, { ar: 'الرَّحِيمِ', en: 'the Most Merciful' }],
  },
  {
    surah: 1, ayah: 2,
    arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    transliteration: 'Alhamdu lillahi Rabbil-‘alamin',
    translation_en: '[All] praise is [due] to Allah, Lord of the worlds -',
    translation_ur: 'سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا رب ہے۔',
    likes: '31.4K',
    wbw: [{ ar: 'الْحَمْدُ', en: 'All praise' }, { ar: 'لِلَّهِ', en: 'is for Allah' }, { ar: 'رَبِّ', en: 'Lord' }, { ar: 'الْعَالَمِينَ', en: 'of the worlds' }],
  },
  {
    surah: 1, ayah: 3,
    arabic: 'الرَّحْمَٰنِ الرَّحِيمِ',
    transliteration: 'Ar-Rahmanir-Rahim',
    translation_en: 'The Entirely Merciful, the Especially Merciful,',
    translation_ur: 'بڑا مہربان نہایت رحم والا۔',
    likes: '26.4K',
    wbw: [{ ar: 'الرَّحْمَٰنِ', en: 'The Most Compassionate' }, { ar: 'الرَّحِيمِ', en: 'the Most Merciful' }],
  },
  {
    surah: 1, ayah: 4,
    arabic: 'مَالِكِ يَوْمِ الدِّينِ',
    transliteration: 'Maliki yawmid-din',
    translation_en: 'Sovereign of the Day of Recompense.',
    translation_ur: 'بدلے کے دن کا مالک۔',
    likes: '21.8K',
  },
  {
    surah: 1, ayah: 5,
    arabic: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    transliteration: 'Iyyaka na‘budu wa iyyaka nasta‘in',
    translation_en: 'It is You we worship and You we ask for help.',
    translation_ur: 'ہم تیری ہی عبادت کرتے ہیں اور تجھ ہی سے مدد مانگتے ہیں۔',
    likes: '39.5K',
  },
  {
    surah: 1, ayah: 6,
    arabic: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
    transliteration: 'Ihdinas-siratal-mustaqim',
    translation_en: 'Guide us to the straight path -',
    translation_ur: 'ہمیں سیدھے راستے کی ہدایت فرما۔',
    likes: '44.1K',
  },
  {
    surah: 1, ayah: 7,
    arabic: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    transliteration: 'Siratal-ladhina an‘amta ‘alayhim ghayril-maghdubi ‘alayhim wa lad-dallin',
    translation_en: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.',
    translation_ur: 'ان لوگوں کا راستہ جن پر تو نے انعام فرمایا، نہ کہ ان کا جن پر غضب ہوا اور نہ گمراہوں کا۔',
    likes: '29.2K',
  },
  {
    surah: 2, ayah: 128,
    arabic: 'رَبَّنَا وَاجْعَلْنَا مُسْلِمَيْنِ لَكَ وَمِن ذُرِّيَّتِنَا أُمَّةً مُّسْلِمَةً لَّكَ وَأَرِنَا مَنَاسِكَنَا وَتُبْ عَلَيْنَا ۖ إِنَّكَ أَنتَ التَّوَّابُ الرَّحِيمُ',
    transliteration: 'Rabbana waj‘alna muslimayni laka wa min dhurriyyatina ummatan muslimatan laka wa arina manasikana wa tub ‘alayna innaka Antat-Tawwabur-Rahim',
    translation_en: 'Our Lord, and make us Muslims [in submission] to You and from our descendants a Muslim nation [in submission] to You. And show us our rites and accept our repentance. Indeed, You are the Accepting of repentance, the Merciful.',
    translation_ur: 'اے ہمارے رب! ہمیں اپنا فرمانبردار بنا اور ہماری اولاد میں سے بھی ایک فرمانبردار امت پیدا فرما، اور ہمیں عبادت کے طریقے سکھا اور ہماری توبہ قبول فرما۔',
    likes: '19.9K',
    wbw: [
      { ar: 'رَبَّنَا', en: 'Our Lord' }, { ar: 'وَاجْعَلْنَا', en: 'and make us' },
      { ar: 'مُسْلِمَيْنِ', en: 'both submissive' }, { ar: 'لَكَ', en: 'to You' },
      { ar: 'وَمِن ذُرِّيَّتِنَا', en: 'and from our descendants' }, { ar: 'أُمَّةً مُّسْلِمَةً', en: 'a Muslim nation' },
      { ar: 'وَأَرِنَا', en: 'and show us' }, { ar: 'مَنَاسِكَنَا', en: 'our rituals' },
      { ar: 'وَتُبْ عَلَيْنَا', en: 'and turn to us' }, { ar: 'التَّوَّابُ الرَّحِيمُ', en: 'Accepter of Repentance, Most Merciful' },
    ],
  },
  {
    surah: 2, ayah: 255,
    arabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration: 'Allahu la ilaha illa Huwal-Hayyul-Qayyum, la ta’khudhuhu sinatun wa la nawm...',
    translation_en: 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth...',
    translation_ur: 'اللہ کے سوا کوئی معبود نہیں، وہ زندہ ہے، سب کا تھامنے والا ہے، اسے نہ اونگھ آتی ہے نہ نیند...',
    likes: '94.3K',
  },
  {
    surah: 2, ayah: 285,
    arabic: 'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ',
    transliteration: 'Amanar-Rasulu bima unzila ilayhi min Rabbihi wal-mu’minun...',
    translation_en: 'The Messenger has believed in what was revealed to him from his Lord, and [so have] the believers. All of them have believed in Allah and His angels and His books and His messengers...',
    translation_ur: 'رسول اس پر ایمان لائے جو ان کے رب کی طرف سے ان پر نازل کیا گیا اور مومن بھی۔',
    likes: '42.1K',
  },
  {
    surah: 2, ayah: 286,
    arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا',
    transliteration: 'La yukallifullahu nafsan illa wus‘aha, laha ma kasabat wa ‘alayha maktasabat...',
    translation_en: 'Allah does not charge a soul except [with that within] its capacity. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned.',
    translation_ur: 'اللہ کسی جان پر اس کی طاقت سے زیادہ بوجھ نہیں ڈالتا۔',
    likes: '63.8K',
  },
  {
    surah: 67, ayah: 1,
    arabic: 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: 'Tabarakal-ladhi biyadihil-mulku wa Huwa ‘ala kulli shay’in Qadir',
    translation_en: 'Blessed is He in whose hand is dominion, and He is over all things competent -',
    translation_ur: 'بابرکت ہے وہ ذات جس کے ہاتھ میں تمام بادشاہی ہے اور وہ ہر چیز پر قادر ہے۔',
    likes: '51.2K',
  },
  {
    surah: 112, ayah: 1,
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    transliteration: 'Qul Huwallahu Ahad',
    translation_en: 'Say, "He is Allah, [who is] One,',
    translation_ur: 'کہہ دیجیے کہ وہ اللہ ایک ہے۔',
    likes: '71.0K',
  },
];

export const RECITERS = [
  { id: 'Alafasy_128kbps', name: 'Sheikh Mishary Al Afasy', style: 'Murattal · Clear', audioBase: 'https://everyayah.com/data/Alafasy_128kbps' },
  { id: 'MaherAlMuaiqly128kbps', name: 'Sheikh Maher Al-Muaiqly', style: 'Haramain · Serene', audioBase: 'https://everyayah.com/data/MaherAlMuaiqly128kbps' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'Abdur-Rahman as-Sudais', style: 'Makkah Imam', audioBase: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'Saood_ash-Shuraym_128kbps', name: 'Sa‘ud ash-Shuraym', style: 'Makkah · Crisp', audioBase: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps' },
  { id: 'Hani_Rifai_192kbps', name: 'Hani ar-Rifai', style: 'Reflective', audioBase: 'https://everyayah.com/data/Hani_Rifai_192kbps' },
  { id: 'Husary_128kbps', name: 'Mahmoud Al-Hussary', style: 'Tajweed Master', audioBase: 'https://everyayah.com/data/Husary_128kbps' },
  { id: 'Yasser_Ad-Dussary_128kbps', name: 'Yasser Al-Dosari', style: 'Emotional · Haram', audioBase: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps' },
];

export const READING_LEVELS = [
  { level: 1, name: 'Break the egg', minutes: 2, icon: '🥚', rewardHasanat: 1000 },
  { level: 2, name: 'Steady spark', minutes: 5, icon: '✨', rewardHasanat: 2500 },
  { level: 4, name: 'Rocket Launch', minutes: 10, icon: '🚀', rewardHasanat: 5000 },
  { level: 7, name: 'Steadfast Heart', minutes: 20, icon: '🌙', rewardHasanat: 10000 },
  { level: 10, name: 'Beast Mode', minutes: 30, icon: '🦁', rewardHasanat: 25000 },
];

export interface ChallengeTier {
  id: string;
  arabicLetter: string;
  name: string;
  gradient: string;
  items: { id: string; num: number; title: string; targetDesc: string }[];
}

// Exact 4 tiers & 32 challenges from the user's attached UI PDF (Pages 8-12)!
export const QURAN_CHALLENGE_TIERS: ChallengeTier[] = [
  {
    id: 'alif',
    arabicLetter: 'ا',
    name: 'Alif Level',
    gradient: 'linear-gradient(135deg, #FDBA74 0%, #FB7185 100%)',
    items: [
      { id: 'a1', num: 1, title: '3 Quls', targetDesc: 'Recite Surahs Al-Ikhlas, Al-Falaq & An-Nas' },
      { id: 'a2', num: 2, title: '1% Quran', targetDesc: 'Complete 62 verses of the Holy Qur’an' },
      { id: 'a3', num: 3, title: '30 Verses', targetDesc: 'Read 30 consecutive verses in a day' },
      { id: 'a4', num: 4, title: 'At-Takathur', targetDesc: 'Read Surah At-Takathur with meaning' },
      { id: 'a5', num: 5, title: 'Ayatul Kursi', targetDesc: 'Recite Surah Al-Baqarah 2:255' },
      { id: 'a6', num: 6, title: 'Last 10', targetDesc: 'Recite the last 10 Surahs of the Qur’an' },
      { id: 'a7', num: 7, title: 'Al Qariah', targetDesc: 'Reflect on Surah Al-Qari‘ah' },
      { id: 'a8', num: 8, title: 'Longest verse', targetDesc: 'Read Surah Al-Baqarah 2:282' },
      { id: 'a9', num: 9, title: '1 Juz', targetDesc: 'Complete your first full Juz' },
    ],
  },
  {
    id: 'laam',
    arabicLetter: 'ل',
    name: 'Laam Level',
    gradient: 'linear-gradient(135deg, #F43F5E 0%, #9F1239 100%)',
    items: [
      { id: 'l1', num: 1, title: '50 verses', targetDesc: 'Read 50 verses in a single session' },
      { id: 'l2', num: 2, title: 'Al-Mulk', targetDesc: 'Complete all 30 verses of Surah Al-Mulk' },
      { id: 'l3', num: 3, title: '3% Quran', targetDesc: 'Reach 187 verses read' },
      { id: 'l4', num: 4, title: '30 Days', targetDesc: 'Achieve a 30-day unbroken streak' },
      { id: 'l5', num: 5, title: 'Al Isra', targetDesc: 'Complete Surah Al-Isra' },
      { id: 'l6', num: 6, title: 'Yasin', targetDesc: 'Read Surah Ya-Sin completely' },
      { id: 'l7', num: 7, title: '5 pages', targetDesc: 'Read 5 Mushaf pages in one day' },
      { id: 'l8', num: 8, title: 'Weekly Juz', targetDesc: 'Complete 1 Juz within 7 days' },
      { id: 'l9', num: 9, title: 'Ar-Rahman', targetDesc: 'Read Surah Ar-Rahman completely' },
    ],
  },
  {
    id: 'meem',
    arabicLetter: 'م',
    name: 'Meem Level',
    gradient: 'linear-gradient(135deg, #34D399 0%, #065F46 100%)',
    items: [
      { id: 'm1', num: 1, title: "Juzz 'Amma", targetDesc: 'Complete all 37 Surahs of Juz 30' },
      { id: 'm2', num: 2, title: '100 Verses', targetDesc: 'Read 100 verses in a single day' },
      { id: 'm3', num: 3, title: 'Baqarah 24', targetDesc: 'Finish Surah Al-Baqarah in 24 hours' },
      { id: 'm4', num: 4, title: '7 Days', targetDesc: 'Unlock your Journey Calendar (7-day streak)' },
      { id: 'm5', num: 5, title: 'Juz Hour', targetDesc: 'Read continuously for 60 minutes' },
      { id: 'm6', num: 6, title: '10%', targetDesc: 'Complete 3 full Juz (10% of Qur’an)' },
      { id: 'm7', num: 7, title: 'The Cave', targetDesc: 'Read Surah Al-Kahf on Friday' },
      { id: 'm8', num: 8, title: '10 pages', targetDesc: 'Read 10 Mushaf pages in one day' },
      { id: 'm9', num: 9, title: 'Luqman', targetDesc: 'Read Surah Luqman with meaning' },
      { id: 'm10', num: 10, title: 'Quran 2', targetDesc: 'Complete your second full Khatm' },
    ],
  },
  {
    id: 'wow',
    arabicLetter: 'و',
    name: 'Wow Level',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #4C1D95 100%)',
    items: [
      { id: 'w1', num: 1, title: '3 Day', targetDesc: 'Complete 3 full Juz in 3 consecutive days' },
      { id: 'w2', num: 2, title: '10 in 1', targetDesc: 'Read 10 Surahs in a single sitting' },
      { id: 'w3', num: 3, title: '1 sitting', targetDesc: 'Complete an entire Juz in one sitting' },
      { id: 'w4', num: 4, title: '100 a day', targetDesc: 'Read 100 verses every day for 7 days' },
    ],
  },
];

export const AQSAM_BRANCHES = [
  { id: 'aqeedah', title: 'Creed & Spiritual Health', subtitle: 'Aqeedah & Tazkiyah', icon: '✨' },
  { id: 'ibadat', title: 'Prayer & Worship', subtitle: 'Ibadat (Salah, Wudu, Fasting, Hajj)', icon: '🕌' },
  { id: 'munakahat', title: 'Marriage & Family Life', subtitle: 'Munakahat & Parents', icon: '🏡' },
  { id: 'muamalat', title: 'Work, Wealth & Finance', subtitle: 'Muamalat (Zakat, Riba, Trade)', icon: '⚖️' },
  { id: 'lifestyle', title: 'Food, Dress & Lifestyle', subtitle: 'Halal & Haram', icon: '🌿' },
  { id: 'akhlaq', title: 'Character & Etiquette', subtitle: 'Akhlaq & Social Conduct', icon: '💎' },
  { id: 'history', title: 'Qur’an, Hadith & History', subtitle: 'Tafsir, Seerah & Sciences', icon: '📖' },
  { id: 'contemporary', title: 'Contemporary & Ethics', subtitle: 'Modern Life & Minorities', icon: '🧭' },
];
