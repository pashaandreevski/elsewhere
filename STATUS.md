# Status — 2026-11-29 10:06 CET

## Phase (discovery / build) and what is done
- **Phase:** Complete — Rebranded to **Elsewhere**, Wave 1 Shipped, Variable Fonts & Visual QA (`art-director` **PASS**), Autonomous Skill Packaged (`product-evolution-loop`)
- **Phase 1:** Collected **83** verified 2025 Product Hunt launches in `research/candidates.csv`, filtered to 8 static/offline candidates, scored Top 5 in `research/discovery-report.md`.
- **Phase 2 (v1.0 + Media):** Built **Elsewhere** with 6 style-locked room illustrations (`gemini-nano-banana-2.1`), 3 ambient video loops (`gemini-omni-1.2-flash`), 2 music stems (`lyria-3.5`), and 4 Gradium spoken ritual cues (*Everly*).
- **EGM Product Evolution Blueprint (`docs/egm-product-evolution.md`):** Synthesized 4 parallel EGM Goldfish critiques (`egm-zoom-out`, `egm-inventive-catalyst`, `egm-comprehension`, `egm-design`) into a 3-wave roadmap.
- **Wave 1 (Shipped):**
  - **Real Offline PWA:** Added `public/manifest.webmanifest`, `public/icon.svg`, and `public/sw.js` (precaching app shell + rooms + music stems + voice cues) registered cleanly in `src/main.ts`.
  - **All 10 P0 Bugs & Audio Craft Fixed:** Corrected `Tone` low-pass polarity (`0 = Cozy Warm` → `1 = Crisp Open`), routed voice cues & completion chime through master volume/mute, added `AudioContext.suspend()` on pause/fade to save battery, implemented equal-power dual-deck crossfade looping on `.ogg` stems, true stereo binaural beat panning via `ChannelMergerNode`, organic prime-ratio LFO drift, replaced harsh café beeps, switched journal dates to local timezone (`getLocalDateKey()`), capped log history at 2,000 sessions, guarded keyboard shortcuts against `Cmd`/`Ctrl`/`Alt`, defaulted Voice Cues to OFF, and fixed Cycle-1 breathing orb animation timing via `requestAnimationFrame`.
  - **Full-Bleed Living Window & Doorway:** Living illustrated window fills 100% of the viewport by default with floating sanctuary dock + slide-out tactile Studio Mixer drawer; first-visit atmospheric doorway (`Step Inside & Listen`) unlocks audio cleanly and hides background chrome while open.
  - **Universal Place-First Navigation & Zero-Server Sharing:** Replaced PM-jargon room names with universal places (`Kyoto Study`, `Alpine Cabin`, `Coastal Loft`, `Glasshouse`, `Cloud Library`, `Moss Courtyard`), added time-of-day default room selection, `✦ Surprise` curated mixes, and zero-server `#mix=` URL hash sharing.
  - **Live Audio-Visual Symbiosis:** Mixer faders directly drive real-time Canvas rain intensity, wind slant, hearth embers, radial firelight glow, and `Tone` tungsten warmth; RAF pauses when tab is backgrounded.
- **UI/UX Craft, Expressive Variable Fonts & Antigravity Customizations:**
  - Upgraded to self-hosted variable fonts: **`Fraunces Variable`** (expressive optical-size editorial serif), **`Manrope Variable`** (crisp humanist UI sans), and **`JetBrains Mono Variable`** (tabular studio chronometer & readout mono) — zero CDN calls.
  - Created Antigravity project customizations inside `ideas/elsewhere/.agents/`:
    - `.agents/skills/ui-aesthetics/SKILL.md`
    - `.agents/skills/design-system/SKILL.md`
    - `.agents/rules/ui-visual-qa.md`
  - Ran the full `art-director` read-only visual critique loop across Desktop (`1440×900`) and Mobile (`390×844`): Round 1 (`NEEDS REVISION`, 6 P0 + 5 P1 findings) → fixed all 11 items + desktop duration pill polish → Round 2 **`PASS`**.
- **Verification:** `npm run build` (`tsc --noEmit && vite build`) passes cleanly; `uv run tools/verify_e2e.py` passes with **0 console errors, 0 page errors, 0 failed requests, 0 external network requests**, verified PWA assets and zero mobile horizontal overflow across 6 fresh screenshots in `docs/screenshots/`.

