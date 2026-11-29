# Elsewhere — Product & UX Audit, Iteration 2 Fixes & Launch Positioning

**Date:** 2026-11-28  
**Product:** Elsewhere (`ideas/elsewhere/`)  
**Scope:** End-to-end UX/PM audit of v1.0, concrete fixes shipped in Iteration 2, and audience/use-case packaging for LinkedIn & Product Hunt.

---

## 1. What Worked Well in v1.0
- **Distinctive editorial aesthetic:** `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono` with dark frosted glass over 6 style-locked architectural room illustrations (`gemini-nano-banana-2.1`) and 3 ambient motion loops (`gemini-omni-1.2-flash`).
- **Unobstructed sanctuary composition:** Left Focus Card + Right Mixer Dock frame the room window/desk in the center rather than burying it behind modal walls.
- **Legitimate 100% offline Web Audio engine:** 8 live stems (2 bundled `lyria-3.5` `.ogg` loops with seamless procedural fallback + 6 procedural Web Audio channels), master warmth low-pass filter, dynamics compressor, per-channel stereo panning, voice-cue ducking, and live FFT spectrum bars—zero runtime network calls.
- **PM-native cognitive rituals:** 6 rooms mapped directly to real product work (*PRD Sprint*, *Strategy Deep Dive*, *Late-Night Ship*, *Roadmap Triage*, *Calm Reading*, *Post-Meeting Reset*).
- **Local-first Markdown Focus Log:** Zero-account `localStorage` persistence with Markdown table export for Obsidian/Notion/retros.

---

## 2. Gaps Found in Audit & Fixes Shipped in Iteration 2

| Priority | Gap Found in v1.0 | Fix Shipped in Iteration 2 |
|---|---|---|
| **P1** | `setInterval(..., 1000)` drifted in background tabs; tab title never showed remaining time; Pause/Resume replayed the "Start Sprint" voice cue; no way to extend an active sprint. | Switched to wall-clock `Date.now()` countdown (`timerEndAt`, 250 ms tick); live `document.title` (`44:58 · PRD Sprint — Elsewhere`); distinct `Resume` state without replaying start voice cue; added `+5m` extend button. |
| **P2** | "Log Session" logged full planned minutes even after 2 seconds, fired completion chime/voice/sleep-fade, lacked daily summary, delete, scroll, and clipboard copy. | Split `logManualSession()` from `completeSession()` to log actual elapsed minutes quietly with a toast; added **Today's Deep Work** summary bar, **Copy MD** (1-click clipboard) alongside **Export `.md`**, per-entry delete (`×`), and scrollable log list. |
| **P3** | Topbar wrapped onto 2 rows at 1280–1440px; timer CTA row jumped vertically on Start/Pause; intention placeholder truncated mid-word; rooms with 30m/40m/50m defaults had no matching duration chip. | Single-row desktop topbar (`flex-wrap: nowrap` > 1120px, compact controls); single-row stable `.timer-controls`; concise intention placeholder; dynamic duration chips always include the active room's default duration. |
| **P4** | Dragging a channel while paused produced silence; clicking a 0% channel muted it; switching rooms kept old mutes; unlabeled pan sliders added visual noise; channel subtitles wrapped unevenly. | Auto-starts audio smoothly when enabling/dragging a channel; clicking a 0% channel dot sets it to 45% ON; switching rooms resets channel mutes; tucked stereo pan behind a clean **Pan** toggle (`L`/`R` labels + double-click to center); single-line uniform channel rows + **Reset** mix link. |
| **P5** | Zen Mode (`F`) hid everything except `Exit Zen View (F)`, making it useless during an active work block. | Upgraded Zen Mode into a floating translucent bottom-center **Sanctuary HUD** with active room, session intention, live countdown timer, Audio Play/Pause, Timer Start/Pause, and Exit Zen. |
| **P6** | `fadeOutAndPause()` left the Play button stuck on `❚❚`; pressing `M` overwrote `masterVolume` with `0` and restored hardcoded `0.78`. | Added completion callback to `fadeOutAndPause()` to sync Play/Pause UI; added dedicated `masterMuted` flag preserving exact volume on unmute. |
| **P7** | Breathing Reset modal lacked a live second countdown, cycle counter, Stop button, and hardcoded an amber orb glow. | Added 3-cycle (57s) live countdown (`Inhale · 4..1`, `Hold · 7..1`, `Exhale · 8..1`), `Cycle X of 3` header, `Stop Cycle` toggle, and room-matched `--accent` orb glow. |
| **P8** | No visual confirmation on saving mixes, logging sessions, or copying Markdown; `state.toast` was unused. | Wired auto-dismissing bottom-right toast pill + added `S` (Start/Pause sprint) and `?` (About/Shortcuts) keyboard shortcuts. |

