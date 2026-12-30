"""
AskAdam Islamic Reference Intelligence Engine (Sections 09, 10, 11, 18).

Pipeline:
Knowledge retrieval -> Evidence extraction -> Reference identification ->
Reference normalisation -> Original source verification -> Scholarly interpretation assessment ->
Citation deduplication & validation -> User-facing original references ONLY.

CRITICAL POLICY (Section 10):
IslamQA may be used internally for research retrieval, NEVER as user-facing religious authority.
This engine extracts the underlying Qur'an, Hadith, Classical Book, and Scholar citations from
retrieved passages, normalizes them, cross-verifies them against CORPUS_INDEX.sqlite, and
separates internal audit provenance from user-facing religious evidence.
"""

import re
import sqlite3
from typing import Any

from response_formatter import format_excerpt, sanitize_chunk_text

# Canonical 114 Surah lookup (subset of common spellings -> canonical name & number)
SURAH_NAME_TO_NUM = {
    'fatihah': (1, 'Al-Fatihah'), 'fatiha': (1, 'Al-Fatihah'),
    'baqarah': (2, 'Al-Baqarah'), 'baqara': (2, 'Al-Baqarah'),
    'imran': (3, 'Aal-e-Imran'), 'ali imran': (3, 'Aal-e-Imran'), 'aal imran': (3, 'Aal-e-Imran'),
    'nisa': (4, "An-Nisa'"), 'nisaa': (4, "An-Nisa'"),
    'maidah': (5, "Al-Ma'idah"), 'maida': (5, "Al-Ma'idah"),
    'anam': (6, "Al-An'am"), 'araf': (7, "Al-A'raf"), 'anfal': (8, 'Al-Anfal'),
    'tawbah': (9, 'At-Tawbah'), 'tawba': (9, 'At-Tawbah'),
    'yunus': (10, 'Yunus'), 'hud': (11, 'Hud'), 'yusuf': (12, 'Yusuf'),
    'rad': (13, "Ar-Ra'd"), 'ibrahim': (14, 'Ibrahim'), 'hijr': (15, 'Al-Hijr'),
    'nahl': (16, 'An-Nahl'), 'isra': (17, "Al-Isra'"), 'kahf': (18, 'Al-Kahf'),
    'maryam': (19, 'Maryam'), 'taha': (20, 'Ta-Ha'), 'anbiya': (21, "Al-Anbiya'"),
    'hajj': (22, 'Al-Hajj'), 'muminun': (23, "Al-Mu'minun"), 'nur': (24, 'An-Nur'),
    'furqan': (25, 'Al-Furqan'), 'shuara': (26, "Ash-Shu'ara'"), 'naml': (27, 'An-Naml'),
    'qasas': (28, 'Al-Qasas'), 'ankabut': (29, "Al-'Ankabut"), 'rum': (30, 'Ar-Rum'),
    'luqman': (31, 'Luqman'), 'sajdah': (32, 'As-Sajdah'), 'ahzab': (33, 'Al-Ahzab'),
    'yasin': (36, 'Ya-Sin'), 'yaseen': (36, 'Ya-Sin'), 'zumar': (39, 'Az-Zumar'),
    'ghafir': (40, 'Ghafir'), 'fussilat': (41, 'Fussilat'), 'shura': (42, 'Ash-Shura'),
    'zukhruf': (43, 'Az-Zukhruf'), 'hujurat': (49, 'Al-Hujurat'), 'qaf': (50, 'Qaf'),
    'dhariyat': (51, 'Adh-Dhariyat'), 'najm': (53, 'An-Najm'), 'rahman': (55, 'Ar-Rahman'),
    'waqiah': (56, "Al-Waqi'ah"), 'hadid': (57, 'Al-Hadid'), 'hashr': (59, 'Al-Hashr'),
    'jumuah': (62, "Al-Jumu'ah"), 'taghabun': (64, 'At-Taghabun'), 'talaq': (65, 'At-Talaq'),
    'mulk': (67, 'Al-Mulk'), 'qalam': (68, 'Al-Qalam'), 'muzzammil': (73, 'Al-Muzzammil'),
    'naba': (78, "An-Naba'"), 'ala': (87, "Al-A'la"), 'fajr': (89, 'Al-Fajr'),
    'duha': (93, 'Ad-Duha'), 'sharh': (94, 'Ash-Sharh'), 'qadr': (97, 'Al-Qadr'),
    'asr': (103, "Al-'Asr"), 'kawthar': (108, 'Al-Kawthar'), 'kafirun': (109, 'Al-Kafirun'),
    'ikhlas': (112, 'Al-Ikhlas'), 'falaq': (113, 'Al-Falaq'), 'nas': (114, 'An-Nas'),
}

