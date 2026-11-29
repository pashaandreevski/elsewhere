# Elsewhere — EGM Product Evolution Blueprint

> **Synthesis of 4 independent EGM Goldfish audits** (`egm-zoom-out`, `egm-design`, `egm-inventive-catalyst`, `egm-comprehension`) compiled by `egm-synthesizer` — cross-verified against `/Users/pavel.andreyeuski/Documents/XiaoPi [Cursor]/ideas/elsewhere/`.  
> **North Star:** *"A quiet, living window for your second monitor. Load once. Turn off Wi-Fi. Work."* — 100% offline, zero-account, anti-gamification.

---

## 1. Unanimous Convergence (4/4 & 3/4 Findings) — Ranked by Impact

| Rank | Consensus | Theme | Core Diagnosis & Direction |
| :---: | :---: | :--- | :--- |
| **1** | **4 / 4** | **Living Audio-Visual Window** | The illustrated room is Elsewhere's #1 asset, yet ~940px of always-on frosted glass hides it, 3/6 rooms lack video parity, and visuals never react to audio or time. **Direction:** Couple faders directly to canvas weather/lighting (Rain → streaks/ripples, Hearth → ember rise & flicker, Tone → tungsten warmth), add circadian time-of-day shifts + a peripheral session light arc, and unify visual parity across rooms. |
| **2** | **4 / 4** | **Zero-Backend Share & Serendipity Loop** | Currently zero organic sharing or playful discovery (`K-Factor = 0`). **Direction:** Encode room + mix + duration into zero-server URL hash postcards (`#kyoto?r=72&p=45&w=60&t=45`), add client-side Canvas PNG Mix & Weekly Deep-Work Cards (with 1-click **Privacy Blur** on sensitive intentions), and add a **`✦ Surprise` (`R`)** mix generator. |
| **3** | **3 / 4** | **Kill the Silent Cold-Start Cliff** | Landing on dead silence while glowing active faders imply playback—plus `selectRoom()` switching rooms silently—makes cold visitors think audio is broken. **Direction:** Greet first-time visitors with an unobstructed doorway (`▶ Step Inside & Listen`, auto-picked by local time of day) and smoothly crossfade live audio on room switch. |
| **4** | **3 / 4** | **Drop Corporate PM Jargon & Fix Confusing Labels** | `PRD Sprint` / `Roadmap Triage` alienate writers, devs, and designers; `OFFLINE` reads like a Wi-Fi error; orange `• Voice` dot reads like mic recording; `Warmth` is backwards; `Mixes (0)` feels empty. **Direction:** Navigate by evocative **Place names** (`Kyoto Study`, `Alpine Cabin`, `Coastal Loft`, `Glasshouse`, `Cloud Library`, `Moss Courtyard`) with universal mood subtitles; relabel controls in plain sensory English; default `Voice Cues` **OFF**; hide `(0)` badges. |
| **5** | **3 / 4** | **Real OS & Browser-Habit Hooks** | Without a Service Worker, Media Session, or floating window, Elsewhere breaks offline on flights, loses Mac/AirPods play keys to Spotify, and disappears behind Cursor/Notion. **Direction:** Ship real PWA precaching, `navigator.mediaSession`, **Document Picture-in-Picture** floating mini-sanctuary (`340×96px`), and Desktop Completion Notifications. |
| **6** | **3 / 4** | **3-Hour Acoustic Fidelity Upgrade** | Only 2/8 channels (`pad`, `hum`) use `.ogg` stems (with naive `src.loop = true` seams); `cafe` plays synthetic 2.3–3.2 kHz triangle beeps; `ocean` uses a robotic 11.76s sine LFO; 7–9s noise buffers fatigue ears. **Direction:** Dual-deck equal-power crossfading + compact Opus stems/prime-ratio organic modulation, 0-KB per-room procedural `ConvolverNode` acoustics, and true stereo binaural `ChannelMergerNode` for `hum`. |
| **7** | **4 / 4** | **Closed Sprint Loop & Calm Day-2 Memory** | Sprints dead-end at a toast with zero Day-2 continuity. **Direction:** Add an optional 5m Break transition, 1-tap Outcome capture (`Shipped / In Progress / Next Step`) + collapsed **"Park a Thought"** scratchpad, returning-user continuity greeting, and guilt-free visual memory (tactile studio tape stamps / 12-week warm amber heatmap — zero streaks). |

