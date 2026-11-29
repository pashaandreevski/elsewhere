# Elsewhere — Quiet Living Rooms You Can Hear

A zero-account, private audiovisual focus sanctuary with an 8+4 channel Web Audio mixer, cozy craft progression (**Embers**, **The Atelier**, **Cedar Keepsake Shelf**, **Sanctuary Seals**), self-hosted variable fonts (`Fraunces`, `Manrope`, `JetBrains Mono`), and an **opt-in Offline mode** for laptops without Wi‑Fi.

> **Step into a quiet room. Toggle Offline in the Mixer whenever you want to work without Wi‑Fi.**

---

## Opt-In Offline Mode

Elsewhere does **not** cache assets automatically on first visit. When you want to work on a flight, train, or café without Wi‑Fi:

1. Open **Mixer** and click **`Offline: Off`** (or open **About → Save for Offline**).
2. Elsewhere downloads a verified local copy (~6 MB: app shell, fonts, 6 room illustrations, audio stems, and voice cues; room videos are excluded and smoothly fall back to illustrated stills with gentle motion offline).
3. Click **`Offline: Ready ✓`** anytime to remove the cached copy, or click **`Install App`** in About once offline mode is ready.

---

## Folder Structure

- `src/` — Application code (`main.ts`, `audio/soundEngine.ts`, `visuals/roomScenes.ts`, `visuals/keepsakeShelf.ts`, `ui/atelierDialog.ts`, `offline/offlinePack.ts`, `data/catalog.ts`, `data/atelier.ts`, `state/storage.ts`, `styles/main.css`)
- `public/` — Runtime media, passive `sw.js`, `manifest.webmanifest`, SVG + PNG PWA icons (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`)
- `.github/workflows/deploy.yml` — Automated GitHub Actions workflow for GitHub Pages hosting
- `DEPLOY.md` — Deployment & smoke-test guide
- `docs/` — Product spec, licences, EGM blueprints, and desktop/mobile QA screenshots
- `tools/` — Media scripts and Playwright E2E + offline verification suite (`verify_e2e.py`)

---

## Run Locally

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # outputs static PWA + offline-manifest.json into dist/
npm run preview  # http://127.0.0.1:4173
```

## Deploy Free on GitHub Pages

See **[DEPLOY.md](./DEPLOY.md)** (`.github/workflows/deploy.yml` and `.gitignore` are already configured).

---

## Feedback & Inspiration

- **Feedback:** [pasha.andreevski@gmail.com](mailto:pasha.andreevski@gmail.com) (also available inside **About Elsewhere**)
- **Inspiration:** Independent from-scratch re-engineering inspired by [Blankie](https://blankie.rest) (Product Hunt, May 2025). See [docs/licences.md](./docs/licences.md).
