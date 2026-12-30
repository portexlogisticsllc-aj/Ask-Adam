import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

ADMIN_DB = Path(r"E:\Antigravity\Ask Adam\app\backend\askadam_admin.sqlite")

SEED_DUAS = [
    {
        "category": "daily",
        "situation": "Everyday",
        "title_en": "Good in Both Worlds",
        "title_ar": "دعاء جامع لخيري الدنيا والآخرة",
        "title_ur": "دنیا اور آخرت کی بھلائی کی دعا",
        "arabic": "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
        "transliteration": "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
        "translation_en": "Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.",
        "translation_ur": "اے ہمارے رب! ہمیں دنیا میں بھی بھلائی عطا فرما اور آخرت میں بھی بھلائی، اور ہمیں آگ کے عذاب سے بچا لے۔",
        "reference": "Qur'an 2:201 (Al-Baqarah)",
        "repeat_count": 1,
    },
    {
        "category": "morning",
        "situation": "Morning",
        "title_en": "We Have Entered the Morning",
        "title_ar": "أذكار الصباح - أصبحنا وأصبح الملك لله",
        "title_ur": "صبح کی دعا",
        "arabic": "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
        "transliteration": "Asbahna wa asbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
        "translation_en": "We have reached the morning and at this very time unto Allah belongs all sovereignty, and all praise is for Allah. None has the right to be worshipped except Allah, alone, without partner; to Him belongs all sovereignty and praise and He is over all things omnipotent.",
        "translation_ur": "ہم نے صبح کی اور اللہ کے ملک نے بھی صبح کی، اور سب تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی سچا معبود نہیں، وہ اکیلا ہے اس کا کوئی شریک نہیں۔",
        "reference": "Sahih Muslim 2723",
        "repeat_count": 1,
    },
    {
        "category": "morning",
        "situation": "Morning",
        "title_en": "Protection with Allah's Name",
        "title_ar": "بسم الله الذي لا يضر مع اسمه شيء",
        "title_ur": "ہر نقصان سے حفاظت کی دعا",
        "arabic": "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
        "transliteration": "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
        "translation_en": "In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
        "translation_ur": "اللہ کے نام کے ساتھ جس کے نام کے ساتھ زمین اور آسمان میں کوئی چیز نقصان نہیں پہنچا سکتی، اور وہ خوب سننے والا، خوب جاننے والا ہے۔",
        "reference": "Sunan Abi Dawud 5088; Jami' at-Tirmidhi 3388 (Sahih)",
        "repeat_count": 3,
    },
    {
        "category": "morning",
        "situation": "Morning",
        "title_en": "Glorification & Praise (100×)",
        "title_ar": "سبحان الله وبحمده مائة مرة",
        "title_ur": "سو مرتبہ تسبیح",
        "arabic": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        "transliteration": "SubhanAllahi wa bihamdihi.",
        "translation_en": "Glory is to Allah and praise is to Him. Whoever recites this 100 times in the morning and evening will have their sins forgiven even if they are like the foam of the sea.",
        "translation_ur": "پاک ہے اللہ اور تمام تعریفیں اسی کے لیے ہیں۔",
        "reference": "Sahih Muslim 2692; Sahih al-Bukhari 6405",
        "repeat_count": 100,
    },
    {
        "category": "evening",
        "situation": "Evening",
        "title_en": "We Have Entered the Evening",
        "title_ar": "أذكار المساء - أمسينا وأمسى الملك لله",
        "title_ur": "شام کی دعا",
        "arabic": "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
        "transliteration": "Amsayna wa amsal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
        "translation_en": "We have reached the evening and at this very time unto Allah belongs all sovereignty, and all praise is for Allah. None has the right to be worshipped except Allah, alone, without partner.",
        "translation_ur": "ہم نے شام کی اور اللہ کے ملک نے بھی شام کی، اور تمام تعریفیں اللہ کے لیے ہیں۔",
        "reference": "Sahih Muslim 2723",
        "repeat_count": 1,
    },
    {
        "category": "evening",
        "situation": "Evening",
        "title_en": "Refuge in Allah's Perfect Words",
        "title_ar": "أعوذ بكلمات الله التامات",
        "title_ur": "اللہ کے کامل کلمات کی پناہ",
        "arabic": "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
        "transliteration": "A'udhu bikalimatillahit-tammati min sharri ma khalaq.",
        "translation_en": "I seek refuge in the Perfect Words of Allah from the evil of what He has created.",
        "translation_ur": "میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں ہر اس چیز کے شر سے جو اس نے پیدا کی۔",
        "reference": "Sahih Muslim 2708",
        "repeat_count": 3,
    },
    {
        "category": "situations",
        "situation": "Travel",
        "title_en": "When Setting Off on a Journey",
        "title_ar": "دعاء السفر",
        "title_ur": "سفر کی دعا",
        "arabic": "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ",
        "transliteration": "Subhanalladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.",
        "translation_en": "Exalted is He who has subjected this to us, and we could not have [otherwise] subdued it. And indeed we, to our Lord, will [surely] return.",
        "translation_ur": "پاک ہے وہ ذات جس نے اسے ہمارے تابع کر دیا حالانکہ ہم اسے قابو میں لانے کی طاقت نہیں رکھتے تھے، اور بے شک ہم اپنے رب ہی کی طرف لوٹنے والے ہیں۔",
        "reference": "Qur'an 43:13–14; Sahih Muslim 1342",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Anxiety",
        "title_en": "Relief from Anxiety & Distress",
        "title_ar": "دعاء الهم والحزن",
        "title_ur": "پریشانی اور غم سے نجات کی دعا",
        "arabic": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ",
        "transliteration": "Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-bukhli wal-jubn, wa dala'id-dayni wa ghalabatir-rijal.",
        "translation_en": "O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from miserliness and cowardice, and from being heavily in debt and overpowered by men.",
        "translation_ur": "اے اللہ! میں تیری پناہ مانگتا ہوں فکر اور غم سے، عاجزی اور سستی سے، بخل اور بزدلی سے، اور قرض کے بوجھ اور لوگوں کے غلبے سے۔",
        "reference": "Sahih al-Bukhari 6369",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Eating",
        "title_en": "Before & After Eating",
        "title_ar": "دعاء الطعام",
        "title_ur": "کھانے کے بعد کی دعا",
        "arabic": "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
        "transliteration": "Alhamdu lillahilladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
        "translation_en": "All praise is for Allah who fed me this and provided it for me without any might nor power from myself.",
        "translation_ur": "تمام تعریفیں اللہ کے لیے ہیں جس نے مجھے یہ کھانا کھلایا اور میری کسی طاقت و قوت کے بغیر مجھے یہ رزق عطا فرمایا۔",
        "reference": "Sunan Abi Dawud 4023; Jami' at-Tirmidhi 3458 (Hasan)",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Sleeping",
        "title_en": "Before Going to Sleep",
        "title_ar": "دعاء النوم",
        "title_ur": "سونے سے پہلے کی دعا",
        "arabic": "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
        "transliteration": "Bismika Allahumma amutu wa ahya.",
        "translation_en": "In Your Name, O Allah, I die and I live.",
        "translation_ur": "اے اللہ! تیرے ہی نام کے ساتھ میں مرتا ہوں اور زندہ ہوتا ہوں۔",
        "reference": "Sahih al-Bukhari 6324",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Parents",
        "title_en": "Mercy for Parents",
        "title_ar": "دعاء للوالدين",
        "title_ur": "والدین کے لیے دعا",
        "arabic": "رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
        "transliteration": "Rabbir-hamhuma kama rabbayani saghira.",
        "translation_en": "My Lord, have mercy upon them as they brought me up [when I was] small.",
        "translation_ur": "اے میرے رب! ان دونوں پر رحم فرما جیسا کہ انہوں نے بچپن میں میری پرورش کی۔",
        "reference": "Qur'an 17:24 (Al-Isra)",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Exams & study",
        "title_en": "Increase in Beneficial Knowledge",
        "title_ar": "دعاء طلب العلم",
        "title_ur": "علم میں اضافے کی دعا",
        "arabic": "رَبِّ زِدْنِي عِلْمًا",
        "transliteration": "Rabbi zidni 'ilma.",
        "translation_en": "My Lord, increase me in knowledge.",
        "translation_ur": "اے میرے رب! میرے علم میں اضافہ فرما۔",
        "reference": "Qur'an 20:114 (Ta-Ha)",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Marriage",
        "title_en": "Righteous Spouse & Family",
        "title_ar": "دعاء الذرية والأهل",
        "title_ur": "نیک شریک حیات اور اولاد کی دعا",
        "arabic": "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
        "transliteration": "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a'yunin waj'alna lil-muttaqina imama.",
        "translation_en": "Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.",
        "translation_ur": "اے ہمارے رب! ہمیں ہماری بیویوں اور اولاد کی طرف سے آنکھوں کی ٹھنڈک عطا فرما اور ہمیں پرہیزگاروں کا پیشوا بنا۔",
        "reference": "Qur'an 25:74 (Al-Furqan)",
        "repeat_count": 1,
    },
    {
        "category": "situations",
        "situation": "Everyday",
        "title_en": "Sayyidul Istighfar (Master Supplication for Forgiveness)",
        "title_ar": "سيد الاستغفار",
        "title_ur": "سید الاستغفار",
        "arabic": "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
        "transliteration": "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka...",
        "translation_en": "O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide to Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sins except You.",
        "translation_ur": "اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں، تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں...",
        "reference": "Sahih al-Bukhari 6306",
        "repeat_count": 1,
    },
]