---

## 2. Real Technical & Trust Bugs Caught (Verified P0 Must-Fix List)

1. **False "Offline on Flights" Claim — No PWA Manifest or Service Worker** (`index.html`, `package.json`): Zero precaching; closing & reopening the tab without Wi-Fi fails. **Fix:** Add Service Worker + PWA Manifest precaching app shell, fonts, rooms, and audio.
2. **Global `keydown` Hijacks OS & Browser Shortcuts** (`src/main.ts:1221-1249`): Missing `if (e.metaKey || e.ctrlKey || e.altKey) return;`, so `Cmd+S`, `Cmd+F`, `Cmd+M`, and `Cmd+1..6` mutate Elsewhere!
3. **`Warmth` Slider Polarity Is Inverted** (`src/audio/soundEngine.ts:139-142`): `0` maps to 1100 Hz (warm) and `1` maps to 16500 Hz (cold/crisp) — dragging "Warmth" UP makes it colder. **Fix:** Invert math (`1 - w`) or relabel `Tone (Cozy ↔ Crisp)`.
4. **Voice Cues & Completion Chime Bypass Master Volume and Mute** (`src/audio/soundEngine.ts:605, 618`): `playVoiceCue()` hardcodes `audio.volume = 0.88` outside Web Audio, blasting audio even when muted.
5. **Silent Room Switching** (`src/main.ts:187-208`): `selectRoom()` never starts/crossfades audio.
6. **Breathing Orb Cycle-1 CSS Snap + Audio/Timer Desync** (`src/main.ts:372-424`): Synchronous `render()` + `.inhale` skips the 4s expand animation on Cycle 1; 11s voice clip runs out of sync with the 57s timer and keeps playing if modal closes.
7. **Idle CPU & Battery Drain** (`src/audio/soundEngine.ts:486-500`, `src/main.ts:490-502`, `src/visuals/roomScenes.ts:396-455`): `pause()` never calls `ctx.suspend()`; 60fps RAF loops keep running when paused or hidden.
8. **Full `ui.innerHTML` Nuke on Every Click** (`src/main.ts:543-738`): Destroys focus, `.log-list` scroll, and unsaved input text.
9. **Focus Log Trust Bugs** (`src/main.ts:457-468`, `src/state/storage.ts:87`, `src/main.ts:314-339`): `getTodayStats()` uses UTC instead of local date; `sessions.slice(0, 100)` silently drops history; clicking `Log Session` at `00:00` logs a phantom 45m block.
10. **Visual, Audio & Cross-Browser Polish Regressions:** Ken Burns double-animates `<video>` (`main.css:102-104`); only 3/6 rooms have video; missing Firefox `::-moz-range-thumb`; raw `(*Everly*)` markdown rendered in About modal (`main.ts:942`); synthetic cafe triangle beeps & naive `src.loop = true` on stems.

---

## 3. Key Creative Tensions for Pavel to Decide

1. **Default Viewport — Full-Bleed Living Window vs. Always-Visible Console:**
   - *Recommendation:* **Full-bleed default + floating bottom dock + slide-out Mixer drawer** (plus optional Auto-Zen Recede after 15s of starting focus).
   - *Alternative:* Keep a single slim ~360px right console so faders are visible immediately while leaving 70%+ of the room open.
2. **Scope Philosophy — Radical Subtraction vs. Fix & Opt-In Guided Rituals:**
   - *Recommendation:* Delete FFT bars, `Offline` header badge, phantom `Log Session` at 00:00, and legacy `Pan` sliders (replaced later by 2D Stage). Keep `Voice Cues` (**default OFF** + preview), relabel `Sleep Fade` (*"Fade audio at end"*), and move the fixed **`1-Min Breathing Reset`** into the post-sprint Break screen.
   - *Alternative:* Full Zoom-Out purge (drop Voice TTS & Breathing completely for pure silent-instrument minimalism).
3. **Room Parity & Bundle Weight — 4 All-Video Rooms vs. 6 Rooms:**
   - *Recommendation:* Precache all 6 crisp stills + audio-coupled Canvas weather/lighting immediately (<6 MB), and either generate loops for the missing 3 rooms (cached on visit) or curate 4 flagship all-video rooms.
   - *Alternative:* Replace `<video>` loops with pure art-directed stills + layered Canvas weather/fire/water shaders for 100% parity and <8 MB total PWA install.
