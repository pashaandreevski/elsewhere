# Elsewhere v2 — Cozy Progression & Atelier Blueprint

> **Product Evolution v2 Override:** Explicitly supersedes the v1 anti-gamification constraint in `docs/egm-product-evolution.md`. Synthesizes 4 independent EGM critiques (`egm-zoom-out`, `egm-inventive-catalyst`, `egm-comprehension`, `egm-design`) to bring Forest-inspired cozy craft progression to Elsewhere while protecting its core moat (≥75% open living window, 100% offline `localStorage`, zero accounts, zero casino noise, zero toxic streaks).

---

## 1. 5-Line Design Brief (`ui-aesthetics`)
- **Mood:** *Kyoto cedar & brushed brass atelier* — warm, tactile, Forest-inspired craft that invites daily return without guilt or arcade noise.
- **Compositional Focus:** The living architectural sanctuary remains ≥75% unobstructed. Progression enters through **one** quiet brass-rimmed **Embers** pill (`✦ 0`) in `.topbar-actions` opening **The Atelier** native `<dialog>`, keeping the Studio Drawer clean at 3 tabs (`Mixer | Saved | Journal`).
- **Typographic Pairing:** Self-hosted `Fraunces Variable` italic display titles, `Manrope Variable` crisp UI sans, and `JetBrains Mono Variable` tabular numerals for balances, timers, and earn tables.
- **Color Accent:** Adaptive active room `--accent` + warm brass Ember highlights + per-stem acoustic hues for unlocked layers.
- **Motion Character:** Tactile spring detents (`cubic-bezier(0.22, 1, 0.36, 1)`), subtle atmospheric lighting washes, zero confetti/strobes, strictly honoring both `prefers-reduced-motion: reduce` and in-app `Motion: Still`.

---

## 2. Cohesive Brand Triad & Economy Math

- **Currency:** **Embers (`✦`)** — warm, tactile, culturally universal, connects brass lamplight, stone hearth, and dusk lanterns.
- **Achievements:** **Sanctuary Seals** — 9 embossed wax-and-brass medallions with bespoke inline SVG crests.
- **Shop & Showcase:** **The Atelier** — two spacious tabs: **`Shop`** (Rare Sound Layers & Atmospheric Lighting with live 12s previews) and **`Keepsakes`** (Living Cedar Keepsake Shelf of session lanterns + 9-Seal Ledger).
- **Non-Toxic Cadence:** **Quiet Days** — monotonic count of unique local calendar days with ≥1 completed session. Never resets to zero; zero withered trees or streak guilt.

### Canonical Focus Ladder & Session Payouts
Standardized across all 6 rooms (`[15, 30, 45, 60]` min chips; manual partial logs remain Journal-only with `0 Embers` to prevent farming):

| Completed Block | Base | Depth Bonus | **Total Embers** | Lantern Lit on Cedar Shelf |
| --- | ---: | ---: | ---: | --- |
| **15m** | 15 | +3 | **+18 ✦** | Brass Tea-Light |
| **30m** | 30 | +8 | **+38 ✦** | Beeswax Taper |
| **45m** | 45 | +15 | **+60 ✦** | Fluted Storm-Lantern |
| **60m** | 60 | +25 | **+85 ✦** | Kyoto Stone Lantern |

### 9 Sanctuary Seals (One-Time Bonuses = 315 Embers)
1. **First Ember** — Complete your first focus session (`+15 ✦`)
2. **Quarter-Hour Stillness** — Complete a 15m+ focus block (`+20 ✦`)
3. **Half-Hour Cadence** — Complete a 30m+ focus block (`+30 ✦`)
4. **Deep Study** — Complete a 45m+ focus block (`+40 ✦`)
5. **Full-Hour Devotion** — Complete a 60m+ focus block (`+55 ✦`)
6. **Room Wanderer** — Visit all 6 architectural rooms (`+25 ✦`, persisted across reloads)
7. **Mix Alchemist** — Save your first custom mix (`+20 ✦`)
8. **Three Hours Gathered** — Accumulate 180 completed focus minutes (`+45 ✦`)
9. **Keeper of the Sanctuary** — Accumulate 600 completed focus minutes (`+65 ✦`)

