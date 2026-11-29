import './styles/main.css';
import {
  CHANNELS,
  ChannelId,
  ROOMS,
  RoomId,
  SURPRISE_RECIPES,
  VOICE_CUES,
  pickRoomForTimeOfDay,
} from './data/catalog';
import { ElsewhereSoundEngine } from './audio/soundEngine';
import { ROOM_SVGS, RoomAtmosphereCanvas } from './visuals/roomScenes';
import {
  CustomMix,
  FocusSessionEntry,
  decodeShareHash,
  encodeShareHash,
  getLocalDateKey,
  loadCustomMixes,
  loadPrefs,
  loadSessions,
  saveCustomMixes,
  savePrefs,
  saveSessions,
  sessionsToMarkdown,
} from './state/storage';

type DrawerTab = 'mixer' | 'saved' | 'journal';

const BASE_TITLE = 'Elsewhere — Quiet Living Rooms You Can Hear';
const FEEDBACK_EMAIL = 'pasha.andreevski@gmail.com';

const CHANNEL_ICONS: Record<ChannelId, string> = {
  rain: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
  hearth: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></svg>`,
  ocean: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>`,
  cafe: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>`,
  wind: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`,
  pad: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  hum: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>`,
  brown: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h2l2-5 3 10 3-8 2 6 2-3h6"/></svg>`,
};

const PLAY_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="margin-left:2px;"><polygon points="6,4 20,12 6,20"/></svg>`;
const PAUSE_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.5"/></svg>`;
const MIXER_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/></svg>`;
const SPARK_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>`;
const SHARE_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const ZEN_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
const MAIL_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const COPY_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

const engine = new ElsewhereSoundEngine();

const sharedFromUrl = decodeShareHash(window.location.hash);
const initialPrefs = loadPrefs();
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const initialRoomId: RoomId =
  sharedFromUrl?.roomId ??
  (initialPrefs.roomId && ROOMS.some((r) => r.id === initialPrefs.roomId)
    ? initialPrefs.roomId
    : pickRoomForTimeOfDay());

const initialRoom = ROOMS.find((r) => r.id === initialRoomId) ?? ROOMS[0];

const state = {
  showDoorway: !initialPrefs.hasEntered,
  sharedBannerTitle: sharedFromUrl?.title ?? (sharedFromUrl ? `${initialRoom.name} (Shared Mix)` : ''),
  roomId: initialRoom.id as RoomId,
  visitedRooms: new Set<RoomId>([initialRoom.id]),
  masterVolume: initialPrefs.masterVolume ?? 0.78,
  masterMuted: false,
  tone: sharedFromUrl?.tone ?? initialPrefs.tone ?? initialRoom.tone,
  mix: {
    ...initialRoom.mix,
    ...(sharedFromUrl ? sharedFromUrl.mix : initialPrefs.mix ?? {}),
  } as Record<ChannelId, number>,
  pans: {
    rain: -0.15,
    hearth: -0.25,
    ocean: 0.12,
    cafe: 0.2,
    wind: 0.05,
    pad: 0,
    hum: 0,
    brown: 0,
    ...(initialPrefs.pans ?? {}),
  } as Record<ChannelId, number>,
  muted: {
    rain: false,
    hearth: false,
    ocean: false,
    cafe: false,
    wind: false,
    pad: false,
    hum: false,
    brown: false,
    ...(initialPrefs.muted ?? {}),
  } as Record<ChannelId, boolean>,
  showStereo: false,
  motionEnabled: initialPrefs.motionEnabled ?? !reducedMotion,
  voiceCuesEnabled: initialPrefs.voiceCuesEnabled ?? false, // Default OFF per EGM consensus
  fadeAtEndEnabled: initialPrefs.fadeAtEndEnabled ?? false,
  intention: initialPrefs.intention ?? '',
  zenMode: false,
  drawerOpen: false,
  drawerTab: 'mixer' as DrawerTab,
  customMixes: loadCustomMixes() as CustomMix[],
  sessions: loadSessions() as FocusSessionEntry[],
  timerMinutes: sharedFromUrl?.minutes ?? initialRoom.defaultMinutes,
  timerTotalSec: (sharedFromUrl?.minutes ?? initialRoom.defaultMinutes) * 60,
  timerSecondsLeft: (sharedFromUrl?.minutes ?? initialRoom.defaultMinutes) * 60,
  timerRunning: false,
  timerHasStarted: false,
  timerEndAt: null as number | null,
  modal: null as null | 'about' | 'breath',
  breathRunning: false,
  breathCycle: 0,
  breathPhaseLabel: 'Ready',
  breathClass: '' as '' | 'inhale' | 'hold' | 'exhale',
  surpriseIdx: -1,
  toast: '',
};

let timerInterval: number | null = null;
let breathInterval: number | null = null;
let toastTimer: number | null = null;
let atmosphere: RoomAtmosphereCanvas | null = null;
let lastRenderedBackdropKey = '';
let audioUnlocked = false;

function registerOfflineWorker(): void {
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    });
  }
}

function persist(): void {
  savePrefs({
    hasEntered: !state.showDoorway,
    roomId: state.roomId,
    masterVolume: state.masterVolume,
    tone: state.tone,
    mix: state.mix,
    pans: state.pans,
    muted: state.muted,
    motionEnabled: state.motionEnabled,
    voiceCuesEnabled: state.voiceCuesEnabled,
    fadeAtEndEnabled: state.fadeAtEndEnabled,
    intention: state.intention,
  });
}

function showToast(msg: string): void {
  state.toast = msg;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  const el = document.getElementById('toast-pill');
  if (el) {
    el.textContent = msg;
    el.style.display = 'block';
  }
  toastTimer = window.setTimeout(() => {
    state.toast = '';
    const pill = document.getElementById('toast-pill');
    if (pill) pill.style.display = 'none';
  }, 2600);
}

function activeRoom() {
  return ROOMS.find((r) => r.id === state.roomId) ?? ROOMS[0];
}

function formatTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isMixModified(): boolean {
  const preset = activeRoom().mix;
  return CHANNELS.some((ch) => Math.abs((state.mix[ch.id] ?? 0) - (preset[ch.id] ?? 0)) > 0.02);
}

function getDurationChips(): number[] {
  const base = new Set<number>([5, 15, 25, 45, 60, activeRoom().defaultMinutes]);
  return Array.from(base)
    .sort((a, b) => a - b)
    .slice(0, 5);
}

function updateDocumentTitle(): void {
  if (state.timerRunning) {
    document.title = `${formatTime(state.timerSecondsLeft)} · ${activeRoom().shortName} — Elsewhere`;
  } else {
    document.title = BASE_TITLE;
  }
}

