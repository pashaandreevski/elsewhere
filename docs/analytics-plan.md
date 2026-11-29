# Elsewhere — Product Analytics & Dashboard Plan

**Status:** Planning document only (the current offline `dist/` build keeps **strictly zero runtime network calls and zero telemetry**).  
**Context:** Designed for when Elsewhere is deployed publicly (e.g., for a **LinkedIn** post or **Product Hunt** launch) so Pavel can measure acquisition, activation, engagement, retention, and feature adoption without breaking the privacy-first, zero-account promise.

---

## 1. Architecture & Privacy-First Integration Strategy

Because Elsewhere's positioning is **"zero accounts, zero clutter, works offline"**, analytics must NEVER:
- require a login,
- send user-authored PII (never send the text typed into `Session Intention`, custom mix names, or Markdown log contents!),
- block or error when the user is offline.

### Recommended Tooling Options
| Option | Best For | Pros | Cons |
|---|---|---|---|
| **PostHog (EU Cloud, cookieless / memory-only mode)** *(Recommended)* | Full PM product analytics (funnels, retention cohorts, session duration, custom events) | Generous free tier (1M events/mo), EU hosting (GDPR-friendly), built-in funnels & retention charts, works without cookie banners in cookieless mode | Slightly heavier SDK (~35 KB) unless using lightweight `fetch`/`sendBeacon` capture |
| **Plausible or Umami (Cloud / Self-Hosted)** | Ultra-lightweight traffic + basic custom goals | < 2 KB script, zero cookies, instant PH/LinkedIn UTM attribution | Weaker multi-step funnels and cohort retention compared to PostHog |
| **Hybrid (Lightweight `navigator.sendBeacon` → PostHog Capture API)** *(Best Engineering Fit for Elsewhere)* | Keeping Elsewhere tiny, offline-safe, and zero-dependency | Zero external SDK bundle bloat; silently no-ops when `navigator.onLine === false` or `VITE_ANALYTICS_ENABLED !== 'true'`; full PostHog dashboard power | Requires ~40 lines of custom `src/analytics/tracker.ts` |

### Environment-Gated Implementation Pattern (Future Implementation)
1. **Build-time flag:** `VITE_POSTHOG_KEY` + `VITE_ANALYTICS_ENABLED=true` only in hosted production builds (`vercel` / `netlify` / `cloudflare pages`). Local/offline builds omit the env var → **0 network requests**.
2. **Anonymous local device ID:** Generate a random UUIDv4 once in `localStorage` (`elsewhere:anon_id`) — no cookies, no IP storage, no cross-site tracking.
3. **Offline-safe fire-and-forget:** Wrap `track(event, props)` in `if (!enabled || !navigator.onLine) return;` using `navigator.sendBeacon()` so offline users never see console errors.
4. **Strict privacy redaction:** Send `has_intention: boolean` and `intention_length_bucket` (`none | short | medium`) — **NEVER** send the actual intention string or custom mix name.

---

## 2. Event Taxonomy

| Event Name | Trigger | Key Properties (No PII) | PM Question Answered |
|---|---|---|---|
| `app_opened` | Initial page load | `referrer_domain`, `utm_source`, `utm_medium`, `utm_campaign`, `viewport_class` (`mobile\|tablet\|desktop`), `is_returning_user`, `saved_mixes_count`, `logged_sessions_count` | Where did visitors come from (PH vs LinkedIn)? Are they returning? |
| `audio_started` | First play of soundscape in a visit (or toggle on) | `room_id`, `ritual`, `trigger` (`play_btn\|spacebar\|start_sprint\|channel_drag`), `active_channels_count`, `warmth_bucket` | **Activation Step 1:** How many visitors actually hear audio within 30s? |
| `sprint_started` | Clicking Start Sprint / pressing `S` | `room_id`, `ritual`, `planned_minutes`, `has_intention`, `voice_cues_on`, `sleep_fade_on` | **Activation Step 2:** Do users use Elsewhere as a focus timer or just ambient audio? |
| `sprint_completed` | Countdown reaches `00:00` | `room_id`, `ritual`, `total_minutes`, `extended_count`, `sleep_fade_on` | **Core Value Delivered:** How many full deep-work blocks are completed? |
| `sprint_abandoned_or_reset` | Clicking Reset after >60s elapsed | `room_id`, `elapsed_minutes`, `planned_minutes`, `completion_pct` | Where do users drop off? Are default durations too long? |
| `session_logged_manual` | Clicking `Log Session` | `room_id`, `logged_minutes`, `has_intention` | Do PMs manually log blocks before timer end? |
| `room_switched` | Clicking room pill or keys `1–6` | `from_room_id`, `to_room_id`, `ritual`, `trigger` (`click\|hotkey`) | Which rooms & PM rituals resonate most? |
| `mixer_adjusted` | Debounced (5s) after channel/warmth/pan change | `room_id`, `changed_channel`, `pan_open`, `active_channels_list` | Which audio stems (Rain, Hearth, Lyria Pad, Brown Noise) do people actually keep on? |
| `custom_mix_saved` | Saving a custom mix | `room_id`, `active_channels_count`, `total_saved_mixes` | Power-user stickiness signal. |
| `breathing_reset_started` / `completed` | Starting / finishing 4-7-8 Breathing Reset | `room_id`, `cycles_completed`, `voice_cues_on` | Is the Post-Meeting Reset ritual adopted? |
| `zen_mode_toggled` | Pressing `F` or clicking `Zen` | `enabled`, `timer_running`, `room_id` | Do dual-monitor users adopt Zen HUD? |
| `focus_log_exported` | Clicking `Copy MD` or `Export .md` | `method` (`copy\|download`), `entries_count` | **PM Workflow Proof:** Are users exporting logs to Notion/Obsidian? |
| `session_heartbeat` | Every 5 minutes while `audio_playing` OR `timer_running` | `room_id`, `audio_playing`, `timer_running`, `zen_mode`, `cumulative_active_minutes` | True active listening/working time (solves single-page-app bounce distortion). |

