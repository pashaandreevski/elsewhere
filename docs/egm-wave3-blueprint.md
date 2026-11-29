# Elsewhere v2.5 (Wave 3) — Daily-Driver Habit & Sanctuary Craft Blueprint

Synthesized from 4 parallel EGM critics (`egm-zoom-out`, `egm-inventive-catalyst`, `egm-comprehension`, `egm-design`) and verified against `modern-web-guidance` (`html`, `content-first-noise-reduction`, `persistent-toast-notifications`, `dialog`, `tabs`).

## 1. Non-Negotiable Sanctuary Guardrails
- **Living Window (≥80% unobstructed):** Zero persistent widgets added to `.stage-spacer` or `.sanctuary-dock`.
- **Zero New Dock Buttons & Zero New Mixer Footer Pills** on both desktop and mobile.
- **Zero Mobile Topbar Expansion:** Desktop-Chromium-only `Mini Window` button is strictly feature-detected (`'documentPictureInPicture' in window && matchMedia('(any-pointer: fine)').matches`) and omitted on mobile, Safari, and Firefox.
- **100% Local & Offline-First:** Zero new npm dependencies, zero accounts, zero external network calls, all `./` relative paths preserved for GitHub Pages subpath hosting.

## 2. Priority 0 — Latent v2 & Offline Bug Fixes (`egm-design` + `egm-comprehension`)
1. **Background Audio Dropouts (`soundEngine.ts`):** Remove `|| document.hidden` from `buildHearth`, `buildChimes`, `buildCrickets`, and `buildThunder`; add `minGapMs` guards via `performance.now()` so background tabs & Document PiP stay alive without wake bursts.
2. **Offline Voice Cues (`soundEngine.ts`):** Decode `./voices/cue_*.ogg` via `fetch(url)` → `ctx.decodeAudioData()` and route through Web Audio (`duckGain` → `limiter`) instead of `new Audio(url)` (bypasses `Range` headers in passive SW and fixes iOS read-only volume).
3. **Seamless Stem Loop (`soundEngine.ts`):** Bake equal-power crossfade once into a seamless `AudioBuffer` in `buildStemOrFallback()` and play via `loopBuffer()` (eliminates pause/resume phase drift).
4. **AudioContext Chime & Preview Races (`soundEngine.ts`):** Clear `suspendTimeoutId` in chime methods, await `ctx.resume()` before scheduling oscillators when suspended, and clear `fadeTimeoutId` inside `previewAtelierChannel()`.
5. **Offline Races & Non-Destructive Async Updates (`main.ts`):** Monotonic `offlineOpId` cancels stale background updates if the user disables Offline Mode; register SW immediately when `document.readyState === 'complete'`; update targeted offline DOM nodes instead of wiping `#ui-root`; preserve `.about-scroll-body` scrollTop and `.pref-pills` scrollLeft in `captureUiState`.
6. **Data Integrity & Micro-Fixes (`storage.ts`, `main.ts`, `atelierDialog.ts`):**
   - `getLocalDateKey()` NaN guard + `YYYY-MM-DD` validation in `loadProgress()`.
   - Recompute `quietDays`, `totalCompletedMinutes`, `completedSessionsCount`, and `longestSessionMinutes` cleanly on session deletion so Keepsakes KPIs, Cedar Shelf, and Quiet Days Mosaic never contradict each other; `Reset Progress` clears `sessions` alongside `progress`.
   - Escape `'` → `&#39;` in `escapeHtml()`/`esc()`; defer `URL.revokeObjectURL` by 10s; restore `0.5` masterVolume when unmuting via `M` from `0`; trigger `awardSealsAndNotify` on loading a custom mix from a newly visited room.
   - Plain-English UX clarity: Atelier Shop unlock buttons (`Unlock · 75 ✦` / `🔒 75 ✦`), topbar `✦ 0 · Atelier` when empty, crisp `.dock-divider`, Mixer `Cues`, `L/R Pan`, `Reset Mix`, compact `Saving X/Y`, hide disabled `Log Partial Block` when timer idle, plain-English `Storage: Protected / Browser-managed` in About (hidden when Off), updated Cedar Shelf caption explaining both shelves.

## 3. Approved Wave 3 Features
1. **OS Media Keys & Now Playing (`src/audio/mediaSessionBridge.ts`):**
   - Lazily generated 1-second digital-zero PCM WAV `Blob` `<audio loop>` started only on `engine.play()` and paused on `engine.pause()` / `fadeOutAndPause()` (preserves `ctx.suspend()` battery savings).
   - Registers `navigator.mediaSession` metadata with resolved local same-origin room artwork and defensive handlers (`play`, `pause`, `stop`, `previoustrack`, `nexttrack` to cycle rooms).
2. **Closed Sprint Loop (`timerMode: 'focus' | 'break'` + Closure Dispatch):**
   - Reuses `#seal-dispatch` (`popover="manual"`): zero-hostage rewards awarded immediately at `00:00`; auto-dismiss paused on session completions so users never lose wrap-up.
   - Inline 1-tap Outcome chips (`Shipped` clears intention, `In Progress` keeps intention, `Next Step` clears & focuses `#intention-input`) + `5m Break` + `1-Min Breath`.
   - `5m Break` mode runs in `.chrono-cluster` with `Break` badge, softer audio tone, `1-Min Breath` & `Skip Break` buttons, and strict economy invariant (**0 Embers, 0 Journal entries**).
   - Optional `outcome` stored on `FocusSessionEntry`, shown in Journal, and exported in Markdown.
3. **12-Week Warm Amber "Quiet Days" Mosaic (`src/visuals/keepsakeShelf.ts` + `atelierDialog.ts`):**
   - Mounted inside **The Atelier → Keepsakes** directly below the Cedar Keepsake Shelf.
   - DST-safe local calendar grid (`new Date(y, m, d - offset)`), 12 weeks × 7 rows (Mon–Sun), 4 warm amber luminance steps, month headers, `Less / More` legend, tap/hover readout line (`Nov 29 · 45m · 1 block` / `Rest day`), zero streak guilt.
4. **Desktop Chromium Document PiP `Mini Window` (`src/ui/miniWindow.ts`):**
   - Desktop-Chromium-only icon button (`#btn-pip`, shortcut `P`) in `.topbar-actions` next to `Zen View`.
   - `336×112px` dark pocket chronometer with self-contained inline styles + resolved font links, room thumbnail + active lighting tint, tabular countdown, intention/break label, hairline progress bar, Audio Play/Pause, Focus Play/Pause, `+5m`, and inline `00:00` outcome/break pills.
   - Clean `pagehide` cleanup on both opener and PiP windows; targeted DOM ref sync (never moves `#ui-root` nodes).
5. **100% Client-Side Sanctuary Postcard PNG (`src/visuals/postcardExport.ts`):**
   - Lives cleanly inside **The Atelier → Keepsakes** (keeps Dock `Share` as 1-click Copy Room Mix Link — zero dock bloat).
   - `1200×630` Canvas export with deterministic `document.fonts.load` timeout guard, same-origin cover-cropped room artwork + lighting wash (pure Canvas dark gradient fallback if offline image unavailable — never SVG data-URI), active sound stems, Keepsake summary, optional `Blur goal` privacy toggle, `toBlob` with `toDataURL` fallback, deferred `revokeObjectURL`, and GPU canvas cleanup.

## 4. Cut / Deferred (YAGNI)
- **CUT:** "Park a Thought" scratchpad in Journal — 3-click friction + to-do creep; replaced cleanly by `Next Step` intention carry-over.
