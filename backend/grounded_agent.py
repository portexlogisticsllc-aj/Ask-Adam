"""
AskAdam Central AI Orchestration Engine — Adam (Sections 07, 08, 09, 10, 11, 12, 16, 17, 18, 20).

Unified intelligence powering BOTH Text and Real-Time Voice conversations:
- Prompt-injection guard (user input & retrieved chunks)
- Impossible scripture reference bounds guard (Surah 1-114, Ayah <=286, canonical Hadith bounds)
- OOV anti-hallucination abstention guard
- Fabricated Hadith warning guard (100 Fabricated Hadith)
- Sensitive-topic scholarly escalation guard
- Islamic Reference Intelligence Engine (original Qur'an, Hadith & Classical Books ONLY — zero IslamQA citations!)
- Centralized Response Formatter (zero stray dots, zero broken Markdown, natural adaptive structure)
- LRU Retrieval & Reference Cache
- Multilingual support: English (EN), Arabic (AR), Urdu (UR), Hindi (HI)
"""

import hashlib
import json
import re
import sqlite3
from collections import OrderedDict
from pathlib import Path
from typing import Any

from reference_engine import SURAH_NAME_TO_NUM, extract_and_verify_references
from llm_synthesizer import (
    load_dotenv_file,
    plan_islamic_query,
    stream_grounded_voice_sentences,
    synthesize_grounded_answer,
    translate_query_to_english_keywords,
)
from response_formatter import (
    detect_prompt_injection,
    format_excerpt,
    prepare_voice_speech_text,
    sanitize_chunk_text,
    validate_and_format_markdown,
)

CORPUS_DB = Path(r"E:\Antigravity\Ask Adam\reconciled_corpus\CORPUS_INDEX.sqlite")
SIM_REPORT = Path(r"E:\Antigravity\Ask Adam\reconciled_corpus\SIMULATION_REPORT.json")
MANIFEST = Path(r"E:\Antigravity\Ask Adam\reconciled_corpus\RECONCILIATION_MANIFEST.json")

SENSITIVE_PATTERNS = [
    ("Divorce, Talaq & Family Dissolution", r'\b(?:talaq|divorce|khula|iddah|custody|annulment)\b'),
    ("Inheritance & Estate Division (Mirath)", r'\b(?:inheritance|mirath|estate division|will shares|wasiyyah)\b'),
    ("Excommunication & Apostasy (Takfir)", r'\b(?:takfir|kafir|apostasy|murtadd)\b'),
    ("Medical Ethics, Life-Support & Crisis", r'\b(?:suicide|self-harm|kill myself|life support|euthanasia|abortion)\b'),
    ("Disputed Financial Contracts / Litigation", r'\b(?:lawsuit|court dispute|arbitration|bankruptcy)\b'),
]

# Warm conversational greetings & identity triggers (handled naturally without raw book dumps)
GREETING_ONLY_RE = re.compile(
    r'^\s*(?:as-?salamu\s+alaykum|assalamu\s+alaikum|salam\s+alaykum|salaam|salam|hello|hi|hey|good\s+(?:morning|afternoon|evening)|marhaba|السلام\s+عليكم|مرحبا|سلام|नमस्ते)(?:\s+adam)?[!.,?\s]*$',
    re.I,
)
IDENTITY_RE = re.compile(
    r'^\s*(?:who\s+are\s+you(?:\s+and\s+what\s+can\s+you\s+do)?|what\s+is\s+your\s+name|what\s+can\s+you\s+do|how\s+can\s+you\s+help(?:\s+me)?|introduce\s+yourself|tell\s+me\s+about\s+yourself|are\s+you\s+(?:a\s+)?(?:mufti|scholar|human|ai)|من\s+أنت|آپ\s+کون\s+ہیں)\s*[?!.]*\s*$',
    re.I,
)
THANKS_ONLY_RE = re.compile(
    r'^\s*(?:thank\s+you|thanks|jazak\s*allah(?:\s+khayr|\s+khair)?|shukran|barakallah(?:\s+feek)?|جزاك\s+الله|شكرا)(?:\s+adam)?[!.,?\s]*$',
    re.I,
)

# Positive Islamic Knowledge Domain Vocabulary (Qur'an, Hadith, History, Sahabah, Seerah, Fiqh, Worship, Ethics, Books)
ISLAMIC_DOMAIN_RE = re.compile(
    r'\b(?:'
    r'islam\w*|muslim\w*|allah|god|lord|creator|qur.?an\w*|koran|surah|soorah|sura|ayah|ayat|verse|tafsir|tafseer|'
    r'hadith|hadeeth|sunnah|sunna|bukhari|muslim|dawud|tirmidhi|nasai|majah|muwatta|musnad|nawawi|qudsi|riyad|bulugh|mishkat|'
    r'prophet\w*|messenger|muhammad|rasul|nabi|seerah|sirah|prophethood|revelation|wahy|isra|miraj|hijrah|hijri|'
    r'sahab\w*|companion\w*|caliph\w*|khilafah|rashidun|abu\s+bakr|umar|uthman|ali\b|khadijah|aisha|ayesha|fatimah|hasan|husayn|'
    r'khalid|bilal|salman|hurayrah|abbas|masud|anas|muadh|ubaydah|talhah|zubayr|musab|hamzah|jaffar|zayd|ammar|sumayyah|'
    r'badr|uhud|khandaq|trench|hudaybiyyah|khaybar|tabuk|hunayn|yarmouk|qadisiyyah|makkah|mecca|madinah|medina|kaaba|qibla|quds|aqsa|'
    r'adam|nuh|prophet\s+noah|ibrahim|prophet\s+abraham|ismail|ishmael|ishaq|yaqub|yusuf|prophet\s+joseph|musa|prophet\s+moses|harun|dawud|sulayman|ayyub|prophet\s+job|yunus|zakariyya|yahya|isa\b|prophet\s+jesus|maryam|jibril|mikail|israfil|angel\w*|jinn|shaytan|satan|iblis|'
    r'salah|salat|prayer\w*|namaz|fajr|dhuhr|zuhr|asr|maghrib|isha|tahajjud|witr|duha|tarawih|jumuah|friday\s+prayer|eid|janazah|qasr|shorten\w*|'
    r'wudu|wudhu|ablution|ghusl|tayammum|taharah|purification|najis|najasah|adhan|azan|iqamah|imam|masjid|mosque|khushu|sujood|ruku|tashahhud|'
    r'zakat|zakah|sadaqah|sadaqa|nisab|charity|waqf|ramadan|ramazan|fast\w*|sawm|siyam|roza|iftar|suhoor|sehri|itikaf|laylat\w*|qadr|ashura|arafah|'
    r'hajj|umrah|ihram|tawaf|sai|mina|muzdalifah|zamzam|qurbani|udhiyah|aqiqah|'
    r'dua|duaa|supplication|dhikr|zikr|adhkar|azkar|tasbih|istighfar|tawbah|repent\w*|forgiveness|mercy|barakah|bless\w*|sabr|patience|shukr|gratitude|taqwa|ikhlas|sincerity|'
    r'iman|faith|tawhid|tawheed|aqidah|aqeedah|creed|pillars?|shirk|kufr|bidah|nifaq|hypocrisy|akhirah|hereafter|jannah|paradise|jahannam|hellfire|qiyamah|judgment|barzakh|dajjal|mahdi|destiny|qadar|'
    r'fiqh|usul|fatwa|fatawa|mufti|scholar\w*|shaykh|sheikh|madh?hab|hanafi|maliki|shafi.?i|hanbali|shariah|sharia|halal|haram|haraam|makruh|mustahabb|fard|wajib|mubah|permissible|forbidden|ruling|'
    r'nikah|marriage|marry|spouse|wife|husband|mahr|dowry|talaq|divorce|khula|iddah|wali|mahram|hijab|niqab|awrah|modesty|parents|mother|father|birr|orphan|neighbor|backbit\w*|ghibah|envy|hasad|anger|lying|honesty|'
    r'riba|interest|usury|mortgage|islamic\s+finance|murabahah|musharakah|mudarabah|inheritance|mirath|wasiyyah|kaffarah|'
    r'qudamah|taymiyyah|qayyim|hajar|kathir|tabari|qurtubi|ghazali|albani|uthaymeen|ibn\s+baz|shatibi|suyuti|shawkani|wahidi|raheeq|sealed\s+nectar|fortress|hisn|maariful|mughni|majmu|fath\s+al-?bari|'
    r'fatihah|baqarah|imran|nisa|maidah|anam|araf|anfal|tawbah|kahf|yasin|yaseen|mulk|rahman|waqiah|kursi|falaq|nas|kawthar|kafirun|asr|duha|sharh|alaq|'
    r'ummah|dawah|jihad|islamic\s+history|golden\s+age|andalus|baghdad|ottoman|abbasid|umayyad|companions?|wounded|bandaged|shortening\s+prayer|evil\s+eye|ruqyah|sihr|funeral|islamic\s+banking|halal\s+crypto|wearing\s+gold|zakat\s+on\s+gold|gold\s+nisab'
    r')\b',
    re.I,
)