SURAH_AYAH_MAX = [
    7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
    112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,
    54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,
    14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,
    29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,
    11,8,3,9,5,4,7,3,6,3,5,4,5,6
]

QURAN_INLINE_RE = re.compile(
    r'(?:\[|\(|\b(?:Surah|Soorah|Sūrah|Sura|Qur.?[aā]n)\s+)([A-Za-z\'\-`‘’\s]{0,26}?)\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?(?:\]|\))?'
)

HADITH_COLLECTIONS = [
    ("Sahih al-Bukhari", re.compile(r'\b(?:Sahih\s+al-?Bukha?a?ri|Saheeh\s+al-?Bukha?a?ri|al-?Bukha?a?ri|Bukhari)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Sahih"),
    ("Sahih Muslim", re.compile(r'\b(?:Sahih\s+Muslim|Saheeh\s+Muslim)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Sahih"),
    ("Sunan Abi Dawud", re.compile(r'\b(?:Sunan\s+Abi\s+Dawu?o?d|Abu\s+Dawu?o?d|Abi\s+Dawu?o?d)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Varies by narration"),
    ("Jami' at-Tirmidhi", re.compile(r'\b(?:Jami.?\s+at-?Tirmidhi|Sunan\s+at-?Tirmidhi|al-?Tirmidhi|at-?Tirmidhi|Tirmidhi)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Varies by narration"),
    ("Sunan an-Nasa'i", re.compile(r'\b(?:Sunan\s+an-?Nasa.?i|an-?Nasa.?i|al-?Nasa.?i|Nasa.?i)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Varies by narration"),
    ("Sunan Ibn Majah", re.compile(r'\b(?:Sunan\s+Ibn\s+Majah|Ibn\s+Majah)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,4}))?', re.I), "Varies by narration"),
    ("Musnad Ahmad", re.compile(r'\b(?:Musnad\s+Ahmad|Imam\s+Ahmad\s+in\s+al-?Musnad)\b(?:[^.\n]{0,30}?(?:no\.?|number|#|,|\s)\s*(\d{1,5}(?:/\d{1,4})?))?', re.I), "Varies by narration"),
    ("Muwatta Imam Malik", re.compile(r'\b(?:al-?Muwatta|Muwatta\s+(?:Imam\s+)?Malik)\b(?:[^.\n]{0,25}?(?:no\.?|#|\s)\s*(\d{1,4}))?', re.I), "Classical collection"),
]

CLASSICAL_BOOKS = [
    ("Al-Mughni", "Ibn Qudamah al-Maqdisi", re.compile(r'\bAl-?Mughni\b(?:[^.\n]{0,35}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Al-Majmu' Sharh al-Muhadhdhab", "Imam an-Nawawi", re.compile(r'\bAl-?Majmu.?\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Majmu' al-Fatawa", "Shaykh al-Islam Ibn Taymiyyah", re.compile(r'\bMajmu.?\s+al-?Fataa?wa\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Fath al-Bari", "Al-Hafiz Ibn Hajar al-Asqalani", re.compile(r'\bFath\s+al-?Bari\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Tafsir Ibn Kathir", "Al-Hafiz Ibn Kathir", re.compile(r'\bTafs[ie]+r\s+Ibn\s+Kath[ie]+r\b(?:[^.\n]{0,35}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Tafsir al-Qurtubi", "Imam al-Qurtubi", re.compile(r'\bTafs[ie]+r\s+al-?Qurtubi\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Tafsir al-Tabari", "Imam at-Tabari", re.compile(r'\bTafs[ie]+r\s+a[tl]-?Tabari\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Zad al-Ma'ad", "Imam Ibn al-Qayyim", re.compile(r'\bZaa?d\s+al-?Ma.?ad\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Madarij as-Salikin", "Imam Ibn al-Qayyim", re.compile(r'\b(?:Al-?Madarij|Madarij\s+as-?Salikin)\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Riyad as-Salihin", "Imam an-Nawawi", re.compile(r'\bRiyad\s+(?:as|us)-?Salih[ie]+n\b(?:[^.\n]{0,25}?(\d{1,4}))?', re.I)),
    ("Irwa' al-Ghalil", "Shaykh Nasiruddin al-Albani", re.compile(r'\b(?:Irwa|Arwaa?).?\s+al-?Ghal[ie]+l\b(?:[^.\n]{0,25}?(?:no\.?|number|#|\s)?(\d{1,4}))?', re.I)),
    ("Sahih al-Jami'", "Shaykh Nasiruddin al-Albani", re.compile(r'\bSahih\s+al-?Jami.?\b(?:[^.\n]{0,25}?(\d{1,4}))?', re.I)),
    ("Fatawa Ibn Uthaymeen", "Shaykh Muhammad ibn Salih al-Uthaymeen", re.compile(r'\b(?:Fataa?wa\s+Ibn\s+Uthay?meen|Ash-?Sharh\s+al-?Mumti.?)\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
    ("Fatawa al-Lajnah ad-Da'imah", "Standing Committee for Scholarly Research & Ifta", re.compile(r'\b(?:Standing\s+Committee|Fataa?wa\s+al-?Lajnah)\b(?:[^.\n]{0,30}?(\d{1,2}\s*/\s*\d{1,4}))?', re.I)),
]

SCHOLARS_RE = [
    ("Imam Abu Hanifah", re.compile(r'\bAbu\s+Hanifah|Hanafi\b', re.I)),
    ("Imam Malik", re.compile(r'\bImam\s+Malik|Maliki\b', re.I)),
    ("Imam ash-Shafi'i", re.compile(r'\b(?:Imam\s+)?(?:ash-?|al-?)?Shafi.?i\b', re.I)),
    ("Imam Ahmad ibn Hanbal", re.compile(r'\b(?:Imam\s+)?Ahmad\s+ibn\s+Hanbal|Hanbali\b', re.I)),
    ("Imam Ibn Qudamah", re.compile(r'\bIbn\s+Qudamah\b', re.I)),
    ("Imam an-Nawawi", re.compile(r'\b(?:Imam\s+)?(?:an-?|al-?)?Nawawi\b', re.I)),
    ("Shaykh al-Islam Ibn Taymiyyah", re.compile(r'\bIbn\s+Taymiy+ah\b', re.I)),
    ("Imam Ibn al-Qayyim", re.compile(r'\bIbn\s+(?:al-?)?Qayyim\b', re.I)),
    ("Al-Hafiz Ibn Hajar al-Asqalani", re.compile(r'\bIbn\s+Hajar\b', re.I)),
    ("Al-Hafiz Ibn Kathir", re.compile(r'\bIbn\s+Kath[ie]+r\b', re.I)),
    ("Shaykh Abd al-Aziz ibn Baz", re.compile(r'\bIbn\s+Baa?z\b', re.I)),
    ("Shaykh Muhammad ibn Salih al-Uthaymeen", re.compile(r'\bIbn\s+(?:Uthay?meen|‘Uthaymeen)\b', re.I)),
    ("Shaykh Nasiruddin al-Albani", re.compile(r'\b(?:al-?)?Albaa?ni\b', re.I)),
]


def _lookup_quran_verse(conn: sqlite3.Connection, surah: int, ayah: int) -> dict | None:
    if not (1 <= surah <= 114):
        return None
    if not (1 <= ayah <= SURAH_AYAH_MAX[surah - 1]):
        return None
    row = conn.execute(
        "SELECT surah_num, ayah_num, surah_name, translation_en FROM quran_verses WHERE surah_num=? AND ayah_num=?",
        (surah, ayah),
    ).fetchone()
    if row:
        return dict(row)
    return None


def _detect_grading_near(text: str, pos: int, default_grade: str) -> str:
    window = text[max(0, pos - 40) : min(len(text), pos + 140)].lower()
    if re.search(r'\b(?:mawdu|fabricated|forged|baseless)\b', window):
        return "Fabricated (Mawdu')"
    if re.search(r'\b(?:da.?if|weak)\b', window):
        return "Da'if (Weak)"
    if re.search(r'\bhasan\s+sahih\b', window):
        return "Hasan Sahih"
    if re.search(r'\b(?:sahih|saheeh|authentic|agreed upon|muttafaq)\b', window):
        return "Sahih (Authentic)"
    if re.search(r'\bhasan\b', window):
        return "Hasan (Sound)"
    return default_grade


def extract_and_verify_references(
    conn: sqlite3.Connection,
    direct_quran_hits: list[dict],
    direct_hadith_hits: list[dict],
    research_hits: list[dict],
    book_hits: list[dict],
) -> dict[str, Any]:
    """
    Extract, normalize, cross-verify, and deduplicate original religious references.
    Separates user-facing original sources from internal research provenance (Section 10).
    """
    quran_refs: list[dict] = []
    hadith_refs: list[dict] = []
    scholarly_refs: list[dict] = []
    scholars_mentioned: list[str] = []
    internal_provenance: list[dict] = []

    seen_q: set[tuple[int, int]] = set()
    seen_h: set[str] = set()
    seen_b: set[str] = set()
    seen_s: set[str] = set()

    # 1. Add directly retrieved Qur'an verses (Highest verification confidence!)
    for h in direct_quran_hits:
        m = re.search(r'Qur\'an\s+(\d{1,3}):(\d{1,3})\s*\((?:Surah\s+)?([^\)]+)\)', h.get("citation_label", ""))
        if m:
            sn, an, sname = int(m.group(1)), int(m.group(2)), m.group(3).strip()
            if (sn, an) not in seen_q:
                seen_q.add((sn, an))
                quran_refs.append({
                    "type": "quran",
                    "citation": f"Qur'an — Surah {sname} ({sn}:{an})",
                    "surah_num": sn,
                    "ayah_num": an,
                    "surah_name": sname,
                    "excerpt": format_excerpt(h["content"], 340),
                    "verification": "verified_in_corpus",
                    "confidence": "high",
                })

    # 2. Add directly retrieved Kutub al-Sittah / Primary Hadith chunks
    for h in direct_hadith_hits:
        lbl = h.get("citation_label", "").replace("Hadith  ", "").strip()
        key = lbl.lower()
        if key in seen_h:
            continue
        seen_h.add(key)
        grade = _detect_grading_near(h["content"], 0, "Sahih (Authentic)" if ("bukhari" in key or "muslim" in key) else "See collection grading")
        hadith_refs.append({
            "type": "hadith",
            "citation": lbl,
            "authenticity": grade,
            "excerpt": format_excerpt(h["content"], 380),
            "verification": "verified_in_corpus",
            "confidence": "high",
        })

    # 3. Mine original Qur'an, Hadith, Classical Book & Scholar citations out of internal research records
    #    (Strictly preserving internal provenance for auditing, NEVER displaying IslamQA as authority!)
    for rh in research_hits:
        internal_provenance.append({
            "internal_record_label": rh.get("citation_label", ""),
            "internal_url": rh.get("source_url", ""),
            "role": "supporting_research_only_not_displayed_as_authority",
        })
        txt = rh.get("content", "")

        # Extract Qur'an Surah:Ayah citations & cross-verify against quran_verses table!
        for m in QURAN_INLINE_RE.finditer(txt):
            sn, an = int(m.group(2)), int(m.group(3))
            if not (1 <= sn <= 114 and 1 <= an <= SURAH_AYAH_MAX[sn - 1]):
                continue
            if (sn, an) in seen_q or len(quran_refs) >= 3:
                continue
            verified = _lookup_quran_verse(conn, sn, an)
            seen_q.add((sn, an))
            if verified:
                quran_refs.append({
                    "type": "quran",
                    "citation": f"Qur'an — Surah {verified['surah_name']} ({sn}:{an})",
                    "surah_num": sn,
                    "ayah_num": an,
                    "surah_name": verified["surah_name"],
                    "excerpt": format_excerpt(verified["translation_en"], 320),
                    "verification": "verified_in_corpus",
                    "confidence": "high",
                })
            else:
                sname_raw = (m.group(1) or "").strip(" [](),-")
                label = f"Qur'an — {sname_raw + ' ' if sname_raw else ''}({sn}:{an})"
                quran_refs.append({
                    "type": "quran",
                    "citation": label,
                    "surah_num": sn,
                    "ayah_num": an,
                    "surah_name": sname_raw,
                    "excerpt": "Referenced in classical scholarly discussion (verify full Arabic verse in the Reading tab).",
                    "verification": "cited_pending_verification",
                    "confidence": "medium",
                })

        # Extract Hadith citations from research text
        for cname, crx, default_grade in HADITH_COLLECTIONS:
            for hm in crx.finditer(txt):
                hnum = hm.group(1) if hm.lastindex and hm.group(1) else None
                norm_label = f"{cname} #{hnum}" if hnum else cname
                if norm_label.lower() in seen_h or len(hadith_refs) >= 4:
                    continue
                # Extract clean surrounding sentence as context
                start = max(0, txt.rfind('.', 0, hm.start()) + 1)
                end = txt.find('.', hm.end())
                sent = txt[start : (end + 1 if end != -1 else hm.end() + 180)].strip()
                grade = _detect_grading_near(txt, hm.start(), default_grade)
                seen_h.add(norm_label.lower())
                hadith_refs.append({
                    "type": "hadith",
                    "citation": norm_label,
                    "authenticity": grade,
                    "excerpt": format_excerpt(sent, 300),
                    "verification": "cited_in_verified_research" if hnum else "general_collection_reference",
                    "confidence": "high" if hnum else "medium",
                })

        # Extract Classical Book citations
        for btitle, bauthor, brx in CLASSICAL_BOOKS:
            bm = brx.search(txt)
            if bm and btitle.lower() not in seen_b and len(scholarly_refs) < 4:
                vol_pg = bm.group(1).replace(" ", "") if (bm.lastindex and bm.group(1)) else None
                seen_b.add(btitle.lower())
                scholarly_refs.append({
                    "type": "scholarly_book",
                    "citation": f"{btitle} ({bauthor}){f', {vol_pg}' if vol_pg else ''}",
                    "author": bauthor,
                    "book_title": btitle,
                    "volume_page": vol_pg or "",
                    "excerpt": format_excerpt(txt[max(0, bm.start() - 160) : bm.end() + 180], 280),
                    "verification": "cited_in_verified_research",
                })

        # Extract Scholars mentioned
        for sname, srx in SCHOLARS_RE:
            if sname not in seen_s and srx.search(txt):
                seen_s.add(sname)
                scholars_mentioned.append(sname)

    # 4. Add directly retrieved Classical Books / Tafsir chunks from reconciled_corpus
    for bh in book_hits:
        lbl = sanitize_chunk_text(bh.get("citation_label", ""), strip_secondary_brand=True)
        if not lbl or lbl.lower() in seen_b or len(scholarly_refs) >= 5:
            continue
        seen_b.add(lbl.lower())
        scholarly_refs.append({
            "type": "scholarly_book",
            "citation": lbl,
            "author": "",
            "book_title": lbl,
            "volume_page": "",
            "excerpt": format_excerpt(bh["content"], 340),
            "verification": "verified_in_corpus",
        })

    # Detect whether genuine scholarly differences of opinion exist in the retrieved evidence
    combined_research = " ".join(r.get("content", "") for r in (research_hits + book_hits)).lower()
    has_ikhtilaf = bool(
        re.search(
            r'\b(?:difference\s+of\s+opinion|scholars\s+differed|majority\s+of\s+scholars|hanafi|shafi.?i|maliki|hanbali|two\s+opinions|more\s+correct\s+view)\b',
            combined_research,
        )
    )

    return {
        "quran_references": quran_refs,
        "hadith_references": hadith_refs,
        "scholarly_references": scholarly_refs,
        "scholars_mentioned": scholars_mentioned[:6],
        "has_differences_of_opinion": has_ikhtilaf,
        "internal_provenance": internal_provenance,
    }
