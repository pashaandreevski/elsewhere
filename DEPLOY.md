# Deploy Elsewhere Free on GitHub Pages (Zero Custom Domain Needed)

**Elsewhere** is a 100% static Vite + TypeScript PWA (`dist/` ≈ 13 MB, `public/` ≈ 9.1 MB, zero backend, zero runtime API keys). Everything is **already pre-configured** in this folder:
- `vite.config.ts` uses `base: './'` (subpath-safe for `https://<username>.github.io/elsewhere/`)
- `.github/workflows/deploy.yml` is already created and ready to run automatically on push
- `.gitignore` already excludes `.env`, `node_modules/`, `dist/`, and the 65 MB raw source renders in `assets/` (so your GitHub repo stays ~10 MB and zero secrets ever get committed)

---

## Launch in 3 Steps (~5 Minutes)

### Step 1 — Initialize Git & Push to a Public GitHub Repo (`elsewhere`)

Run inside `ideas/elsewhere/`:

```bash
cd "/Users/pavel.andreyeuski/Documents/XiaoPi [Cursor]/ideas/elsewhere"
git init -b main
git add .
git status   # double-check that .env is NOT listed!
git commit -m "Launch Elsewhere v1 — offline audiovisual focus sanctuary"
```

Then create a **public** repository named `elsewhere` on GitHub and push:

- **Option A (via GitHub CLI `gh`):**
  ```bash
  gh repo create elsewhere --public --source=. --remote=origin --push
  ```
- **Option B (via github.com web UI):**
  1. Create a new **Public** empty repo named `elsewhere` at [github.com/new](https://github.com/new) (leave README / `.gitignore` unchecked).
  2. Push from terminal:
     ```bash
     git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/elsewhere.git
     git push -u origin main
     ```

### Step 2 — Enable GitHub Pages (One Click)

1. Open your repo on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open the **Actions** tab and wait ~45 seconds for **Deploy Elsewhere to GitHub Pages** to turn green.
4. Your live HTTPS URL is ready:
   **`https://<YOUR-GITHUB-USERNAME>.github.io/elsewhere/`**

*(Every future `git push` to `main` rebuilds and updates the live site automatically.)*

### Step 3 — Quick Smoke Test (2 Minutes)

1. Open `https://<YOUR-GITHUB-USERNAME>.github.io/elsewhere/` in Incognito.
2. Click **Step Inside & Listen** — confirm room art, ambient video, and audio start cleanly, and verify in DevTools → **Application → Cache Storage** that **no** `elsewhere-*` caches exist yet (opt-in guarantee).
3. Open **Mixer**, click **`Offline: Off`**, watch progress reach **`Offline: Ready ✓`** (~6 MB), and verify **0 404s** and **0 external network requests** in DevTools → **Network**.
4. Toggle **Offline** + **Disable cache** in DevTools → reload — confirm **Elsewhere** boots cleanly from `elsewhere-offline-pack-*` with illustrated stills, fonts, and audio working.
5. Click **Share**, paste the `#mix=...` link in a new tab, and verify it restores your exact room & mix.
6. Open **About → Offline Copy / Send Feedback** and confirm status, size, `persist()`, and `pasha.andreevski@gmail.com` work.

---

## Free Zero-Domain Alternatives (If You Ever Want a Switch)

| Host | Free URL | Best Reason to Use | Limit / Trade-Off |
|---|---|---|---|
| **GitHub Pages** *(pre-configured)* | `<user>.github.io/elsewhere/` | Zero extra accounts, lives inside your GitHub repo, HTTPS + PWA out of the box | 100 GB/mo soft bandwidth cap (Service Worker caches repeat visits locally) |
| **Cloudflare Pages** | `elsewhere.pages.dev` | **Unlimited free bandwidth** (great if a LinkedIn/PH post goes viral) + root `/` URL | Requires free Cloudflare account |
| **Vercel / Netlify** | `elsewhere.vercel.app` / `.netlify.app` | 1-click GitHub import + PR preview URLs + root `/` URL | 100 GB/mo bandwidth cap + extra account |
