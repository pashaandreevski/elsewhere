---
name: product-evolution-loop
description: >-
  Autonomous multi-iteration product evolution engine that transforms an initial
  MVP or prototype into a polished, craft-grade product without manual
  hand-holding. Use when the user asks to iterate on a built product, run a full
  audit-redesign-polish cycle, execute the next evolution wave, or systematically
  upgrade UX, copy, architecture, typography, and visual craft until an
  independent Art Director approves.
---

# Autonomous Product Evolution Loop

Run this end-to-end procedure to turn a working v1 MVP into a deeply crafted, verified product across structured waves — combining adversarial product critique, engineering bug-hunting, expressive typography/UI craft, automated browser verification, and visual review until `PASS`.

## Operating Principles

1. **Work autonomously inside the project root.** Where a creative or architectural trade-off arises, select the recommended default, log the decision in `STATUS.md`, and continue. Pause for user input only on irreversible external actions (publishing, deleting user data, paid spend, or final brand renaming when asked to propose options).
2. **Protect the core moat.** Before changing anything, identify what already delights users (artwork, audio engine, local-first privacy, speed) so refactors elevate rather than dilute it.
3. **Trust before polish.** Fix 100% of verified P0 functional, privacy, battery, accessibility, and cross-browser bugs before chasing cosmetic flourishes.
4. **Evidence over vibes.** Every critique must reference real files/lines or live rendered pixels; no UI iteration is done until automated E2E checks pass with zero errors AND the independent `art-director` subagent returns **`PASS`**.

---

## Pre-Flight: Detect Mode & Existing State

Before starting Stage 0, inspect the workspace quickly:
- Identify stack, package manager, build/dev scripts, and existing `docs/` / `.agents/` artifacts.
- Check whether a current evolution roadmap already exists (e.g., `docs/egm-product-evolution.md`).
  - **Fresh MVP (no roadmap yet):** Run **Stages 0 → 6** in order (executing Wave 1 by default).
  - **Next Wave requested (e.g., "run Wave 2" or "keep iterating"):** Start at **Stage 0** (verify current baseline), skip **Stage 1** if the roadmap is still fresh and valid, and run **Stages 2 → 6** for the target Wave.
  - **Continuous / overnight mode (e.g., paired with `/goal`):** Execute Wave 1 → Wave 2 → Wave 3 sequentially, completing the full Stage 5 `art-director` `PASS` gate after each Wave before advancing.

---

## Stage 0 — Baseline Reality Capture

1. Build the project and verify the current bundle compiles cleanly.
2. Render the live built output in headless Chrome / Playwright (or Chrome DevTools MCP) at **both** viewports:
   - Desktop: `1440×900`
   - Mobile: `390×844`
3. Capture baseline screenshots of the initial entry view, primary workspace, and main drawer/modal states.
4. Log baseline health: console errors, uncaught page errors, failed network requests, unintended external requests, and mobile horizontal overflow (`scrollWidth > innerWidth`).

---

## Stage 1 — Multi-Perspective Adversarial Critique (EGM Goldfish Swarm)

Never rely on a single agreeable self-review. Launch **4 independent read-only critics in parallel** (via `invoke_subagent`), passing them the repo path and baseline screenshot paths:

1. **`egm-zoom-out`** — *Skeptical Minimalist Architect:* what to subtract, simplify, unblock, and keep out of scope (YAGNI).
2. **`egm-inventive-catalyst`** — *TRIZ Creative Problem Solver:* resolve contradictions without compromise; invent "Whoa" moments, live sensory feedback, and zero-backend organic sharing/serendipity loops.
3. **`egm-comprehension`** — *Naive First-Time User:* audit with zero assumed context; expose silent cold-start cliffs, insider jargon, backwards labels, deceptive badges, and dead-end flows.
4. **`egm-design`** — *Hostile Systems & Engineering Critic:* hunt real P0 bugs in code (offline claims vs. Service Worker, hotkey collisions, audio/timer/state desyncs, idle CPU/battery leaks, timezone/storage bugs, cross-browser CSS breaks).

Then invoke **`egm-synthesizer`** to deduplicate and compile **`docs/egm-product-evolution.md`** with:
- Unanimous/high-consensus themes (3/4 or 4/4 convergence)
- Verified P0 bug list (grounded in `file:line`)
- Creative tensions with explicit recommended defaults
- **3-Wave Evolution Roadmap** (Wave 1: Instant "Whoa" + Trust Fixes; Wave 2: Daily-Driver Retention; Wave 3: Craft & Sensory Moat) + YAGNI guardrails.

> See [references/subagent-prompts.md](./references/subagent-prompts.md) for exact copy-paste briefs for all 5 EGM roles.

---

## Stage 2 — Positioning, Copy & Measurement Gate