function syncToneVisual(): void {
  // Lower tone = warmer amber glaze over the room
  const warmth = Math.max(0, Math.min(1, 1 - state.tone));
  document.documentElement.style.setProperty('--tone-warmth', warmth.toFixed(2));
}

function syncEngineAndVisuals(): void {
  engine.setMasterVolume(state.masterVolume);
  engine.setMasterMuted(state.masterMuted);
  engine.setTone(state.tone);
  for (const ch of CHANNELS) {
    engine.setChannelLevel(ch.id, state.mix[ch.id]);
    engine.setChannelMuted(ch.id, state.muted[ch.id]);
    engine.setChannelPan(ch.id, state.pans[ch.id]);
  }
  syncToneVisual();
  atmosphere?.setAudioLevels(state.mix, state.muted);
}

function syncPlayButtons(): void {
  const btn = document.getElementById('btn-master-play');
  if (btn) {
    btn.classList.toggle('playing', engine.playing);
    btn.innerHTML = engine.playing ? PAUSE_SVG : PLAY_SVG;
    btn.setAttribute('aria-label', engine.playing ? 'Pause soundscape' : 'Play soundscape');
  }
}

function ensureAudioPlaying(): void {
  audioUnlocked = true;
  if (!engine.playing) {
    void engine.play().then(() => {
      syncPlayButtons();
    });
  }
}

function enterSanctuary(withAudio: boolean): void {
  state.showDoorway = false;
  persist();
  if (withAudio) {
    ensureAudioPlaying();
  }
  render();
}

function selectRoom(roomId: RoomId, startAudio = true): void {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return;
  state.roomId = room.id;
  state.visitedRooms.add(room.id);
  state.mix = { ...room.mix };
  state.tone = room.tone;
  for (const ch of CHANNELS) {
    state.muted[ch.id] = false;
  }
  if (!state.timerRunning && !state.timerHasStarted) {
    state.timerMinutes = room.defaultMinutes;
    state.timerTotalSec = room.defaultMinutes * 60;
    state.timerSecondsLeft = state.timerTotalSec;
  }
  document.documentElement.style.setProperty('--accent', room.accent);
  document.documentElement.style.setProperty('--room-focus-mobile', room.mobileFocus);
  syncEngineAndVisuals();
  atmosphere?.setRoom(room.id);
  if (startAudio || audioUnlocked) {
    ensureAudioPlaying();
  }
  updateDocumentTitle();
  persist();
  render();
}

function applySurpriseRecipe(): void {
  state.surpriseIdx = (state.surpriseIdx + 1) % SURPRISE_RECIPES.length;
  const recipe = SURPRISE_RECIPES[state.surpriseIdx];
  state.roomId = recipe.roomId;
  state.visitedRooms.add(recipe.roomId);
  state.mix = { ...recipe.mix };
  state.tone = recipe.tone;
  for (const ch of CHANNELS) state.muted[ch.id] = false;
  document.documentElement.style.setProperty('--accent', activeRoom().accent);
  document.documentElement.style.setProperty('--room-focus-mobile', activeRoom().mobileFocus);
  syncEngineAndVisuals();
  atmosphere?.setRoom(recipe.roomId);
  ensureAudioPlaying();
  persist();
  render();
  showToast(`✦ ${recipe.title}`);
}

async function copyShareLink(): Promise<void> {
  const hash = encodeShareHash({
    roomId: state.roomId,
    mix: state.mix,
    tone: state.tone,
    minutes: state.timerMinutes,
    title: state.intention.trim() || activeRoom().shortName,
  });
  const url = `${window.location.origin}${window.location.pathname}${hash}`;
  window.history.replaceState(null, '', hash);
  try {
    await navigator.clipboard.writeText(url);
    showToast('Room mix link copied — works offline too');
  } catch {
    showToast('Mix URL updated in address bar');
  }
}

function stopTimerInterval(): void {
  state.timerRunning = false;
  state.timerEndAt = null;
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  updateDocumentTitle();
}

function startOrPauseTimer(): void {
  if (state.timerRunning) {
    if (state.timerEndAt !== null) {
      state.timerSecondsLeft = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    }
    stopTimerInterval();
    render();
    return;
  }

  const isFreshStart = !state.timerHasStarted || state.timerSecondsLeft <= 0;
  if (state.timerSecondsLeft <= 0) {
    state.timerTotalSec = state.timerMinutes * 60;
    state.timerSecondsLeft = state.timerTotalSec;
  }

  state.timerHasStarted = true;
  state.timerRunning = true;
  state.timerEndAt = Date.now() + state.timerSecondsLeft * 1000;
  ensureAudioPlaying();

  if (isFreshStart && state.voiceCuesEnabled) {
    engine.playVoiceCue(VOICE_CUES.start.url);
  }

  updateDocumentTitle();
  timerInterval = window.setInterval(() => {
    if (state.timerEndAt === null) return;
    const remaining = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    if (remaining !== state.timerSecondsLeft) {
      state.timerSecondsLeft = remaining;
      updateTimerDom();
      updateDocumentTitle();
    }
    if (remaining <= 0) {
      stopTimerInterval();
      state.timerHasStarted = false;
      completeSession();
    }
  }, 250);
  render();
}

function extendTimer(extraMinutes = 5): void {
  const extraSec = extraMinutes * 60;
  state.timerTotalSec += extraSec;
  state.timerSecondsLeft += extraSec;
  if (state.timerEndAt !== null) {
    state.timerEndAt += extraSec * 1000;
  }
  updateTimerDom();
  updateDocumentTitle();
  showToast(`Extended by +${extraMinutes}m`);
}

function resetTimer(): void {
  stopTimerInterval();
  state.timerHasStarted = false;
  state.timerTotalSec = state.timerMinutes * 60;
  state.timerSecondsLeft = state.timerTotalSec;
  render();
}

function completeSession(): void {
  const room = activeRoom();
  const mins = Math.max(1, Math.round(state.timerTotalSec / 60));
  const entry: FocusSessionEntry = {
    id: `${Date.now()}`,
    timestamp: new Date().toISOString(),
    localDate: getLocalDateKey(),
    roomName: room.name,
    mood: room.mood,
    intention: state.intention.trim() || `${room.mood} session`,
    minutes: mins,
    completed: true,
  };
  state.sessions = [entry, ...state.sessions];
  saveSessions(state.sessions);

  engine.playCompletionChime();
  if (state.fadeAtEndEnabled) {
    if (state.voiceCuesEnabled) engine.playVoiceCue(VOICE_CUES.winddown.url);
    engine.fadeOutAndPause(8, () => syncPlayButtons());
  } else if (state.voiceCuesEnabled) {
    engine.playVoiceCue(VOICE_CUES.break.url);
  }
  showToast(`Focus complete · ${mins}m saved to Journal`);
  render();
}

