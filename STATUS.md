# Status — 2026-11-29 13:45 CET

## Phase (discovery / build) and what is done
- **Phase:** Shipped to `main` — **Elsewhere v2.5 (Wave 3: Daily-Driver Habit & Sanctuary Craft)** (`art-director` **PASS** on Round 2, all Playwright Wave 3 + offline checks `a–g` verified)
- **Phase 1 & v1.0:** Discovered **Blankie** (24/25 across 83 PH 2025 launches), built 6 style-locked rooms, 3 ambient video loops, 2 Lyria music stems, 4 Gradium voice cues (*Everly*), self-hosted variable fonts (`Fraunces`, `Manrope`, `JetBrains Mono`), and `#mix=` sharing.
- **Elsewhere v2 — Cozy Progression & Visual-First Atelier (Shipped):**
  - **Embers (`✦`) & Canonical Focus Ladder:** `[15, 30, 45, 60]` min chips (`15m → +18`, `30m → +38`, `45m → +60`, `60m → +85` Embers on real timer completion; manual `Log Partial Block` is Journal-only with `0 Embers` and hidden when idle). Monotonic **Quiet Days** replace toxic streaks.
  - **9 Sanctuary Seals & `popover="manual"` Dispatch:** Carved SVG medallions (+315 ✦ total) with top-layer Seal Dispatch (`ariaNotify()` + `aria-live` fallback, hover/focus pause, `Atelier` shortcut).
  - **Visual-First Atelier (`<dialog>` Shop & Keepsakes):** Compact zero-prose Sound Layer tiles (4 lazy-initialized Web Audio layers with 12s live `Preview`), 3-column desktop / 2-column mobile tactile **Room Lighting** gel gallery (`Natural Light`, `Candlelight`, `Golden Hour`, `Passing Storm`, `Midnight Aurora`), **Living Cedar Keepsake Shelf**, and collapsible non-destructive **Demo & Testing** controls.
- **Opt-In Offline Mode & PWA Installability (Shipped):**
  - `vite.config.ts` generates `dist/offline-manifest.json` (`38` files, `~6.1 MB`, excluding `sw.js`, `offline-manifest.json`, and `video/`). Passive `public/sw.js` + `src/offline/offlinePack.ts` with monotonic cancellation guard, PNG PWA icons, `beforeinstallprompt` **Install App**, and plain-English **Offline Copy** card in About.
- **Elsewhere v2.5 — Wave 3 Daily-Driver Habit & Sanctuary Craft (Shipped):**
  - **OS Media Keys & Now Playing (`src/audio/mediaSessionBridge.ts`):** Lazily generated 1s silent PCM WAV `Blob` keepalive started strictly during `engine.play()` and paused on `engine.pause()` / `fadeOutAndPause()` (preserving `AudioContext.suspend()` battery savings). Exposes room title, focus goal, and same-origin artwork to OS Now Playing and binds hardware `play`/`pause`/`stop`/`previoustrack`/`nexttrack` (room cycling).
  - **Closed Sprint Loop (`timerMode: 'focus' | 'break'` + Inline Outcome Wrap):** At `00:00`, `#seal-dispatch` stays open with zero-hostage rewards plus 1-tap Outcome chips (`✓ Shipped` clears goal, `◐ In Progress` retains goal, `→ Next Step` focuses `#intention-input`), `5m Break` (softens audio tone, shows `Break` badge + `Breathe` + `Skip`, strictly awards `0 Embers` / `0 Journal entries`), and `1-Min Breath` auto-start. Outcomes persist on `FocusSessionEntry` and export in Journal Markdown.
  - **12-Week Warm Amber "Quiet Days" Mosaic (`src/visuals/keepsakeShelf.ts`):** DST-safe local calendar SVG mosaic inside **Atelier → Keepsakes** directly below the Cedar Keepsake Shelf, with 4 warm amber luminance steps, month headers, interactive tap/hover readout (`Nov 29 · 45m focused`), and zero streak guilt.
  - **Desktop Chromium `Mini Window` (`src/ui/miniWindow.ts`):** Feature-detected Document Picture-in-Picture (`344×112px`, shortcut `P`) floating room thumbnail, tabular countdown, intention/break label, Audio/Timer/`+5m` controls, and inline `00:00` outcome/break pills. Completely omitted on mobile, Safari, and Firefox; clean `pagehide` lifecycle.
  - **100% Client-Side Sanctuary Postcard PNG (`src/visuals/postcardExport.ts`):** Lives cleanly inside **Atelier → Keepsakes** (`1200×630` Canvas export with deterministic font loading, cover-cropped same-origin room art + lighting wash, active mix stems, Sanctuary Ledger, optional `Blur focus goal` privacy shield, pure Canvas dark gradient fallback if offline image unavailable).
  - **Critical Audio & Engineering Fixes (`egm-design` audit):** Fixed background-tab audio dropouts (`document.hidden` replaced with `minGapMs` guards on Hearth/Chimes/Crickets/Thunder), refactored voice cues to `fetch()` + `decodeAudioData()` (fixes offline Range-header failure & iOS read-only volume), baked seamless equal-power crossfaded stem buffers (`pad`/`hum`), fixed chime/preview `AudioContext.suspend()` races, reconciled Keepsakes/Journal totals on session delete/reset, moved `L/R Pan` & `Reset Mix` into `.mixer-util-bar`, and hardened mobile topbar Row 1 + 2-row centered Mixer footer.
- **Verification (`art-director` PASS + Playwright Wave 3 & Offline `a–g`):**
  - `npm run build` (`tsc --noEmit && vite build`) passes cleanly with 0 errors (`190 kB` / `51 kB` gzip).
  - `uv run tools/verify_e2e.py` passes all desktop (`1440×900`), mobile (`390×844`), Wave 3 assertions (including valid PNG export & bounding-box checks), and offline checks `a–g` with **0 console errors, 0 page errors, 0 failed requests, 0 external network requests**, and zero horizontal overflow.
  - Independent `art-director` returned **`PASS`** on Round 2 across all desktop and mobile screenshots (`01` through `18` in `docs/screenshots/`).

## How to run
```bash
cd "ideas/elsewhere"
npm install
npm run build
npm run preview              # http://127.0.0.1:4173
uv run tools/verify_e2e.py   # Desktop + Mobile + Offline checks (a-g)
```

## Known limitations
- **Safari `storage.persist()`:** Safari does not expose `navigator.storage.persist()` (or returns `false`), so browser-level eviction protection cannot be guaranteed in Safari; About displays `Persistence: Unsupported / Standard` accordingly and shows `Safari: File → Add to Dock` when offline is ready.
- **Room videos offline:** Ambient `.mp4` loops (~4 MB) are intentionally excluded from `offline-manifest.json` to keep the offline download at ~6.1 MB; offline rooms automatically display the crisp illustrated room stills with gentle Ken Burns motion.
