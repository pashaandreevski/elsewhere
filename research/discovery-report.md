# Phase 1 Discovery Report — 2025 Product Hunt Micro-Products

**Date:** 2026-11-28  
**Scope:** Products launched on Product Hunt between 1 Jan 2025 and 31 Dec 2025.  
**Full candidate log:** [candidates.csv](file:///Users/pavel.andreyeuski/Documents/XiaoPi%20%5BCursor%5D/ideas/elsewhere/research/candidates.csv)

## 1. Method & Sources
- **Sources queried:** Public web search indexing Product Hunt 2025 monthly leaderboards (`producthunt.com/leaderboard/monthly/2025/1` through `/12`), Product Hunt Orbit Awards announcements (note: Product Hunt sunset the annual Golden Kitty Awards in 2025 in favor of quarterly Orbit Awards), maker product pages (`blankie.rest`, `blur-it.app`, `21st.dev`, `xmind.com`, `obsidian.md`, `burbly.app`, `raycast.com`), and 2025 launch roundups across 10+ categories (AI, Productivity, Design Tools, Developer Tools, Education, Audio/Music, Video, Writing/Wellness, Marketing, PM).
- **Rate-limit / scraping note:** Direct scraping of Product Hunt post pages was avoided per workspace rules and platform anti-bot limits; public search summaries and official product websites were used instead (Default #1 applied). Exact upvote counts are marked `unknown` wherever not explicitly published on a verified public source.
- **Volume:** **83 distinct 2025 Product Hunt launches** recorded in `research/candidates.csv` (exceeding the 60-candidate target).

## 2. Filtering Results
Candidates were filtered to those rebuildable as a **100% static, offline, single-user web product** (no accounts, no payments, no backend, no runtime LLM/API calls, no proprietary live third-party data):

- **Total collected:** 83
- **Filtered out:** 75
  - *Runtime LLM / generative cloud API required (44):* e.g., Dreamina, Wegic, Cursor 2.0, Claude 4, Flowstep, Mathify, Slide Creator, VidAU, Ada, Tana Outliner.
  - *Multi-user SaaS, OAuth, or live third-party data required (23):* e.g., Orchestra, Dart, Skarbe, Pally, CrowdReply, Sagehood, Crustdata, Fellow 5.0.
  - *Native OS daemon / hardware capture / framework (8):* e.g., Screen Studio 3.0, Pieces, VoiceInk, Next.js 16, Appwrite Sites.
- **Passed static/offline filter:** **8 candidates** (`Blankie`, `Ponder`, `Burbly AI`, `Project Management by Xmind`, `Raycast Focus`, `Blur It 5.0`, `21st.dev`, `Obsidian Bases`). Note: `React Email 4.0` is also technically static-capable but is developer email-HTML tooling with minimal media leverage and was ranked outside the top 5.

## 3. Top 5 Candidates — Scoring & Comparison

Each criterion is scored **1–5**:
- **Ease:** Re-engineering cleanly in a few hours
- **Gen Window:** Leverage of today's temporary Google media generation window (images, video, music, voice)
- **Usefulness:** Value for Pavel (PM deep work, LinkedIn audience of PMs, personal productivity)
- **Originality:** Freshness and distinctiveness of the remake (not a trivial clone)
- **Legal Safety:** Zero reliance on original brand, assets, code, or proprietary data

| Rank | Product (2025 Launch) | Links | Ease | Gen | Use | Orig | Legal | **Total** |
|---|---|---|---:|---:|---:|---:|---:|---:|
| **1** | **Blankie** (Apr–May 2025, #4 Health & Fitness May 2025) | [PH May 2025](https://www.producthunt.com/leaderboard/monthly/2025/5) · [blankie.rest](https://blankie.rest) | 5 | 5 | 5 | 4 | 5 | **24 / 25** |
| **2** | **Ponder** (2025) | [PH Product](https://www.producthunt.com/products/ponder) | 5 | 4 | 4 | 4 | 5 | **22 / 25** |
| **3** | **Burbly AI** (2025) | [PH Search](https://www.producthunt.com/search?q=Burbly+AI) · [burbly.app](https://burbly.app) | 4 | 4 | 4 | 4 | 5 | **21 / 25** |
| **4** | **Project Management by Xmind** (Oct 22, 2025) | [PH Oct 2025](https://www.producthunt.com/leaderboard/monthly/2025/10) · [xmind.com](https://xmind.com) | 4 | 2 | 5 | 4 | 5 | **20 / 25** |
| **5** | **Blur It 5.0** (Apr 9, 2025) | [PH Apr 2025](https://www.producthunt.com/leaderboard/monthly/2025/4) · [blur-it.app](https://blur-it.app) | 5 | 2 | 4 | 3 | 5 | **19 / 25** |

### Detailed Breakdown of Top 5

1. **Blankie — Offline Multi-Layer Ambient Sound & Focus Mixer (24/25)**
   - **What to rebuild:** A browser-based, 100% offline multi-channel ambient soundscape mixer with independent channel faders, master volume, curated presets, custom preset saving (`localStorage`), sleep/session fade-out timer, and keyboard controls.
   - **What to improve / make ours:** Blankie is Apple-only (macOS/iOS) and audio-only. Our remake (**Elsewhere** — working title) brings it to any desktop/mobile browser offline, adds **audiovisual focus sanctuaries** (6 bespoke illustrated rooms + looping ambient video backdrops), **5 PM Deep-Work Ritual Presets** (*PRD Sprint*, *Strategy Deep Dive*, *Roadmap Triage*, *Post-Meeting Reset*, *Late-Night Ship*), a **Pomodoro / Flow Timer with Session Intent & Outcome Log**, and optional **calm voice cues** for session start, break transitions, and 4-7-8 breathing resets.
   - **Generation budget:** 7–8 high-res illustrated room scenes (`gemini-nano-banana-2.1`), 3–4 looping ambient room video clips (`gemini-omni-1.2-flash`), 8–10 seamless ambient/instrumental audio layers (`lyria-3.5`), and 6–8 short spoken ritual cues (~1,200 chars via Gemini TTS or Gradium).
   - **Risks:** Seamless audio looping (mitigated by crossfade loop engine in Web Audio API) and bundle size (mitigated by compact Ogg Vorbis audio and <8 MB H.264 720p video).

2. **Ponder — Guided Self-Reflection Journal (22/25)**
   - **What to rebuild:** Private offline reflection journal with curated prompt decks, mood tagging, calendar heatmap, and Markdown export.
   - **What to improve:** Tailor decks to product leaders (weekly retro, decision post-mortem, stakeholder tension, energy audit) with illustrated prompt cards and calming background audio.
   - **Generation budget:** 8 illustrated deck covers, 2 ambient music loops, 6 spoken prompt intros.
   - **Risks:** Less visually dynamic than an audiovisual sanctuary; journaling prompts are mostly text-heavy.

3. **Burbly AI — Spaced-Repetition FSRS Flashcard Studio (21/25)**
   - **What to rebuild:** Client-side FSRS spaced-repetition flashcard & quiz engine with local progress tracking and custom deck editor.
   - **What to improve:** Ship a rich pre-generated "Modern Product Strategy & AI Systems" visual card deck with illustrated diagrams and spoken audio summaries.
   - **Generation budget:** 12–16 illustrated concept cards, 2 focus audio loops, 20 spoken audio summaries.
   - **Risks:** Content depth takes longer to author accurately without filler; less immediately gratifying in a 15-second LinkedIn demo.

4. **Project Management by Xmind — Mind Map to Lightweight Project Plan (20/25)**
   - **What to rebuild:** Interactive browser mind-map tree that transforms into a Kanban board and lightweight Gantt timeline with JSON/Markdown export.
   - **What to improve:** Pre-loaded PM templates (Launch Readiness, Discovery Tree, Quarterly OKRs).
   - **Generation budget:** Minimal (1–2 header visuals); does not capitalize on today's video/music/voice generation window.
   - **Risks:** Complex interactive canvas edge cases; under-utilizes the scarce media generation window.

5. **Blur It 5.0 — Demo & Screenshot Redaction Studio (19/25)**
   - **What to rebuild:** Drag-and-drop offline screenshot redaction studio (blur/pixelate regions, spotlight callouts, clean browser frames, PNG export).
   - **What to improve:** One-click PM demo presets (blur emails/metrics, add LinkedIn 16:9 frame).
   - **Generation budget:** Minimal (2–3 sample backdrop textures).
   - **Risks:** Very useful utility, but barely uses the Google media generation window.

## 4. Final Pick

**Selected product to re-engineer: Blankie (Score: 24 / 25).**

**Why:** It achieves the highest total score, requires zero backend or runtime APIs, solves a genuine daily deep-work need for Product Managers, breaks Blankie's Apple-only platform constraint by running offline in any browser, and **maximizes today's temporary Google generation window across all four modalities** (images, ambient looping videos, multi-layer Lyria audio stems, and spoken focus cues).
