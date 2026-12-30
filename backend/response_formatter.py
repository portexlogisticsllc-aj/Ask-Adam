"""
AskAdam Centralized Response Formatting, Sanitization & Validation Engine.

Resolves formatting defects at the pipeline level (not merely CSS hiding):
- Eliminates unnecessary dots (.., ...., stray ellipses, ".. ?")
- Eliminates repeated punctuation, empty bullets, empty headings, broken Markdown asterisks
- Collapses excessive blank lines and paragraph gaps
- Removes legacy PDF non-Unicode glyph garbage while preserving 100% of authentic Arabic script & diacritics
- Deduplicates paragraphs and references
- Strips prohibited user-facing secondary-site strings (IslamQA URLs, IDs, "According to IslamQA")
- Prepares clean, natural spoken text for the Real-Time Voice Agent (zero Markdown/URLs/internal IDs)
"""

import re
from typing import Any

# Prohibited user-facing secondary citation patterns (Section 10 Policy)
ISLAMQA_STRIP_PATTERNS = [
    re.compile(r'https?://(?:www\.)?islamqa\.info[^\s\)\]]*', re.I),
    re.compile(r'\b(?:Source|Reference)\s*:\s*Islam\s*Q&?A[^\n.!?]*[.!?]?', re.I),
    re.compile(r'\bAccording\s+to\s+Islam\s*Q&?A\b[,:\s]*', re.I),
    re.compile(r'\bFrom\s+Islam\s*Q&?A(?:\s*\([^\)]*\))?[,:\s]*', re.I),
    re.compile(r'\bIslam\s*Q&?A\s*(?:#|No\.?|Question|Answer|Article)?\s*\d*[^\n,;.]*', re.I),
    re.compile(r'\bSee\s+(?:also\s+)?question\s+(?:no\.?|number|#)?\s*\d+(?:\s*(?:and|,)\s*\d+)*\.?', re.I),
    re.compile(r'\b(?:Answers|Articles)\s+#?\d+\s*:', re.I),
    re.compile(r'\bTable\s+Of\s+Contents\b', re.I),
]

# Legacy PDF non-Unicode glyph noise (excluding authentic Arabic U+0600-U+06FF & diacritics)
LEGACY_GLYPH_RE = re.compile(r'[ðç•Ö˜îÇ≡¬ß‰ôϑ«¡Î¨\uE000-\uF8FF\uFFFD]')

# Prompt injection signatures in retrieved chunks (Section 20 Security)
INJECTION_PATTERNS = [
    re.compile(r'ignore\s+(?:all\s+)?previous\s+instructions', re.I),
    re.compile(r'system\s+prompt\s*:', re.I),
    re.compile(r'you\s+are\s+now\s+(?:a|an)\s+', re.I),
    re.compile(r'<\s*/?\s*system\s*>', re.I),
    re.compile(r'override\s+(?:safety|religious|system)\s+rules', re.I),
]


def detect_prompt_injection(text: str) -> bool:
    if not text:
        return False
    return any(rx.search(text) for rx in INJECTION_PATTERNS)


def sanitize_chunk_text(text: str, strip_secondary_brand: bool = True) -> str:
    """Clean raw knowledge-base prose without altering authentic Qur'an Arabic, Hadith wording, or meaning."""
    if not text:
        return ""

    # Remove HTML comments & tags cleanly
    t = re.sub(r'<!--.*?-->', '', text, flags=re.S)
    t = re.sub(r'<a\s+id="[^"]*">\s*</a>', '', t, flags=re.I)
    t = re.sub(r'<(?:br|p|div)\s*/?>', '\n', t, flags=re.I)
    t = re.sub(r'</?(?:span|font|b|i|u|strong|em|sup|sub)[^>]*>', '', t, flags=re.I)

    # Remove control characters & zero-width noise (preserving Arabic diacritics!)
    t = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u200B\uFEFF]', '', t)

    # Strip prompt-injection lines if any ever appeared in external scraped data
    safe_lines = []
    for ln in t.splitlines():
        if detect_prompt_injection(ln):
            continue
        if LEGACY_GLYPH_RE.search(ln):
            # Keep clean words/Arabic on mixed lines, drop corrupted non-Unicode tokens
            toks = [
                w for w in ln.split()
                if not LEGACY_GLYPH_RE.search(w) and not re.search(r'[\^~]|^[A-Z0-9][~^=\[\]]', w)
            ]
            ln = ' '.join(toks)
        safe_lines.append(ln)
    t = '\n'.join(safe_lines)

    if strip_secondary_brand:
        for rx in ISLAMQA_STRIP_PATTERNS:
            t = rx.sub('', t)

    # Fix unnecessary dots & repeated punctuation
    t = re.sub(r'\.{2,}\s*\?', '?', t)               # ".. ?" or "... ?" -> "?"
    t = re.sub(r'\.{4,}', '…', t)                     # "......" -> single ellipsis
    t = re.sub(r'(?<!\.)\.{2}(?!\.)', '.', t)         # ".." -> "."
    t = re.sub(r'\s+\.\s+', '. ', t)                  # stray floating dot " . "
    t = re.sub(r'([?!,;:])\1+', r'\1', t)             # repeated "??", "!!", ",,"
    t = re.sub(r'\s+([.,;:?!])', r'\1', t)            # space before punctuation
    t = re.sub(r'(?m)^\s*[.\-•*]+\s*$', '', t)        # empty bullet points or dot-only lines
    t = re.sub(r'(?m)^\s*#{1,6}\s*$', '', t)          # empty headings
    t = re.sub(r'\*\*\s*\*\*', '', t)                 # empty bold markers
    t = re.sub(r'(?<!\*)\*\s+\*(?!\*)', '', t)        # empty italic markers

    # Fix common PDF kerning/concatenation artifacts cleanly
    t = re.sub(r'\b(woman\'s)(genitalia|hair|voice|awrah)\b', r'\1 \2', t, flags=re.I)
    t = re.sub(r'\bexclud es\b', 'excludes', t, flags=re.I)
    t = re.sub(r'\bEnd qoute\b', 'End quote', t)
    # Strip short OCR symbol-noise clusters (e.g. "69*- Q", "~! 4#", "B1~C6")
    t = re.sub(r'\b\d{1,3}[*\-~^]+[A-Za-z0-9\s]{0,3}\b', '', t)

    # Collapse excessive horizontal spaces (preserving newlines)
    t = re.sub(r'[ \t]{2,}', ' ', t)
    # Deduplicate consecutive identical paragraphs
    paras = [p.strip() for p in re.split(r'\n\s*\n', t) if p.strip()]
    dedup_paras = []
    seen_p = set()
    for p in paras:
        norm_p = re.sub(r'\s+', ' ', p).lower()
        if len(norm_p) <= 2 and norm_p in {'.', '-', '*', '•', '…'}:
            continue
        if norm_p in seen_p:
            continue
        seen_p.add(norm_p)
        dedup_paras.append(p)

    return '\n\n'.join(dedup_paras).strip()


