# Elsewhere — Quiet Living Rooms You Can Hear

A 100% offline, zero-account, audiovisual focus sanctuary and 8-channel ambient sound mixer built with Vite, TypeScript, Web Audio API, self-hosted variable fonts (`Fraunces`, `Manrope`, `JetBrains Mono`), and PWA offline precaching.

> **Load once. Turn off Wi‑Fi. Work.**

---

## Folder Structure

- `src/` — Application code (`main.ts`, `audio/soundEngine.ts`, `visuals/roomScenes.ts`, `data/catalog.ts`, `state/storage.ts`, `styles/main.css`)
- `public/` — Optimized runtime assets (~9.1 MB): 6 illustrated rooms (`rooms/`), 3 ambient video loops (`video/`), 2 Lyria music stems (`audio/`), 4 Gradium voice cues (`voices/`), PWA `manifest.webmanifest`, `icon.svg`, and `sw.js`
- `.github/workflows/deploy.yml` — Ready-to-use GitHub Actions workflow for free GitHub Pages hosting
- `DEPLOY.md` — Step-by-step free deployment guide for GitHub Pages (no custom domain required)
- `docs/` — Product spec, licences, EGM evolution roadmap, analytics plan, LinkedIn post draft, and desktop/mobile QA screenshots
- `research/` — 2025 Product Hunt discovery dataset (`candidates.csv`) and scoring report (`discovery-report.md`)
- `tools/` — Build-time media generation scripts and Playwright E2E + visual QA suite (`verify_e2e.py`)
- `.agents/` — Project-specific Antigravity design skills (`ui-aesthetics`, `design-system`, `product-evolution-loop`) and visual QA rule (`ui-visual-qa.md`)

---

## Run Locally

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # outputs self-contained static PWA into dist/
```

## Deploy Free on GitHub Pages

See **[DEPLOY.md](./DEPLOY.md)** (`.github/workflows/deploy.yml` and `.gitignore` are already configured).

---

## Feedback & Inspiration

- **Feedback:** [pasha.andreevski@gmail.com](mailto:pasha.andreevski@gmail.com) (also available inside the **About Elsewhere** modal)
- **Inspiration:** Independent from-scratch re-engineering inspired by [Blankie](https://blankie.rest) (Product Hunt, May 2025). See [docs/licences.md](./docs/licences.md).
