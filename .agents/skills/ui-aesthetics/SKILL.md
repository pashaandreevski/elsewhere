---
name: ui-aesthetics
description: >-
  Expressive, anti-cliche UI/UX craft workflow for Elsewhere. Activate BEFORE
  designing or refactoring any screen, overlay, drawer, or visual component to
  ensure Mobbin reference grounding, Modern Web Guidance compliance, bespoke
  design briefs, tactile craft, and zero generic AI design patterns.
---

# Expressive UI Aesthetics Workflow

Use this skill before building or redesigning any user-facing screen or interactive component in Elsewhere.

## Mandatory Pre-Implementation Sequence

1. **Ground in Real Shipped Patterns (Mobbin)**
   - Consult Mobbin (`search_screens`, `search_flows`, or `search_sections` via `mobbin_mobbin`) to pull **2–3 relevant real-world references** matching the screen or interaction (e.g., ambient audio players, tactile mixers, calm focus timers, floating docks, slide-out drawers).
   - Study spacing rhythm, contrast over imagery, touch targets, and progressive disclosure — never clone a single app; synthesize patterns into Elsewhere's identity.

2. **Consult Modern Web Platform Standards (`modern-web-guidance`)**
   - Run `npx -y modern-web-guidance@latest search "<pattern>"` and `retrieve` relevant guides before writing CSS/HTML/DOM logic (e.g., `slider`, `navigation-drawer`, `progress-ring`, `dialog`, `natural-interactions`, `accessibility`, `color`).
   - Apply native web platform primitives and required fallbacks (including Firefox `::-moz-range-*`, `prefers-reduced-motion`, `:focus-visible`, and `@starting-style` where appropriate).

3. **Write a 5-Line Design Brief Before Coding**
   - **Mood:** Emotional tone and material metaphor (e.g., *Kyoto cedar & brushed studio hardware in twilight*).
   - **Compositional Focus:** What owns 70%+ of the viewport (always the living architectural sanctuary, never walls of forms).
   - **Typographic Pairing:** Expressive display serif + sculptural sans + tabular mono (see `design-system`).
   - **Color Accent:** Single room-driven luminous accent (`--accent`) + per-stem acoustic hues — never rainbow clutter.
   - **Motion Character:** Springy tactile detents (`cubic-bezier(0.22, 1, 0.36, 1)`), calm atmospheric transitions, instant pause under `prefers-reduced-motion`.

## Strict Anti-AI-Cliché Ban List
- **NO** generic purple/indigo-to-cyan SaaS gradients.
- **NO** walls of identical flat dark rounded boxes with 1px gray borders covering the hero visual.
- **NO** unstyled browser default `<input type="range">` or flat generic checkboxes.
- **NO** empty gray skeleton/placeholder rectangles — use generated artwork (`gemini-nano-banana-2.1` / `image-generator`), real SVG icons, or live atmospheric Canvas shaders.
- **NO** unexplained developer/audio jargon (`OFFLINE`, `Pan`, `PRD Sprint`, raw Markdown syntax) in primary navigation.
- **NO** missing interactive states: every control MUST define crisp `hover`, `:focus-visible`, `active` (tactile press), `disabled`, `empty`, and `loading`/`error` fallback states.

## Craft Checklist
- **Typographic Hierarchy:** Editorial contrast between large optical-size serif titles (italic accents where poetic), clean wide-tracked micro-labels, and tabular-numeral mono readouts.
- **Breathing Room & Rhythm:** Generous outer padding, clear visual grouping via recessed wells (`--well`) vs. elevated specular rims (`--rim-top`), zero accidental 2-row header wrapping.
- **Tactile Delight:** Specular top-edge catch-lights, luminous active fader tracks, backlit acoustic pads, subtle press compression (`scale(0.96)`), and live visual feedback when sound parameters move.