## Pick and why
- **Pick:** **Blankie** ([blankie.rest](https://blankie.rest), Apr–May 2025, #4 Product of the Month Health & Fitness, May 2025) — **24 / 25** in [research/discovery-report.md](file:///Users/pavel.andreyeuski/Documents/XiaoPi%20%5BCursor%5D/ideas/elsewhere/research/discovery-report.md).
- Highest score, 100% offline single-user fit, breaks Blankie's Apple-only lock-in, immediately useful for daily deep work, and leverages all 4 modalities of the Google generation window + Gradium voice cues.

## Decisions taken
- **Default #1 (PH scraping):** Used public web search summaries and official product websites; exact upvotes marked `unknown` where not publicly published.
- **Style lock:** Generated 3 candidates for `room_rainy_study`; selected `cand1.png` (clean Kyoto cedar ink-and-gouache style, zero text/logos/people, strong indigo-amber contrast) as style reference for the remaining 5 rooms.
- **Asset optimization & resilience:** Converted the 6 raw 2752x1536 PNGs to 1920x1072 JPEGs (418–659 KB) in `public/rooms/`; wired SVG/procedural Web Audio fallbacks underneath every generated image, video, and Lyria stem so the app degrades gracefully if any individual asset fails.
- **Music prompt patch:** Minimally updated line 265 of `tools/generate_assets.py` from film-trailer framing to ambient-focus loop framing.
- **Voice cues:** Synthesized 4 calm spoken ritual cues via Gradium MCP (`text_to_speech`, catalog voice **Everly**, `vjFyp2BcCyTlUmYb`, Opus `.ogg`).
- **Fonts:** Self-hosted OFL variable fonts (`@fontsource-variable/fraunces`, `@fontsource-variable/manrope`, `@fontsource-variable/jetbrains-mono`) bundled directly into `dist/assets/` — zero external CDN calls.
- **Mobbin MCP note:** Mobbin MCP returned a paid-plan requirement (`https://mobbin.com/pricing`); did not retry per Mobbin skill guidelines and grounded visual QA directly via Modern Web Guidance + Chrome/Playwright screenshots + `art-director` subagent.

## Generated assets (count by type) and fallbacks
- **Images (`gemini-nano-banana-2.1`):** 6/6 P0 rooms (+ 3 style-lock candidates) — optimized to `public/rooms/*.jpg` (zero text/logos/people verified visually).
- **Video (`gemini-omni-1.2-flash`):** 3/3 P1 ambient loops (`vid_rainy_study.mp4` 1.49 MB, `vid_alpine_cabin.mp4` 1.18 MB, `vid_zen_courtyard.mp4` 1.30 MB) in `public/video/` — remaining 3 rooms use CSS Ken Burns slow drift + live Canvas weather.
- **Music (`lyria-3.5`):** 2/2 P1 stems (`stem_lofi_pad.ogg` 1.07 MB, `stem_binaural_hum.ogg` 1.07 MB) in `public/audio/` — blended with 6 procedural Web Audio ambient channels (Rain, Hearth, Ocean, Café, Wind, Brown Noise).
- **Voice cues (Gradium TTS `.ogg`):** 4/4 (`cue_start_sprint.ogg`, `cue_break_time.ogg`, `cue_breathing_reset.ogg`, `cue_evening_winddown.ogg`) in `public/voices/`.
- **Fallbacks:** Zero failed assets; SVG scenes and procedural pad/hum synths remain wired as automatic runtime fallbacks.

## Gradium characters used / 15,000
- **413 / 15,000** (2.75% of cap; 4 files, dry-run counted before synthesis, zero retries).

## How to run
```bash
cd "ideas/elsewhere"
npm install        # already installed
npm run build      # builds self-contained static dist/
npm run dev        # local Vite dev server (http://127.0.0.1:5173)
# Or serve static dist/:
python3 -m http.server 4175 --directory dist
```

## Known issues and what Pavel should check first
1. **Live Preview:** Open `http://127.0.0.1:5173` (Vite dev) or `http://127.0.0.1:4175` (production `dist/`), click **Step Inside & Listen**, switch rooms (`1`–`6`), open **Mixer** (`M`) to drag faders and watch the rain/firelight react live, try **✦ Surprise**, and click **Share** to copy a `#mix=` URL.
2. **Screenshots:** Inspect all 6 verified Round 2 screenshots (`01-doorway-desktop.png` through `06-mixer-mobile.png`) in `docs/screenshots/`.
3. **LinkedIn draft & Wave 2:** Review [docs/linkedin-post-draft.md](file:///Users/pavel.andreyeuski/Documents/XiaoPi%20%5BCursor%5D/ideas/elsewhere/docs/linkedin-post-draft.md) and [docs/egm-product-evolution.md](file:///Users/pavel.andreyeuski/Documents/XiaoPi%20%5BCursor%5D/ideas/elsewhere/docs/egm-product-evolution.md) when ready for Wave 2 (Sound Snapshots, 5-band tactile EQ / room acoustic presets, tactile Audio-Visual micro-scenes).
