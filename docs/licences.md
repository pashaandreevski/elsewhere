# Licences & Attribution — Elsewhere

All third-party libraries, fonts, and media used in **Elsewhere** allow redistribution in a static offline bundle.

## Inspiration Credit
- **Blankie** ([blankie.rest](https://blankie.rest)) — free, open-source ambient sound mixer by Cody Bromley, launched on Product Hunt in 2025 (#4 Product of the Month in Health & Fitness, May 2025; [Product Hunt May 2025](https://www.producthunt.com/leaderboard/monthly/2025/5)).
- **Elsewhere** is an independent, from-scratch re-implementation with a new name, visual identity, UI, copy, audio synthesis engine, and assets. No code, branding, text, or audio from Blankie was copied.

## Self-Hosted Variable Fonts (SIL Open Font License 1.1)
All fonts are bundled locally into `dist/assets/` via Fontsource variable packages (zero external font CDN requests at runtime):
- **Fraunces Variable** (`@fontsource-variable/fraunces`) — SIL Open Font License 1.1 (OFL-1.1).
- **Manrope Variable** (`@fontsource-variable/manrope`) — SIL Open Font License 1.1 (OFL-1.1).
- **JetBrains Mono Variable** (`@fontsource-variable/jetbrains-mono`) — SIL Open Font License 1.1 (OFL-1.1).

## Build Tooling (Dev / Bundler Only)
- **Vite** (`vite`) — MIT License.
- **TypeScript** (`typescript`) — Apache-2.0 License.

## Generated & Original Media
- **Room Illustrations (`public/rooms/*.jpg`):** 6 original 16:9 architectural-editorial illustrations generated via Google Gemini API (`gemini-nano-banana-2.1`) from original prompts written for Elsewhere (with bespoke SVG fallbacks in `src/visuals/roomScenes.ts`).
- **Ambient Room Video Loops (`public/video/*.mp4`):** 3 original 720p H.264 ambient motion clips generated via Google Gemini API (`gemini-omni-1.2-flash`), paired with live HTML5 Canvas atmospheric weather overlays.
- **Music Stems (`public/audio/*.ogg`):** 2 original 60-second instrumental focus loops generated via Google Lyria (`lyria-3.5`) and transcoded to Ogg Vorbis, blended with 6 original procedural Web Audio API ambient channels in `src/audio/soundEngine.ts`.
- **Spoken Ritual Cues (`public/voices/*.ogg`):** 4 Opus audio files synthesized via **Gradium TTS** (catalog voice *Everly*, `vjFyp2BcCyTlUmYb`, 413 characters total) from original scripts written for Elsewhere.
