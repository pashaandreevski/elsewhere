# Product Spec — Elsewhere

**Inspired by:** Blankie ([blankie.rest](https://blankie.rest)), launched on Product Hunt in April–May 2025 (#4 Product of the Month, Health & Fitness, May 2025; [PH May 2025](https://www.producthunt.com/leaderboard/monthly/2025/5)).  
**Our Brand & Identity:** **Elsewhere** — *Offline Audiovisual Sanctuary & Deep-Work Sound Mixer* (new name, warm architectural-editorial visual identity, original copy, 100% original audio/visual assets and code).

## 1. Original's Core Job
Help people focus, relax, or sleep by mixing multiple independent ambient sound layers (rain, ocean, fire, café, noise) with saved presets, zero accounts, zero tracking, and offline playback.

## 2. Keep / Drop / Improve

### Keep
- **Multi-layer ambient sound mixer:** 8 independent, seamlessly crossfade-looped audio layers with individual volume sliders, mute toggles, and master volume control.
- **Zero-friction, offline, privacy-first:** No accounts, no tracking, no network calls at runtime; presets and session history persist locally in `localStorage`.
- **Curated + custom presets:** One-click scene presets plus saving, renaming, and deleting user mixes.
- **Sleep / session fade-out timer:** Smooth Web Audio gain ramp-down at timer end.

### Drop
- **Apple-only native ecosystem features** (CarPlay, iOS HomeView widgets, iCloud sync, macOS menu-bar daemon) — replaced by a universal offline web app that runs on any desktop or mobile browser.
- **24 raw nature sound layers** — trimmed to **8 cohesive, studio-crafted audio layers** (pre-generated stems + synthesized Web Audio pink/brown noise) so every layer sounds musical, balanced, and ships in a compact offline bundle.

### Improve
- **Audiovisual focus rooms:** Pair the audio mixer with **6 bespoke illustrated focus sanctuaries** (warm architectural editorial style) and **subtle looping ambient video backdrops** (toggleable motion / still mode for battery saving).
- **PM Deep-Work Ritual Presets:** 6 one-click presets tuned for product work (*PRD Sprint*, *Strategy Deep Dive*, *Roadmap Triage*, *Post-Meeting Reset*, *Late-Night Ship*, *Calm Reading*), each loading a matching room scene, audio mix, and recommended timer duration.
- **Focus Timer + Session Intent & Outcome Log:** Built-in Pomodoro / custom focus timer with a single-line *Session Intention* input, completion chime, and local daily focus log (exportable as Markdown for weekly PM retros).
- **Optional Spoken Ritual Cues:** Gentle, pre-generated voice cues (toggleable on/off) for starting a deep-work sprint, transitioning to a break, and running a 60-second 4-7-8 breathing reset.
- **Tactile Spatial & Tone Controls:** Per-channel stereo pan + master warmth (low-pass filter) and keyboard shortcuts (`Space` play/pause, `M` mute, `1–6` switch rooms, `F` fullscreen/zen mode).

## 3. Architecture
- **Stack:** Vite + TypeScript (or zero-framework ES modules bundled cleanly by Vite into `dist/`), Web Audio API (`GainNode`, `StereoPannerNode`, `BiquadFilterNode`, dual-deck crossfade looper + procedural brown/pink noise fallback), self-hosted OFL fonts (`Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono` bundled locally — zero external requests).
- **Offline guarantee:** Every image, video, audio track, voice clip, and font is bundled locally inside `dist/`. Zero runtime `fetch` to external domains. Works over any static server (`npx vite preview` / `python3 -m http.server`) and degrades gracefully on `file://`.

## 4. Done Means
- [ ] All 6 illustrated room scenes (P0), looping ambient videos (P1, with CSS slow-pan still fallback if any clip fails), 8 audio layers (P0/P1), and 4 spoken ritual cues (P1) are generated, visually/aurally checked, and bundled.
- [ ] Zero text or logos inside any generated image or video.
- [ ] Multi-channel Web Audio mixer plays smoothly with seamless looping, per-channel volume/pan, master warmth filter, custom preset save/delete, and sleep/focus timer with smooth fade-out.
- [ ] Session Intent & local focus log works and exports clean Markdown.
- [ ] About modal credits Blankie (`https://blankie.rest`) and lists licences (`docs/licences.md`).
- [ ] `npm run build` succeeds; Playwright end-to-end test confirms zero console errors, zero failed requests, zero external network requests, and captures 4–5 screenshots in `docs/screenshots/`.
