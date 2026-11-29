# Wave Quality Checklist (Extracted From Real Product Iterations)

Run this checklist automatically during **Stage 4** and **Stage 5** so recurring engineering and visual defects are prevented on Iteration 1 instead of discovered late.

---

## 1. Engineering, Trust & Performance P0 Traps

- **Offline / PWA Honesty:** If the product promises offline use, ship a real `manifest.webmanifest`, `icon.svg`, and `sw.js` precaching the app shell, fonts, images, and audio. Verify zero runtime external network requests in E2E.
- **OS & Browser Shortcut Safety:** Every global `keydown` handler MUST start with `if (e.metaKey || e.ctrlKey || e.altKey) return;` and skip inputs/textareas/contenteditable elements.
- **Control Polarity & State Truth:** Double-check mathematical polarity of filters, toggles, and sliders (e.g., warmth vs. frequency cutoff, mute flag preserving prior volume, voice cues/chimes routed through master gain/mute).
- **Idle CPU & Battery Hygiene:** Suspend `AudioContext` after pause/fade finishes; pause `requestAnimationFrame` loops when `document.hidden` is true or animation is paused.
- **Time & Persistence Integrity:** Use wall-clock timestamps (`Date.now()`) rather than trusting `setInterval` ticks; compute daily buckets in local timezone (never `toISOString().slice(0, 10)` UTC); avoid silently dropping user history at small caps; never let manual logging fabricate elapsed time at `00:00`.
- **DOM Stability & Animation Timing:** Avoid nuking focused inputs or scroll containers with full `innerHTML` re-renders during typing/scrolling; trigger initial CSS scale/transition states after a `requestAnimationFrame` so Cycle 1 animates smoothly instead of snapping.
- **Cross-Browser Native Controls (Modern Web Guidance):**
  - Keep WebKit (`::-webkit-slider-*`) and Firefox (`::-moz-range-*`) range slider pseudo-elements in **separate** CSS rule blocks (never comma-combine vendor pseudo-elements).
  - Center WebKit thumbs explicitly (`margin-block-start: calc((track - thumb) / 2)`), preserve `>= 2rem` pointer/touch hit targets, and provide a visible `:focus-visible` outline (`>= 3:1` contrast).

---

## 2. Visual Craft, Typography & Mobile Ergonomics Traps

- **Responsive Hero Focal Points:** Never rely blindly on `object-position: 50% 50%` on portrait mobile (`390×844`) — define per-scene `--focus-mobile` coordinates so key visual anchors stay centered inside portrait crops.
- **First-Visit Doorway / Modal Clarity:** Hide or dim underlying workspace HUD chrome while a first-visit doorway modal is open; balance short editorial copy (`text-wrap: balance`) and use non-breaking hyphens (`Wi&#8209;Fi`) so compound words never break awkwardly.
- **Single Primary CTA Hierarchy:** Never put two competing full-accent primary buttons side-by-side in the same dock/bar; demote secondary transport controls to tinted glass or outlined rings.
- **No Redundant Desktop/Mobile Controls:** Verify mobile-only compact pickers (e.g., `[45m ▾]`) stay `display: none` at desktop breakpoints (watch CSS specificity order against shared button classes like `.btn-secondary`).
- **Scrollable Horizontal Strips on Mobile:** Use native horizontal scroll-snapping (`scroll-snap-type: x proximity`) PLUS a right-edge `mask-image` fade gradient + `padding-inline-end` so overflowing pills dissolve smoothly instead of getting sliced mid-letter.
- **Drawer & Bottom-Sheet Ergonomics (`390×844`):**
  - Include a visual grab handle on mobile bottom sheets and a generous `>= 40×40px` close control.
  - Use a flex column with a **scrollable middle body** and **pinned footer** so footer toggles are never clipped off-screen.
  - Stack dense slider rows into clean 2-row cards on mobile so labels never truncate and faders keep generous drag width.
  - Wrap desktop drawers tightly around content (`max-height` rather than fixed full-height bottom anchoring) to avoid dead empty voids.
- **Visual Signal vs. Noise:** Dim inactive `0%` slider thumbs (`.is-zero`) so active channels pop immediately; keep toggle labels consistent (`Voice: Off`, `Motion: On`); keep resting text inputs soft so they don't compete with primary CTAs; give expanding animations (like breathing orbs) ample stage clearance and cycle progress dots.

---

## 3. Reusing This Skill Across Future Projects

This skill lives inside the current project at `.agents/skills/product-evolution-loop/`. To make it available across **all** future Antigravity workspaces automatically, copy the entire `product-evolution-loop/` directory into your global skills folder:

```bash
cp -R ".agents/skills/product-evolution-loop" "$HOME/.gemini/antigravity/skills/product-evolution-loop"
```
