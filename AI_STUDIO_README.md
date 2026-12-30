# AskAdam — Google AI Studio Core Package

This package contains the complete, clean core source files of **AskAdam** (*Timeless Wisdom. Intelligent Guidance.*), structured at the root for immediate import into **Google AI Studio (Build / GitHub Import / Zip Upload)**.

## Package Structure
- **Root (`package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`)** — React + TypeScript + Tailwind CSS v4 + Vite app.
- **`public/`** — App icon, PWA manifest, and 4 bespoke non-figurative Islamic artworks (`hero-dawn.jpg`, `hero-night.jpg`, `iman-garden.jpg`, `inspire-horizon.jpg`).
- **`src/`** — Complete UI screens & components:
  - `src/App.tsx` — Unified header (`Assalamu Alaikum · Janab Salih Ahmed`, Calendar, Streak, Day/Night, Lang, Settings), 5-item bottom nav with elevated 4-point star **Ask Adam** button, and isolated state management.
  - `src/index.css` — Adaptive Day (*Fajr Silk & Sunlit Pearl*) & Night (*Velvet Layl*) design tokens, Mushaf typography (`Scheherazade New` + `Noto Naskh Arabic`), and animations.
  - `src/screens/HomeScreen.tsx` — Interactive clickable Mon–Sun ribbon + Day Activity drawer, Daily Goal synced to Complete Qur'an, Celestial Prayer tracker, 2×2 Metrics, Quick Surahs, Ayah of the Day, Qur'an Challenges, Streak & Calendar modals.
  - `src/screens/ReadingScreen.tsx` — Animated **Nightly Recitations** (`48` Sunnah verses, isolated memory), **The Meaning Challenge** (isolated memory), per-Surah independent verse memory, and the vivid Active Reader window with animated `Break the egg` level card & smooth Mushaf script.
  - `src/screens/AskAdamScreen.tsx` & `src/components/AdamVoiceOverlay.tsx` — Grounded Islamic Q&A chat + Cosmic Golden-Violet Real-Time Voice Orb.
  - `src/screens/ExploreScreen.tsx`, `LeaderboardScreen.tsx`, `SettingsScreen.tsx`, `AdminPanelScreen.tsx` — Prayer Stats, Qibla Compass, Mosques/Halal Finder, Islamic Calendar, Dua & Tasbih, Zakat Calculator, Habits, Leaderboard, Settings, and Admin Panel.
  - `src/services/api.ts` — API client (connects to the Python backend OR can be adapted inside Google AI Studio to call `@google/genai` directly with Gemini + Gemini Live API!).
- **`backend/`** — Complete Python backend (`server.py`, `grounded_agent.py`, `llm_synthesizer.py`, `reference_engine.py`, `response_formatter.py`, `voice_service.py`, `prayer_engine.py`, `admin_store.py`, `tests/test_askadam_suite.py`, `scripts/ingest_verified_github_islamic_kb.py`).

## Using Inside Google AI Studio
1. **Import via GitHub or Zip Upload:** Upload `AskAdam_Core_For_Google_AI_Studio.zip` (or push this folder to your GitHub repo and click **Import from GitHub** in Google AI Studio).
2. **Gemini API Integration:** In Google AI Studio, you can ask AI Studio to wire `src/services/api.ts` to `@google/genai` using your AI Studio Gemini API key (with the exact Islamic grounding rules, zero-hallucination verification, and original-sources-only policy from `backend/grounded_agent.py` and `backend/reference_engine.py`) so the frontend runs standalone in Google AI Studio Preview and deploys to Cloud Run with one click!
3. **Zero Secrets Included:** All local SQLite databases, `.env` secrets, `node_modules/`, and large model weights were excluded cleanly.