function logManualSession(): void {
  if (!state.timerHasStarted) {
    showToast('Start a focus block first to log elapsed time');
    return;
  }
  const room = activeRoom();
  const remaining =
    state.timerRunning && state.timerEndAt !== null
      ? Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000))
      : state.timerSecondsLeft;
  const elapsedSec = Math.max(0, state.timerTotalSec - remaining);
  const loggedMins = Math.max(1, Math.round(elapsedSec / 60));

  const entry: FocusSessionEntry = {
    id: `${Date.now()}`,
    timestamp: new Date().toISOString(),
    localDate: getLocalDateKey(),
    roomName: room.name,
    mood: room.mood,
    intention: state.intention.trim() || `${room.mood} session`,
    minutes: loggedMins,
    completed: false,
  };
  state.sessions = [entry, ...state.sessions];
  saveSessions(state.sessions);
  state.drawerOpen = true;
  state.drawerTab = 'journal';
  render();
  showToast(`Logged ${loggedMins}m to Journal`);
}

function updateTimerDom(): void {
  const formatted = formatTime(state.timerSecondsLeft);
  const disp = document.getElementById('timer-display');
  if (disp) disp.textContent = formatted;
  const bar = document.getElementById('dock-progress') as HTMLProgressElement | null;
  if (bar) {
    const total = Math.max(1, state.timerTotalSec);
    const pct = Math.round(Math.max(0, Math.min(100, ((total - state.timerSecondsLeft) / total) * 100)));
    bar.value = pct;
    bar.setAttribute('aria-valuetext', `${formatted} remaining`);
  }
}

function stopBreathingCycle(rerender = false): void {
  if (breathInterval !== null) {
    window.clearInterval(breathInterval);
    breathInterval = null;
  }
  engine.stopVoiceCue();
  state.breathRunning = false;
  state.breathCycle = 0;
  state.breathPhaseLabel = 'Ready';
  state.breathClass = '';
  if (rerender) render();
}