Before writing feature code for the current Wave:
1. **Positioning & Incumbent Stress-Test:** Write or update `docs/product-audit-and-positioning.md` contrasting the product sharply against the real incumbent alternative (attention tax, control, privacy/offline reliability, workflow fit).
2. **Universal Front Door, Power-User Pocket:** Strip internal/niche jargon from primary navigation, headers, and controls. Keep power-user workflows (exports, shortcuts, customization) one click deeper.
3. **Privacy-First Analytics Plan (Optional, Zero Runtime Creep):** If preparing for public launch, document a cookieless, env-gated event taxonomy + North Star Metric in `docs/analytics-plan.md` without adding telemetry to local/offline builds.

---

## Stage 3 — Aesthetic, Typography & Platform Standards Upgrade

Elevate the UI far beyond generic dark-mode/SaaS AI templates:
1. **Project Design Rules:** Read `.agents/skills/ui-aesthetics/SKILL.md` and `.agents/skills/design-system/SKILL.md`. If running in a brand-new repository where they do not exist yet, create them from the codebase's real tokens and an intentional material metaphor.
2. **External Grounding:**
   - Query **Mobbin** (`search_screens` / `search_flows`) for 2–3 real shipped pattern references. If Mobbin returns a plan/auth error, do **not** retry — note it once cleanly and rely on Modern Web Guidance + `art-director`.
   - Query **Modern Web Guidance** (`modern-web-guidance`) for every non-trivial interactive UI primitive you touch (e.g., `slider`, `navigation-drawer`, `dialog`, `progress-ring`, `natural-interactions`, `accessibility`).
3. **Typography & Design Brief:** Upgrade away from generic default fonts to an expressive self-hosted variable font pairing (Display + UI Sans + Tabular Mono). Commit to a 5-line Design Brief (Mood, Compositional Focus, Font Pairing, Single Adaptive Accent, Motion Character) and enforce the Anti-AI-Cliché Ban List.

---

## Stage 4 — Wave Execution (P0 Fixes First → High-Impact Features)

Execute the target Wave cleanly:
1. **Fix 100% of verified P0 bugs first** — verify every fix against [references/wave-checklist.md](./references/wave-checklist.md).
2. **Implement the Wave's core product & UX upgrades** (layout hierarchy, first-visit doorway, sensory coupling, zero-backend sharing, mobile ergonomics, real offline PWA precaching when offline is promised).
3. **Update or create an automated E2E verification script** (e.g., `tools/verify_e2e.py` using Playwright against the real production `dist/` server) that exercises core flows on BOTH `1440×900` desktop and `390×844` mobile, asserts zero errors/external calls/overflow, and saves fresh screenshots for every key screen state.

---

## Stage 5 — Adversarial Visual QA Loop (`art-director` Until `PASS`)

Follow `.agents/rules/ui-visual-qa.md` strictly:
1. Run production build (`npm run build` or equivalent) and execute the automated E2E + screenshot capture script. Confirm:
   - **0 console errors**, **0 uncaught page errors**
   - **0 failed HTTP requests**, **0 unexpected external requests**
   - **0 horizontal overflow** at `390×844` mobile
2. Audit accessibility & contrast (`a11y-debugging` checklist: semantic landmarks, `aria-*`, `:focus-visible`, keyboard `Tab`/`Esc`, WCAG AA contrast over artwork, `prefers-reduced-motion`).
3. Define (if not yet defined in the session) and invoke the read-only **`art-director`** subagent using the ruthless rubric in [references/subagent-prompts.md](./references/subagent-prompts.md). Pass exact absolute paths to ALL fresh desktop and mobile screenshots plus the screen goals.
4. **Loop until `PASS` (max 3 rounds):**
   - If `art-director` returns **`NEEDS REVISION`**, fix **every `P0`** and every high-leverage **`P1`** item, rebuild, re-run E2E + screenshot capture, and send the updated screenshots back to the **same** `art-director` subagent (`send_message`) so it verifies fixes directly against its prior critique.
   - Only exit Stage 5 when `art-director` returns **`PASS`** (or after 3 full iterations, explicitly documenting any remaining non-blocking trade-off).

---

## Stage 6 — State Sync & Wave Handoff

1. Update `STATUS.md`, `docs/licences.md` (fonts/assets/tooling), and `.agents/skills/design-system/SKILL.md` if tokens or components evolved.
2. Re-verify clean build & zero-error E2E after the very last edit.
3. Deliver a concise summary linking directly to:
   - Shipped Wave changes & P0 fixes verified
   - `art-director` visual QA rounds & final `PASS` screenshots
   - Local preview URLs and the recommended next Wave trigger (or automatically loop to the next Wave if running in continuous multi-wave mode).
