export interface SurahMeta {
  num: number;
  name: string;
  arabic: string;
  meaning: string;
  verses: number;
  juz: number;
  revelation: 'Makki' | 'Madani';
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

export const POPULAR_SURAHS: SurahMeta[] = [
  { num: 1, name: 'Al-Fatihah', arabic: 'الفاتحة', meaning: 'The Opening', verses: 7, juz: 1, revelation: 'Makki' },
  { num: 2, name: 'Al-Baqarah', arabic: 'البقرة', meaning: 'The Cow', verses: 286, juz: 1, revelation: 'Madani' },
  { num: 3, name: 'Aal-E-Imran', arabic: 'آل عمران', meaning: 'Family of Imran', verses: 200, juz: 3, revelation: 'Madani' },
  { num: 18, name: 'Al-Kahf', arabic: 'الكهف', meaning: 'The Cave', verses: 110, juz: 15, revelation: 'Makki' },
  { num: 31, name: 'Luqman', arabic: 'لقمان', meaning: 'Luqman', verses: 34, juz: 21, revelation: 'Makki' },
  { num: 32, name: 'As-Sajdah', arabic: 'السجدة', meaning: 'The Prostration', verses: 30, juz: 21, revelation: 'Makki' },
  { num: 36, name: 'Ya-Sin', arabic: 'يس', meaning: 'Ya Sin', verses: 83, juz: 22, revelation: 'Makki' },
  { num: 55, name: 'Ar-Rahman', arabic: 'الرحمن', meaning: 'The Beneficent', verses: 78, juz: 27, revelation: 'Madani' },
  { num: 56, name: "Al-Waqi'ah", arabic: 'الواقعة', meaning: 'The Inevitable', verses: 96, juz: 27, revelation: 'Makki' },
  { num: 67, name: 'Al-Mulk', arabic: 'الملك', meaning: 'The Sovereignty', verses: 30, juz: 29, revelation: 'Makki' },
  { num: 73, name: 'Al-Muzzammil', arabic: 'المزمل', meaning: 'The Enshrouded One', verses: 20, juz: 29, revelation: 'Makki' },
  { num: 78, name: 'An-Naba', arabic: 'النبأ', meaning: 'The Tidings', verses: 40, juz: 30, revelation: 'Makki' },
  { num: 89, name: 'Al-Fajr', arabic: 'الفجر', meaning: 'The Dawn', verses: 30, juz: 30, revelation: 'Makki' },
  { num: 112, name: 'Al-Ikhlas', arabic: 'الإخلاص', meaning: 'The Sincerity', verses: 4, juz: 30, revelation: 'Makki' },
  { num: 113, name: 'Al-Falaq', arabic: 'الفلق', meaning: 'The Daybreak', verses: 5, juz: 30, revelation: 'Makki' },
  { num: 114, name: 'An-Nas', arabic: 'الناس', meaning: 'Mankind', verses: 6, juz: 30, revelation: 'Makki' },
];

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