SEED_DAILY_VERSES = [
    {
        "surah_num": 2,
        "ayah_num": 273,
        "surah_name": "Al-Baqarah",
        "arabic": "لِلْفُقَرَاءِ الَّذِينَ أُحْصِرُوا فِي سَبِيلِ اللَّهِ لَا يَسْتَطِيعُونَ ضَرْبًا فِي الْأَرْضِ يَحْسَبُهُمُ الْجَاهِلُ أَغْنِيَاءَ مِنَ التَّعَفُّفِ",
        "translation_en": "[Charity is] for the poor who have been restricted for the cause of Allah, unable to move about in the land. An ignorant [person] would think them self-sufficient because of their restraint...",
        "translation_ur": "خیرات ان فقراء کا حق ہے جو اللہ کی راہ میں روک دیے گئے ہیں اور زمین میں چل پھر نہیں سکتے۔",
        "active": 1,
    },
    {
        "surah_num": 2,
        "ayah_num": 152,
        "surah_name": "Al-Baqarah",
        "arabic": "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
        "translation_en": "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
        "translation_ur": "پس تم مجھے یاد کرو میں تمہیں یاد کروں گا، اور میرا شکر ادا کرو اور ناشکری نہ کرو۔",
        "active": 0,
    },
    {
        "surah_num": 94,
        "ayah_num": 5,
        "surah_name": "Ash-Sharh",
        "arabic": "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
        "translation_en": "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.",
        "translation_ur": "پس بے شک مشکل کے ساتھ آسانی ہے۔ بے شک مشکل کے ساتھ آسانی ہے۔",
        "active": 0,
    },
]