---

## 3. North Star Metric & PM Dashboard Blueprint

### North Star Metric (NSM)
**Weekly Protected Deep-Work Minutes per Active User** — measured as the sum of active heartbeat minutes (audio playing or timer running) + completed sprints.

### Dashboard Layout (6 Panels in PostHog)

1. **Launch & Traffic Overview (Top Row)**
   - Daily & Hourly Unique Visitors (`app_opened`) broken down by `utm_source` (`linkedin`, `producthunt`, `direct`).
   - New vs. Returning Users ratio.
   - Device split (`desktop` vs `mobile`) — critical because Elsewhere is a desktop-first deep-work tool.

2. **Activation Funnel (Core Health)**
   - Step 1: `app_opened` (100%)
   - Step 2: `audio_started` (Target: **≥ 60%** — tests first-5-seconds appeal)
   - Step 3: `sprint_started` OR `session_heartbeat` ≥ 5 min (Target: **≥ 30%** — real usage, not just curiosity)
   - Step 4: `sprint_completed` OR `session_heartbeat` ≥ 20 min (Target: **≥ 15%** — true value delivered)

3. **Time Spent & Depth of Engagement**
   - Distribution of `cumulative_active_minutes` per visit (`<1m`, `1–5m`, `5–20m`, `20–45m`, `45m+`).
   - Sprint Completion Rate: `sprint_completed / sprint_started` (broken down by `planned_minutes`: 15m vs 25m vs 45m vs 60m).
   - Median active focus minutes per returning user per week.

4. **Retention & Habit Formation**
   - **D1 / D7 / D14 / D30 Cohort Retention** (`app_opened` → returning `audio_started` or `sprint_started`).
   - Power-user correlation: D7 retention of users who saved a custom mix or typed an intention (`has_intention = true`) vs. those who didn't.

5. **Content & Audio Intelligence (What to Double Down On)**
   - **Room / Ritual Popularity:** Share of active minutes by `room_id` (`rainy-study`, `alpine-cabin`, `coastal-loft`, `botanical-cafe`, `cloud-library`, `zen-courtyard`).
   - **Stem Popularity:** Most frequently active channels in `mixer_adjusted` (tells you whether to invest in more Lyria music stems vs. nature acoustics).
   - **Video Motion & Voice Cue Toggle Rates:** % of sessions keeping `voice_cues_on` and `motion_enabled`.

6. **PM Feature Adoption**
   - Adoption % of active users using: `Session Intention`, `Zen Mode (F)`, `4-7-8 Breathing Reset`, `Custom Mixes`, and `Copy MD / Export .md`.

---

## 4. Rollout Checklist (When Ready to Publish)
1. Create a free EU PostHog project (`eu.posthog.com`) with IP anonymization enabled.
2. Add a ~40-line `src/analytics/tracker.ts` gated by `import.meta.env.VITE_POSTHOG_KEY`.
3. Add a one-line note in the **About** modal when hosted: *"Anonymous, cookieless usage metrics (zero personal data, never records your intentions or mixes)."*
4. Tag your launch links: `?utm_source=linkedin&utm_medium=post&utm_campaign=elsewhere-launch` and `?utm_source=producthunt&utm_medium=launch`.
5. Build the 6-panel dashboard above before launch day so you can watch the funnel live.