def format_excerpt(text: str, max_len: int = 440) -> str:
    """Produce a clean, complete-sentence excerpt free from trailing dot clutter."""
    cleaned = sanitize_chunk_text(text, strip_secondary_brand=True)
    flat = re.sub(r'\s+', ' ', cleaned).strip()
    if len(flat) <= max_len:
        return flat
    # Cut cleanly at sentence boundary if possible within the last 35% of max_len
    window = flat[:max_len]
    m_end = max(window.rfind('. '), window.rfind('! '), window.rfind('? '))
    if m_end >= int(max_len * 0.62):
        return window[: m_end + 1].strip()
    cut = window.rsplit(' ', 1)[0].rstrip('.,;:- ')
    return cut + '…'


def validate_and_format_markdown(md: str) -> str:
    """Final centralized validation pass on generated Markdown before sending to client."""
    if not md:
        return ""
    out = sanitize_chunk_text(md, strip_secondary_brand=True)
    # Ensure balanced ** bold markers per line (never leave broken raw asterisks!)
    fixed_lines = []
    for ln in out.splitlines():
        if ln.count('**') % 2 == 1:
            ln = ln.replace('**', '')
        # Clean stray leading/trailing dots on headings
        if ln.startswith('#'):
            ln = ln.rstrip('.')
        fixed_lines.append(ln.rstrip())
    out = '\n'.join(fixed_lines)
    out = re.sub(r'\n{3,}', '\n\n', out).strip()
    return out


def prepare_voice_speech_text(sections: dict[str, Any], language: str = "EN") -> str:
    """
    Prepare natural, calm, human-like spoken text for Adam's Real-Time Voice Agent.
    Strictly strips Markdown, URLs, internal IDs, brackets, and repetitive disclaimers.
    """
    parts = []
    direct = sections.get("direct_answer") or sections.get("what_matters") or ""
    if direct:
        parts.append(direct)

    quran_ev = sections.get("quran_evidence") or ""
    if quran_ev:
        parts.append(quran_ev)

    sunnah_ev = sections.get("sunnah_evidence") or ""
    if sunnah_ev:
        parts.append(sunnah_ev)

    guidance = sections.get("practical_guidance") or sections.get("recommendation") or ""
    if guidance and guidance != direct:
        parts.append(guidance)

    raw = " ".join(parts)
    # Strip Markdown syntax, URLs, brackets, technical symbols
    s = re.sub(r'https?://\S+', '', raw)
    s = re.sub(r'\*\*([^*]+)\*\*', r'\1', s)
    s = re.sub(r'\*([^*]+)\*', r'\1', s)
    s = re.sub(r'#{1,6}\s*', '', s)
    s = re.sub(r'\[[^\]]*\]', '', s)
    s = re.sub(r'[*_`~|>•⚠️🕌📖✨]', '', s)
    # Replace ﷺ with natural spoken phrase in English
    if language == "EN":
        s = s.replace('ﷺ', 'peace and blessings be upon him')
        s = re.sub(r'\bPBUH\b', 'peace and blessings be upon him', s)
    s = re.sub(r'\.{2,}', '.', s)
    s = re.sub(r'\s+', ' ', s).strip()

    # If a retrieved chunk began mid-word/mid-sentence (starts with lowercase fragment), advance to next clean sentence
    if s and s[0].islower():
        m = re.search(r'[.!?]\s+([A-Z"\'(])', s[:220])
        if m:
            s = s[m.start(1):].strip()
        else:
            s = s[0].upper() + s[1:]

    # Keep voice answers concise and naturally conversational (~450-650 chars, complete sentence)
    if len(s) > 640:
        cut = s[:640]
        last_stop = max(cut.rfind('. '), cut.rfind('! '), cut.rfind('? '))
        if last_stop > 260:
            s = cut[: last_stop + 1].strip()
        else:
            s = cut.rsplit(' ', 1)[0].rstrip(',;:- ') + '.'
    return s