DEFAULT_METAL_RATES_USD = {
    "gold_per_gram_usd": 116.93,
    "silver_per_gram_usd": 1.37,
    "currencies": {
        "AED": 3.6725,
        "USD": 1.0,
        "INR": 86.40,
        "PKR": 278.50,
        "SAR": 3.75,
        "GBP": 0.785,
        "EUR": 0.92,
        "BDT": 119.5,
        "MYR": 4.42,
        "IDR": 15850.0,
        "TRY": 34.80,
        "EGP": 49.60,
        "CAD": 1.40,
        "AUD": 1.54,
    },
}


def init_admin_db():
    ADMIN_DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(ADMIN_DB))
    conn.row_factory = sqlite3.Row
    conn.executescript("""
    CREATE TABLE IF NOT EXISTS duas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        situation TEXT NOT NULL,
        title_en TEXT NOT NULL,
        title_ar TEXT DEFAULT '',
        title_ur TEXT DEFAULT '',
        arabic TEXT NOT NULL,
        transliteration TEXT DEFAULT '',
        translation_en TEXT NOT NULL,
        translation_ur TEXT DEFAULT '',
        reference TEXT NOT NULL,
        repeat_count INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_verses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        surah_num INTEGER NOT NULL,
        ayah_num INTEGER NOT NULL,
        surah_name TEXT NOT NULL,
        arabic TEXT NOT NULL,
        translation_en TEXT NOT NULL,
        translation_ur TEXT DEFAULT '',
        active INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings_kv (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL,
        updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS religious_review_flags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        query_text TEXT NOT NULL,
        answer_excerpt TEXT NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending_scholar_review',
        scholar_notes TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        resolved_at TEXT DEFAULT ''
    );
    """)

    now = datetime.now(timezone.utc).isoformat()
    if conn.execute("SELECT COUNT(*) FROM duas").fetchone()[0] == 0:
        conn.executemany(
            """INSERT INTO duas(category,situation,title_en,title_ar,title_ur,arabic,transliteration,translation_en,translation_ur,reference,repeat_count,created_at)
               VALUES (:category,:situation,:title_en,:title_ar,:title_ur,:arabic,:transliteration,:translation_en,:translation_ur,:reference,:repeat_count,:created_at)""",
            [{**d, "created_at": now} for d in SEED_DUAS]
        )

    if conn.execute("SELECT COUNT(*) FROM daily_verses").fetchone()[0] == 0:
        conn.executemany(
            """INSERT INTO daily_verses(surah_num,ayah_num,surah_name,arabic,translation_en,translation_ur,active,created_at)
               VALUES (:surah_num,:ayah_num,:surah_name,:arabic,:translation_en,:translation_ur,:active,:created_at)""",
            [{**v, "created_at": now} for v in SEED_DAILY_VERSES]
        )

    if conn.execute("SELECT COUNT(*) FROM settings_kv WHERE k='metal_rates'").fetchone()[0] == 0:
        conn.execute(
            "INSERT INTO settings_kv(k,v,updated_at) VALUES ('metal_rates', ?, ?)",
            (json.dumps(DEFAULT_METAL_RATES_USD), now)
        )

    conn.commit()
    conn.close()


