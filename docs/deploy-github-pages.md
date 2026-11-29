# Free Deployment Plan — Elsewhere (GitHub Pages & Alternatives)

**Elsewhere** is a 100% static Vite + TypeScript PWA (`dist/` = ~13 MB, `public/` = ~9.1 MB, zero backend, zero runtime API keys). It is **already configured for subpath hosting** (`vite.config.ts` uses `base: './'`, and all rooms, videos, stems, voices, `sw.js`, and `manifest.webmanifest` use relative `./` paths).

---

## Recommended Option: GitHub Pages (100% Free, Zero Custom Domain Needed)

- **URL:** `https://<your-github-username>.github.io/elsewhere/`
- **Cost:** \$0 forever (public repo; GitHub Pages soft limit is 1 GB site / 100 GB bandwidth per month — Elsewhere's `dist/` is **13 MB**, so it easily fits).
- **HTTPS & PWA:** Automatic free HTTPS via `github.io`, so Service Worker offline caching, Web Audio, Clipboard Copy, and `#mix=` sharing work out of the box.
- **No build artifacts in git:** GitHub Actions runs `npm ci && npm run build` automatically on every push to `main` and publishes `dist/`.

### Step-by-Step Launch Plan (10 Minutes)

#### Step 1 — Keep the Repo Lean & Safe Before First Commit
Make sure `.gitignore` excludes secrets and the 65 MB of raw unoptimized generation files in `assets/` (the optimized production media already lives in `public/` at 9.1 MB):

```gitignore
.env
node_modules/
dist/
.DS_Store
__pycache__/
*.pyc
# Raw source renders (65 MB) — optimized runtime media lives in public/ (9.1 MB)
assets/rooms/
assets/style-lock/
assets/video/
assets/audio/
assets/voices/
```

*(Double-check `git status` before pushing so `.env` is NEVER staged!)*

#### Step 2 — Add Automated GitHub Actions Workflow
Create `.github/workflows/deploy.yml` inside the project root:

```yaml
name: Deploy Elsewhere to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deployment
        uses: actions/deploy-pages@v4
```

#### Step 3 — Push to a New Public GitHub Repo (`elsewhere`)
```bash
cd "elsewhere"
git init -b main
git add .
git status   # verify .env is NOT listed
git commit -m "Launch Elsewhere v1 — offline audiovisual focus sanctuary"
gh repo create elsewhere --public --source=. --remote=origin --push
# (Or create `elsewhere` manually on github.com and push via `git remote add origin ... && git push -u origin main`)
```

#### Step 4 — Enable GitHub Pages (One Click)
1. Open your repo on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Wait ~45 seconds for the `Deploy Elsewhere to GitHub Pages` workflow to turn green.
4. Open `https://<your-github-username>.github.io/elsewhere/`!

#### Step 5 — Post-Deploy Smoke Test (2 Minutes)
- Open the live URL in Incognito → click **Step Inside & Listen** → verify audio + video play and Cache Storage has **0** `elsewhere-*` caches (opt-in offline).
- Open **Mixer** → click **`Offline: Off`** → wait for **`Offline: Ready ✓`** (~6 MB) → confirm **0 404s** and **0 external requests** in Network.
- Toggle **Offline** + **Disable cache** in DevTools → reload the page → confirm **Elsewhere** boots cleanly from `elsewhere-offline-pack-*` (videos fall back to illustrated stills).
- Click **Share**, paste the `#mix=...` URL in a new tab, and confirm it restores your room & mix.
- Click **About → Offline Copy / Send Feedback** and confirm offline details and `pasha.andreevski@gmail.com` work.

---

## Free Zero-Domain Alternatives (If You Ever Outgrow GitHub Pages)

| Host | Free URL | Best Reason to Switch | Trade-Off vs. GitHub Pages |
|---|---|---|---|
| **GitHub Pages** *(Best start)* | `<user>.github.io/elsewhere/` | Zero extra accounts, lives right inside your GitHub repo, 1-file workflow | 100 GB/mo soft bandwidth cap (fine for ~7,500 full cold visits/mo; Service Worker caches repeat visits locally) |
| **Cloudflare Pages** | `elsewhere.pages.dev` *(or similar)* | **Unlimited free bandwidth** (great if a LinkedIn/PH post goes viral!) + root `/` URL + instant GitHub auto-deploy | Needs a free Cloudflare account |
| **Vercel / Netlify** | `elsewhere.vercel.app` / `.netlify.app` | Fastest 1-click GitHub import + PR preview URLs + root `/` URL | 100 GB/mo free bandwidth cap + extra account |

**Verdict:** Start on **GitHub Pages** today (zero extra accounts, ready in minutes). If a LinkedIn or Product Hunt post drives a huge traffic spike, you can connect the exact same GitHub repo to **Cloudflare Pages** in 2 minutes for unlimited free bandwidth.