function runBreathingCycle(): void {
  if (state.breathRunning) {
    stopBreathingCycle(true);
    return;
  }
  if (state.voiceCuesEnabled) {
    engine.playVoiceCue(VOICE_CUES.breath.url);
  }
  state.breathRunning = true;
  const totalCycles = 3;
  const cycleLen = 19;
  let elapsed = 0;

  const updateBreathDom = () => {
    const cycleIdx = Math.floor(elapsed / cycleLen);
    if (cycleIdx >= totalCycles) {
      stopBreathingCycle(true);
      showToast('Breathing reset complete');
      return;
    }
    const secInCycle = elapsed % cycleLen;
    let phase: 'Inhale' | 'Hold' | 'Exhale';
    let countdown: number;
    let cls: 'inhale' | 'hold' | 'exhale';
    if (secInCycle < 4) {
      phase = 'Inhale';
      countdown = 4 - secInCycle;
      cls = 'inhale';
    } else if (secInCycle < 11) {
      phase = 'Hold';
      countdown = 11 - secInCycle;
      cls = 'hold';
    } else {
      phase = 'Exhale';
      countdown = 19 - secInCycle;
      cls = 'exhale';
    }
    state.breathCycle = cycleIdx + 1;
    state.breathPhaseLabel = `${phase} · ${countdown}`;
    state.breathClass = cls;

    const orb = document.getElementById('breath-orb');
    if (orb) {
      orb.textContent = state.breathPhaseLabel;
      orb.className = `breath-orb ${cls}`;
    }
    const cycleEl = document.getElementById('breath-cycle-meta');
    if (cycleEl) cycleEl.textContent = `Cycle ${state.breathCycle} of ${totalCycles}`;
    document.querySelectorAll('.breath-dot').forEach((d, idx) => {
      d.classList.toggle('lit', state.breathCycle >= idx + 1);
    });
  };

  render();
  // Defer class addition by one animation frame so Cycle 1 animates smoothly instead of snapping
  window.requestAnimationFrame(() => updateBreathDom());
  breathInterval = window.setInterval(() => {
    elapsed += 1;
    updateBreathDom();
  }, 1000);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadMarkdownLog(): void {
  const md = sessionsToMarkdown(state.sessions);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `elsewhere-journal-${getLocalDateKey()}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported Focus Journal (.md)');
}

async function copyMarkdownLog(): Promise<void> {
  const md = sessionsToMarkdown(state.sessions);
  try {
    await navigator.clipboard.writeText(md);
    showToast('Copied Focus Notes to clipboard');
  } catch {
    downloadMarkdownLog();
  }
}

function getTodayStats(): { mins: number; count: number } {
  const today = getLocalDateKey();
  let mins = 0;
  let count = 0;
  for (const s of state.sessions) {
    const key = s.localDate || getLocalDateKey(new Date(s.timestamp));
    if (key === today) {
      mins += s.minutes;
      count += 1;
    }
  }
  return { mins, count };
}

function updateSanctuaryBackdrop(): void {
  const room = activeRoom();
  const artEl = document.getElementById('sanctuary-art');
  if (!artEl) return;

  const hasVideo = Boolean(state.motionEnabled && room.videoUrl);
  const key = `${room.id}:${hasVideo ? 'video' : state.motionEnabled ? 'still-motion' : 'still'}`;
  // Never double-animate Ken Burns on top of an active <video>
  artEl.className = `sanctuary-art ${state.motionEnabled && !hasVideo ? 'ken-burns' : ''}`;
  if (key === lastRenderedBackdropKey) return;
  lastRenderedBackdropKey = key;

  artEl.classList.add('is-switching');
  artEl.innerHTML = `
    ${ROOM_SVGS[room.id]}
    <img src="${room.imageUrl}" alt="" aria-hidden="true" />
    ${hasVideo ? `<video src="${room.videoUrl}" autoplay loop muted playsinline aria-hidden="true"></video>` : ''}
  `;
  window.requestAnimationFrame(() => artEl.classList.remove('is-switching'));

  const img = artEl.querySelector('img');
  img?.addEventListener('error', () => img.remove());
  const vid = artEl.querySelector('video');
  vid?.addEventListener('error', () => {
    vid.remove();
    if (state.motionEnabled) artEl.classList.add('ken-burns');
  });
}

function mountShell(): void {
  const root = document.getElementById('app')!;
  root.innerHTML = `
    <div class="sanctuary-stage">
      <div id="sanctuary-art" class="sanctuary-art"></div>
      <canvas id="sanctuary-canvas" class="sanctuary-canvas"></canvas>
      <div class="sanctuary-tone-wash"></div>
      <div class="sanctuary-vignette"></div>
    </div>
    <div id="ui-root"></div>
    <div id="toast-pill" class="toast-pill" role="status" aria-live="polite" style="display:none"></div>
  `;
  const canvas = document.getElementById('sanctuary-canvas') as HTMLCanvasElement;
  atmosphere = new RoomAtmosphereCanvas(canvas);
  atmosphere.setRoom(state.roomId);
  atmosphere.setEnabled(state.motionEnabled);
  document.documentElement.style.setProperty('--accent', activeRoom().accent);
  document.documentElement.style.setProperty('--room-focus-mobile', activeRoom().mobileFocus);
  syncEngineAndVisuals();
  render();
  if (state.sharedBannerTitle) {
    showToast(`Loaded shared room: ${state.sharedBannerTitle}`);
    state.sharedBannerTitle = '';
  }
}

function render(): void {
  const room = activeRoom();
  updateSanctuaryBackdrop();

  const totalSec = Math.max(1, state.timerTotalSec);
  const progressPct = Math.round(Math.max(0, Math.min(100, ((totalSec - state.timerSecondsLeft) / totalSec) * 100)));
  const isPausedMidway = !state.timerRunning && state.timerHasStarted && state.timerSecondsLeft < state.timerTotalSec;
  const timerCta = state.timerRunning ? 'Pause' : isPausedMidway ? 'Resume' : 'Start Focus';
  const durationChips = getDurationChips();
  const masterFill = state.masterMuted ? 0 : Math.round(state.masterVolume * 100);
  const toneFill = Math.round(state.tone * 100);

  const ui = document.getElementById('ui-root')!;
  ui.innerHTML = `
    <div class="shell ${state.zenMode ? 'zen-mode' : ''} ${state.showDoorway ? 'doorway-open' : ''}">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="12" r="8"/>
              <path d="M5 13c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0"/>
            </svg>
          </div>
          <span class="brand-title">Elsewhere</span>
        </div>

        <nav class="room-strip" aria-label="Focus rooms">
          ${ROOMS.map(
            (r) => `
            <button
              class="room-pill ${r.id === state.roomId ? 'active' : ''}"
              data-room="${r.id}"
              aria-pressed="${r.id === state.roomId}"
              title="${escapeHtml(r.name)} · ${escapeHtml(r.mood)}"
            >
              <span>${escapeHtml(r.shortName)}</span>
            </button>
          `
          ).join('')}
        </nav>

        <div class="topbar-actions">
          <button id="btn-zen" class="icon-btn ${state.zenMode ? 'on' : ''}" title="Zen View (F)" aria-pressed="${state.zenMode}">
            ${ZEN_SVG}<span>Zen View</span>
          </button>
          <button id="btn-about" class="icon-btn" title="About & Shortcuts (?)">
            About
          </button>
        </div>
      </header>

      <main class="stage-spacer">
        <section class="hero-corner" aria-label="Active sanctuary">
          <div class="hero-mood">${escapeHtml(room.mood)}</div>
          <h1 class="hero-title">${escapeHtml(room.name)}</h1>
          <p class="hero-tagline">${escapeHtml(room.tagline)}</p>
          <input
            id="intention-input"
            class="intention-inline"
            type="text"
            aria-label="Focus intention"
            placeholder="What are you focusing on? (optional)"
            value="${escapeHtml(state.intention)}"
          />
        </section>
      </main>

      <footer class="dock-wrap">
        <div class="sanctuary-dock" role="region" aria-label="Sanctuary controls">
          <progress
            id="dock-progress"
            class="dock-progress"
            value="${progressPct}"
            max="100"
            aria-label="Focus session progress"
            aria-valuetext="${formatTime(state.timerSecondsLeft)} remaining"
          ></progress>

          <button
            id="btn-master-play"
            class="play-btn ${engine.playing ? 'playing' : ''}"
            aria-label="${engine.playing ? 'Pause soundscape' : 'Play soundscape'}"
            title="Play / Pause sound (Space)"
          >
            ${engine.playing ? PAUSE_SVG : PLAY_SVG}
          </button>

          <div class="dock-divider" aria-hidden="true"></div>

          <div class="chrono-cluster">
            <div id="timer-display" class="timer-display">${formatTime(state.timerSecondsLeft)}</div>

            <button id="btn-mobile-dur" class="btn-secondary mobile-dur-btn" title="Change focus duration">
              ${state.timerMinutes}m ▾
            </button>

            <button id="btn-timer-toggle" class="btn-primary">${timerCta}</button>

            ${
              state.timerHasStarted
                ? `<button id="btn-timer-extend" class="btn-secondary" title="Add 5 minutes">+5m</button>
                   <button id="btn-timer-reset" class="btn-secondary" title="Reset timer">Reset</button>`
                : `<div class="duration-chips" role="group" aria-label="Focus length">
                    ${durationChips
                      .map(
                        (mins) => `
                      <button class="preset-chip ${state.timerMinutes === mins ? 'active' : ''}" data-mins="${mins}">
                        ${mins}m
                      </button>
                    `
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <div class="dock-divider" aria-hidden="true"></div>

          <div class="dock-actions">
            <button
              id="btn-drawer-toggle"
              class="btn-secondary ${state.drawerOpen ? 'active' : ''}"
              aria-expanded="${state.drawerOpen}"
              aria-controls="studio-drawer"
              title="Open Sound Mixer & Journal"
            >
              ${MIXER_SVG}<span>Mixer</span>
            </button>
            <button id="btn-surprise" class="btn-secondary" title="Surprise atmospheric mix (R)">
              ${SPARK_SVG}<span>Surprise</span>
            </button>
            <button id="btn-share" class="btn-secondary" title="Copy shareable room link">
              ${SHARE_SVG}<span>Share</span>
            </button>
            ${
              state.zenMode
                ? `<button id="btn-exit-zen" class="btn-secondary active" title="Exit Zen View (F)">Exit Zen</button>`
                : ''
            }
          </div>
        </div>
      </footer>
    </div>

    <div id="drawer-scrim" class="drawer-scrim ${state.drawerOpen ? 'open' : ''}"></div>
    <aside
      id="studio-drawer"
      class="studio-drawer ${state.drawerOpen ? 'open' : ''}"
      role="dialog"
      aria-label="Sound Mixer and Focus Journal"
      aria-hidden="${!state.drawerOpen}"
    >
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="drawer-header">
        <div class="dock-tabs" role="tablist">
          <button class="dock-tab ${state.drawerTab === 'mixer' ? 'active' : ''}" data-tab="mixer">Mixer</button>
          <button class="dock-tab ${state.drawerTab === 'saved' ? 'active' : ''}" data-tab="saved">
            Saved${state.customMixes.length > 0 ? ` (${state.customMixes.length})` : ''}
          </button>
          <button class="dock-tab ${state.drawerTab === 'journal' ? 'active' : ''}" data-tab="journal">
            Journal${state.sessions.length > 0 ? ` (${state.sessions.length})` : ''}
          </button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          ${
            state.drawerTab === 'mixer'
              ? `<button id="btn-stereo-toggle" class="btn-secondary ${state.showStereo ? 'active' : ''}" style="min-height:36px;padding:6px 11px;" title="Adjust left/right stereo balance">Stereo</button>
                 ${isMixModified() ? `<button id="btn-reset-mix" class="btn-secondary" style="min-height:36px;padding:6px 11px;">Reset</button>` : ''}`
              : ''
          }
          <button id="btn-drawer-close" class="drawer-close-btn" aria-label="Close panel">×</button>
        </div>
      </div>

      <div class="drawer-body">
        ${state.drawerTab === 'mixer' ? renderMixerTab(masterFill, toneFill) : ''}
        ${state.drawerTab === 'saved' ? renderSavedTab() : ''}
        ${state.drawerTab === 'journal' ? renderJournalTab() : ''}
      </div>

      ${
        state.drawerTab === 'mixer'
          ? `<div class="drawer-prefs">
              <div class="pref-pills">
                <button id="btn-voice-toggle" class="btn-secondary ${state.voiceCuesEnabled ? 'active' : ''}" title="Optional spoken cues when focus begins or ends">
                  Voice: ${state.voiceCuesEnabled ? 'On' : 'Off'}
                </button>
                <button id="btn-motion-toggle" class="btn-secondary ${state.motionEnabled ? 'active' : ''}" title="Toggle live room animation">
                  Motion: ${state.motionEnabled ? 'On' : 'Still'}
                </button>
                <button id="btn-fade-end" class="btn-secondary ${state.fadeAtEndEnabled ? 'active' : ''}" title="Fade soundscape gently to silence when timer finishes">
                  Fade End: ${state.fadeAtEndEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>`
          : ''
      }
    </aside>

    ${state.showDoorway ? renderDoorway() : ''}
    ${state.modal === 'about' ? renderAboutModal() : ''}
    ${state.modal === 'breath' ? renderBreathModal() : ''}
  `;

  bindEvents();
}

function renderDoorway(): string {
  const room = activeRoom();
  return `
    <div class="doorway-backdrop" id="doorway-backdrop" role="dialog" aria-modal="true" aria-label="Enter Elsewhere">
      <div class="doorway-card">
        <span class="doorway-kicker">${escapeHtml(room.name)} · ${escapeHtml(room.mood)}</span>
        <h2 class="doorway-title">Elsewhere</h2>
        <p class="doorway-copy">
          Step into quiet architectural rooms you can hear. Sculpt rain, fire, and warm tape chords — load once, turn off Wi&#8209;Fi, and work.
        </p>
        <div class="doorway-cta-row">
          <button id="btn-enter-listen" class="btn-primary doorway-cta">
            ${PLAY_SVG}<span>Step Inside &amp; Listen</span>
          </button>
          <button id="btn-enter-quiet" class="btn-ghost">Enter quietly</button>
        </div>
        <span class="doorway-meta">100% local &amp; private · Zero accounts · Works offline</span>
      </div>
    </div>
  `;
}

function renderMixerTab(masterFill: number, toneFill: number): string {
  return `
    <div class="master-well">
      <label class="slider-row">
        <span>${state.masterMuted ? 'Muted' : 'Volume'}</span>
        <input
          id="slider-master"
          class="tactile-fader ${masterFill === 0 ? 'is-zero' : ''}"
          style="--fill:${masterFill}%;"
          type="range"
          min="0"
          max="1"
          step="0.01"
          value="${state.masterMuted ? 0 : state.masterVolume}"
          aria-label="Master volume"
        />
        <span class="val">${masterFill}%</span>
      </label>
      <label class="slider-row">
        <span>Tone</span>
        <input
          id="slider-tone"
          class="tactile-fader"
          style="--fill:${toneFill}%;"
          type="range"
          min="0"
          max="1"
          step="0.01"
          value="${state.tone}"
          aria-label="Audio tone from warm cozy to crisp open"
        />
        <span class="val">${toneFill < 40 ? 'Warm' : toneFill > 72 ? 'Crisp' : 'Soft'}</span>
      </label>
      <div class="tone-scale" aria-hidden="true"><span>Cozy Warm</span><span>Crisp Open</span></div>
    </div>

    <div class="channels-list">
      ${CHANNELS.map((ch) => {
        const lvl = state.mix[ch.id] ?? 0;
        const pct = Math.round(lvl * 100);
        const muted = state.muted[ch.id] ?? false;
        const pan = state.pans[ch.id] ?? 0;
        const active = lvl > 0.01 && !muted;
        return `
          <div class="channel-row ${active ? 'active-layer' : ''} ${muted ? 'muted' : ''}" style="--ch-accent:${ch.accent};">
            <button
              class="channel-pad ${active ? 'on' : ''}"
              data-mute="${ch.id}"
              title="${lvl <= 0.01 ? `Enable ${escapeHtml(ch.label)}` : muted ? `Unmute ${escapeHtml(ch.label)}` : `Mute ${escapeHtml(ch.label)}`}"
              aria-label="${escapeHtml(ch.label)} toggle"
            >
              ${CHANNEL_ICONS[ch.id]}
            </button>
            <div class="channel-meta">
              <span class="channel-name">${escapeHtml(ch.label)}</span>
              <span class="channel-sub">${escapeHtml(ch.subtitle)}</span>
            </div>
            <div class="channel-controls">
              <input
                type="range"
                class="tactile-fader ${pct === 0 ? 'is-zero' : ''}"
                style="--fill:${pct}%;--fader-color:${ch.accent};"
                min="0"
                max="1"
                step="0.01"
                value="${lvl}"
                data-vol="${ch.id}"
                aria-label="${escapeHtml(ch.label)} volume"
              />
              ${
                state.showStereo
                  ? `<div class="pan-wrap" title="Double-click to center">
                      <span>L</span>
                      <input
                        type="range"
                        class="pan-slider"
                        min="-1"
                        max="1"
                        step="0.05"
                        value="${pan}"
                        data-pan="${ch.id}"
                        aria-label="${escapeHtml(ch.label)} stereo balance"
                      />
                      <span>R</span>
                    </div>`
                  : ''
              }
            </div>
            <span class="channel-pct" data-pct="${ch.id}">${pct}%</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSavedTab(): string {
  return `
    <div class="panel-stack">
      <div class="save-mix-row">
        <input id="input-mix-name" type="text" placeholder="Name your sculpted mix..." aria-label="Custom mix name" />
        <button id="btn-save-mix" class="btn-primary">Save</button>
      </div>
      ${
        state.customMixes.length === 0
          ? `<div class="empty-state">Save your favorite soundscapes locally, or click <strong>Share</strong> in the dock to copy a zero-server mix link.</div>`
          : `<div class="log-list">${state.customMixes
              .map(
                (m) => `
              <div class="list-card">
                <div class="list-card-main">
                  <div class="list-card-title">${escapeHtml(m.name)}</div>
                  <div class="list-card-sub">${escapeHtml(ROOMS.find((r) => r.id === m.roomId)?.name ?? m.roomId)}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  <button class="btn-secondary" data-load-mix="${m.id}">Load</button>
                  <button class="del-x" data-del-mix="${m.id}" aria-label="Delete mix">×</button>
                </div>
              </div>
            `
              )
              .join('')}</div>`
      }
    </div>
  `;
}

function renderJournalTab(): string {
  const today = getTodayStats();
  return `
    <div class="panel-stack">
      <div class="log-summary-bar">
        <span>Today: <span class="log-summary-stat">${today.mins}m · ${today.count} ${today.count === 1 ? 'block' : 'blocks'}</span></span>
        <div class="log-actions">
          <button id="btn-copy-md" class="btn-secondary" ${state.sessions.length === 0 ? 'disabled' : ''}>Copy Notes</button>
          <button id="btn-export-md" class="btn-secondary" ${state.sessions.length === 0 ? 'disabled' : ''}>Export .md</button>
        </div>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button id="btn-log-now" class="btn-secondary" ${!state.timerHasStarted ? 'disabled' : ''} title="Log elapsed minutes from the active timer">
          Log Current Block
        </button>
        <button id="btn-open-breath" class="btn-secondary">
          1-Min Breathing Reset
        </button>
      </div>

      ${
        state.sessions.length === 0
          ? `<div class="empty-state">Completed focus blocks appear here automatically, ready to copy into Obsidian or Notion.</div>`
          : `<div class="log-list">${state.sessions
              .map(
                (s) => `
              <div class="list-card">
                <div class="list-card-main">
                  <div class="list-card-title">${escapeHtml(s.intention)}</div>
                  <div class="list-card-sub">${escapeHtml(s.roomName)} · ${s.minutes}m · ${s.localDate || s.timestamp.slice(0, 10)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="status-pill">${s.completed ? 'Done' : 'Logged'}</span>
                  <button class="del-x" data-del-session="${s.id}" aria-label="Delete entry">×</button>
                </div>
              </div>
            `
              )
              .join('')}</div>`
      }
    </div>
  `;
}

function renderBreathModal(): string {
  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="1-Minute Breathing Reset">
        <div class="modal-header">
          <h2 class="modal-title">1-Min Breathing Reset</h2>
          <button id="btn-close-modal" class="btn-secondary">Close</button>
        </div>
        <div class="breath-orb-wrap">
          <div id="breath-cycle-meta" class="breath-cycle-meta">
            ${state.breathRunning ? `Cycle ${state.breathCycle} of 3` : '4-7-8 Cadence · 3 Calm Cycles'}
          </div>
          <div class="breath-cycle-dots" aria-hidden="true">
            ${[1, 2, 3].map((n) => `<span class="breath-dot ${state.breathCycle >= n ? 'lit' : ''}"></span>`).join('')}
          </div>
          <div class="breath-stage">
            <div class="breath-halo" aria-hidden="true"></div>
            <div id="breath-orb" class="breath-orb ${state.breathClass}">${state.breathPhaseLabel}</div>
          </div>
          <p class="hero-tagline" style="text-align:center;margin:0;text-shadow:none;color:var(--text-muted);font-size:0.85rem;max-width:34ch;text-wrap:pretty;">
            Inhale quietly for 4 seconds, hold softly for 7, exhale completely for 8.
          </p>
          <button id="btn-start-breath" class="${state.breathRunning ? 'btn-secondary' : 'btn-primary'}">
            ${state.breathRunning ? 'Stop Cycle' : 'Begin Guided Cycle'}
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderAboutModal(): string {
  const room = activeRoom();
  const mailSubject = encodeURIComponent('Elsewhere Feedback');
  const mailBody = encodeURIComponent(
    `Hi Pavel,\n\nI was trying Elsewhere (${room.name}) and wanted to share:\n\n`
  );
  const mailtoHref = `mailto:${FEEDBACK_EMAIL}?subject=${mailSubject}&body=${mailBody}`;

  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card about-modal-card" role="dialog" aria-modal="true" aria-label="About Elsewhere">
        <div class="modal-header">
          <h2 class="modal-title">About Elsewhere</h2>
          <button id="btn-close-modal" class="drawer-close-btn" aria-label="Close About dialog">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <p class="about-lead">
            <strong>Elsewhere</strong> is a quiet, living window for deep work. Every room illustration, ambient loop,
            audio stem, and variable font is cached locally via Service Worker — <strong>load once, turn off Wi&#8209;Fi, and work</strong>.
            Zero accounts, zero feeds, zero tracking.
          </p>

          <section class="feedback-card" aria-label="Send feedback">
            <div class="feedback-top">
              <div class="feedback-label">Feedback &amp; Ideas</div>
              <span class="feedback-email">${FEEDBACK_EMAIL}</span>
            </div>
            <p class="feedback-sub">Spotted a bug, want a new room, or have a thought? Write directly to the maker.</p>
            <div class="feedback-actions">
              <a id="btn-send-feedback" class="btn-primary feedback-cta" href="${mailtoHref}">
                ${MAIL_SVG}<span>Send Feedback</span>
              </a>
              <button id="btn-copy-email" class="btn-secondary feedback-copy" type="button">
                ${COPY_SVG}<span>Copy Email</span>
              </button>
            </div>
          </section>

          <div class="shortcut-grid about-shortcuts">
            <div class="shortcut-item"><span>Play / Pause Sound</span><kbd>Space</kbd></div>
            <div class="shortcut-item"><span>Start / Pause Focus</span><kbd>S</kbd></div>
            <div class="shortcut-item"><span>Switch Room</span><kbd>1 – 6</kbd></div>
            <div class="shortcut-item"><span>Surprise Mix</span><kbd>R</kbd></div>
            <div class="shortcut-item"><span>Toggle Zen View</span><kbd>F</kbd></div>
            <div class="shortcut-item"><span>Mute / Unmute All</span><kbd>M</kbd></div>
          </div>

          <p class="about-credit">
            <strong>Inspiration:</strong> Inspired by
            <a href="https://blankie.rest" target="_blank" rel="noopener noreferrer">Blankie (blankie.rest)</a>
            (#4 Product of the Month in Health &amp; Fitness,
            <a href="https://www.producthunt.com/leaderboard/monthly/2025/5" target="_blank" rel="noopener noreferrer">Product Hunt May 2025</a>).
            Re-engineered from scratch with a new identity, audiovisual rooms, and offline Web Audio studio.
          </p>
          <p class="about-colophon">
            Self-hosted OFL variable fonts (Fraunces, Manrope, JetBrains Mono). Room illustrations, ambient loops, and music stems generated via Gemini API; optional voice cues via Gradium TTS (<em>Everly</em>).
          </p>
        </div>
      </div>
    </div>
  `;
}

function bindEvents(): void {
  document.getElementById('btn-enter-listen')?.addEventListener('click', () => enterSanctuary(true));
  document.getElementById('btn-enter-quiet')?.addEventListener('click', () => enterSanctuary(false));

  document.querySelectorAll<HTMLButtonElement>('[data-room]').forEach((btn) => {
    btn.addEventListener('click', () => selectRoom(btn.dataset.room as RoomId, true));
  });

  document.getElementById('btn-zen')?.addEventListener('click', () => {
    state.zenMode = !state.zenMode;
    if (state.zenMode) state.drawerOpen = false;
    render();
  });

  document.getElementById('btn-exit-zen')?.addEventListener('click', () => {
    state.zenMode = false;
    render();
  });

  document.getElementById('btn-about')?.addEventListener('click', () => {
    state.modal = 'about';
    render();
  });

  document.getElementById('btn-drawer-toggle')?.addEventListener('click', () => {
    state.drawerOpen = !state.drawerOpen;
    if (state.drawerOpen) state.zenMode = false;
    render();
  });

  document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
    state.drawerOpen = false;
    render();
  });

  document.getElementById('drawer-scrim')?.addEventListener('click', () => {
    state.drawerOpen = false;
    render();
  });

  document.getElementById('btn-surprise')?.addEventListener('click', applySurpriseRecipe);
  document.getElementById('btn-share')?.addEventListener('click', () => void copyShareLink());

  document.getElementById('btn-open-breath')?.addEventListener('click', () => {
    stopBreathingCycle(false);
    state.drawerOpen = false;
    state.modal = 'breath';
    render();
  });

  document.getElementById('btn-close-modal')?.addEventListener('click', () => {
    stopBreathingCycle(false);
    state.modal = null;
    render();
  });

  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'modal-backdrop') {
      stopBreathingCycle(false);
      state.modal = null;
      render();
    }
  });

  document.getElementById('btn-start-breath')?.addEventListener('click', runBreathingCycle);

  document.getElementById('btn-copy-email')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      showToast(`Copied ${FEEDBACK_EMAIL}`);
    } catch {
      showToast(FEEDBACK_EMAIL);
    }
  });

  document.getElementById('intention-input')?.addEventListener('input', (e) => {
    state.intention = (e.target as HTMLInputElement).value;
    persist();
  });

  document.getElementById('btn-mobile-dur')?.addEventListener('click', () => {
    const chips = getDurationChips();
    const curIdx = chips.indexOf(state.timerMinutes);
    const nextMins = chips[(curIdx + 1) % chips.length];
    stopTimerInterval();
    state.timerHasStarted = false;
    state.timerMinutes = nextMins;
    state.timerTotalSec = nextMins * 60;
    state.timerSecondsLeft = state.timerTotalSec;
    render();
    showToast(`Focus length: ${nextMins}m`);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-mins]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTimerInterval();
      state.timerHasStarted = false;
      state.timerMinutes = Number(btn.dataset.mins);
      state.timerTotalSec = state.timerMinutes * 60;
      state.timerSecondsLeft = state.timerTotalSec;
      render();
    });
  });

  document.getElementById('btn-timer-toggle')?.addEventListener('click', startOrPauseTimer);
  document.getElementById('btn-timer-reset')?.addEventListener('click', resetTimer);
  document.getElementById('btn-timer-extend')?.addEventListener('click', () => extendTimer(5));
  document.getElementById('btn-log-now')?.addEventListener('click', logManualSession);

  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.drawerTab = btn.dataset.tab as DrawerTab;
      render();
    });
  });

  document.getElementById('btn-stereo-toggle')?.addEventListener('click', () => {
    state.showStereo = !state.showStereo;
    render();
  });

  document.getElementById('btn-reset-mix')?.addEventListener('click', () => {
    const room = activeRoom();
    state.mix = { ...room.mix };
    state.tone = room.tone;
    for (const ch of CHANNELS) state.muted[ch.id] = false;
    syncEngineAndVisuals();
    persist();
    render();
    showToast('Mix reset to room default');
  });

  document.getElementById('btn-voice-toggle')?.addEventListener('click', () => {
    state.voiceCuesEnabled = !state.voiceCuesEnabled;
    if (state.voiceCuesEnabled) {
      engine.playVoiceCue(VOICE_CUES.start.url);
    } else {
      engine.stopVoiceCue();
    }
    persist();
    render();
  });

  document.getElementById('btn-motion-toggle')?.addEventListener('click', () => {
    state.motionEnabled = !state.motionEnabled;
    atmosphere?.setEnabled(state.motionEnabled);
    persist();
    render();
  });

  document.getElementById('btn-fade-end')?.addEventListener('click', () => {
    state.fadeAtEndEnabled = !state.fadeAtEndEnabled;
    persist();
    render();
    showToast(state.fadeAtEndEnabled ? 'Audio will fade softly when timer ends' : 'Fade at end turned off');
  });

  document.getElementById('btn-master-play')?.addEventListener('click', () => {
    audioUnlocked = true;
    void engine.togglePlay().then(() => syncPlayButtons());
  });

  document.getElementById('slider-master')?.addEventListener('input', (e) => {
    const inp = e.target as HTMLInputElement;
    const val = Number(inp.value);
    const pct = Math.round(val * 100);
    inp.style.setProperty('--fill', `${pct}%`);
    state.masterVolume = val;
    state.masterMuted = val === 0;
    engine.setMasterVolume(state.masterVolume);
    engine.setMasterMuted(state.masterMuted);
    if (val > 0) ensureAudioPlaying();
    const valEl = inp.parentElement?.querySelector('.val');
    if (valEl) valEl.textContent = `${pct}%`;
    persist();
  });

  document.getElementById('slider-tone')?.addEventListener('input', (e) => {
    const inp = e.target as HTMLInputElement;
    const val = Number(inp.value);
    const pct = Math.round(val * 100);
    inp.style.setProperty('--fill', `${pct}%`);
    state.tone = val;
    engine.setTone(state.tone);
    syncToneVisual();
    const valEl = inp.parentElement?.querySelector('.val');
    if (valEl) valEl.textContent = pct < 40 ? 'Warm' : pct > 72 ? 'Crisp' : 'Soft';
    persist();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-mute]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.mute as ChannelId;
      if ((state.mix[id] ?? 0) <= 0.01) {
        state.mix[id] = 0.45;
        state.muted[id] = false;
        engine.setChannelLevel(id, 0.45);
        engine.setChannelMuted(id, false);
        ensureAudioPlaying();
      } else {
        state.muted[id] = !state.muted[id];
        engine.setChannelMuted(id, state.muted[id]);
        if (!state.muted[id]) ensureAudioPlaying();
      }
      atmosphere?.setAudioLevels(state.mix, state.muted);
      persist();
      render();
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-vol]').forEach((input) => {
    input.addEventListener('input', () => {
      const id = input.dataset.vol as ChannelId;
      const val = Number(input.value);
      const pctNum = Math.round(val * 100);
      input.style.setProperty('--fill', `${pctNum}%`);
      input.classList.toggle('is-zero', pctNum === 0);
      state.mix[id] = val;
      const row = input.closest('.channel-row');
      const pad = row?.querySelector('.channel-pad');
      if (val > 0) {
        if (state.muted[id]) {
          state.muted[id] = false;
          engine.setChannelMuted(id, false);
        }
        row?.classList.add('active-layer');
        row?.classList.remove('muted');
        pad?.classList.add('on');
        ensureAudioPlaying();
      } else {
        row?.classList.remove('active-layer');
        pad?.classList.remove('on');
      }
      engine.setChannelLevel(id, val);
      atmosphere?.setAudioLevels(state.mix, state.muted);
      const pct = document.querySelector(`[data-pct="${id}"]`);
      if (pct) pct.textContent = `${pctNum}%`;
      persist();
    });
  });

  document.querySelectorAll<HTMLInputElement>('[data-pan]').forEach((input) => {
    input.addEventListener('input', () => {
      const id = input.dataset.pan as ChannelId;
      const val = Number(input.value);
      state.pans[id] = val;
      engine.setChannelPan(id, val);
      persist();
    });
    input.addEventListener('dblclick', () => {
      const id = input.dataset.pan as ChannelId;
      state.pans[id] = 0;
      input.value = '0';
      engine.setChannelPan(id, 0);
      persist();
    });
  });

  document.getElementById('btn-save-mix')?.addEventListener('click', () => {
    const inp = document.getElementById('input-mix-name') as HTMLInputElement | null;
    const name = inp?.value.trim() || `${activeRoom().shortName} Mix`;
    const item: CustomMix = {
      id: `${Date.now()}`,
      name,
      roomId: state.roomId,
      mix: { ...state.mix },
      pans: { ...state.pans },
      tone: state.tone,
      createdAt: new Date().toISOString(),
    };
    state.customMixes = [item, ...state.customMixes];
    saveCustomMixes(state.customMixes);
    render();
    showToast(`Saved "${name}"`);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-load-mix]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.customMixes.find((m) => m.id === btn.dataset.loadMix);
      if (!found) return;
      state.roomId = found.roomId;
      state.visitedRooms.add(found.roomId);
      state.mix = { ...found.mix };
      state.pans = { ...found.pans };
      state.tone = found.tone;
      for (const ch of CHANNELS) state.muted[ch.id] = false;
      document.documentElement.style.setProperty('--accent', activeRoom().accent);
      atmosphere?.setRoom(found.roomId);
      syncEngineAndVisuals();
      ensureAudioPlaying();
      persist();
      state.drawerTab = 'mixer';
      render();
      showToast(`Loaded "${found.name}"`);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-del-mix]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.customMixes = state.customMixes.filter((m) => m.id !== btn.dataset.delMix);
      saveCustomMixes(state.customMixes);
      render();
      showToast('Mix removed');
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-del-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sessions = state.sessions.filter((s) => s.id !== btn.dataset.delSession);
      saveSessions(state.sessions);
      render();
      showToast('Entry removed');
    });
  });

  document.getElementById('btn-copy-md')?.addEventListener('click', () => void copyMarkdownLog());
  document.getElementById('btn-export-md')?.addEventListener('click', downloadMarkdownLog);
}

// Strictly guard modifier keys so Cmd+S / Cmd+F / Cmd+1..6 / Cmd+M are NEVER hijacked
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (state.showDoorway) {
    if (e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      enterSanctuary(true);
    }
    return;
  }

  if (e.code === 'Space' && tag !== 'BUTTON') {
    e.preventDefault();
    audioUnlocked = true;
    void engine.togglePlay().then(() => syncPlayButtons());
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    startOrPauseTimer();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    applySurpriseRecipe();
  } else if (e.key === 'f' || e.key === 'F') {
    state.zenMode = !state.zenMode;
    if (state.zenMode) state.drawerOpen = false;
    render();
  } else if (e.key === 'm' || e.key === 'M') {
    state.masterMuted = !state.masterMuted;
    engine.setMasterMuted(state.masterMuted);
    render();
    showToast(state.masterMuted ? 'Audio muted' : 'Audio unmuted');
  } else if (e.key === '?') {
    state.modal = state.modal === 'about' ? null : 'about';
    render();
  } else if (e.key >= '1' && e.key <= '6') {
    const idx = Number(e.key) - 1;
    if (ROOMS[idx]) selectRoom(ROOMS[idx].id, true);
  } else if (e.key === 'Escape') {
    if (state.modal) {
      stopBreathingCycle(false);
      state.modal = null;
      render();
    } else if (state.drawerOpen) {
      state.drawerOpen = false;
      render();
    }
  }
});

registerOfflineWorker();
mountShell();