---

## 3. Positioning & Packaging: Why Elsewhere Beats YouTube Lo-Fi & Spotify

### Core Idea
**Elsewhere is an offline audiovisual deep-work sanctuary—not a playlist.** Instead of dropping you into an algorithmic media feed, it pairs a calm architectural room, an 8-stem live ambient mixer, a single session intention, and a local Markdown work log in one zero-distraction tab.

### Sharp Comparison
| Dimension | YouTube Lo-Fi / Spotify | Elsewhere |
|---|---|---|
| **Attention tax** | Algorithmic sidebar, ads, autoplay drift, "just one track change" rabbit holes | **Zero feed, zero recommendations.** Open → pick ritual → write. |
| **Audio control** | Single flat stream—if percussion or rain is too harsh, you leave | **8 independent live stems + Warmth low-pass filter + optional Stereo Pan**—sculpt your sound in 2 seconds. |
| **Offline & Privacy** | Needs Wi-Fi, login, tracking; often blocked on corporate VPNs | **100% offline, zero accounts, zero network calls.** Works on flights, trains, and enterprise laptops. |
| **Cognitive ritual** | Passive background noise | **Intention → Timed Sprint → Gentle Voice Cue → 1-Click Markdown Log** for weekly retros. |
| **Seamlessness** | Track boundaries, abrupt silences, loudness jumps | **Infinite, zero-seam Web Audio + looped stems** with smooth 8-second Sleep Fade. |

### Primary Target Audiences
1. **Product Managers & Tech Leads** fighting fragmented calendars who need to drop into deep writing (PRDs, strategy memos, roadmap triage) in under 10 seconds and decompress between back-to-back calls.
2. **Founders, Writers & Researchers** working in offline/low-connectivity environments (flights, trains, cafés) who use Obsidian or Notion.
3. **Engineers & Designers on dual monitors** who want a lightweight, calm ambient sanctuary + live timer on a side screen without a browser tab eating 1.5 GB RAM on YouTube video.

### 5 Concrete Real-World Use Cases (Ready for LinkedIn / PH)
1. **The 45-Minute PRD Sprint (Rainy Kyoto Study):** Open Elsewhere, type *"Finalize Q3 onboarding spec"*, hit **Start Sprint**. Rain + warm Lyria tape chords fade in, Everly's calm voice cue starts the block, the tab title tracks your countdown while you write in Notion/Linear, and completion logs cleanly to Markdown.
2. **The 60-Second Post-Meeting Reset (Twilight Moss Courtyard):** Coming off a tense stakeholder review with 15 minutes before the next call? Press `6`, launch the guided **4-7-8 Breathing Reset**, and clear mental residue instead of doom-scrolling Slack.
3. **Airplane / Train Deep Work (True 100% Offline):** Zero Wi-Fi required. Every illustration, ambient video loop, Lyria stem, voice cue, and font lives locally—no Spotify offline-sync errors or YouTube buffering.
4. **The Friday PM Retro in One Click:** Open the **Log** tab, see today's protected focus minutes, click **Copy MD**, and paste a clean Markdown table of every deep-work block straight into Obsidian, Notion, or a weekly update.
5. **Second-Monitor Sanctuary (Zen HUD + Warmth Filter):** Press `F` for the floating **Zen HUD** on a secondary display, pull **Warmth** down to 45% to mask open-office chatter with Velvet Brown + Hearth Fire, and keep your single session intention quietly visible in peripheral vision.
