# UI Visual QA & Art-Director Review Gate

This rule applies to **every** task that creates, edits, or refactors UI markup, CSS, typography, layout, or visual states in Elsewhere.

## Mandatory Verification Loop (Do Not Mark UI Done Without Passing)

1. **Build & Render in Real Browser (Chrome / Playwright)**
   - Verify TypeScript compilation and static bundle (`npm run build`) with zero build errors.
   - Open the rendered app in headless Chrome / Chrome DevTools and confirm:
     - **0 console errors** and **0 uncaught page errors**
     - **0 failed HTTP requests** and **0 unexpected external network requests** (100% offline guarantee)
   - Capture fresh screenshots at BOTH viewports:
     - **Desktop:** `1440×900` (initial doorway/sanctuary view, active workspace with drawer open, mobile-equivalent modals/states)
     - **Mobile:** `390×844` (portrait sanctuary view + open mixer drawer/sheet)

2. **Accessibility & Contrast Audit (`a11y-debugging` checklist)**
   - Verify semantic landmarks (`header`, `nav`, `main`, `dialog`), accessible labels (`aria-label`, `aria-expanded`, `aria-pressed`), keyboard reachability (`Tab`, `Esc`, `:focus-visible` ring), and zero horizontal overflow on `390px` mobile.
   - Verify text and interactive control contrast (WCAG AA ≥ 4.5:1 for normal text, ≥ 3:1 for large display text/controls) over live room artwork, plus `prefers-reduced-motion` support.

3. **Invoke `art-director` Subagent**
   - Ensure the read-only `art-director` subagent is defined (via `define_subagent` if not yet present in the session).
   - Pass `art-director` the exact absolute paths to the fresh desktop (`1440×900`) and mobile (`390×844`) screenshots along with the screen goal and brief.
   - `art-director` evaluates:
     1. 2-second visual hierarchy & focal point
     2. Typography, spacing rhythm, alignment & polish
     3. Tactile expressiveness (anti-AI-cliché bar)
     4. Contrast, legibility & mobile ergonomics
   - `art-director` returns a strict verdict: **`PASS`** or **`NEEDS REVISION`** with prioritized fixes.

4. **Iterate Until `PASS` (Max 3 Iterations)**
   - If the verdict is **`NEEDS REVISION`**, fix every `P0` (and high-leverage `P1`) issue, rebuild, recapture desktop + mobile screenshots, and re-run `art-director`.
   - Do **not** present the UI work as complete until `art-director` issues **`PASS`** (or 3 iterations are completed and any remaining trade-off is logged clearly).