4. **Positioning — Universal Sanctuary vs. PM Niche:**
   - *Recommendation:* **Universal front door, power-user pocket.** Navigate by Places + universal focus moods (`Deep Writing`, `Big-Picture Thinking`, `Late-Night Flow`, `Quiet Reading`), while keeping Markdown Log + adding a collapsed **"Park a Thought"** distraction scratchpad.
   - *Alternative:* Lean explicitly into *"Focus Sanctuary for Product Builders"* with toggleable PM presets.
5. **Return & Discovery — Zero-Unlock Calm vs. Earned Curiosities:**
   - *Recommendation:* Ship `✦ Surprise`, visited-room dots, tactile session stamps, and a guilt-free 12-week warm amber Fieldbook heatmap (zero streaks). Surface rare moods (*Midnight Aurora*, *Passing Storm*) via real time-of-day or `✦ Surprise` rather than locking sliders.
   - *Alternative:* Gentle cumulative unlocks (*Distant Thunder*, *Vinyl Crackle*) with an *"Unlock All"* toggle in About.

---

## 4. 3-Wave Evolution Roadmap

### Wave 1 — Instant "Whoa", Trust Fixes & Packaging *(Highest immediate lift)*
- Fix all **10 P0 bugs** (PWA Service Worker + Manifest, `Cmd/Ctrl` shortcut guard, `Warmth` inversion, voice/chime mute routing, `ctx.suspend()` + visibility RAF pause, local-date Today stats, Firefox sliders, Ken Burns video fix, `(*Everly*)` leak).
- **First-Visit Full-Bleed Doorway** (`▶ Step Inside & Listen`, auto-room by time of day) + **live audio crossfade on room switch**.
- **Full-Bleed Default Layout** (unobstructed room + floating bottom dock + slide-out tactile Mixer drawer) + **Universal Place-First Copy** (`Kyoto Study`, `Alpine Cabin`..., Voice default OFF, `5m` quick-sample chip).
- **Zero-Backend `#mix=` URL Share Links** + **`✦ Surprise` (`R`)** curated mix generator.

### Wave 2 — Daily-Driver Retention Engine
- **OS & Browser Habit Hooks:** `navigator.mediaSession` (AirPods/Mac play & room skip keys), **Document Picture-in-Picture** (`340×96px` floating mini-sanctuary above Cursor/Notion/Figma), and Desktop Completion Notifications.
- **Closed Ritual Loop + "Park a Thought" Distraction Scratchpad:** 5m Break screen (with synced 1-Min Breathing Reset), 1-tap Outcome capture (`Shipped / In Progress / Next Step`), Today/Week Markdown export scopes, remove 100-session cap.
- **Calm Day-2 Memory & Sanctuary Fieldbook:** Warm returning-user greeting + carried-over next step + tactile session tape stamps + 12-week warm amber SVG heatmap (zero streaks).
- **1-Click Editorial Postcard PNG Export** (Mix Card & Weekly Deep-Work Card with **Privacy Blur** for LinkedIn/PH).

### Wave 3 — Acoustic & Exploration Moat
- **Audio-Visual Symbiosis + Circadian Window + 100% Visual Parity:** Mixer faders physically drive rain density, wind slant, hearth embers/firelight flicker, and warm tungsten color wash; 5 time-of-day lighting washes (+ manual Time-of-Day dial) + peripheral session light arc.
- **3-Hour Studio Audio Engine:** Dual-deck equal-power crossfade looper + compact Opus organic stems (`rain`, `hearth`, `ocean`, `cafe`, `wind`), 0-KB per-room procedural `ConvolverNode` room acoustics, true stereo binaural `ChannelMergerNode` (`Theta / Alpha / Beta`), prime-ratio LFO drift, optional Sprint Flow Arc.
- **2D Tactile Spatial Sound Stage (`Faders | Stage`):** Drag glowing acoustic orbs across the room diagram to sculpt distance (volume) and left/right stereo space visually.

---

### YAGNI Guardrails (Explicitly Out of Scope)
No accounts/login, no multiplayer co-working, no Spotify/YouTube embeds, no Linear/Notion OAuth sync, no live AI coaching/chat, no Duolingo streaks/XP/leaderboards, and no bloated 20+ room library.