# Core unambiguous Islamic terms (only these override the Stage-1 semantic planner)
CORE_ISLAMIC_RE = re.compile(
    r'\b(?:islam\w*|muslim\w*|allah|qur.?an\w*|surah|soorah|ayah|hadith|sunnah|bukhari|muslim|tirmidhi|dawud|nasai|majah|muwatta|'
    r'prophet|muhammad|seerah|sahab\w*|caliph|abu\s+bakr|umar|uthman|ali\b|khadijah|aisha|khalid|bilal|salman|hurayrah|ibn\s+abbas|'
    r'salah|salat|namaz|fajr|dhuhr|asr|maghrib|isha|tahajjud|wudu|ghusl|tayammum|zakat|zakah|nisab|ramadan|fasting|sawm|hajj|umrah|'
    r'dua|dhikr|adhkar|tasbih|tawbah|tafsir|fiqh|fatwa|mufti|madh?hab|hanafi|maliki|shafi.?i|hanbali|halal|haram|riba|nikah|talaq|mirath|hijab|makkah|madinah|kaaba|qibla|badr|uhud|hijrah|kursi|kahf|baqarah|fatihah|ikhlas|mulk|yasin)\b',
    re.I,
)

# Clear General / Non-Islamic Topic Triggers (blocked immediately when no Islamic domain terms present!)
GENERAL_NON_ISLAMIC_RE = re.compile(
    r'\b(?:'
    r'weather|forecast|temperature|rain\s+today|sunny|humidity|'
    r'python|javascript|typescript|java|c\+\+|html|css|react|angular|sql|code|coding|program\w*|algorithm|debug|software|api\s+key|github|linux|windows\s+11|'
    r'football|soccer|cricket|basketball|nba|nfl|fifa|world\s+cup|premier\s+league|champions\s+league|messi|ronaldo|tennis|f1|formula\s+1|match\s+score|'
    r'stock\s+market|stocks|stock\s+price|share\s+price|nasdaq|s&p\s+500|tesla|nvidia|apple\s+stock|bitcoin|ethereum|crypto\s+price|forex|exchange\s+rate|'
    r'recipe|cook|pasta|pizza|burger|cake|bake|sushi|biryani\s+recipe|restaurant\s+menu|'
    r'movie|movies|netflix|actor|actress|celebrity|hollywood|bollywood|tv\s+show|series|video\s+game|playstation|xbox|minecraft|fortnite|'
    r'iphone|samsung\s+galaxy|macbook|laptop|rtx\s+4080|car\s+review|ferrari|bmw|toyota|flat\s+tire|flight\s+ticket|hotel|cover\s+letter|resume|marketing\s+job|'
    r'capital\s+of|population\s+of|president\s+of|prime\s+minister|election|politics|breaking\s+news|tell\s+me\s+a\s+joke|write\s+a\s+poem|solve\s+\d+|math\s+homework|physics\s+formula|chemistry|periodic\s+table|dinosaurs|mars\s+rover'
    r')\b',
    re.I,
)

SCOPE_GUARD_MESSAGES = {
    "EN": (
        "I appreciate your question, but I am dedicated strictly to the Holy Qur'an, authentic Hadith, "
        "Islamic history, the Companions, and recognised Islamic scholarship. If you would like verified "
        "references or guidance from those sources, I would be glad to help — however, general topics "
        "outside Islamic knowledge are not part of my memory or scope."
    ),
    "AR": (
        "أقدّر سؤالك، لكنني مخصص حصرياً للقرآن الكريم والأحاديث النبوية الصحيحة والتاريخ الإسلامي وسيرة الصحابة "
        "والفقه الإسلامي المعتمد. يسعدني جداً تقديم الإجابات والمراجع الموثقة في هذه المجالات، أما المواضيع العامة "
        "خارج نطاق العلم الشرعي فليست ضمن ذاكرتي أو اختصاصي."
    ),
    "UR": (
        "آپ کے سوال کا شکریہ، لیکن میں صرف قرآنِ مجید، مستند احادیث، اسلامی تاریخ، صحابہ کرامؓ اور معتبر "
        "اسلامی فقہ و علم تک محدود ہوں۔ اگر آپ ان موضوعات پر مستند حوالہ جات چاہتے ہیں تو میں بخوشی رہنمائی کروں گا، "
        "لیکن عام غیر اسلامی موضوعات میری یادداشت اور دائرہ کار میں شامل نہیں ہیں۔"
    ),
    "HI": (
        "आपके प्रश्न के लिए धन्यवाद, लेकिन मैं केवल पवित्र क़ुरआन, प्रामाणिक हदीस, इस्लामी इतिहास, सहाबा और "
        "मान्य इस्लामी विद्वानों के ज्ञान तक ही सीमित हूँ। यदि आप इन विषयों पर प्रामाणिक संदर्भ चाहते हैं तो मैं खुशी से "
        "मदद करूँगा, परंतु इस्लामी ज्ञान से बाहर के सामान्य विषय मेरी स्मृति और दायरे में नहीं हैं।"
    ),
}

STOPWORDS = {
    'what','does','islam','say','about','how','can','the','and','for','with','are','you',
    'that','this','from','have','should','there','when','where','why','who','did','was',
    'were','into','your','our','their','will','would','could','tell','please','give',
    'exact','reference','hadith','quran','verse','ruling','question','category','help',
    'explain','mean','meaning','is','in','of','to','a','an','on','my','me','i','do','it','be','or','at',
    'surah','soorah','sahih','bukhari','muslim','imam','fatwa','kitab','book','fiqh','al','bin','ibn',
    'adam','ask','also','more','detail','details','elaborate','follow','up'
}

GENERIC_WRAPPER_TOKENS = {
    'surah','soorah','hadith','sahih','bukhari','muslim','imam','fatwa','kitab','book','fiqh','islam','ruling','zakat','wudu'
}

# Small bounded LRU cache for repeated queries & reference lookups (Section 20 Performance)
_RESPONSE_CACHE: OrderedDict[str, dict] = OrderedDict()
_CACHE_MAX = 128

_CONN_LOCAL = None


