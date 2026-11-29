# LinkedIn Post Draft — Rebuilding a 2025 Product Hunt Micro-Product Offline

> **[PAVEL'S OPINION / HOOK PLACEHOLDER — WRITE YOUR OWN TAKE HERE]**  
> *(e.g., why you ran this experiment, what surprised you about 2025 Product Hunt launches, and what it means for PMs prototyping with AI agents.)*

---

## Facts of What Was Built & How

1. **Discovery (2025 Product Hunt launches):**
   - Surveyed **83 products** launched on Product Hunt between January and December 2025 across AI, productivity, design, developer tools, audio, education, and PM categories.
   - Filtered strictly to products rebuildable as a **100% static, offline, single-user web app** (no accounts, no backend, no runtime LLM/API calls). Only **8 of 83** passed the filter; the rest relied on cloud LLMs, multi-user SaaS backends, or native OS daemons.
   - Scored the top 5 on ease of build, media leverage, daily PM usefulness, originality, and legal safety.

2. **The Pick:**
   - Top-scoring inspiration (**24/25**): **Blankie** (`blankie.rest`), a free open-source ambient sound mixer that ranked #4 Product of the Month (Health & Fitness) on Product Hunt in May 2025 — originally Apple-only.

3. **The Remake — Elsewhere:**
   - Re-engineered from scratch as a **cross-platform, 100% offline audiovisual focus sanctuary** with a new name (**Elsewhere**), warm studio-editorial identity, and real PWA offline precaching (*"Load once. Turn off Wi-Fi. Work."*).
   - **6 illustrated focus rooms** (`Kyoto Study`, `Alpine Cabin`, `Coastal Loft`, `Glasshouse`, `Cloud Library`, `Moss Courtyard`) paired with ambient video loops and live audio-coupled Canvas weather/lighting that reacts as you drag mixer faders.
   - **8-channel Web Audio studio mixer** (Rain, Hearth Fire, Midnight Ocean, Warm Café, Alpine Wind, Warm Lo-Fi, Focus Hum, Brown Noise) with per-channel stereo panning, warm-to-crisp Tone filter, dual-deck crossfade looping, true stereo binaural hum, **`✦ Surprise`** mixes, zero-server `#mix=` URL sharing, and local custom preset saving.
   - **4 optional spoken cues** (Start Focus, Break Transition, 4-7-8 Breathing Reset, Evening Wind-Down) synthesized into compact offline `.ogg` files via Gradium TTS (413 characters total).
   - **Built-in Focus Timer + Session Intention + local Markdown Focus Journal** for weekly retros.
   - **Verified offline with Playwright & Art Director QA:** `npm run build` produces a self-contained PWA `dist/` bundle with self-hosted OFL variable fonts (`Fraunces`, `Manrope`, `JetBrains Mono`), **0 console errors**, **0 failed requests**, and **0 external network requests**.

---

> **[PAVEL'S CLOSING THOUGHT / CTA PLACEHOLDER]**
