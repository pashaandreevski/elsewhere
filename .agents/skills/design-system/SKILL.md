---
name: design-system
description: >-
  Living design system and token reference for Elsewhere (Vite + TypeScript +
  custom CSS + self-hosted variable OFL fonts). Activate when styling, extending,
  or auditing Elsewhere components so every surface, font, slider, and modal
  feels like one cohesive tactile instrument.
---

# Elsewhere Design System

## Stack & Dev Runtime
- **Framework:** Vite 6 + strict TypeScript (`src/main.ts`, zero UI framework overhead)
- **Styling:** Custom CSS design tokens in `src/styles/main.css`
- **Fonts (100% Self-Hosted Variable OFL via Fontsource — zero external CDN requests):**
  - `--font-display`: `'Fraunces Variable', Georgia, serif` — optical-size soft editorial serif (`font-variation-settings: "SOFT" 70, "WONK" 1`) for Sanctuary titles, modal headings, and poetic display copy.
  - `--font-sans`: `'Manrope Variable', -apple-system, sans-serif` — sculptural geometric sans for UI labels, navigation pills, and body text.
  - `--font-mono`: `'JetBrains Mono Variable', ui-monospace, monospace` — tabular-numeral mono (`font-variant-numeric: tabular-nums`) for chronometer readouts, durations, and acoustic percentages.
- **Dev Server:** `npm run dev` (Vite HMR on `http://127.0.0.1:5173`) · **Build:** `npm run build` (`dist/`).

## Core Surface & Color Tokens (`src/styles/main.css`)
- **Canvas Ground:** `--bg-deep: #080a0f`
- **Anodized Glass Chassis:**
  - `--chassis`: `linear-gradient(165deg, rgba(24, 27, 36, 0.78) 0%, rgba(12, 14, 20, 0.86) 100%)`
  - `--chassis-strong`: `linear-gradient(165deg, rgba(28, 31, 42, 0.93) 0%, rgba(11, 13, 19, 0.96) 100%)`
- **Recessed Wells:** `--well: rgba(5, 7, 11, 0.62)`, `--well-deep: rgba(3, 5, 8, 0.8)`
- **Specular Hardware Rims:** `--rim-top: rgba(255, 246, 232, 0.18)`, `--rim-side: rgba(255, 240, 218, 0.09)`, `--rim-bright: rgba(255, 234, 200, 0.32)`
- **Ink Hierarchy (WCAG AA+ over `--chassis`):**
  - `--text: #f8f3eb` (primary)
  - `--text-muted: rgba(248, 243, 235, 0.72)` (secondary)
  - `--text-soft: rgba(248, 243, 235, 0.50)` (micro-labels / placeholders)
- **Dynamic Room Accent (`--accent`):** Swaps per active room (`#e7a968` Kyoto Study, `#e9965b` Alpine Cabin, `#7db4d8` Coastal Loft, `#98c79d` Glasshouse, `#e3a598` Cloud Library, `#8dc4b5` Moss Courtyard).
- **Per-Stem Acoustic Accents (`--ch-accent`):** Rain `#7bb0df`, Hearth `#e79e63`, Ocean `#5ea4be`, Café `#d2ae82`, Wind `#8ec0ac`, Lo-Fi `#e0ad86`, Focus Hum `#a899d6`, Brown Noise `#b3a392`.

## Geometry, Spacing & Motion
- **Radii:** `--radius-xl: 26px` (drawers/modals), `--radius-lg: 18px` (recessed wells), `--radius-md: 13px` (channel rows/inputs), `--radius-sm: 10px` (chips/pads), `999px` (floating docks & pills).
- **Motion Curve:** `--spring: cubic-bezier(0.22, 1, 0.36, 1)` (180–260ms tactile interactions; 320–420ms drawer/backdrop crossfades). Always honor `@media (prefers-reduced-motion: reduce)`.

## Reusable Component Primitives
1. **Living Sanctuary Stage (`.sanctuary-stage`):** Full-bleed architectural art/video + audio-coupled Canvas weather + circadian/warmth lighting wash. Must occupy ≥70% of desktop viewport unobstructed by default.
2. **Floating Sanctuary Dock (`.sanctuary-dock`):** Bottom-center frosted pill housing Play/Pause, active place + chronometer, inline Intention, quick duration chips, `Mixer` drawer trigger, `✦ Surprise`, `Share`, and `Zen`.
3. **Slide-Out Studio Drawer (`.studio-drawer`):** Right-anchored tactile hardware drawer (`420px` desktop, bottom sheet on mobile) for the 8-stem acoustic console, Saved Mixes, and Focus Journal.
4. **Tactile Hardware Fader (`input.tactile-fader`):** Filled luminous groove (`--fill`, `--fader-color`) + machined vertical pill thumb (styled for both WebKit and Firefox `::-moz-range-*`) + crisp `:focus-visible` ring.
5. **Backlit Acoustic Pad (`.channel-pad`):** `36×36px` tactile icon button (`40×40px` min touch area on mobile) that glows softly when active and sits matte when off.

## Extension Rules
- Never hardcode hex accents in component CSS; derive tints/glows via `color-mix(in srgb, var(--accent) X%, transparent)`.
- Keep all overlays dismissible via `Esc`, outside click, or explicit close button, with visible `:focus-visible` outlines.
- Test every new component across at least 2 contrasting room palettes (warm amber *Alpine Cabin* and cool jade *Moss Courtyard*) at both `1440×900` and `390×844`.