def _conn():
    c = sqlite3.connect(str(ADMIN_DB))
    c.row_factory = sqlite3.Row
    return c


def list_duas() -> list[dict]:
    c = _conn()
    try:
        return [dict(r) for r in c.execute("SELECT * FROM duas ORDER BY id ASC").fetchall()]
    finally:
        c.close()


def create_dua(payload: dict) -> dict:
    c = _conn()
    now = datetime.now(timezone.utc).isoformat()
    try:
        cur = c.execute(
            """INSERT INTO duas(category,situation,title_en,title_ar,title_ur,arabic,transliteration,translation_en,translation_ur,reference,repeat_count,created_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                payload.get("category", "situations"),
                payload.get("situation", "Everyday"),
                payload.get("title_en", "").strip(),
                payload.get("title_ar", "").strip(),
                payload.get("title_ur", "").strip(),
                payload.get("arabic", "").strip(),
                payload.get("transliteration", "").strip(),
                payload.get("translation_en", "").strip(),
                payload.get("translation_ur", "").strip(),
                payload.get("reference", "").strip(),
                int(payload.get("repeat_count", 1)),
                now,
            )
        )
        c.commit()
        row = c.execute("SELECT * FROM duas WHERE id=?", (cur.lastrowid,)).fetchone()
        return dict(row)
    finally:
        c.close()


def delete_dua(dua_id: int) -> bool:
    c = _conn()
    try:
        cur = c.execute("DELETE FROM duas WHERE id=?", (dua_id,))
        c.commit()
        return cur.rowcount > 0
    finally:
        c.close()


def list_daily_verses() -> list[dict]:
    c = _conn()
    try:
        return [dict(r) for r in c.execute("SELECT * FROM daily_verses ORDER BY active DESC, id ASC").fetchall()]
    finally:
        c.close()


def create_daily_verse(payload: dict) -> dict:
    c = _conn()
    now = datetime.now(timezone.utc).isoformat()
    try:
        if payload.get("active"):
            c.execute("UPDATE daily_verses SET active=0")
        cur = c.execute(
            """INSERT INTO daily_verses(surah_num,ayah_num,surah_name,arabic,translation_en,translation_ur,active,created_at)
               VALUES (?,?,?,?,?,?,?,?)""",
            (
                int(payload.get("surah_num", 2)),
                int(payload.get("ayah_num", 255)),
                payload.get("surah_name", "Al-Baqarah"),
                payload.get("arabic", ""),
                payload.get("translation_en", ""),
                payload.get("translation_ur", ""),
                1 if payload.get("active", True) else 0,
                now,
            )
        )
        c.commit()
        return dict(c.execute("SELECT * FROM daily_verses WHERE id=?", (cur.lastrowid,)).fetchone())
    finally:
        c.close()


def set_active_daily_verse(verse_id: int) -> bool:
    c = _conn()
    try:
        c.execute("UPDATE daily_verses SET active=0")
        cur = c.execute("UPDATE daily_verses SET active=1 WHERE id=?", (verse_id,))
        c.commit()
        return cur.rowcount > 0
    finally:
        c.close()


def get_metal_rates() -> dict:
    c = _conn()
    try:
        row = c.execute("SELECT v, updated_at FROM settings_kv WHERE k='metal_rates'").fetchone()
        data = json.loads(row["v"]) if row else DEFAULT_METAL_RATES_USD
        data["updated_at"] = row["updated_at"] if row else datetime.now(timezone.utc).isoformat()
        return data
    finally:
        c.close()


def update_metal_rates(gold_usd: float, silver_usd: float) -> dict:
    c = _conn()
    now = datetime.now(timezone.utc).isoformat()
    try:
        cur = get_metal_rates()
        cur["gold_per_gram_usd"] = round(float(gold_usd), 2)
        cur["silver_per_gram_usd"] = round(float(silver_usd), 2)
        cur.pop("updated_at", None)
        c.execute(
            "INSERT OR REPLACE INTO settings_kv(k,v,updated_at) VALUES ('metal_rates', ?, ?)",
            (json.dumps(cur), now)
        )
        c.commit()
        cur["updated_at"] = now
        return cur
    finally:
        c.close()


def create_review_flag(query_text: str, answer_excerpt: str, reason: str) -> dict:
    c = _conn()
    now = datetime.now(timezone.utc).isoformat()
    try:
        cur = c.execute(
            """INSERT INTO religious_review_flags(query_text, answer_excerpt, reason, status, created_at)
               VALUES (?, ?, ?, 'pending_scholar_review', ?)""",
            (query_text.strip()[:500], answer_excerpt.strip()[:1000], reason.strip()[:500], now),
        )
        c.commit()
        return dict(c.execute("SELECT * FROM religious_review_flags WHERE id=?", (cur.lastrowid,)).fetchone())
    finally:
        c.close()


def list_review_flags() -> list[dict]:
    c = _conn()
    try:
        return [dict(r) for r in c.execute("SELECT * FROM religious_review_flags ORDER BY id DESC LIMIT 100").fetchall()]
    finally:
        c.close()


def resolve_review_flag(flag_id: int, scholar_notes: str, status: str = "verified_resolved") -> bool:
    c = _conn()
    now = datetime.now(timezone.utc).isoformat()
    try:
        cur = c.execute(
            "UPDATE religious_review_flags SET status=?, scholar_notes=?, resolved_at=? WHERE id=?",
            (status, scholar_notes.strip()[:1000], now, flag_id),
        )
        c.commit()
        return cur.rowcount > 0
    finally:
        c.close()