### Atelier Unlock Catalog (Total = 675 Embers · 100% Procedural / 0 KB External Assets)
- **Rare Procedural Web Audio Layers (lazy-initialized on first use/preview):**
  1. **Vinyl Crackle** (`45 ✦`) — Pre-baked seamless 10s 33⅓ RPM surface warmth & micro-pops (zero `setInterval` churn).
  2. **Temple Wind Chimes** (`75 ✦`) — D-major pentatonic brass fūrin harmonics (`1 : 2.756 : 5.404`) harmonically locked to Warm Lo-Fi.
  3. **Night Crickets** (`95 ✦`) — Dual-colony stereo stridulation softly filtered outside the glass.
  4. **Distant Thunder** (`120 ✦`) — Speed-of-sound horizon rumble synced with indirect window sheet-lightning.
- **Atmospheric Lighting Modes (+ free Natural Light default, layered at `z-index: 4` beneath `.sanctuary-vignette` at `z-index: 5`):**
  1. **Candlelight Study** (`40 ✦`) — Warm 2200K tallow radial wash + slow golden dust motes.
  2. **Golden Hour** (`70 ✦`) — Diagonal rose-gold sunbeams sweeping lazily across the room.
  3. **Passing Storm** (`105 ✦`) — Deep indigo twilight grade + slanted window mist + thunder-synced indirect flash (suppressed under reduced motion).
  4. **Midnight Aurora** (`125 ✦`) — Translucent emerald/cyan/violet upper northern veil + subtle pinprick stars.

---

## 3. Verified Engineering Invariants (`egm-design` + `modern-web-guidance`)
1. **Share Hash & Legacy Storage Compatibility:** `CHANNELS` keeps original 8 stems at indices `0..7` and appends the 4 Atelier stems at `8..11`. `decodeShareHash()` accepts 8 or 12 channel payloads, normalizes missing keys to `0`, and clamps non-owned Atelier channels to `0` on load.
2. **Audio Safety & Battery Hygiene:** Add a `0.72` pre-bus headroom trim + fast brickwall limiter (`threshold: -1.5 dB`, `ratio: 20`, `attack: 0.002s`) before `ctx.destination`; re-suspend `AudioContext` after one-shot completion/seal chimes when ambient audio is paused; lazily synthesize Atelier channel graphs only when level > 0 or previewed.
3. **WCAG AA Contrast & Motion Compliance:** Cap lighting overlay opacity (`<= 0.28`) below `.sanctuary-vignette`; keep readable copy at `--text` / `--text-muted`; gate all CSS/Canvas animations with both `prefers-reduced-motion: reduce` and `.motion-off`.
4. **Modern Web Platform Primitives:**
   - **The Atelier Modal:** Native `<dialog>` (`showModal()`, `closedby="any"` + pointer fallback for Safari, `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop`).
   - **Atelier Tabs:** Accessible `role="tablist"` / `role="tab"` (`aria-selected` + border underline shape indicator, never color alone) / `role="tabpanel"`.
   - **Seal & Reward Dispatch Notification:** Persistent top-layer `popover="manual"` inside a dedicated `<div role="region" aria-label="Sanctuary notifications">` outside `#ui-root`, announcing text via `ariaNotify()` (with `aria-live="polite"` fallback), explicit Close (`popovertargetaction="hide"`), hover/focus pause, and clean multi-seal summary.
5. **Non-Destructive Demo Progression:** Collapsible `Demo & Preview` controls in The Atelier footer & About modal snapshot real `localStorage` into `elsewhere:demo-backup:v1` on first demo action (`Simulate 30m`, `Simulate 60m`, `+150 Embers`, `Restore Real Progress` / `Reset Progress`).
