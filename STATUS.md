# Status — 2026-11-29 12:52 CET

## Phase (discovery / build) and what is done
- **Phase:** Shipped to `main` — **Elsewhere v2 + Opt-In Offline Mode + Visual-First Atelier Shop** (`art-director` **PASS**, all offline checks `a–g` verified)
- **Phase 1 & v1.0:** Discovered **Blankie** (24/25 across 83 PH 2025 launches), built 6 style-locked rooms, 3 ambient video loops, 2 Lyria music stems, 4 Gradium voice cues (*Everly*), self-hosted variable fonts (`Fraunces`, `Manrope`, `JetBrains Mono`), and `#mix=` sharing.
- **Elsewhere v2 — Cozy Progression & Visual-First Atelier (Shipped):**
  - **Embers (`✦`) & Canonical Focus Ladder:** `[15, 30, 45, 60]` min chips (`15m → +18`, `30m → +38`, `45m → +60`, `60m → +85` Embers on real timer completion; manual `Log Partial Block` is Journal-only with `0 Embers`). Monotonic **Quiet Days** replace toxic streaks.
  - **9 Sanctuary Seals & `popover="manual"` Dispatch:** Carved SVG medallions (+315 ✦ total) with top-layer Seal Dispatch (`ariaNotify()` + `aria-live` fallback, hover/focus pause, `Atelier` shortcut).
  - **Visual-First Atelier (`<dialog>` Shop & Keepsakes):**
    - Compact zero-prose Sound Layer tiles (4 lazy-initialized Web Audio layers with 12s live `Preview`: **Vinyl Crackle**, **Wind Chimes**, **Night Crickets**, **Distant Thunder** with speed-of-sound lightning sync, routed through headroom trim + safety limiter).
    - 3-column desktop / 2-column mobile tactile **Room Lighting** gel gallery (`Natural Light`, `Candlelight`, `Golden Hour`, `Passing Storm`, `Midnight Aurora`) with 10s live `Preview`.
    - **Living Cedar Keepsake Shelf** (inline SVG vessel per completed block + upper curio ledge) + collapsible non-destructive **Demo & Testing** controls backed by `elsewhere:demo-backup:v1`.
- **Opt-In Offline Mode & PWA Installability (Shipped):**
  - **Build Manifest (`vite.config.ts`):** Generates `dist/offline-manifest.json` (`38` files, `6.08 MB`, excluding `sw.js`, `offline-manifest.json`, and `video/`). Build fails if `./`, `./index.html`, or `./assets/index-*.js` is missing.
  - **Passive Service Worker (`public/sw.js`):** Zero install precaching, zero runtime `cache.put()`, migrates legacy `elsewhere-offline-*` caches on `activate` while preserving `elsewhere-offline-pack-*`, serves cached entries with `ignoreSearch: true` and `./index.html` navigation fallback, and passes through `X-Elsewhere-Network` fetches for fresh manifest checks and downloads.
  - **Offline Manager (`src/offline/offlinePack.ts`):** `enable(onProgress)` downloads in 3 parallel workers, stores manifest in pack cache, verifies 100% completeness before pruning old packs, calls `navigator.storage.persist?.()`, and sets `offlineEnabled: true`; `disable()` clears all `elsewhere-offline-*` caches; idle background check silently updates when `buildId` changes.
  - **UI & Install App:** `Offline: Off / Saving X/Y / Ready ✓ / Missing / Retry` switch in the Mixer footer; honest **Offline Copy** status card in About (status, size, saved time, persistence, video fallback note); PNG icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) in `public/` + `beforeinstallprompt` **Install App** button (visible only when offline status is `ready`) and Safari `File → Add to Dock` hint.
- **Verification (`art-director` PASS + Playwright checks `a–g`):**
  - `npm run build` (`tsc --noEmit && vite build`) passes cleanly with 0 errors.
  - `uv run tools/verify_e2e.py` passes all desktop (`1440×900`), mobile (`390×844`), and offline checks `a–g` with **0 console errors, 0 page errors, 0 failed requests, 0 external network requests**, and zero horizontal overflow.
  - `art-director` returned **`PASS`** across all updated desktop and mobile screenshots (`01` through `16` in `docs/screenshots/`).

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
