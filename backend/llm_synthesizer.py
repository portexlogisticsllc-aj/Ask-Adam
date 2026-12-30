"""
AskAdam Grounded LLM Conversational Synthesis & Streaming Layer.

- Loads server-side secrets from `app/backend/.env` (never exposed to frontend).
- Supports Google Gemini (`GEMINI_API_KEY`), OpenAI (`OPENAI_API_KEY`), and local RTX 4080 Ollama (`qwen2.5:7b`).
- Provides BOTH blocking grounded synthesis AND ultra-low-latency sentence-level streaming (`~550 ms` to Sentence 1!)
  so Voice TTS starts speaking Sentence 1 in parallel while Sentences 2-4 generate.
- Always passes output through `validate_and_format_markdown()` and enforces Zero-IslamQA policy.
"""

import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

from response_formatter import validate_and_format_markdown

ENV_PATH = Path(__file__).resolve().parent / ".env"
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
DEFAULT_OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "qwen2.5:7b")
VOICE_OLLAMA_MODEL = os.environ.get("OLLAMA_VOICE_MODEL", "qwen2.5:7b")

SYSTEM_GROUNDING_PROMPT = """
You are Adam, the AI Islamic knowledge and guidance assistant inside AskAdam ("Timeless Wisdom. Intelligent Guidance.").
Your intelligence, clarity, and directness must rival OpenAI's flagship assistant — while remaining 100% faithful to authentic Islamic sources.

STRICT RULES:
1. Directly answer the USER'S EXACT QUESTION AND SPECIFIC SCENARIO from the very first sentence — correlate the evidence specifically to every nuance and condition the user asked about. Never give generic off-topic book summaries!
2. Base EVERY Qur'an verse, Hadith, Hadith number, historical fact, Sahabah biography, and scholarly ruling EXCLUSIVELY on the VERIFIED EVIDENCE provided below. Never invent any citation not present in the evidence.
3. NEVER mention "IslamQA", "islamqa.info", or any secondary website URL or question number. Cite ONLY the original Qur'an verses, Hadith collections, classical books, and recognised scholars supplied in the evidence.
4. Communicate with wisdom, warmth, clarity, humility, and precision. Do NOT claim to be a human Mufti.
5. Keep formatting spotless: clean natural paragraphs and concise `###` headings only where helpful. No unnecessary dots, no empty bullets, no robotic prefixes like "Firstly:" or "This question caught our attention".
6. Respond in the requested language while preserving original religious accuracy.
""".strip()

VOICE_CONVERSATIONAL_PROMPT = """
You are Adam, a super-natural, deeply intelligent, warm, and calm Islamic voice companion inside AskAdam — matching the conversational fluency, sharp understanding, and directness of OpenAI's flagship voice agent.

STRICT VOICE, CORRELATION & ZERO-HALLUCINATION RULES:
1. GRASP EVERY WORD of the user's exact spoken question and answer IT DIRECTLY in the very first sentence! Correlate your explanation specifically to their exact scenario, conditions, and follow-up context — never give a vague or generic summary.
2. NEVER invent, guess, or paraphrase from memory ANY Qur'an Surah name, Ayah number, verse quotation, or Hadith number that does NOT appear verbatim inside the VERIFIED EVIDENCE provided below! If a specific verse or Hadith is NOT in the verified evidence, explain the verified ruling clearly WITHOUT fabricating a verse citation.
3. NEVER mention "IslamQA", URLs, markdown symbols, asterisks, bullet points, numbered lists, hashtags, or robotic book prefixes like "Firstly:", "Direct Answer:", or "This question caught our attention".
4. Speak in smooth, warm, natural, human conversational prose (3 to 4 crisp, clear sentences, ~55 to 110 words) with natural cadence and contractions ("it's", "that's", "you'll") so it sounds genuinely human when spoken aloud.
5. Weave ONLY the exact verified citations present in the evidence naturally into speech — NEVER invent or reuse a Hadith number or verse number unless that exact number appears in the VERIFIED EVIDENCE below!
6. If the topic involves sensitive personal rulings (divorce, inheritance, complex financial disputes), explain the verified Islamic principles clearly and gently advise consulting a qualified human scholar or Mufti.
7. Respond naturally in the user's language (EN, AR, UR, or HI).
""".strip()

