import json
import math
import mimetypes
import os
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from prayer_engine import calculate_prayer_times
from grounded_agent import (
    ask_adam_grounded,
    get_quran_surah_from_corpus,
    search_quran_corpus,
    get_corpus_stats,
    stream_adam_voice,
)
from voice_service import (
    get_voice_capabilities,
    create_voice_session,
    exchange_gemini_webrtc_sdp,
    synthesize_neural_speech,
    transcribe_wav_audio,
)
from llm_synthesizer import get_provider_key_status, save_provider_keys, test_gemini_connection
from admin_store import (
    init_admin_db,
    list_duas,
    create_dua,
    delete_dua,
    list_daily_verses,
    create_daily_verse,
    set_active_daily_verse,
    get_metal_rates,
    update_metal_rates,
    create_review_flag,
    list_review_flags,
    resolve_review_flag,
)

DIST_DIR = Path(__file__).resolve().parent.parent / "mobile" / "dist"

CURATED_PLACES = [
    {"id": "m1", "type": "mosque", "name": "Jumeirah Mosque", "city": "Dubai", "lat": 25.2339, "lng": 55.2654, "rating": 4.8, "open_now": True, "address": "Jumeirah Beach Rd, Jumeirah 1, Dubai", "features": ["Jumu'ah", "Women's Area", "Wudu Facility"]},
    {"id": "m2", "type": "mosque", "name": "Al Farooq Omar Bin Al Khattab Mosque", "city": "Dubai", "lat": 25.1749, "lng": 55.2325, "rating": 4.9, "open_now": True, "address": "Al Safa 1, 35th St, Dubai", "features": ["Jumu'ah", "Library", "Women's Area"]},
    {"id": "m3", "type": "mosque", "name": "Grand Bur Dubai Masjid", "city": "Dubai", "lat": 25.2643, "lng": 55.2974, "rating": 4.7, "open_now": True, "address": "Ali Bin Abi Taleb St, Bur Dubai", "features": ["Historic", "Jumu'ah", "Wheelchair Access"]},
    {"id": "m4", "type": "mosque", "name": "Al Rahim Mosque (Dubai Marina)", "city": "Dubai", "lat": 25.0752, "lng": 55.1341, "rating": 4.9, "open_now": True, "address": "Marina Promenade, Dubai Marina", "features": ["Waterfront", "Women's Area", "Tahajjud"]},
    {"id": "m5", "type": "mosque", "name": "Sheikh Rashid Bin Mohammed Mosque", "city": "Dubai", "lat": 25.2116, "lng": 55.2768, "rating": 4.8, "open_now": True, "address": "Al Satwa / DIFC Border, Dubai", "features": ["Jumu'ah", "Parking", "AC"]},
    {"id": "m6", "type": "mosque", "name": "Zabeel Mosque", "city": "Dubai", "lat": 25.2215, "lng": 55.2995, "rating": 4.8, "open_now": True, "address": "Zabeel 1, Dubai", "features": ["Jumu'ah", "Women's Area"]},
    {"id": "h1", "type": "halal", "name": "Al Mallah — Al Satwa", "city": "Dubai", "lat": 25.2248, "lng": 55.2712, "rating": 4.7, "open_now": True, "address": "2nd December St, Al Satwa, Dubai", "features": ["100% Halal", "Lebanese", "Family"]},
    {"id": "h2", "type": "halal", "name": "Arabian Tea House — Al Fahidi", "city": "Dubai", "lat": 25.2636, "lng": 55.2998, "rating": 4.8, "open_now": True, "address": "Al Fahidi Historical District, Dubai", "features": ["100% Halal", "Emirati", "Alcohol-Free"]},
    {"id": "h3", "type": "halal", "name": "Al Ustad Special Kabab", "city": "Dubai", "lat": 25.2602, "lng": 55.2971, "rating": 4.7, "open_now": True, "address": "Al Mussallah Rd, Bur Dubai", "features": ["100% Halal", "Persian Grill", "Heritage"]},
    {"id": "h4", "type": "halal", "name": "Ravi Restaurant — Satwa", "city": "Dubai", "lat": 25.2252, "lng": 55.2735, "rating": 4.6, "open_now": True, "address": "Al Satwa Rd, Dubai", "features": ["100% Halal", "Pakistani", "Late Night"]},
    {"id": "h5", "type": "halal", "name": "Bait Maryam — JLT", "city": "Dubai", "lat": 25.0724, "lng": 55.1445, "rating": 4.8, "open_now": True, "address": "Cluster D, Jumeirah Lakes Towers, Dubai", "features": ["100% Halal", "Levantine", "Michelin Bib"]},
    {"id": "h6", "type": "halal", "name": "Zam Zam Mandi Restaurant", "city": "Dubai", "lat": 25.2494, "lng": 55.3025, "rating": 4.6, "open_now": True, "address": "Al Karama, Dubai", "features": ["100% Halal", "Yemeni Mandi", "Majlis"]},
    {"id": "m7", "type": "mosque", "name": "Mecca Masjid", "city": "Hyderabad", "lat": 17.3605, "lng": 78.4736, "rating": 4.9, "open_now": True, "address": "Charminar, Hyderabad, India", "features": ["Historic", "Jumu'ah", "Large Courtyard"]},
    {"id": "h7", "type": "halal", "name": "Shadab Restaurant", "city": "Hyderabad", "lat": 17.3679, "lng": 78.4765, "rating": 4.6, "open_now": True, "address": "Madina Circle, High Court Rd, Hyderabad", "features": ["100% Halal", "Hyderabadi Biryani"]},
    {"id": "m8", "type": "mosque", "name": "London Central Mosque (Regent's Park)", "city": "London", "lat": 51.5256, "lng": -0.1656, "rating": 4.9, "open_now": True, "address": "146 Park Rd, London NW8 7RG, UK", "features": ["Islamic Cultural Centre", "Women's Area", "Bookshop"]},
    {"id": "m9", "type": "mosque", "name": "Al-Masjid al-Haram", "city": "Makkah", "lat": 21.4225, "lng": 39.8262, "rating": 5.0, "open_now": True, "address": "Al Haram, Makkah, Saudi Arabia", "features": ["Kaaba", "24/7", "All Facilities"]},
]