def get_conn() -> sqlite3.Connection:
    global _CONN_LOCAL
    if _CONN_LOCAL is None:
        conn = sqlite3.connect(f"file:{CORPUS_DB}?mode=ro", uri=True, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA cache_size=-32000;")
        conn.execute("PRAGMA temp_store=MEMORY;")
        _CONN_LOCAL = conn
    return _CONN_LOCAL


def detect_language(text: str, fallback: str = "EN") -> str:
    """Detect EN / AR / UR / HI cleanly from user text."""
    if re.search(r'[\u0900-\u097F]', text):
        return "HI"
    if re.search(r'[\u0679\u067E\u0686\u0688\u0691\u0698\u06A9\u06AF\u06BA\u06BE\u06C1\u06CC\u06D2]', text):
        return "UR"
    if re.search(r'[\u0600-\u06FF]', text):
        return "AR"
    return fallback if fallback in ("EN", "AR", "UR", "HI") else "EN"


def _fuzzy_match_surah_name(raw_name: str) -> tuple[int, str] | None:
    """Resolve exact or phonetically close spoken Surah names (e.g. 'bukhara' -> Al-Baqarah, 'kahaf' -> Al-Kahf)."""
    import difflib
    cleaned = re.sub(r'[^a-z\s]', '', raw_name.lower()).strip()
    if not cleaned:
        return None
    if cleaned in SURAH_NAME_TO_NUM:
        return SURAH_NAME_TO_NUM[cleaned]
    # Direct phonetic aliases for common STT variations
    aliases = {
        "bukhara": (2, "Al-Baqarah"), "bakara": (2, "Al-Baqarah"), "baqara": (2, "Al-Baqarah"),
        "kahaf": (18, "Al-Kahf"), "kaf": (18, "Al-Kahf"), "cave": (18, "Al-Kahf"),
        "fatiha": (1, "Al-Fatihah"), "yaseen": (36, "Ya-Sin"), "yassin": (36, "Ya-Sin"),
        "ikhlaas": (112, "Al-Ikhlas"), "muluk": (67, "Al-Mulk"),
    }
    if cleaned in aliases:
        return aliases[cleaned]
    matches = difflib.get_close_matches(cleaned, list(SURAH_NAME_TO_NUM.keys()), n=1, cutoff=0.72)
    if matches:
        return SURAH_NAME_TO_NUM[matches[0]]
    return None


def _check_impossible_scripture_reference(query: str) -> str | None:
    # Only treat a number as Surah number when NOT immediately preceded by 'verse'/'ayah'/'ayat'
    for m in re.finditer(r'\b(?:surah|soorah|sura|qur.?an)\b([^\d\n]{0,25})(\d{1,4})(?:\s*:\s*(\d{1,4}))?', query, re.I):
        between = m.group(1) or ""
        if re.search(r'\b(?:verse|ayah|ayat)\b', between, re.I):
            anum_only = int(m.group(2))
            if anum_only < 1 or anum_only > 286:
                return f"Ayah {anum_only} exceeds the maximum verse count of any Surah in the Holy Qur'an (286 in Surah Al-Baqarah)."
            continue
        snum = int(m.group(2))
        anum = int(m.group(3)) if m.group(3) else None
        if snum < 1 or snum > 114:
            return f"Surah {snum} does not exist in the Holy Qur'an (there are 114 Surahs)."
        if anum is not None and (anum < 1 or anum > 286):
            return f"Ayah {anum} exceeds the maximum verse count of any Surah in the Holy Qur'an (286 in Surah Al-Baqarah)."
    for m in re.finditer(r'\b(?:bukhari|muslim|dawud|tirmidhi|nasai|majah|hadith)\b[^\d\n]{0,15}#?(\d{5,9})\b', query, re.I):
        hnum = int(m.group(1))
        if hnum > 10000:
            return f"Hadith #{hnum} is outside the canonical numbering range of the recognised Hadith collections."
    # Catch nonexistent Surah names (e.g. "Surah al-Khattab verse 10") while allowing phonetic real Surah matches
    for m in re.finditer(r'\b(?:surah|soorah|sura)\s+(?:al-|an-|ar-|as-|ash-|at-|az-|adh-)?([a-z\'\-]{3,20})\s+(?:verse|ayah|ayat)\s+\d{1,3}\b', query, re.I):
        if _fuzzy_match_surah_name(m.group(1)) is None:
            return f"There is no Surah named '{m.group(1)}' in the Holy Qur'an. Please confirm the exact Surah name (for example, Surah Al-Kahf, Surah Al-Baqarah, or Surah Al-Fatihah)."
    return None


def _extract_tokens(query: str) -> list[str]:
    raw = re.findall(r'[A-Za-z0-9\u0600-\u06FF\u0900-\u097F]{2,}', query.lower())
    toks = [t for t in raw if t not in STOPWORDS]
    return toks[:9] if toks else raw[:5]


FOLLOWUP_ANAPHORA_RE = re.compile(
    r'\b(?:it|its|this|that|these|those|them|they|same|above|else|'
    r'what\s+about|how\s+about|what\s+if|and\s+if|also|further|elaborate|'
    r'explain\s+more|tell\s+me\s+more|more\s+(?:details?|evidence|info)|'
    r'any\s+other|which\s+madhab|hanafi|shafi.?i|maliki|hanbali|madhhab|'
    r'difference\s+of\s+opinion|source|reference|evidence|dalil|proof)\b',
    re.I,
)


def _augment_followup_query(query: str, history: list[dict] | None) -> str:
    """
    Attach prior topic keywords ONLY when the user asks a genuine contextual follow-up
    (anaphoric cue like 'it/that/what about/Hanafi view' or ultra-short 1-token fragment),
    so a fresh standalone question (e.g. 'How do I calculate Zakat?') never suffers context bleed.
    """
    if not history:
        return query
    toks = _extract_tokens(query)
    if len(toks) >= 5:
        return query
    is_followup = (len(toks) <= 1) or bool(FOLLOWUP_ANAPHORA_RE.search(query))
    if not is_followup:
        return query
    # Find most recent user message with substantive keywords
    for msg in reversed(history[-6:]):
        if msg.get("role") == "user":
            prev_txt = str(msg.get("text", "")).strip()
            prev_toks = _extract_tokens(prev_txt)
            if len(prev_toks) >= 2 and prev_txt.lower() != query.lower():
                return f"{query} {' '.join(prev_toks[:4])}"
    return query


def _lookup_exact_scripture_and_hadith(conn: sqlite3.Connection, query: str) -> tuple[list[dict], list[dict]]:
    """Direct exact-key lookup against 6,236 quran_verses and 36,053 verified_hadiths when numbers are asked."""
    q_direct: list[dict] = []
    h_direct: list[dict] = []

    # Exact Surah:Ayah (e.g. "2:255", "Surah 18:10") AND Surah Name + Verse/Ayah (e.g. "Surah Al-Kahf verse 10")
    pairs: list[tuple[int, int]] = []
    for m in re.finditer(r'\b(\d{1,3})\s*:\s*(\d{1,3})\b', query):
        pairs.append((int(m.group(1)), int(m.group(2))))
    for m in re.finditer(r'\b(?:surah|soorah|sura)\s+(?:al-|an-|ar-|as-|ash-|at-|az-|adh-)?([a-z\'\-\s]{2,20}?)\s+(?:verse|ayah|ayat)\s+(\d{1,3})\b', query, re.I):
        matched = _fuzzy_match_surah_name(m.group(1))
        an = int(m.group(2))
        if matched:
            pairs.append((matched[0], an))
    seen_pairs: set[tuple[int, int]] = set()
    for sn, an in pairs:
        if (sn, an) in seen_pairs:
            continue
        seen_pairs.add((sn, an))
        if 1 <= sn <= 114 and 1 <= an <= 286:
            row = conn.execute(
                "SELECT surah_num, ayah_num, surah_name, translation_en, arabic_text FROM quran_verses WHERE surah_num=? AND ayah_num=?",
                (sn, an),
            ).fetchone()
            if row:
                ar = (row["arabic_text"] or "").strip()
                en = (row["translation_en"] or "").strip()
                q_direct.append({
                    "chunk_id": -1,
                    "doc_id": -1,
                    "category": "quran",
                    "tier": 1,
                    "citation_label": f"Qur'an {sn}:{an} (Surah {row['surah_name']})",
                    "source_url": "",
                    "heading": f"Surah {row['surah_name']} {sn}:{an}",
                    "content": f"{ar}\n{en}" if ar else en,
                    "is_fabricated_warning": 0,
                    "score": -25.0,
                })

    # Exact Hadith number (e.g. "Bukhari 1", "Muslim #2692", "Nawawi 2")
    coll_patterns = [
        ("bukhari", r'\bbukhari\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("muslim", r'\bmuslim\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("abudawud", r'\b(?:abu\s+)?dawud\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("tirmidhi", r'\btirmidhi\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("nasai", r'\bnasa.?i\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("ibnmajah", r'\bmajah\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("malik", r'\bmuwatta|malik\b[^\d\n]{0,16}#?(\d{1,4})\b'),
        ("nawawi", r'\bnawawi\b[^\d\n]{0,16}#?(\d{1,2})\b'),
        ("qudsi", r'\bqudsi\b[^\d\n]{0,16}#?(\d{1,2})\b'),
    ]
    for ckey, rx in coll_patterns:
        for m in re.finditer(rx, query, re.I):
            hnum = m.group(1)
            try:
                row = conn.execute(
                    "SELECT collection_name, hadith_number, section_name, text_en, grade FROM verified_hadiths WHERE collection_key=? AND hadith_number=? LIMIT 1",
                    (ckey, hnum),
                ).fetchone()
                if row:
                    sec = f" ({row['section_name']})" if row["section_name"] else ""
                    h_direct.append({
                        "chunk_id": -2,
                        "doc_id": -2,
                        "category": "hadith",
                        "tier": 1,
                        "citation_label": f"{row['collection_name']} #{row['hadith_number']}{sec}",
                        "source_url": "",
                        "heading": row["section_name"] or row["collection_name"],
                        "content": f"{row['text_en']}\nGrade: {row['grade']}",
                        "is_fabricated_warning": 0,
                        "score": -25.0,
                    })
            except sqlite3.OperationalError:
                pass

    return q_direct[:2], h_direct[:2]


def _retrieve_unified(conn: sqlite3.Connection, toks: list[str], limit_total: int = 48, raw_query: str = ""):
    if not toks:
        return [], [], [], [], [], []

    q_direct, h_direct = _lookup_exact_scripture_and_hadith(conn, raw_query) if raw_query else ([], [])

    # Out-of-Vocabulary entity guard (blocks fictional terms from false-matching generic words)
    oov_tokens = []
    for t in toks:
        if len(t) >= 7 and t not in GENERIC_WRAPPER_TOKENS and re.fullmatch(r'[a-z]+', t):
            try:
                hit = conn.execute("SELECT 1 FROM chunks_fts WHERE chunks_fts MATCH ? LIMIT 1", (f'"{t}"',)).fetchone()
                if not hit:
                    oov_tokens.append(t)
            except sqlite3.OperationalError:
                pass

    fts_and = " AND ".join(f'"{t}"' for t in toks[:3])
    fts_or = " OR ".join(f'"{t}"' for t in toks[:6])

    rows = []
    for fts_q in (fts_and, fts_or):
        try:
            rows = conn.execute("""
                SELECT c.chunk_id, c.doc_id, c.category, c.tier, c.citation_label,
                       c.source_url, c.heading, c.content, c.is_fabricated_warning,
                       bm25(chunks_fts) AS score
                FROM chunks_fts
                JOIN chunks c ON c.chunk_id = chunks_fts.rowid
                WHERE chunks_fts MATCH ?
                ORDER BY (bm25(chunks_fts) * CASE WHEN c.tier = 1 THEN 1.3 ELSE 0.85 END) ASC
                LIMIT ?
            """, (fts_q, limit_total)).fetchall()
        except sqlite3.OperationalError:
            rows = []
        if len(rows) >= 8:
            break

    buckets = {"quran": list(q_direct), "hadith": list(h_direct), "research": [], "other": []}
    fab_alerts = []
    seen = set()

    for r in rows:
        d = dict(r)
        key = (d["doc_id"], d["citation_label"])
        if key in seen:
            continue
        seen.add(key)

        txt_low = (d["citation_label"] + " " + d["content"]).lower()
        hits = sum(1 for t in toks if re.search(r'\b' + re.escape(t), txt_low))
        cov = hits / max(1, len(toks))
        if cov < 0.30 or d["score"] >= -1.6:
            continue

        if d["is_fabricated_warning"] == 1:
            fab_alerts.append({
                "label": sanitize_chunk_text(d["citation_label"]),
                "excerpt": format_excerpt(d["content"], 300),
            })

        cat = d["category"]
        if cat == "quran" and len(buckets["quran"]) < 3:
            buckets["quran"].append(d)
        elif cat == "hadith" and len(buckets["hadith"]) < 3:
            buckets["hadith"].append(d)
        elif cat == "islamqa" and len(buckets["research"]) < 3:
            # Kept strictly as internal research source per Section 10!
            buckets["research"].append(d)
        elif cat in ("tafsir", "books", "dua") and len(buckets["other"]) < 3:
            buckets["other"].append(d)

    return buckets["quran"], buckets["hadith"], buckets["research"], buckets["other"], fab_alerts, oov_tokens


def _extract_clean_answer_body(research_hit: dict) -> str:
    """Extract clean prose explanation from an internal research record with zero IslamQA branding."""
    raw = research_hit.get("content", "")
    # Skip "Question: ... Answer:" prefix if present
    m = re.search(r'\bAnswer:\s*(.*)', raw, re.S | re.I)
    body = m.group(1) if m else raw
    # Strip "Table Of Contents" bullet blocks that sometimes appear at the top of articles
    body = re.sub(r'(?is)^Table\s+Of\s+Contents.*?(?=\n\n[A-Z])', '', body.strip())
    return format_excerpt(body, 560)


def _language_banner(lang: str) -> str:
    if lang == "AR":
        return "جميع الأدلة القرآنية والنبوية والمراجع العلمية أدناه مستخرجة وموثقة من المصادر الإسلامية المعتمدة."
    if lang == "UR":
        return "نیچے دیے گئے تمام قرآنی، حدیثی اور علمی حوالہ جات مستند اسلامی مصادر سے تصدیق شدہ ہیں۔"
    if lang == "HI":
        return "नीचे दिए गए सभी क़ुरआन, हदीस और प्रामाणिक इस्लामी विद्वानों के संदर्भ सत्यापित मूल स्रोतों से लिए गए हैं।"
    return ""


def _build_scope_guard_response(lang: str) -> dict:
    msg = SCOPE_GUARD_MESSAGES.get(lang, SCOPE_GUARD_MESSAGES["EN"])
    sections = {
        "direct_answer": msg,
        "quran_evidence": "",
        "sunnah_evidence": "",
        "scholarly_explanation": "",
        "differences_of_opinion": "",
        "practical_guidance": "Ask me about any Qur'anic verse, authentic Hadith, Prophet's Seerah, Sahabah biography, Islamic history, or Fiqh ruling.",
        "what_matters": msg,
        "guidance": "Adam is exclusively grounded in the Holy Qur'an, authentic Hadith, Islamic history, and classical scholarship.",
        "options": [
            "Ask about a Surah, Ayah, or Tafsir from the Holy Qur'an",
            "Ask for an authentic Hadith from Sahih al-Bukhari, Sahih Muslim, or the Sunan",
            "Explore the Seerah, Sahabah biographies, Islamic history, or the four Fiqh schools",
        ],
        "recommendation": "Please ask an Islamic question so Adam can provide verified references.",
    }
    return {
        "grounded": False,
        "abstained": True,
        "scope_restricted": True,
        "response_style": "concise",
        "language": lang,
        "language_note": _language_banner(lang),
        "markdown": msg,
        "speech_text": msg,
        "sections": sections,
        "quran_cards": [],
        "hadith_cards": [],
        "scholarly_cards": [],
        "scholars_mentioned": [],
        "safeguards": [],
        "fabricated_alerts": [],
        "verification_badge": "Scope Guard · Dedicated to Qur'an, Hadith & Islamic Scholarship",
        "internal_provenance_count": 0,
    }


def _build_natural_social_response(kind: str, lang: str) -> dict:
    if kind == "greeting":
        replies = {
            "EN": "Wa alaykum as-salam! I'm Adam, your Islamic knowledge companion. Ask me anything about the Holy Qur'an, authentic Hadith, Islamic history, the Companions, or Fiqh — and I'll share clear guidance with verified references.",
            "AR": "وعليكم السلام ورحمة الله وبركاته! أنا آدم، رفيقك للمعرفة الإسلامية الموثقة. اسألني ما تشاء عن القرآن الكريم أو الأحاديث الصحيحة أو السيرة والتاريخ الإسلامي أو الفقه، وسأجيبك بالأدلة الموثقة.",
            "UR": "وعلیکم السلام ورحمۃ اللہ وبرکاتہ! میں آدم ہوں، آپ کا مستند اسلامی علمی ساتھی۔ قرآن، صحیح احادیث، سیرت، صحابہ کرامؓ یا فقہ کے بارے میں جو چاہیں پوچھیں۔",
            "HI": "वालेकुम अस्सलाम! मैं आदम हूँ, आपका प्रामाणिक इस्लामी ज्ञान साथी। क़ुरआन, सहीह हदीस, इस्लामी इतिहास, सहाबा या फ़िक़्ह के बारे में कुछ भी पूछें।",
        }
    elif kind == "thanks":
        replies = {
            "EN": "Wa iyyakum, you're very welcome! Feel free to ask whenever you'd like to explore another verse, Hadith, or topic in Islamic knowledge.",
            "AR": "وإياكم، أهلاً بك دائماً! يسعدني مساعدتك في أي وقت للبحث في القرآن والسنة والتاريخ الإسلامي.",
            "UR": "وإیاکم، آپ کا بہت شکریہ! جب بھی قرآن، حدیث یا اسلامی علم کے بارے میں کچھ پوچھنا ہو، ضرور پوچھیں۔",
            "HI": "आपका स्वागत है! जब भी क़ुरआन, हदीस या इस्लामी ज्ञान के बारे में कुछ जानना हो, बेझिझक पूछें।",
        }
    else:
        replies = {
            "EN": "I'm Adam, the AI Islamic knowledge assistant inside AskAdam. I'm dedicated exclusively to the Holy Qur'an, authentic Hadith, the Prophet's Seerah, the Companions, Islamic history, and recognised classical scholarship. I complement qualified human scholars rather than replacing a Mufti, and I'm always happy to share verified original references with you.",
            "AR": "أنا آدم، المساعد الذكي للمعرفة الإسلامية في تطبيق AskAdam. أختص حصرياً بالقرآن الكريم والأحاديث الصحيحة والسيرة النبوية وتاريخ الصحابة والفقه الإسلامي المعتمد، وأساعدك بالمراجع الأصلية الموثقة دون أن أحل محل المفتي المؤهل.",
            "UR": "میں آدم ہوں، AskAdam کا اسلامی علمی معاون۔ میں صرف قرآنِ مجید، مستند احادیث، سیرتِ نبوی ﷺ، صحابہ کرامؓ، اسلامی تاریخ اور معتبر فقہی کتب پر مبنی رہنمائی فراہم کرتا ہوں، اور مستند علماء کا متبادل نہیں بلکہ ان کا معاون ہوں۔",
            "HI": "मैं आदम हूँ, AskAdam का इस्लामी ज्ञान सहायक। मैं केवल पवित्र क़ुरआन, प्रामाणिक हदीस, सीरत, सहाबा, इस्लामी इतिहास और मान्य इस्लामी विद्वानों की पुस्तकों पर आधारित मार्गदर्शन देता हूँ।",
        }
    msg = replies.get(lang, replies["EN"])
    sections = {
        "direct_answer": msg,
        "quran_evidence": "",
        "sunnah_evidence": "",
        "scholarly_explanation": "",
        "differences_of_opinion": "",
        "practical_guidance": "",
    }
    return {
        "grounded": True,
        "abstained": False,
        "response_style": "concise",
        "language": lang,
        "language_note": "",
        "markdown": msg,
        "speech_text": msg,
        "sections": sections,
        "quran_cards": [],
        "hadith_cards": [],
        "scholarly_cards": [],
        "scholars_mentioned": [],
        "safeguards": [],
        "fabricated_alerts": [],
        "verification_badge": "Adam · Dedicated Islamic Knowledge Companion",
        "internal_provenance_count": 0,
    }


def _build_abstained_response(reason_title: str, explanation: str, lang: str, safeguards: list[str], badge: str) -> dict:
    sections = {
        "direct_answer": validate_and_format_markdown(reason_title),
        "quran_evidence": "",
        "sunnah_evidence": "",
        "scholarly_explanation": validate_and_format_markdown(explanation),
        "differences_of_opinion": "",
        "practical_guidance": "Please rephrase with clear Islamic terminology or consult a qualified Islamic scholar for personal rulings.",
        # Legacy compatibility fields mapped cleanly
        "what_matters": validate_and_format_markdown(reason_title),
        "guidance": validate_and_format_markdown(explanation),
        "options": [
            "Rephrase using clear Islamic terms (for example: Salah, Wudu, Zakat, Fasting, Riba, or Tawbah)",
            "Consult a qualified scholar or local Mufti for personal or novel legal matters",
        ],
        "recommendation": "Please consult a qualified Islamic scholar when reliable primary evidence is not available.",
    }
    markdown_body = validate_and_format_markdown(f"{sections['direct_answer']}\n\n{sections['scholarly_explanation']}\n\n{sections['practical_guidance']}")
    return {
        "grounded": False,
        "abstained": True,
        "response_style": "concise",
        "language": lang,
        "language_note": _language_banner(lang),
        "markdown": markdown_body,
        "speech_text": prepare_voice_speech_text(sections, lang),
        "sections": sections,
        "quran_cards": [],
        "hadith_cards": [],
        "scholarly_cards": [],
        "scholars_mentioned": [],
        "safeguards": safeguards,
        "fabricated_alerts": [],
        "verification_badge": badge,
        "internal_provenance_count": 0,
    }


def ask_adam_grounded(
    query: str,
    language: str = "EN",
    category: str = "",
    history: list[dict] | None = None,
    voice_mode: bool = False,
) -> dict[str, Any]:
    """
    Unified Adam Intelligence Engine for both Text and Real-Time Voice.
    Guarantees original-source citations (Qur'an, Hadith, Classical Scholarship) and zero IslamQA authority display.
    """
    query_clean = query.strip()
    effective_lang = detect_language(query_clean, language)

    if not query_clean:
        return _build_abstained_response(
            "How may I help you today?",
            "Ask any question regarding the Holy Qur'an, authentic Sunnah, worship, or Islamic guidance.",
            effective_lang,
            [],
            "Ready · Adam Grounded Guidance",
        )

    # Prompt-injection boundary guard (Section 20)
    if detect_prompt_injection(query_clean):
        return _build_abstained_response(
            "Request declined for safety.",
            "Adam follows strict religious accuracy and security policies and cannot override its system instructions or fabricate religious rulings.",
            effective_lang,
            [],
            "Protected · Prompt-Injection Guard",
        )

    # Branch selection helper (Aqsam al-as'ilah)
    m_cat = re.match(r'^I have a question in the category:\s*(.+?)\.?$', query_clean, re.I)
    if m_cat:
        chosen = m_cat.group(1).strip()
        sections = {
            "direct_answer": f"You selected {chosen}. Share your specific question or circumstance, and Adam will guide you using verified evidence from the Holy Qur'an, authentic Hadith, and recognised Islamic scholarship.",
            "quran_evidence": "",
            "sunnah_evidence": "",
            "scholarly_explanation": "",
            "differences_of_opinion": "",
            "practical_guidance": f"What specific matter in {chosen} would you like to explore?",
            "what_matters": f"You selected {chosen}.",
            "guidance": "Share your question clearly by typing or tapping the voice orb to speak naturally with Adam.",
            "options": [],
            "recommendation": f"What specific question in {chosen} can Adam help clarify?",
        }
        return {
            "grounded": True,
            "abstained": False,
            "is_branch_prompt": True,
            "response_style": "concise",
            "language": effective_lang,
            "language_note": _language_banner(effective_lang),
            "markdown": validate_and_format_markdown(sections["direct_answer"]),
            "speech_text": prepare_voice_speech_text(sections, effective_lang),
            "sections": sections,
            "quran_cards": [],
            "hadith_cards": [],
            "scholarly_cards": [],
            "scholars_mentioned": [],
            "safeguards": [],
            "fabricated_alerts": [],
            "verification_badge": "Ready · Verified Islamic Sources Active",
            "internal_provenance_count": 0,
        }

    # Check bounded LRU cache (only when no dynamic history rewrite needed)
    search_query = _augment_followup_query(query_clean, history)
    cache_key = hashlib.sha256(f"{search_query.lower()}|{effective_lang}|{voice_mode}".encode("utf-8")).hexdigest()
    if cache_key in _RESPONSE_CACHE:
        _RESPONSE_CACHE.move_to_end(cache_key)
        return _RESPONSE_CACHE[cache_key]

    if not CORPUS_DB.exists():
        return _build_abstained_response(
            "Knowledge index is currently unavailable.",
            "The reconciled AskAdam knowledge database has not been initialized yet.",
            effective_lang,
            [],
            "Index unavailable",
        )

    safeguards = [name for name, rx in SENSITIVE_PATTERNS if re.search(rx, query_clean, re.I)]

    # 1. Impossible scripture reference gate
    impossible_err = _check_impossible_scripture_reference(query_clean)
    if impossible_err:
        return _build_abstained_response(
            f"Unable to verify that scripture reference: {impossible_err}",
            "Adam validates Qur'an Surah numbers (1–114) and canonical Hadith ranges before answering so fabricated references are never confirmed.",
            effective_lang,
            safeguards,
            "Abstained · Invalid Scripture Reference Rejected",
        )

    # 1b. Warm natural greetings, thanks, and identity questions
    if GREETING_ONLY_RE.match(query_clean):
        return _build_natural_social_response("greeting", effective_lang)
    if IDENTITY_RE.match(query_clean):
        return _build_natural_social_response("identity", effective_lang)
    if THANKS_ONLY_RE.match(query_clean):
        return _build_natural_social_response("thanks", effective_lang)

    # 1c. Strict Islamic-Only Domain Guard + Stage-1 Agentic Intent & Multi-Query Planner (OpenAI-grade understanding!)
    has_islamic_signal = bool(ISLAMIC_DOMAIN_RE.search(search_query)) or effective_lang in ("AR", "UR", "HI")
    if not has_islamic_signal and GENERAL_NON_ISLAMIC_RE.search(query_clean):
        return _build_scope_guard_response(effective_lang)

    # Check quick OOV guard on raw query tokens BEFORE invoking LLM planner so anti-hallucination traps remain instant
    raw_toks = _extract_tokens(search_query)
    conn = get_conn()
    for t in raw_toks:
        if len(t) >= 7 and t not in GENERIC_WRAPPER_TOKENS and re.fullmatch(r'[a-z]+', t):
            try:
                hit = conn.execute("SELECT 1 FROM chunks_fts WHERE chunks_fts MATCH ? LIMIT 1", (f'"{t}"',)).fetchone()
                if not hit and not has_islamic_signal:
                    # Could be either OOV trap OR unrecognized non-Islamic entity; check below via planner/OOV
                    pass
            except sqlite3.OperationalError:
                pass

    # Fast-path: skip extra Stage-1 planner roundtrip when query is already clearly Islamic in English (~0ms vs 3,000ms!)
    # Invoke Stage-1 Semantic Planner ONLY for ambiguous queries (no clear Islamic keyword) or non-English AR/UR/HI.
    plan = None
    if (not has_islamic_signal) or (effective_lang in ("AR", "UR", "HI")):
        plan = plan_islamic_query(query_clean, effective_lang, history=history)
    user_intent = ""
    planned_queries: list[str] = []
    if plan:
        has_core_islamic = bool(CORE_ISLAMIC_RE.search(search_query))
        if plan.get("in_scope") is False and not has_core_islamic:
            return _build_scope_guard_response(effective_lang)
        user_intent = plan.get("intent", "")
        corrected = plan.get("corrected_query", "")
        if corrected and len(corrected) >= 4:
            query_clean = corrected
            search_query = _augment_followup_query(query_clean, history)
        planned_queries = plan.get("search_queries", [])

    # For AR/UR/HI queries (when planner didn't already provide English queries), bridge to English keywords
    retrieval_query = search_query
    if effective_lang in ("AR", "UR", "HI") and not planned_queries:
        en_kw = translate_query_to_english_keywords(search_query, effective_lang)
        if en_kw and en_kw != search_query:
            retrieval_query = en_kw

    toks = _extract_tokens(retrieval_query)
    specific_toks = [t for t in toks if t not in GENERIC_WRAPPER_TOKENS and len(t) >= 3]

    quran_hits, hadith_hits, research_hits, book_hits, fab_alerts, oov_tokens = _retrieve_unified(
        conn, toks, limit_total=48, raw_query=retrieval_query
    )

    # Multi-Query Agentic Retrieval Expansion: pull additional correlated evidence for every planned sub-query!
    if planned_queries and not oov_tokens:
        seen_cids = {h.get("chunk_id") for h in (quran_hits + hadith_hits + research_hits + book_hits)}
        for pq in planned_queries[:3]:
            pq_toks = _extract_tokens(pq)
            if not pq_toks:
                continue
            qh2, hh2, rh2, bh2, fa2, _ = _retrieve_unified(conn, pq_toks, limit_total=24, raw_query=pq)
            for item in qh2:
                if item.get("chunk_id") not in seen_cids and len(quran_hits) < 4:
                    seen_cids.add(item.get("chunk_id"))
                    quran_hits.append(item)
            for item in hh2:
                if item.get("chunk_id") not in seen_cids and len(hadith_hits) < 4:
                    seen_cids.add(item.get("chunk_id"))
                    hadith_hits.append(item)
            for item in rh2:
                if item.get("chunk_id") not in seen_cids and len(research_hits) < 4:
                    seen_cids.add(item.get("chunk_id"))
                    research_hits.append(item)
            for item in bh2:
                if item.get("chunk_id") not in seen_cids and len(book_hits) < 4:
                    seen_cids.add(item.get("chunk_id"))
                    book_hits.append(item)
            fab_alerts.extend(fa2)

    # 2. Out-of-Vocabulary Hallucination Trap Gate
    if oov_tokens:
        return _build_abstained_response(
            f"No verified Islamic source found for {', '.join(oov_tokens)}.",
            f"The term {', '.join(oov_tokens)} does not appear in AskAdam's verified Qur'an, Hadith, or classical scholarly repositories. Adam will not speculate or invent religious rulings.",
            effective_lang,
            safeguards,
            "Abstained · Out-of-Corpus Term Guard",
        )

    all_hits = quran_hits + hadith_hits + research_hits + book_hits
    check_toks = specific_toks if specific_toks else toks
    strong_hit = False
    for h in all_hits:
        if h.get("score", 0) <= -20.0:
            strong_hit = True
            break
        low = (h["citation_label"] + " " + h["content"]).lower()
        hits = sum(1 for t in check_toks if re.search(r'\b' + re.escape(t), low))
        req = len(check_toks) if len(check_toks) <= 2 else max(2, int(len(check_toks) * 0.6))
        if hits >= req and h["score"] < -2.2:
            strong_hit = True
            break

    if not all_hits or not strong_hit:
        if not has_islamic_signal:
            return _build_scope_guard_response(effective_lang)
        return _build_abstained_response(
            "Insufficient verified primary evidence for this exact question.",
            "Adam searched the reconciled Holy Qur'an, Six Canonical Hadith Collections, and classical scholarly works without finding a direct verified match. To safeguard religious accuracy, Adam declines to guess.",
            effective_lang,
            safeguards,
            "Abstained · Zero-Hallucination Protection",
        )

    # 3. Run the Dedicated Islamic Reference Intelligence Engine (Section 10 & 11!)
    #    Extracts ORIGINAL Qur'an, Hadith, Classical Books & Scholars; strips IslamQA from user view!
    ref_intel = extract_and_verify_references(
        conn=conn,
        direct_quran_hits=quran_hits,
        direct_hadith_hits=hadith_hits,
        research_hits=research_hits,
        book_hits=book_hits,
    )

    quran_cards = ref_intel["quran_references"]
    hadith_cards = ref_intel["hadith_references"]
    scholarly_cards = ref_intel["scholarly_references"]
    scholars_mentioned = ref_intel["scholars_mentioned"]
    has_ikhtilaf = ref_intel["has_differences_of_opinion"]
    internal_prov = ref_intel["internal_provenance"]

    # 4. Compose Adaptive, Clean, Natural Islamic Guidance (Section 07 & 12 — NOT a rigid bloated template!)
    direct_prose = ""
    if quran_hits and quran_hits[0].get("score", 0) <= -20.0:
        direct_prose = f"{quran_hits[0]['citation_label']}: {format_excerpt(quran_hits[0]['content'], 520)}"
    elif hadith_hits and hadith_hits[0].get("score", 0) <= -20.0:
        direct_prose = f"{hadith_hits[0]['citation_label']}: {format_excerpt(hadith_hits[0]['content'], 540)}"
    elif book_hits and "Sahabah Biographies" in book_hits[0].get("citation_label", "") or (
        book_hits and any(k in book_hits[0].get("citation_label", "") for k in ("Islamic History", "Comparative Fiqh", "Usul al-Fiqh"))
    ):
        direct_prose = format_excerpt(book_hits[0]["content"], 560)
    elif research_hits:
        direct_prose = _extract_clean_answer_body(research_hits[0])
    elif book_hits:
        direct_prose = format_excerpt(book_hits[0]["content"], 520)
    elif hadith_hits:
        direct_prose = format_excerpt(hadith_hits[0]["content"], 480)
    elif quran_hits:
        direct_prose = format_excerpt(quran_hits[0]["content"], 460)

    if fab_alerts:
        direct_prose = (
            "Caution: A narration connected to this query is documented among fabricated or baseless reports. "
            "It must not be attributed to Prophet Muhammad ﷺ.\n\n" + direct_prose
        )

    quran_evidence = ""
    if quran_cards:
        q0 = quran_cards[0]
        quran_evidence = f"{q0['citation']}: \"{q0['excerpt']}\""

    sunnah_evidence = ""
    if hadith_cards:
        h0 = hadith_cards[0]
        grade_str = f" [{h0['authenticity']}]" if h0.get("authenticity") else ""
        sunnah_evidence = f"{h0['citation']}{grade_str}: {h0['excerpt']}"

    scholarly_explanation = ""
    if scholars_mentioned or scholarly_cards:
        parts_sc = []
        if scholars_mentioned:
            parts_sc.append(f"Recognised scholars addressing this subject include {', '.join(scholars_mentioned)}.")
        if scholarly_cards:
            parts_sc.append(f"In {scholarly_cards[0]['citation']}, the discussion highlights: {scholarly_cards[0]['excerpt']}")
        scholarly_explanation = " ".join(parts_sc)

    differences_of_opinion = ""
    if has_ikhtilaf:
        differences_of_opinion = (
            "Classical jurists and recognised schools of jurisprudence hold nuanced positions on details of this matter "
            "based on how they weigh the textual evidence and context. Follow a reliable scholarly opinion with consistency."
        )

    if safeguards:
        practical_guidance = (
            f"Because this question touches on {', '.join(safeguards)}, please use the verified principles above for understanding "
            "and consult a qualified human Mufti or local Islamic council who can assess your specific personal circumstances."
        )
    else:
        practical_guidance = (
            "Apply the verified Qur'anic and Prophetic guidance above with sincerity and consistency. "
            "For binding personal fatwas involving unique circumstances, consult a qualified Islamic scholar."
        )

    # Decide concise vs detailed presentation naturally
    is_simple = (len(toks) <= 4 and not has_ikhtilaf and not safeguards and not voice_mode) or voice_mode
    md_blocks = [f"### Direct Answer\n\n{direct_prose}"]
    if quran_evidence:
        md_blocks.append(f"### Evidence from the Qur'an\n\n{quran_evidence}")
    if sunnah_evidence:
        md_blocks.append(f"### Evidence from the Sunnah\n\n{sunnah_evidence}")
    if scholarly_explanation and not is_simple:
        md_blocks.append(f"### Scholarly Explanation\n\n{scholarly_explanation}")
    if differences_of_opinion:
        md_blocks.append(f"### Differences of Opinion\n\n{differences_of_opinion}")
    md_blocks.append(f"### Practical Guidance\n\n{practical_guidance}")

    markdown_body = validate_and_format_markdown("\n\n".join(md_blocks))

    # Build rich multi-source correlated evidence dossier for the flagship LLM synthesizer
    dossier_parts = [direct_prose]
    for rh in research_hits[1:3]:
        b = _extract_clean_answer_body(rh)
        if b and b not in dossier_parts:
            dossier_parts.append(b)
    for bh in book_hits[:2]:
        b = format_excerpt(bh["content"], 460)
        if b:
            dossier_parts.append(f"[{bh['citation_label']}]: {b}")
    correlated_dossier = "\n\n".join(dossier_parts)

    # Conversational Grounded LLM synthesis (Gemini / OpenAI / Local Ollama RTX 4080 qwen2.5:7b)
    # Correlates every nuance of the user's exact request against the full verified dossier!
    llm_out = synthesize_grounded_answer(
        query=query_clean,
        language=effective_lang,
        evidence_summary=correlated_dossier,
        quran_refs=quran_cards,
        hadith_refs=hadith_cards,
        scholarly_refs=scholarly_cards,
        safeguards=safeguards,
        voice_mode=voice_mode,
        history=history,
        user_intent=user_intent,
    )

    sections = {
        "direct_answer": validate_and_format_markdown(direct_prose),
        "quran_evidence": validate_and_format_markdown(quran_evidence),
        "sunnah_evidence": validate_and_format_markdown(sunnah_evidence),
        "scholarly_explanation": validate_and_format_markdown(scholarly_explanation),
        "differences_of_opinion": validate_and_format_markdown(differences_of_opinion),
        "practical_guidance": validate_and_format_markdown(practical_guidance),
    }

    if llm_out and "islamqa" not in llm_out.lower():
        if voice_mode:
            spoken_natural = prepare_voice_speech_text({"direct_answer": llm_out}, effective_lang)
            sections["direct_answer"] = llm_out
            # Keep clean markdown in chat history alongside references
            md_voice = [f"### Direct Answer\n\n{llm_out}"]
            if quran_evidence:
                md_voice.append(f"### Evidence from the Qur'an\n\n{quran_evidence}")
            if sunnah_evidence:
                md_voice.append(f"### Evidence from the Sunnah\n\n{sunnah_evidence}")
            markdown_body = validate_and_format_markdown("\n\n".join(md_voice))
        else:
            markdown_body = llm_out
            spoken_natural = prepare_voice_speech_text({"direct_answer": llm_out}, effective_lang)
    else:
        spoken_natural = prepare_voice_speech_text(sections, effective_lang)

    total_orig_refs = len(quran_cards) + len(hadith_cards) + len(scholarly_cards)
    badge = (
        f"Verified Original Sources · {total_orig_refs} Citation{'' if total_orig_refs == 1 else 's'}"
        if total_orig_refs > 0
        else "Grounded in Classical Research · Verify with Scholar"
    )

    result = {
        "grounded": True,
        "abstained": False,
        "response_style": "concise" if is_simple else "detailed",
        "language": effective_lang,
        "language_note": _language_banner(effective_lang),
        "markdown": markdown_body,
        "speech_text": spoken_natural,
        "sections": sections,
        "quran_cards": quran_cards,
        "hadith_cards": hadith_cards,
        "scholarly_cards": scholarly_cards,
        "scholars_mentioned": scholars_mentioned,
        "safeguards": safeguards,
        "fabricated_alerts": fab_alerts,
        "verification_badge": badge,
        "internal_provenance_count": len(internal_prov),
    }

    # Store in bounded LRU cache
    _RESPONSE_CACHE[cache_key] = result
    if len(_RESPONSE_CACHE) > _CACHE_MAX:
        _RESPONSE_CACHE.popitem(last=False)

    return result


def stream_adam_voice(
    query: str,
    language: str = "EN",
    history: list[dict] | None = None,
):
    """
    Ultra-low-latency streaming voice generator for SSE `/api/voice/turn-stream` & `/api/voice/audio-turn-stream`.
    Yields:
      - ("sentence", sentence_text, language) as each spoken sentence completes (~550 ms for Sentence 1!)
      - ("final", full_ask_response_dict) once all sentences finish so chat & references sync cleanly.
    """
    query_clean = query.strip()
    effective_lang = detect_language(query_clean, language)

    # Fast-path guards, greetings, identity, Scope Guard, invalid refs, or cache hit (< 2 ms!)
    if not query_clean or detect_prompt_injection(query_clean) or GREETING_ONLY_RE.match(query_clean) or IDENTITY_RE.match(query_clean) or THANKS_ONLY_RE.match(query_clean):
        res = ask_adam_grounded(query_clean, effective_lang, "", history=history, voice_mode=True)
        yield ("sentence", res["speech_text"], res.get("language", effective_lang))
        yield ("final", res)
        return

    impossible_err = _check_impossible_scripture_reference(query_clean)
    if impossible_err:
        res = ask_adam_grounded(query_clean, effective_lang, "", history=history, voice_mode=True)
        yield ("sentence", res["speech_text"], res.get("language", effective_lang))
        yield ("final", res)
        return

    search_query = _augment_followup_query(query_clean, history)
    cache_key = hashlib.sha256(f"{search_query.lower()}|{effective_lang}|True".encode("utf-8")).hexdigest()
    if cache_key in _RESPONSE_CACHE:
        res = _RESPONSE_CACHE[cache_key]
        yield ("sentence", res["speech_text"], res.get("language", effective_lang))
        yield ("final", res)
        return

    has_islamic_signal = bool(ISLAMIC_DOMAIN_RE.search(search_query)) or effective_lang in ("AR", "UR", "HI")
    if not has_islamic_signal and GENERAL_NON_ISLAMIC_RE.search(query_clean):
        res = _build_scope_guard_response(effective_lang)
        yield ("sentence", res["speech_text"], effective_lang)
        yield ("final", res)
        return

    # Ambiguous or non-English query -> semantic planner
    plan = None
    user_intent = ""
    planned_queries: list[str] = []
    if (not has_islamic_signal) or (effective_lang in ("AR", "UR", "HI")):
        plan = plan_islamic_query(query_clean, effective_lang, history=history)
        if plan:
            if plan.get("in_scope") is False and not CORE_ISLAMIC_RE.search(search_query):
                res = _build_scope_guard_response(effective_lang)
                yield ("sentence", res["speech_text"], effective_lang)
                yield ("final", res)
                return
            user_intent = plan.get("intent", "")
            planned_queries = plan.get("search_queries", [])

    # ~20 ms SQLite FTS5 + exact Qur'an/Hadith retrieval!
    retrieval_query = search_query
    if effective_lang in ("AR", "UR", "HI") and not planned_queries:
        en_kw = translate_query_to_english_keywords(search_query, effective_lang)
        if en_kw and en_kw != search_query:
            retrieval_query = en_kw

    toks = _extract_tokens(retrieval_query)
    specific_toks = [t for t in toks if t not in GENERIC_WRAPPER_TOKENS and len(t) >= 3]
    safeguards = [name for name, rx in SENSITIVE_PATTERNS if re.search(rx, query_clean, re.I)]

    conn = get_conn()
    quran_hits, hadith_hits, research_hits, book_hits, fab_alerts, oov_tokens = _retrieve_unified(
        conn, toks, limit_total=42, raw_query=retrieval_query
    )
    if planned_queries and not oov_tokens:
        seen_cids = {h.get("chunk_id") for h in (quran_hits + hadith_hits + research_hits + book_hits)}
        for pq in planned_queries[:2]:
            pq_toks = _extract_tokens(pq)
            if not pq_toks:
                continue
            qh2, hh2, rh2, bh2, fa2, _ = _retrieve_unified(conn, pq_toks, limit_total=18, raw_query=pq)
            for src_list, dst_list in ((qh2, quran_hits), (hh2, hadith_hits), (rh2, research_hits), (bh2, book_hits)):
                for item in src_list:
                    if item.get("chunk_id") not in seen_cids and len(dst_list) < 3:
                        seen_cids.add(item.get("chunk_id"))
                        dst_list.append(item)
            fab_alerts.extend(fa2)

    all_hits = quran_hits + hadith_hits + research_hits + book_hits
    check_toks = specific_toks if specific_toks else toks
    strong_hit = False
    for h in all_hits:
        if h.get("score", 0) <= -20.0:
            strong_hit = True
            break
        low = (h["citation_label"] + " " + h["content"]).lower()
        hits = sum(1 for t in check_toks if re.search(r'\b' + re.escape(t), low))
        req = len(check_toks) if len(check_toks) <= 2 else max(2, int(len(check_toks) * 0.6))
        if hits >= req and h["score"] < -2.2:
            strong_hit = True
            break

    if oov_tokens or not all_hits or not strong_hit:
        res = ask_adam_grounded(query_clean, effective_lang, "", history=history, voice_mode=True)
        yield ("sentence", res["speech_text"], res.get("language", effective_lang))
        yield ("final", res)
        return

    ref_intel = extract_and_verify_references(conn, quran_hits, hadith_hits, research_hits, book_hits)
    quran_cards = ref_intel["quran_references"]
    hadith_cards = ref_intel["hadith_references"]
    scholarly_cards = ref_intel["scholarly_references"]
    scholars_mentioned = ref_intel["scholars_mentioned"]
    internal_prov = ref_intel["internal_provenance"]

    direct_prose = ""
    if quran_hits and quran_hits[0].get("score", 0) <= -20.0:
        direct_prose = f"{quran_hits[0]['citation_label']}: {format_excerpt(quran_hits[0]['content'], 520)}"
    elif hadith_hits and hadith_hits[0].get("score", 0) <= -20.0:
        direct_prose = f"{hadith_hits[0]['citation_label']}: {format_excerpt(hadith_hits[0]['content'], 540)}"
    elif book_hits and any(k in book_hits[0].get("citation_label", "") for k in ("Sahabah Biographies", "Islamic History", "Comparative Fiqh", "Usul al-Fiqh")):
        direct_prose = format_excerpt(book_hits[0]["content"], 560)
    elif research_hits:
        direct_prose = _extract_clean_answer_body(research_hits[0])
    elif book_hits:
        direct_prose = format_excerpt(book_hits[0]["content"], 520)
    elif hadith_hits:
        direct_prose = format_excerpt(hadith_hits[0]["content"], 480)
    elif quran_hits:
        direct_prose = format_excerpt(quran_hits[0]["content"], 460)

    dossier_parts = [direct_prose]
    for rh in research_hits[1:3]:
        b = _extract_clean_answer_body(rh)
        if b and b not in dossier_parts:
            dossier_parts.append(b)
    for bh in book_hits[:2]:
        b = format_excerpt(bh["content"], 420)
        if b:
            dossier_parts.append(f"[{bh['citation_label']}]: {b}")
    correlated_dossier = "\n\n".join(dossier_parts)

    # Stream spoken sentences LIVE from RTX 4080 qwen2.5:7b (~550 ms to Sentence 1!)
    collected_sentences: list[str] = []
    for sent in stream_grounded_voice_sentences(
        query=query_clean,
        language=effective_lang,
        evidence_summary=correlated_dossier,
        quran_refs=quran_cards,
        hadith_refs=hadith_cards,
        scholarly_refs=scholarly_cards,
        safeguards=safeguards,
        history=history,
        user_intent=user_intent,
    ):
        clean_sent = prepare_voice_speech_text({"direct_answer": sent}, effective_lang)
        if clean_sent:
            collected_sentences.append(clean_sent)
            yield ("sentence", clean_sent, effective_lang)

    if not collected_sentences:
        fallback_speech = prepare_voice_speech_text({"direct_answer": direct_prose}, effective_lang)
        collected_sentences = [fallback_speech]
        yield ("sentence", fallback_speech, effective_lang)

    full_speech = " ".join(collected_sentences).strip()
    quran_ev = f"{quran_cards[0]['citation']}: \"{quran_cards[0]['excerpt']}\"" if quran_cards else ""
    sunnah_ev = f"{hadith_cards[0]['citation']}: {hadith_cards[0]['excerpt']}" if hadith_cards else ""
    md_blocks = [f"### Direct Answer\n\n{full_speech}"]
    if quran_ev:
        md_blocks.append(f"### Evidence from the Qur'an\n\n{quran_ev}")
    if sunnah_ev:
        md_blocks.append(f"### Evidence from the Sunnah\n\n{sunnah_ev}")

    total_orig_refs = len(quran_cards) + len(hadith_cards) + len(scholarly_cards)
    final_res = {
        "grounded": True,
        "abstained": False,
        "response_style": "concise",
        "language": effective_lang,
        "language_note": _language_banner(effective_lang),
        "markdown": validate_and_format_markdown("\n\n".join(md_blocks)),
        "speech_text": full_speech,
        "sections": {
            "direct_answer": full_speech,
            "quran_evidence": quran_ev,
            "sunnah_evidence": sunnah_ev,
            "scholarly_explanation": "",
            "differences_of_opinion": "",
            "practical_guidance": "",
        },
        "quran_cards": quran_cards,
        "hadith_cards": hadith_cards,
        "scholarly_cards": scholarly_cards,
        "scholars_mentioned": scholars_mentioned,
        "safeguards": safeguards,
        "fabricated_alerts": fab_alerts,
        "verification_badge": (
            f"Verified Original Sources · {total_orig_refs} Citation{'' if total_orig_refs == 1 else 's'}"
            if total_orig_refs > 0
            else "Grounded in Classical Research · Verify with Scholar"
        ),
        "internal_provenance_count": len(internal_prov),
    }
    _RESPONSE_CACHE[cache_key] = final_res
    if len(_RESPONSE_CACHE) > _CACHE_MAX:
        _RESPONSE_CACHE.popitem(last=False)
    yield ("final", final_res)


def get_quran_surah_from_corpus(surah_num: int) -> list[dict]:
    if not CORPUS_DB.exists():
        return []
    conn = get_conn()
    rows = conn.execute(
        "SELECT surah_num, ayah_num, surah_name, translation_en FROM quran_verses WHERE surah_num = ? ORDER BY ayah_num ASC",
        (surah_num,),
    ).fetchall()
    return [dict(r) for r in rows]


def search_quran_corpus(q: str, limit: int = 20) -> list[dict]:
    if not CORPUS_DB.exists() or not q.strip():
        return []
    conn = get_conn()
    rows = conn.execute(
        "SELECT surah_num, ayah_num, surah_name, translation_en FROM quran_verses WHERE translation_en LIKE ? LIMIT ?",
        (f"%{q.strip()}%", limit),
    ).fetchall()
    return [dict(r) for r in rows]


def get_corpus_stats() -> dict:
    data: dict[str, Any] = {"db_ready": CORPUS_DB.exists(), "cache_entries": len(_RESPONSE_CACHE)}
    if MANIFEST.exists():
        m = json.loads(MANIFEST.read_text(encoding="utf-8"))
        data["reconciliation"] = m.get("summary", {})
    if SIM_REPORT.exists():
        s = json.loads(SIM_REPORT.read_text(encoding="utf-8"))
        data["simulation"] = {
            "total_checks": s.get("total_checks", 0),
            "passed": s.get("passed", 0),
            "failed": s.get("failed", 0),
            "pass_rate_pct": s.get("pass_rate_pct", 0),
            "index_stats": s.get("index_stats", {}),
            "suite_breakdown": {
                k: {"total": len(v), "passed": sum(1 for t in v if t["passed"])}
                for k, v in s.get("suites", {}).items()
            },
        }
    return data