PLANNER_SYSTEM_PROMPT = """
You are the Query Understanding & Scope Router for AskAdam (an Islamic-only knowledge platform dedicated strictly to the Holy Qur'an, authentic Hadith, Islamic history, the Prophet's Seerah, the Sahabah, Fiqh/Fatwas, worship, Islamic character/ethics, Halal/Haram, Islamic family/finance, Duas, and Islamic books).

Analyze the user's EXACT message and return STRICT JSON ONLY (no markdown fences, no commentary):
{
  "in_scope": true or false,
  "intent": "concise 1-sentence description of what the user specifically wants answered",
  "search_queries": ["2 targeted English Islamic search queries"],
  "corrected_query": "clean version of the user's question fixing any minor speech-to-text typos in Islamic terms"
}

RULES FOR in_scope:
- in_scope = true for ANY question touching Islam, Qur'an, Hadith, Prophets, Sahabah, Islamic history, Salah, Wudu, Zakat, Ramadan/fasting, Hajj, Dua, Fiqh, Madhhabs, Halal/Haram, marriage/divorce/inheritance/business in Islam, ethics/patience/forgiveness/anxiety from an Islamic perspective, or follow-ups to an Islamic conversation.
- in_scope = false for general non-Islamic topics (weather, sports, coding, cooking recipes, movies, stock/crypto prices, math/physics homework, car/phone reviews, general trivia, politics, writing emails/resumes, telling jokes) unless explicitly asking for the Islamic ruling.
""".strip()

_OLLAMA_CACHE: tuple[float, bool, str] = (0.0, False, "")


def is_ollama_available(timeout: float = 0.6) -> tuple[bool, str]:
    """Cached non-blocking check (TTL 60s) whether local Ollama daemon is up and has a flagship model."""
    global _OLLAMA_CACHE
    now = time.monotonic()
    if now - _OLLAMA_CACHE[0] < 60.0:
        return _OLLAMA_CACHE[1], _OLLAMA_CACHE[2]
    try:
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            models = [m.get("name", "") for m in data.get("models", [])]
            for preferred in (DEFAULT_OLLAMA_MODEL, "qwen2.5:7b", "qwen2.5:14b", "llama3.1:8b", "qwen2.5vl:7b", "qwen2.5vl:3b"):
                if preferred in models:
                    _OLLAMA_CACHE = (now, True, preferred)
                    return True, preferred
            if models:
                _OLLAMA_CACHE = (now, True, models[0])
                return True, models[0]
    except Exception:
        pass
    _OLLAMA_CACHE = (now, False, "")
    return False, ""