def haversine_km(lat1, lng1, lat2, lng2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class AskAdamHandler(BaseHTTPRequestHandler):
    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self, max_bytes: int = 262144):
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        if length > max_bytes:
            raise ValueError("Payload too large")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def log_message(self, format, *args):
        sys.stdout.write(f"[AskAdam API] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/api/health":
            return self._send_json({
                "status": "ok",
                "app": "AskAdam",
                "tagline": "Timeless Wisdom. Intelligent Guidance.",
                "assistant": "Adam",
                "zero_hallucination_mode": True,
                "original_sources_only": True,
            })

        if path == "/api/voice/capabilities":
            return self._send_json(get_voice_capabilities())

        if path == "/api/corpus/stats":
            return self._send_json(get_corpus_stats())

        if path == "/api/prayer":
            lat = float(qs.get("lat", [25.2048])[0])
            lng = float(qs.get("lng", [55.2708])[0])
            tz = float(qs.get("tz", [4.0])[0])
            method = qs.get("method", ["dubai"])[0]
            madhab = qs.get("madhab", ["standard"])[0]
            use_24h = qs.get("use_24h", ["false"])[0].lower() == "true"
            corr_raw = qs.get("corrections", ["{}"])[0]
            try:
                corr = json.loads(corr_raw)
            except Exception:
                corr = {}
            return self._send_json(calculate_prayer_times(lat, lng, tz, method, madhab, None, corr, use_24h))

        if path.startswith("/api/quran/surah/"):
            try:
                snum = int(path.rsplit("/", 1)[-1])
                verses = get_quran_surah_from_corpus(snum)
                return self._send_json({"surah_num": snum, "count": len(verses), "verses": verses})
            except ValueError:
                return self._send_json({"error": "Invalid surah number"}, 400)

        if path == "/api/quran/search":
            q = qs.get("q", [""])[0]
            return self._send_json({"query": q, "results": search_quran_corpus(q)})

        if path == "/api/finder":
            lat = float(qs.get("lat", [25.2048])[0])
            lng = float(qs.get("lng", [55.2708])[0])
            kind = qs.get("type", ["mosque"])[0]
            radius = float(qs.get("radius", [25])[0])
            q = qs.get("q", [""])[0].strip().lower()
            items = []
            for pl in CURATED_PLACES:
                if kind != "all" and pl["type"] != kind:
                    continue
                dist = round(haversine_km(lat, lng, pl["lat"], pl["lng"]), 2)
                if q:
                    if q in pl["name"].lower() or q in pl["city"].lower() or q in pl["address"].lower():
                        items.append({**pl, "distance_km": dist})
                else:
                    if dist <= radius:
                        items.append({**pl, "distance_km": dist})
            if not items and not q:
                items = [{**pl, "distance_km": round(haversine_km(lat, lng, pl["lat"], pl["lng"]), 2)}
                         for pl in CURATED_PLACES if kind == "all" or pl["type"] == kind]
            items.sort(key=lambda x: x["distance_km"])
            return self._send_json({"count": len(items), "places": items[:25]})

        if path == "/api/admin/duas":
            return self._send_json({"duas": list_duas()})

        if path == "/api/admin/daily-verses":
            return self._send_json({"verses": list_daily_verses()})

        if path == "/api/admin/flags":
            return self._send_json({"flags": list_review_flags()})

        if path == "/api/admin/provider-keys":
            return self._send_json(get_provider_key_status())

        if path == "/api/zakat/rates":
            return self._send_json(get_metal_rates())

        if path.startswith("/api/"):
            return self._send_json({"error": "Not found"}, 404)

        rel_path = path.lstrip("/") or "index.html"
        target = (DIST_DIR / rel_path).resolve()
        if not str(target).startswith(str(DIST_DIR.resolve())) or not target.is_file():
            target = DIST_DIR / "index.html"
        if target.is_file():
            ctype, _ = mimetypes.guess_type(str(target))
            data = target.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        return self._send_json({"error": "Frontend dist not built"}, 404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            body = self._read_json(
                max_bytes=8 * 1024 * 1024 if path in ("/api/voice/audio-turn", "/api/voice/audio-turn-stream") else 262144
            )
        except Exception:
            return self._send_json({"error": "Invalid JSON body"}, 400)

        if path == "/api/ask":
            q = body.get("query", "")
            lang = body.get("language", "EN")
            cat = body.get("category", "")
            history = body.get("history", [])
            return self._send_json(ask_adam_grounded(q, lang, cat, history=history, voice_mode=False))

        if path == "/api/ask/stream":
            q = body.get("query", "")
            lang = body.get("language", "EN")
            cat = body.get("category", "")
            history = body.get("history", [])
            res = ask_adam_grounded(q, lang, cat, history=history, voice_mode=False)

            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()

            # Stream clean word/paragraph chunks so streaming Markdown never breaks syntax mid-token
            md = res.get("markdown", "")
            tokens = md.split(" ")
            buf = ""
            for i in range(0, len(tokens), 8):
                piece = (" " if buf else "") + " ".join(tokens[i : i + 8])
                buf += piece
                ev = f"event: chunk\ndata: {json.dumps({'delta': piece, 'accumulated': buf}, ensure_ascii=False)}\n\n"
                self.wfile.write(ev.encode("utf-8"))
                self.wfile.flush()
                time.sleep(0.015)

            done_ev = f"event: done\ndata: {json.dumps(res, ensure_ascii=False)}\n\n"
            self.wfile.write(done_ev.encode("utf-8"))
            self.wfile.flush()
            return

        if path == "/api/voice/session":
            lang = body.get("language", "EN")
            return self._send_json(create_voice_session(lang))

        if path == "/api/voice/gemini-webrtc":
            try:
                res = exchange_gemini_webrtc_sdp(
                    body.get("interaction_id", ""),
                    body.get("auth_token", ""),
                    body.get("offer_sdp", ""),
                )
                return self._send_json(res)
            except Exception as exc:
                return self._send_json({"error": f"Gemini WebRTC SDP exchange failed: {type(exc).__name__}"}, 502)

        if path == "/api/admin/provider-keys":
            status = save_provider_keys(
                gemini_api_key=body.get("gemini_api_key"),
                openai_api_key=body.get("openai_api_key"),
                gemini_model=body.get("gemini_model"),
                gemini_live_voice=body.get("gemini_live_voice"),
            )
            return self._send_json(status)

        if path == "/api/admin/provider-keys/test-gemini":
            return self._send_json(test_gemini_connection())

        if path == "/api/voice/tts":
            text = body.get("text", "")
            lang = body.get("language", "EN")
            return self._send_json(synthesize_neural_speech(text, lang))

        if path in ("/api/voice/turn-stream", "/api/voice/audio-turn-stream"):
            import base64
            from concurrent.futures import ThreadPoolExecutor

            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()

            def emit(event_name: str, payload: dict):
                raw = f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
                self.wfile.write(raw.encode("utf-8"))
                self.wfile.flush()

            lang = body.get("language", "EN")
            history = body.get("history", [])

            if path == "/api/voice/audio-turn-stream":
                b64 = body.get("audio_wav_b64") or body.get("audio_b64") or ""
                try:
                    wav_bytes = base64.b64decode(b64)
                except Exception:
                    emit("error", {"error": "Invalid base64 WAV audio"})
                    return
                stt = transcribe_wav_audio(wav_bytes, lang)
                q = stt.get("transcript", "").strip()
                detected_lang = stt.get("detected_language") or lang
                print(f"[AskAdam StreamVoice] STT ({stt.get('engine')}, {detected_lang}): {q!r}", flush=True)
                emit("transcript", {"transcript": q, "detected_language": detected_lang, "stt_engine": stt.get("engine", "")})
                if not q:
                    emit("done", {"transcript": "", "stt_error": stt.get("error", "No clear speech detected"), "response": None})
                    return
                lang = detected_lang
            else:
                q = str(body.get("query", "")).strip()
                emit("transcript", {"transcript": q, "detected_language": lang, "stt_engine": "text"})

            # Pipeline Sentence-N TTS synthesis in parallel while Sentence-(N+1) streams from RTX 4080!
            tts_pool = ThreadPoolExecutor(max_workers=3)
            pending_futures = []
            final_resp = None
            idx = 0
            try:
                for kind, item, *rest in stream_adam_voice(q, lang, history=history):
                    if kind == "sentence":
                        sent_text = item
                        sent_lang = rest[0] if rest else lang
                        fut = tts_pool.submit(synthesize_neural_speech, sent_text, sent_lang)
                        pending_futures.append((idx, sent_text, fut))
                        idx += 1
                        if len(pending_futures) == 1:
                            c_idx, c_txt, c_fut = pending_futures.pop(0)
                            audio = c_fut.result()
                            emit("audio_chunk", {"index": c_idx, "text": c_txt, **audio})
                    elif kind == "final":
                        final_resp = item

                for c_idx, c_txt, c_fut in pending_futures:
                    audio = c_fut.result()
                    emit("audio_chunk", {"index": c_idx, "text": c_txt, **audio})

                emit("done", {"transcript": q, "detected_language": lang, "response": final_resp})
            finally:
                tts_pool.shutdown(wait=False)
            return

        if path == "/api/voice/turn":
            q = body.get("query", "")
            lang = body.get("language", "EN")
            history = body.get("history", [])
            res = ask_adam_grounded(q, lang, "", history=history, voice_mode=True)
            audio = synthesize_neural_speech(res.get("speech_text", ""), res.get("language", lang))
            return self._send_json({**res, **audio})

        if path == "/api/voice/audio-turn":
            import base64
            b64 = body.get("audio_wav_b64") or body.get("audio_b64") or ""
            lang = body.get("language", "EN")
            history = body.get("history", [])
            try:
                wav_bytes = base64.b64decode(b64)
            except Exception:
                return self._send_json({"error": "Invalid base64 WAV audio"}, 400)

            stt = transcribe_wav_audio(wav_bytes, lang)
            transcript = stt.get("transcript", "").strip()
            detected_lang = stt.get("detected_language") or lang
            print(f"[AskAdam Voice] STT ({stt.get('engine')}, {detected_lang}): {transcript!r}", flush=True)
            if not transcript:
                return self._send_json({
                    "transcript": "",
                    "stt_error": stt.get("error", "No clear speech detected"),
                    "response": None,
                    "audio_b64": "",
                    "audio_mime": "audio/mpeg",
                })
            res = ask_adam_grounded(transcript, detected_lang, "", history=history, voice_mode=True)
            audio = synthesize_neural_speech(res.get("speech_text", ""), res.get("language", detected_lang))
            return self._send_json({
                "transcript": transcript,
                "detected_language": detected_lang,
                "stt_engine": stt.get("engine", "faster_whisper_small"),
                "response": res,
                **audio,
            })

        if path == "/api/review/flag":
            q_text = body.get("query", "")
            ans_excerpt = body.get("answer_excerpt", "")
            reason = body.get("reason", "Needs scholarly verification")
            if not q_text:
                return self._send_json({"error": "query is required"}, 400)
            return self._send_json(create_review_flag(q_text, ans_excerpt, reason), 201)

        if path.startswith("/api/admin/flags/") and path.endswith("/resolve"):
            try:
                fid = int(path.split("/")[-2])
                ok = resolve_review_flag(fid, body.get("scholar_notes", ""), body.get("status", "verified_resolved"))
                return self._send_json({"resolved": ok})
            except ValueError:
                return self._send_json({"error": "Invalid flag id"}, 400)

        if path == "/api/admin/duas":
            if not body.get("arabic") or not body.get("translation_en"):
                return self._send_json({"error": "arabic and translation_en are required"}, 400)
            return self._send_json(create_dua(body), 201)

        if path == "/api/admin/daily-verses":
            if not body.get("translation_en"):
                return self._send_json({"error": "translation_en is required"}, 400)
            return self._send_json(create_daily_verse(body), 201)

        if path.startswith("/api/admin/daily-verses/") and path.endswith("/activate"):
            try:
                vid = int(path.split("/")[-2])
                ok = set_active_daily_verse(vid)
                return self._send_json({"activated": ok})
            except ValueError:
                return self._send_json({"error": "Invalid verse id"}, 400)

        if path == "/api/admin/rates":
            gold = float(body.get("gold_per_gram_usd", 116.93))
            silver = float(body.get("silver_per_gram_usd", 1.37))
            return self._send_json(update_metal_rates(gold, silver))

        return self._send_json({"error": "Not found"}, 404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/admin/duas/"):
            try:
                did = int(path.rsplit("/", 1)[-1])
                return self._send_json({"deleted": delete_dua(did)})
            except ValueError:
                return self._send_json({"error": "Invalid dua id"}, 400)
        return self._send_json({"error": "Not found"}, 404)


def main():
    import threading
    from llm_synthesizer import load_dotenv_file
    from voice_service import _get_whisper, _get_kokoro, synthesize_neural_speech
    from grounded_agent import SCOPE_GUARD_MESSAGES

    load_dotenv_file()
    init_admin_db()

    def _prewarm_all():
        _get_whisper()
        _get_kokoro()
        try:
            synthesize_neural_speech(
                "As-salamu alaykum! I'm Adam. Ask me any question about the Qur'an, Hadith, or Islamic guidance.", "EN"
            )
            synthesize_neural_speech(SCOPE_GUARD_MESSAGES["EN"], "EN")
        except Exception:
            pass

    threading.Thread(target=_prewarm_all, daemon=True).start()
    host = os.environ.get("ASKADAM_HOST", "127.0.0.1")
    port = int(os.environ.get("ASKADAM_PORT", "8787"))
    server = ThreadingHTTPServer((host, port), AskAdamHandler)
    print(f"AskAdam Unified Server listening on http://{host}:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