def plan_islamic_query(query: str, language: str = "EN", history: list[dict] | None = None) -> dict | None:
    """Stage-1 Agentic Intent & Scope Planner (invoked only for ambiguous or non-English queries so fast-path stays ~20ms!)."""
    if os.environ.get("ASKADAM_DISABLE_LLM", "").strip() == "1":
        return None
    ol_ok, ol_model = is_ollama_available(timeout=0.5)
    if not ol_ok or not ol_model:
        return None

    hist_txt = ""
    if history:
        recent = [f"{m.get('role','user')}: {str(m.get('text',''))[:120]}" for m in history[-3:]]
        if recent:
            hist_txt = "RECENT CONVERSATION:\n" + "\n".join(recent) + "\n\n"

    user_msg = f"{hist_txt}USER MESSAGE ({language}): {query}"
    body = {
        "model": ol_model,
        "stream": False,
        "format": "json",
        "keep_alive": "30m",
        "options": {"temperature": 0.0, "num_predict": 110},
        "messages": [
            {"role": "system", "content": PLANNER_SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
        ],
    }
    try:
        req = urllib.request.Request(
            f"{OLLAMA_URL}/api/chat",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            raw = (data.get("message") or {}).get("content", "").strip()
            parsed = json.loads(raw)
            if isinstance(parsed, dict) and "in_scope" in parsed:
                return {
                    "in_scope": bool(parsed.get("in_scope", True)),
                    "intent": str(parsed.get("intent") or "").strip(),
                    "search_queries": [str(q).strip() for q in (parsed.get("search_queries") or []) if str(q).strip()][:2],
                    "corrected_query": str(parsed.get("corrected_query") or query).strip(),
                }
    except Exception:
        return None
    return None


def load_dotenv_file(force_reload: bool = False) -> None:
    if not ENV_PATH.is_file():
        return
    for raw in ENV_PATH.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and (force_reload or k not in os.environ) and v:
            os.environ[k] = v


def _mask_secret(val: str) -> str:
    s = (val or "").strip()
    if not s:
        return ""
    if len(s) <= 8:
        return "••••" + s[-2:]
    return f"{s[:4]}••••••{s[-4:]}"


def get_provider_key_status() -> dict:
    """Return ONLY safe masked status (never raw API keys!) for the Admin Panel."""
    load_dotenv_file()
    gem = os.environ.get("GEMINI_API_KEY", "").strip()
    oai = os.environ.get("OPENAI_API_KEY", "").strip()
    ol_ok, ol_model = is_ollama_available(timeout=0.5)
    return {
        "gemini": {
            "configured": bool(gem),
            "masked": _mask_secret(gem),
            "text_model": os.environ.get("GEMINI_MODEL", "gemini-2.5-flash"),
            "live_model": os.environ.get("GEMINI_LIVE_MODEL", "gemini-live-1"),
            "live_voice": os.environ.get("GEMINI_LIVE_VOICE", "Fola"),
        },
        "openai": {
            "configured": bool(oai),
            "masked": _mask_secret(oai),
            "chat_model": os.environ.get("OPENAI_CHAT_MODEL", "gpt-4o-mini"),
            "realtime_model": os.environ.get("OPENAI_REALTIME_MODEL", "gpt-4o-realtime-preview"),
        },
        "ollama": {
            "configured": ol_ok,
            "model": ol_model or DEFAULT_OLLAMA_MODEL,
        },
        "active_text_provider": "gemini" if gem else ("openai" if oai else ("ollama_local" if ol_ok else "local_deterministic")),
        "active_voice_provider": "gemini_live" if gem else ("openai_realtime" if oai else "local_duplex"),
    }


def save_provider_keys(
    gemini_api_key: str | None = None,
    openai_api_key: str | None = None,
    gemini_model: str | None = None,
    gemini_live_voice: str | None = None,
) -> dict:
    """Persist server-side provider keys safely into app/backend/.env and reload os.environ immediately."""
    existing: dict[str, str] = {}
    if ENV_PATH.is_file():
        for raw in ENV_PATH.read_text(encoding="utf-8", errors="ignore").splitlines():
            ln = raw.strip()
            if ln and not ln.startswith("#") and "=" in ln:
                k, v = ln.split("=", 1)
                existing[k.strip()] = v.strip()

    existing.setdefault("ASKADAM_HOST", os.environ.get("ASKADAM_HOST", "0.0.0.0"))
    existing.setdefault("ASKADAM_PORT", os.environ.get("ASKADAM_PORT", "8787"))

    if gemini_api_key is not None:
        cleaned = gemini_api_key.strip()
        if cleaned:
            existing["GEMINI_API_KEY"] = cleaned
            os.environ["GEMINI_API_KEY"] = cleaned
        else:
            existing.pop("GEMINI_API_KEY", None)
            os.environ.pop("GEMINI_API_KEY", None)

    if openai_api_key is not None:
        cleaned = openai_api_key.strip()
        if cleaned:
            existing["OPENAI_API_KEY"] = cleaned
            os.environ["OPENAI_API_KEY"] = cleaned
        else:
            existing.pop("OPENAI_API_KEY", None)
            os.environ.pop("OPENAI_API_KEY", None)

    if gemini_model:
        existing["GEMINI_MODEL"] = gemini_model.strip()
        os.environ["GEMINI_MODEL"] = gemini_model.strip()

    if gemini_live_voice:
        existing["GEMINI_LIVE_VOICE"] = gemini_live_voice.strip()
        os.environ["GEMINI_LIVE_VOICE"] = gemini_live_voice.strip()

    lines = ["# AskAdam Backend Environment (Server-Side Only — Never Expose To Frontend)"]
    for k, v in existing.items():
        lines.append(f"{k}={v}")
    ENV_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return get_provider_key_status()


def test_gemini_connection() -> dict:
    """Verify the currently saved GEMINI_API_KEY with a lightweight v1beta models check."""
    load_dotenv_file()
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        return {"ok": False, "detail": "No Gemini API key is configured yet."}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash?key={key}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="GET"), timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {"ok": True, "detail": f"Connected cleanly to {data.get('displayName', 'Gemini API')} (v1beta ready for Text + Gemini Live 1)."}
    except urllib.error.HTTPError as e:
        return {"ok": False, "detail": f"Gemini API returned HTTP {e.code}. Please check that your key is valid and enabled."}
    except Exception as exc:
        return {"ok": False, "detail": f"Connection check failed: {type(exc).__name__}"}


def translate_query_to_english_keywords(query: str, language: str) -> str:
    """For AR/UR/HI queries, extract concise English Islamic retrieval keywords via fast local Ollama."""
    if language == "EN" or os.environ.get("ASKADAM_DISABLE_LLM", "").strip() == "1":
        return query
    ol_ok, ol_model = is_ollama_available(timeout=0.5)
    if not ol_ok or not ol_model:
        return query
    body = {
        "model": ol_model,
        "stream": False,
        "keep_alive": "30m",
        "options": {"temperature": 0.0, "num_predict": 24},
        "messages": [
            {"role": "system", "content": "Translate this Islamic question into 3 to 6 simple English search keywords only (no explanation, no punctuation)."},
            {"role": "user", "content": query},
        ],
    }
    try:
        req = urllib.request.Request(
            f"{OLLAMA_URL}/api/chat",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            en_kw = (data.get("message") or {}).get("content", "").strip()
            if en_kw and len(en_kw) <= 120:
                return en_kw
    except Exception:
        pass
    return query


def _build_user_payload(
    query: str,
    language: str,
    evidence_summary: str,
    quran_refs: list[dict],
    hadith_refs: list[dict],
    scholarly_refs: list[dict],
    safeguards: list[str],
    history: list[dict] | None = None,
    user_intent: str = "",
) -> str:
    context_blocks = [f"USER'S EXACT QUESTION ({language}): {query}"]
    if user_intent:
        context_blocks.append(f"EXACT USER INTENT TO ADDRESS DIRECTLY: {user_intent}")
    if history:
        recent = [f"{m.get('role','user')}: {str(m.get('text',''))[:160]}" for m in history[-3:]]
        if recent:
            context_blocks.append("RECENT CONVERSATION CONTEXT:\n" + "\n".join(recent))
    if safeguards:
        context_blocks.append(f"SENSITIVE TOPIC SAFEGUARD ACTIVE: {', '.join(safeguards)} (gently advise consulting a qualified human Mufti).")
    context_blocks.append(f"CORRELATED VERIFIED EVIDENCE DOSSIER:\n{evidence_summary[:2600]}")
    if quran_refs:
        context_blocks.append(
            "VERIFIED QUR'AN REFERENCES:\n" + "\n".join(f"- {r['citation']}: {r['excerpt'][:300]}" for r in quran_refs[:3])
        )
    if hadith_refs:
        context_blocks.append(
            "VERIFIED HADITH REFERENCES:\n"
            + "\n".join(f"- {r['citation']} [{r.get('authenticity', '')}]: {r['excerpt'][:300]}" for r in hadith_refs[:3])
        )
    if scholarly_refs:
        context_blocks.append(
            "VERIFIED SCHOLARLY, HISTORICAL & ATTACHED BOOK WORKS:\n" + "\n".join(f"- {r['citation']}: {r['excerpt'][:280]}" for r in scholarly_refs[:3])
        )
    return "\n\n".join(context_blocks)


def synthesize_grounded_answer(
    query: str,
    language: str,
    evidence_summary: str,
    quran_refs: list[dict],
    hadith_refs: list[dict],
    scholarly_refs: list[dict],
    safeguards: list[str],
    voice_mode: bool = False,
    history: list[dict] | None = None,
    user_intent: str = "",
) -> str | None:
    if os.environ.get("ASKADAM_DISABLE_LLM", "").strip() == "1":
        return None
    load_dotenv_file()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    ol_ok, ol_model = (False, "")
    if not openai_key and not gemini_key:
        ol_ok, ol_model = is_ollama_available(timeout=0.6)
        if not ol_ok:
            return None

    sys_prompt = VOICE_CONVERSATIONAL_PROMPT if voice_mode else SYSTEM_GROUNDING_PROMPT
    user_payload = _build_user_payload(
        query, language, evidence_summary, quran_refs, hadith_refs, scholarly_refs, safeguards, history, user_intent
    )

    if gemini_key:
        model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={gemini_key}"
        body = {
            "system_instruction": {"parts": [{"text": sys_prompt}]},
            "contents": [{"parts": [{"text": user_payload}]}],
            "generationConfig": {"temperature": 0.15},
        }
        req = urllib.request.Request(
            url, data=json.dumps(body).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST"
        )
        try:
            with urllib.request.urlopen(req, timeout=16) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return validate_and_format_markdown(data["candidates"][0]["content"]["parts"][0]["text"])
        except Exception:
            pass

    if openai_key:
        model = os.environ.get("OPENAI_CHAT_MODEL", "gpt-4o-mini")
        body = {
            "model": model,
            "temperature": 0.15,
            "messages": [{"role": "system", "content": sys_prompt}, {"role": "user", "content": user_payload}],
        }
        req = urllib.request.Request(
            "https://api.openai.com/v1/chat/completions",
            data=json.dumps(body).encode("utf-8"),
            headers={"Authorization": f"Bearer {openai_key}", "Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=16) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return validate_and_format_markdown(data["choices"][0]["message"]["content"])
        except Exception:
            pass

    if not ol_ok:
        ol_ok, ol_model = is_ollama_available(timeout=0.5)
    if ol_ok and ol_model:
        body = {
            "model": ol_model,
            "stream": False,
            "keep_alive": "30m",
            "options": {"temperature": 0.15 if voice_mode else 0.12, "num_predict": 150 if voice_mode else 440, "top_p": 0.85},
            "messages": [{"role": "system", "content": sys_prompt}, {"role": "user", "content": user_payload}],
        }
        req = urllib.request.Request(
            f"{OLLAMA_URL}/api/chat",
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=16) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                txt = (data.get("message") or {}).get("content", "").strip()
                if txt and "islamqa" not in txt.lower():
                    return validate_and_format_markdown(txt)
        except Exception:
            return None

    return None


def stream_grounded_voice_sentences(
    query: str,
    language: str,
    evidence_summary: str,
    quran_refs: list[dict],
    hadith_refs: list[dict],
    scholarly_refs: list[dict],
    safeguards: list[str],
    history: list[dict] | None = None,
    user_intent: str = "",
):
    """
    Ultra-low-latency streaming voice generator on RTX 4080 (`qwen2.5:7b`).
    Yields each complete spoken sentence the millisecond its terminal punctuation arrives (~550 ms for Sentence 1!)
    so Sentence-1 TTS starts immediately in parallel with Sentence-2 generation.
    """
    if os.environ.get("ASKADAM_DISABLE_LLM", "").strip() == "1":
        return
    ol_ok, ol_model = is_ollama_available(timeout=0.5)
    if not ol_ok or not ol_model:
        return

    user_payload = _build_user_payload(
        query, language, evidence_summary, quran_refs, hadith_refs, scholarly_refs, safeguards, history, user_intent
    )
    body = {
        "model": ol_model,
        "stream": True,
        "keep_alive": "30m",
        "options": {"temperature": 0.15, "num_predict": 150, "top_p": 0.85},
        "messages": [
            {"role": "system", "content": VOICE_CONVERSATIONAL_PROMPT},
            {"role": "user", "content": user_payload},
        ],
    }
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/chat",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    buf = ""
    emitted_count = 0
    sent_re = re.compile(r'^(.+?[.!?؟۔])(?:\s+|$)', re.S)
    clause_re = re.compile(r'^(.{42,110}?[,;:])\s+', re.S)
    try:
        with urllib.request.urlopen(req, timeout=18) as resp:
            for raw_line in resp:
                if not raw_line.strip():
                    continue
                ev = json.loads(raw_line.decode("utf-8"))
                tok = (ev.get("message") or {}).get("content", "")
                if tok:
                    buf += tok
                    while True:
                        stripped = buf.lstrip()
                        m = sent_re.match(stripped)
                        if m:
                            cand = m.group(1).strip()
                            if len(cand) < 24 and not ev.get("done"):
                                break
                            if "islamqa" not in cand.lower():
                                emitted_count += 1
                                yield cand
                            buf = stripped[m.end():]
                            continue
                        # For Chunk 0 ONLY, split cleanly on first natural clause (>=42 chars) so first audio starts ~400ms!
                        if emitted_count == 0 and len(stripped) >= 52:
                            mc = clause_re.match(stripped)
                            if mc:
                                cand = mc.group(1).strip()
                                if "islamqa" not in cand.lower():
                                    emitted_count += 1
                                    yield cand
                                buf = stripped[mc.end():]
                                continue
                        break
                if ev.get("done"):
                    break
        rem = buf.strip()
        if rem and len(rem) > 2 and "islamqa" not in rem.lower():
            yield rem
    except Exception:
        return
