import './styles/main.css';
import {
  ATELIER_CHANNELS,
  AtelierChannelId,
  CHANNELS,
  CORE_CHANNELS,
  ChannelId,
  ROOMS,
  RoomId,
  SURPRISE_RECIPES,
  VOICE_CUES,
  createDefaultMix,
  createDefaultMuted,
  createDefaultPans,
  isAtelierChannel,
  pickRoomForTimeOfDay,
} from './data/catalog';
import {
  FOCUS_DURATIONS,
  LIGHTING_MODES,
  LightingModeId,
  ProgressionState,
  SanctuarySealDef,
  SealId,
  calculateSessionEmbers,
  evaluateNewSeals,
  getLanternKind,
  getLanternLabel,
} from './data/atelier';
import { ElsewhereSoundEngine } from './audio/soundEngine';
import { MediaSessionBridge } from './audio/mediaSessionBridge';
import { ROOM_SVGS, RoomAtmosphereCanvas } from './visuals/roomScenes';
import { EMBER_SVG, SEAL_ICONS } from './visuals/keepsakeShelf';
import { exportSanctuaryPostcardPng } from './visuals/postcardExport';
import { AtelierTab, renderAtelierDialogContent } from './ui/atelierDialog';
import { MiniSanctuaryWindow, MiniWindowSnapshot, isMiniWindowSupported } from './ui/miniWindow';
import {
  OfflineProgress,
  OfflineStatus,
  checkAndUpdateInBackground,
  disable as disableOfflinePackStorage,
  enable as enableOfflinePackStorage,
  fetchNetworkManifest,
  formatBytes,
  getStatus as getOfflinePackStatus,
} from './offline/offlinePack';
import {
  CustomMix,
  FocusSessionEntry,
  SessionOutcome,
  clearDemoBackup,
  createDemoBackupIfNeeded,
  createInitialProgress,
  decodeShareHash,
  encodeShareHash,
  formatOutcomeLabel,
  getLocalDateKey,
  hasDemoBackup,
  isValidLocalDateKey,
  loadCustomMixes,
  loadPrefs,
  loadProgress,
  loadSessions,
  restoreDemoBackup,
  saveCustomMixes,
  savePrefs,
  saveProgress,
  saveSessions,
  sessionsToMarkdown,
} from './state/storage';

type DrawerTab = 'mixer' | 'saved' | 'journal';

interface DispatchNotice {
  kicker: string;
  title: string;
  sub: string;
  embersDelta: number;
  iconSvg: string;
  openTab: AtelierTab;
  sessionId?: string;
  sticky?: boolean;
}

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
  vinyl: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6a6 6 0 0 1 5.2 3"/></svg>`,
  chimes: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5h12"/><path d="M9 5v11"/><path d="M12 5v14"/><path d="M15 5v9"/><circle cx="12" cy="19" r="1.5"/></svg>`,
  crickets: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c4-7 12-7 16 0"/><path d="M7 13c3-4 7-4 10 0"/><circle cx="12" cy="7" r="1.5"/></svg>`,
  thunder: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5.5 13h6l-1 8L18.5 11h-6z"/></svg>`,
};

const PLAY_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="margin-left:2px;"><polygon points="6,4 20,12 6,20"/></svg>`;
const SOUND_ON_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.18"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const SOUND_OFF_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
const MIXER_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2.2" fill="currentColor"/></svg>`;
const SPARK_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>`;
const SHARE_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const ZEN_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
const PIP_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="15" rx="2.5"/><rect x="11" y="10" width="8" height="6" rx="1.2" fill="currentColor" stroke="none"/></svg>`;
const MAIL_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const COPY_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const OFFLINE_DL_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/></svg>`;
const OFFLINE_OK_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
const OFFLINE_WARN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;

const engine = new ElsewhereSoundEngine();
const mediaSession = new MediaSessionBridge();
const CAN_USE_PIP = isMiniWindowSupported();

const sharedFromUrl = decodeShareHash(window.location.hash);
const initialPrefs = loadPrefs();
const initialSessions = loadSessions();
const initialCustomMixes = loadCustomMixes();
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const initialRoomId: RoomId =
  sharedFromUrl?.roomId ??
  (initialPrefs.roomId && ROOMS.some((r) => r.id === initialPrefs.roomId)
    ? initialPrefs.roomId
    : pickRoomForTimeOfDay());

const initialRoom = ROOMS.find((r) => r.id === initialRoomId) ?? ROOMS[0];
const initialProgress = loadProgress(initialRoom.id, initialSessions);

function clampLockedAtelierLayers(
  mix: Record<ChannelId, number>,
  unlockedSounds: AtelierChannelId[]
): Record<ChannelId, number> {
  const next = createDefaultMix(mix);
  for (const ch of ATELIER_CHANNELS) {
    const id = ch.id as AtelierChannelId;
    if (!unlockedSounds.includes(id)) {
      next[id] = 0;
    }
  }
  return next;
}

const state = {
  showDoorway: !initialPrefs.hasEntered,
  sharedBannerTitle: sharedFromUrl?.title ?? (sharedFromUrl ? `${initialRoom.name} (Shared Mix)` : ''),
  sharedHadLockedLayers: Boolean(
    sharedFromUrl?.hadAtelierLayers &&
      ATELIER_CHANNELS.some(
        (ch) =>
          (sharedFromUrl.mix[ch.id] ?? 0) > 0.01 &&
          !initialProgress.unlockedSounds.includes(ch.id as AtelierChannelId)
      )
  ),
  roomId: initialRoom.id as RoomId,
  masterVolume: initialPrefs.masterVolume ?? 0.78,
  masterMuted: false,
  tone: sharedFromUrl?.tone ?? initialPrefs.tone ?? initialRoom.tone,
  mix: clampLockedAtelierLayers(
    {
      ...initialRoom.mix,
      ...(sharedFromUrl ? sharedFromUrl.mix : initialPrefs.mix ?? {}),
    },
    initialProgress.unlockedSounds
  ),
  pans: createDefaultPans(initialPrefs.pans),
  muted: createDefaultMuted(initialPrefs.muted),
  showStereo: false,
  motionEnabled: initialPrefs.motionEnabled ?? !reducedMotion,
  voiceCuesEnabled: initialPrefs.voiceCuesEnabled ?? false,
  fadeAtEndEnabled: initialPrefs.fadeAtEndEnabled ?? false,
  offlineEnabled: initialPrefs.offlineEnabled ?? false,
  offlineStatus: (initialPrefs.offlineEnabled ? 'missing' : 'off') as OfflineStatus,
  offlineProgress: null as OfflineProgress | null,
  offlineSavedAt: initialPrefs.offlineSavedAt ?? '',
  offlinePersisted: (initialPrefs.offlinePersisted ?? null) as boolean | null,
  offlineTotalBytes: 0,
  offlineFileCount: 0,
  offlineManifestBytes: 0,
  offlineError: '',
  canInstallApp: false,
  intention: initialPrefs.intention ?? '',
  intentionPlaceholder: 'What are you focusing on? (optional)',
  draftMixName: '',
  zenMode: false,
  drawerOpen: false,
  drawerTab: 'mixer' as DrawerTab,
  atelierOpen: false,
  atelierTab: 'shop' as AtelierTab,
  demoOpen: false,
  blurPostcardGoal: false,
  pipOpen: false,
  previewLightId: null as LightingModeId | null,
  confirmReset: false,
  customMixes: initialCustomMixes as CustomMix[],
  sessions: initialSessions as FocusSessionEntry[],
  progress: initialProgress as ProgressionState,
  timerMode: 'focus' as 'focus' | 'break',
  preBreakTone: null as number | null,
  timerMinutes: sharedFromUrl?.minutes ?? initialRoom.defaultMinutes,
  timerTotalSec: (sharedFromUrl?.minutes ?? initialRoom.defaultMinutes) * 60,
  timerSecondsLeft: (sharedFromUrl?.minutes ?? initialRoom.defaultMinutes) * 60,
  timerRunning: false,
  timerHasStarted: false,
  timerLoggedThisRun: false,
  timerEndAt: null as number | null,
  closureSessionId: null as string | null,
  closureEmbers: 0,
  modal: null as null | 'about' | 'breath',
  breathRunning: false,
  breathCycle: 0,
  breathPhaseLabel: 'Ready',
  breathClass: '' as '' | 'inhale' | 'hold' | 'exhale',
  surpriseIdx: -1,
  toast: '',
};

let offlineOpId = 0;

let timerInterval: number | null = null;
let breathInterval: number | null = null;
let toastTimer: number | null = null;
let previewLightTimer: number | null = null;
let dispatchTimer: number | null = null;
let dispatchPaused = false;
let activeDispatch: DispatchNotice | null = null;
const dispatchQueue: DispatchNotice[] = [];
let atmosphere: RoomAtmosphereCanvas | null = null;
let lastRenderedBackdropKey = '';
let audioUnlocked = false;
let priorFocusBeforeDispatch: HTMLElement | null = null;
let deferredInstallPrompt: (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null =
  null;

const IS_SAFARI =
  /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
  state.canInstallApp = true;
  render();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  state.canInstallApp = false;
  render();
  showToast('Elsewhere installed');
});

async function promptInstallApp(): Promise<void> {
  if (!deferredInstallPrompt) return;
  try {
    await deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
  } catch {
    // User dismissed or prompt failed
  } finally {
    deferredInstallPrompt = null;
    state.canInstallApp = false;
    render();
  }
}

function registerOfflineWorker(): void {
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
    const reg = () => {
      void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    };
    if (document.readyState === 'complete') {
      reg();
    } else {
      window.addEventListener('load', reg, { once: true });
    }
  }
}

function getOfflineProgressPct(): number {
  if (state.offlineStatus === 'ready') return 100;
  if (state.offlineStatus !== 'downloading') return 0;
  const p = state.offlineProgress;
  if (!p) return 8;
  if (p.totalBytes > 0) return Math.max(8, Math.min(100, Math.round((p.doneBytes / p.totalBytes) * 100)));
  if (p.totalFiles > 0) return Math.max(8, Math.min(100, Math.round((p.doneFiles / p.totalFiles) * 100)));
  return 8;
}

function renderOfflineStripInner(): string {
  const sizeLabel = getOfflineSizeLabel();
  if (state.offlineStatus === 'downloading') {
    const p = state.offlineProgress;
    const pct = getOfflineProgressPct();
    const sub =
      p && p.totalFiles > 0
        ? `${p.doneFiles}/${p.totalFiles} files · ${formatBytes(p.doneBytes)} / ${formatBytes(p.totalBytes)}`
        : 'Preparing offline copy…';
    return `
      <span class="offline-strip-icon is-pulse" aria-hidden="true">${OFFLINE_DL_SVG}</span>
      <span class="offline-strip-text">
        <span class="offline-strip-title">Saving for Offline…</span>
        <span class="offline-strip-sub mono">${escapeHtml(sub)}</span>
      </span>
      <span class="offline-strip-pill mono">${pct}%</span>
      <span class="offline-strip-progress" aria-hidden="true"></span>
    `;
  }

  if (state.offlineStatus === 'ready') {
    const savedSize = state.offlineTotalBytes > 0 ? formatBytes(state.offlineTotalBytes) : sizeLabel;
    return `
      <span class="offline-strip-icon" aria-hidden="true">${OFFLINE_OK_SVG}</span>
      <span class="offline-strip-text">
        <span class="offline-strip-title">Offline Ready</span>
        <span class="offline-strip-sub">${escapeHtml(savedSize)} saved · Works without Wi&#8209;Fi</span>
      </span>
      <span class="offline-strip-pill"><span class="offline-led" aria-hidden="true"></span>Ready ✓</span>
    `;
  }

  if (state.offlineStatus === 'error') {
    return `
      <span class="offline-strip-icon" aria-hidden="true">${OFFLINE_WARN_SVG}</span>
      <span class="offline-strip-text">
        <span class="offline-strip-title">Offline Save Failed</span>
        <span class="offline-strip-sub">Check connection and try again</span>
      </span>
      <span class="offline-strip-pill">Retry</span>
    `;
  }

  if (state.offlineStatus === 'missing') {
    return `
      <span class="offline-strip-icon" aria-hidden="true">${OFFLINE_WARN_SVG}</span>
      <span class="offline-strip-text">
        <span class="offline-strip-title">Offline Copy Cleared</span>
        <span class="offline-strip-sub">Browser cleared cache · ${escapeHtml(sizeLabel)}</span>
      </span>
      <span class="offline-strip-pill">Re-save</span>
    `;
  }

  return `
    <span class="offline-strip-icon" aria-hidden="true">${OFFLINE_DL_SVG}</span>
    <span class="offline-strip-text">
      <span class="offline-strip-title">Offline Mode</span>
      <span class="offline-strip-sub">Work without Wi&#8209;Fi · ${escapeHtml(sizeLabel)}</span>
    </span>
    <span class="offline-strip-pill">Save</span>
  `;
}

function updateOfflineButtonDom(): void {
  const btn = document.getElementById('btn-offline-toggle') as HTMLButtonElement | null;
  if (btn) {
    btn.dataset.offlineState = state.offlineStatus;
    btn.style.setProperty('--offline-pct', `${getOfflineProgressPct()}%`);
    btn.title = getOfflineSwitchTooltip();
    btn.disabled = state.offlineStatus === 'downloading';
    btn.setAttribute('aria-pressed', String(state.offlineStatus === 'ready'));
    btn.classList.toggle('active', state.offlineStatus === 'ready');
    btn.innerHTML = renderOfflineStripInner();
  }
  const aboutStatus = document.getElementById('about-offline-status');
  if (aboutStatus) {
    aboutStatus.textContent =
      state.offlineStatus === 'ready'
        ? 'Ready ✓'
        : state.offlineStatus === 'downloading'
          ? state.offlineProgress && state.offlineProgress.totalFiles > 0
            ? `Saving ${state.offlineProgress.doneFiles}/${state.offlineProgress.totalFiles}`
            : 'Saving…'
          : state.offlineStatus === 'error'
            ? 'Retry needed'
            : state.offlineStatus === 'missing'
              ? 'Missing'
              : 'Off';
    aboutStatus.classList.toggle('offline-ready-pill', state.offlineStatus === 'ready');
  }
  const aboutBtn = document.getElementById('btn-about-offline') as HTMLButtonElement | null;
  if (aboutBtn) {
    aboutBtn.disabled = state.offlineStatus === 'downloading';
    aboutBtn.className = state.offlineStatus === 'ready' ? 'btn-secondary' : 'btn-primary';
    aboutBtn.textContent =
      state.offlineStatus === 'ready'
        ? 'Remove Offline Copy'
        : state.offlineStatus === 'error'
          ? 'Retry Offline Download'
          : `Save for Offline (${getOfflineSizeLabel()})`;
  }
}

function getOfflineSizeLabel(): string {
  const bytes = state.offlineTotalBytes || state.offlineManifestBytes;
  return bytes > 0 ? `~${formatBytes(bytes)}` : '~6 MB';
}

function getOfflineSwitchTooltip(): string {
  if (state.offlineStatus === 'ready') {
    return `Offline copy ready (${getOfflineSizeLabel()}). Click to remove.`;
  }
  if (state.offlineStatus === 'error') {
    return state.offlineError || `Download failed. Click to retry (${getOfflineSizeLabel()}).`;
  }
  if (state.offlineStatus === 'missing') {
    return `Offline copy was cleared by the browser. Click to save ${getOfflineSizeLabel()} again.`;
  }
  return `Save ${getOfflineSizeLabel()} for offline use`;
}

async function initOfflinePackState(): Promise<void> {
  const opAtStart = offlineOpId;
  try {
    const info = await getOfflinePackStatus(state.offlineEnabled, {
      savedAt: state.offlineSavedAt || undefined,
      persisted: state.offlinePersisted,
    });
    if (opAtStart !== offlineOpId) return;
    state.offlineStatus = info.status;
    if (info.totalBytes) state.offlineTotalBytes = info.totalBytes;
    if (info.fileCount) state.offlineFileCount = info.fileCount;
    if (info.persisted !== undefined) state.offlinePersisted = info.persisted;
    updateOfflineButtonDom();
  } catch {
    // Keep current state
  }

  // Fetch manifest size hint in the background (network only, zero caching) so Off tooltip shows exact size
  if (navigator.onLine && !state.offlineManifestBytes) {
    void fetchNetworkManifest()
      .then((m) => {
        state.offlineManifestBytes = m.totalBytes;
        updateOfflineButtonDom();
      })
      .catch(() => undefined);
  }

  // When offline mode is enabled and online, check for a newer build during idle time
  if (state.offlineEnabled) {
    const runCheck = () => {
      const bgOp = offlineOpId;
      void checkAndUpdateInBackground(
        state.offlineEnabled,
        (updated) => {
          // Cancel stale update if user disabled offline mode while download was in flight
          if (bgOp !== offlineOpId || !state.offlineEnabled) {
            void disableOfflinePackStorage();
            return;
          }
          state.offlineStatus = 'ready';
          state.offlineTotalBytes = updated.totalBytes;
          state.offlineFileCount = updated.fileCount;
          state.offlineSavedAt = updated.savedAt;
          state.offlinePersisted = updated.persisted;
          state.offlineError = '';
          persist();
          updateOfflineButtonDom();
          showToast('Offline copy updated');
        },
        () => {
          if (bgOp !== offlineOpId || !state.offlineEnabled) return;
          state.offlineStatus = 'missing';
          updateOfflineButtonDom();
        }
      );
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(runCheck, { timeout: 2500 });
    } else {
      window.setTimeout(runCheck, 1200);
    }
  }
}

async function toggleOfflineMode(): Promise<void> {
  if (state.offlineStatus === 'downloading') return;
  const myOp = ++offlineOpId;

  if (state.offlineStatus === 'ready') {
    await disableOfflinePackStorage();
    if (myOp !== offlineOpId) return;
    state.offlineEnabled = false;
    state.offlineStatus = 'off';
    state.offlineSavedAt = '';
    state.offlinePersisted = null;
    state.offlineTotalBytes = 0;
    state.offlineFileCount = 0;
    state.offlineError = '';
    persist();
    render();
    showToast('Offline copy removed');
    return;
  }

  state.offlineStatus = 'downloading';
  state.offlineError = '';
  state.offlineProgress = { doneFiles: 0, totalFiles: 0, doneBytes: 0, totalBytes: 0 };
  render();

  try {
    const result = await enableOfflinePackStorage((progress) => {
      if (myOp !== offlineOpId) return;
      state.offlineProgress = progress;
      updateOfflineButtonDom();
      const aboutProgress = document.getElementById('about-offline-status');
      if (aboutProgress) {
        aboutProgress.textContent = `Saving ${progress.doneFiles}/${progress.totalFiles} (${formatBytes(progress.doneBytes)} / ${formatBytes(progress.totalBytes)})`;
      }
    });
    if (myOp !== offlineOpId) return;
    state.offlineEnabled = true;
    state.offlineStatus = 'ready';
    state.offlineProgress = null;
    state.offlineTotalBytes = result.totalBytes;
    state.offlineFileCount = result.fileCount;
    state.offlineSavedAt = result.savedAt;
    state.offlinePersisted = result.persisted;
    state.offlineError = '';
    persist();
    render();
    showToast(`Offline copy ready (${formatBytes(result.totalBytes)})`);
  } catch (err) {
    if (myOp !== offlineOpId) return;
    state.offlineStatus = 'error';
    state.offlineProgress = null;
    state.offlineError = err instanceof Error ? err.message : 'Download failed';
    render();
    showToast('Offline save failed — click Retry');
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
    offlineEnabled: state.offlineEnabled,
    offlineSavedAt: state.offlineSavedAt || undefined,
    offlinePersisted: state.offlinePersisted,
    intention: state.intention,
  });
}

function persistProgress(): void {
  saveProgress(state.progress);
}

function announceScreenReader(text: string): void {
  const doc = document as Document & { ariaNotify?: (msg: string) => void };
  if (typeof doc.ariaNotify === 'function') {
    doc.ariaNotify(text);
    return;
  }
  const sr = document.getElementById('sr-announcer');
  if (sr) {
    sr.textContent = '';
    window.requestAnimationFrame(() => {
      sr.textContent = text;
    });
  }
}

function clearToast(): void {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  state.toast = '';
  const pill = document.getElementById('toast-pill');
  if (pill) pill.style.display = 'none';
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
    clearToast();
  }, 2800);
}

function hideDispatch(restoreFocus = false): void {
  if (dispatchTimer !== null) {
    window.clearTimeout(dispatchTimer);
    dispatchTimer = null;
  }
  const el = document.getElementById('seal-dispatch') as (HTMLElement & { hidePopover?: () => void }) | null;
  if (el) {
    if (typeof el.hidePopover === 'function') {
      try {
        el.hidePopover();
      } catch {
        // Ignore if not open
      }
    }
    el.classList.remove('is-open');
  }
  activeDispatch = null;
  if (restoreFocus && priorFocusBeforeDispatch && document.contains(priorFocusBeforeDispatch)) {
    priorFocusBeforeDispatch.focus({ preventScroll: true });
    priorFocusBeforeDispatch = null;
  }
  if (dispatchQueue.length > 0 && !isAnyModalOpen()) {
    window.setTimeout(() => flushDispatchQueue(), 220);
  }
}

function scheduleDispatchAutoDismiss(): void {
  if (dispatchTimer !== null) window.clearTimeout(dispatchTimer);
  if (dispatchPaused || activeDispatch?.sticky) return;
  dispatchTimer = window.setTimeout(() => {
    hideDispatch(false);
  }, 6500);
}

function isAnyModalOpen(): boolean {
  const dialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  return Boolean(state.modal !== null || state.showDoorway || (dialog && dialog.open));
}

function flushDispatchQueue(): void {
  if (activeDispatch || dispatchQueue.length === 0 || isAnyModalOpen()) return;
  clearToast();
  const notice = dispatchQueue.shift()!;
  activeDispatch = notice;
  const el = document.getElementById('seal-dispatch') as (HTMLElement & { showPopover?: () => void }) | null;
  if (!el) return;

  priorFocusBeforeDispatch = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const closureRow = notice.sessionId
    ? `
      <div class="dispatch-closure-row" role="group" aria-label="Session wrap-up">
        <div class="dispatch-outcomes">
          <button type="button" class="btn-secondary dispatch-chip" data-dispatch-outcome="shipped">✓ Shipped</button>
          <button type="button" class="btn-secondary dispatch-chip" data-dispatch-outcome="in-progress">◐ In Progress</button>
          <button type="button" class="btn-secondary dispatch-chip" data-dispatch-outcome="next-step">→ Next Step</button>
        </div>
        <div class="dispatch-next-actions">
          <button type="button" class="btn-primary dispatch-chip" id="btn-dispatch-break">5m Break</button>
          <button type="button" class="btn-secondary dispatch-chip" id="btn-dispatch-breath">1-Min Breath</button>
        </div>
      </div>
    `
    : '';

  el.classList.toggle('has-closure', Boolean(notice.sessionId));
  el.innerHTML = `
    <div class="dispatch-top-row">
      <div class="dispatch-crest" aria-hidden="true">${notice.iconSvg}</div>
      <div class="dispatch-body">
        <div class="dispatch-kicker">${escapeHtml(notice.kicker)}</div>
        <div class="dispatch-title">${escapeHtml(notice.title)}</div>
        <div class="dispatch-sub">${escapeHtml(notice.sub)}</div>
      </div>
      <div class="dispatch-actions">
        ${notice.embersDelta > 0 ? `<span class="dispatch-embers mono">+${notice.embersDelta} ✦</span>` : ''}
        <button type="button" class="btn-secondary dispatch-view-btn" id="btn-dispatch-open">Atelier</button>
        <button
          type="button"
          class="drawer-close-btn dispatch-close-btn"
          id="btn-dispatch-close"
          popovertarget="seal-dispatch"
          popovertargetaction="hide"
          aria-label="Dismiss notification"
        >×</button>
      </div>
    </div>
    ${closureRow}
  `;

  if (typeof el.showPopover === 'function') {
    try {
      el.showPopover();
    } catch {
      el.classList.add('is-open');
    }
  } else {
    el.classList.add('is-open');
  }

  document.getElementById('btn-dispatch-open')?.addEventListener('click', () => {
    const tab = notice.openTab;
    state.closureSessionId = null;
    hideDispatch(false);
    openAtelierDialog(tab);
    syncMiniWindow();
  });
  document.getElementById('btn-dispatch-close')?.addEventListener('click', () => {
    state.closureSessionId = null;
    hideDispatch(true);
    syncMiniWindow();
  });
  el.querySelectorAll<HTMLButtonElement>('[data-dispatch-outcome]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applySessionOutcome(btn.dataset.dispatchOutcome as SessionOutcome, notice.sessionId);
    });
  });
  document.getElementById('btn-dispatch-break')?.addEventListener('click', () => {
    startBreakMode(5);
  });
  document.getElementById('btn-dispatch-breath')?.addEventListener('click', () => {
    state.closureSessionId = null;
    hideDispatch(false);
    stopBreathingCycle(false);
    state.drawerOpen = false;
    state.modal = 'breath';
    render();
    runBreathingCycle();
    syncMiniWindow();
  });

  // Per Modern Web Guidance: announce visible text only + "Actions available"
  announceScreenReader(
    `${notice.kicker}: ${notice.title}. ${notice.sub}${notice.embersDelta > 0 ? `, plus ${notice.embersDelta} Embers` : ''}. Actions available.`
  );
  scheduleDispatchAutoDismiss();
}

function enqueueDispatch(notice: DispatchNotice): void {
  dispatchQueue.push(notice);
  if (!isAnyModalOpen()) {
    flushDispatchQueue();
  }
}

function activeRoom() {
  return ROOMS.find((r) => r.id === state.roomId) ?? ROOMS[0];
}

function effectiveLighting(): LightingModeId {
  return state.previewLightId ?? state.progress.activeLight;
}

function syncLightingAndMotionDom(): void {
  const stage = document.querySelector('.sanctuary-stage');
  const light = effectiveLighting();
  if (stage) {
    stage.setAttribute('data-lighting', light);
    stage.classList.toggle('motion-off', !state.motionEnabled);
  }
  document.documentElement.classList.toggle('motion-off', !state.motionEnabled);
  atmosphere?.setLightingMode(light);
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

function updateDocumentTitle(): void {
  if (state.timerRunning) {
    const prefix = state.timerMode === 'break' ? 'Break ' : '';
    document.title = `${prefix}${formatTime(state.timerSecondsLeft)} · ${activeRoom().shortName} — Elsewhere`;
  } else {
    document.title = BASE_TITLE;
  }
}

function syncMediaSessionMetadata(): void {
  const room = activeRoom();
  mediaSession.updateMetadata({
    title: state.intention.trim() || room.name,
    artist: 'Elsewhere',
    album: room.mood,
    imageUrl: room.imageUrl,
  });
}

function getMiniWindowSnapshot(): MiniWindowSnapshot {
  const room = activeRoom();
  const total = Math.max(1, state.timerTotalSec);
  const progressPct = Math.round(Math.max(0, Math.min(100, ((total - state.timerSecondsLeft) / total) * 100)));
  return {
    roomName: room.name,
    roomShortName: room.shortName,
    roomImageUrl: room.imageUrl,
    accent: room.accent,
    activeLight: effectiveLighting(),
    intention: state.intention,
    timerText: formatTime(state.timerSecondsLeft),
    progressPct,
    timerMode: state.timerMode,
    timerRunning: state.timerRunning,
    timerHasStarted: state.timerHasStarted,
    audioPlaying: engine.playing,
    closureSessionId: state.closureSessionId,
    closureEmbers: state.closureEmbers,
  };
}

const miniWindow = new MiniSanctuaryWindow({
  onToggleAudio: () => {
    toggleSoundscape();
  },
  onToggleTimer: () => {
    startOrPauseTimer();
  },
  onExtendTimer: () => {
    extendTimer(5);
  },
  onStartBreak: () => {
    startBreakMode(5);
  },
  onSelectOutcome: (outcome) => {
    applySessionOutcome(outcome, state.closureSessionId ?? undefined);
  },
  onClosed: () => {
    state.pipOpen = false;
    const btn = document.getElementById('btn-pip');
    if (btn) {
      btn.classList.remove('on');
      btn.setAttribute('aria-pressed', 'false');
    }
  },
});

function syncMiniWindow(): void {
  miniWindow.sync(getMiniWindowSnapshot());
}

async function toggleMiniWindow(): Promise<void> {
  if (!CAN_USE_PIP) return;
  try {
    const opened = await miniWindow.toggle(getMiniWindowSnapshot());
    state.pipOpen = opened;
    const btn = document.getElementById('btn-pip');
    if (btn) {
      btn.classList.toggle('on', opened);
      btn.setAttribute('aria-pressed', String(opened));
    }
  } catch {
    showToast('Mini Window was blocked by the browser');
  }
}

function cycleRoomStep(delta: 1 | -1): void {
  const idx = ROOMS.findIndex((r) => r.id === state.roomId);
  const next = ROOMS[(idx + delta + ROOMS.length) % ROOMS.length];
  if (next) selectRoom(next.id, engine.playing);
}

function reconcileProgressFromSessions(): void {
  const completed = state.sessions.filter((s) => s.completed);
  state.progress.completedSessionsCount = completed.length;
  state.progress.totalCompletedMinutes = completed.reduce((acc, s) => acc + Math.max(0, Math.round(s.minutes)), 0);
  state.progress.longestSessionMinutes = completed.reduce((acc, s) => Math.max(acc, Math.round(s.minutes)), 0);
  state.progress.quietDays = Array.from(
    new Set(
      completed.map((s) =>
        isValidLocalDateKey(s.localDate) ? s.localDate : getLocalDateKey(new Date(s.timestamp))
      )
    )
  );
  persistProgress();
}

function applySessionOutcome(outcome: SessionOutcome, sessionId?: string): void {
  const targetId = sessionId ?? state.closureSessionId;
  const entry = targetId ? state.sessions.find((s) => s.id === targetId) : state.sessions[0];
  if (entry) {
    entry.outcome = outcome;
    saveSessions(state.sessions);
  }
  state.closureSessionId = null;
  hideDispatch(false);

  if (outcome === 'shipped') {
    state.intention = '';
    state.intentionPlaceholder = 'What are you focusing on? (optional)';
    persist();
    render();
    syncMediaSessionMetadata();
    syncMiniWindow();
    showToast('Marked Shipped — clean slate for your next block');
  } else if (outcome === 'in-progress') {
    render();
    syncMiniWindow();
    showToast('Saved In Progress — focus goal kept');
  } else {
    state.intention = '';
    state.intentionPlaceholder = 'Next step for your next block...';
    persist();
    render();
    syncMediaSessionMetadata();
    syncMiniWindow();
    const inp = document.getElementById('intention-input') as HTMLInputElement | null;
    inp?.focus();
    showToast('Set your next step for the upcoming block');
  }
}

function startBreakMode(minutes = 5): void {
  stopTimerInterval();
  state.closureSessionId = null;
  hideDispatch(false);
  if (state.preBreakTone === null) {
    state.preBreakTone = state.tone;
    const softer = Math.max(0.22, Number((state.tone - 0.14).toFixed(2)));
    state.tone = softer;
    engine.setTone(softer);
    syncToneVisual();
  }
  state.timerMode = 'break';
  state.timerTotalSec = minutes * 60;
  state.timerSecondsLeft = minutes * 60;
  state.timerHasStarted = true;
  state.timerLoggedThisRun = false;
  state.timerRunning = true;
  state.timerEndAt = Date.now() + state.timerSecondsLeft * 1000;
  if (state.voiceCuesEnabled) {
    engine.playVoiceCue(VOICE_CUES.break.url);
  }
  updateDocumentTitle();
  startCountdownTick();
  render();
  syncMiniWindow();
  showToast(`${minutes}m Break started — rest your eyes`);
}

function endBreakMode(naturalComplete = false): void {
  stopTimerInterval();
  if (state.preBreakTone !== null) {
    state.tone = state.preBreakTone;
    state.preBreakTone = null;
    engine.setTone(state.tone);
    syncToneVisual();
  }
  state.timerMode = 'focus';
  state.timerHasStarted = false;
  state.timerLoggedThisRun = false;
  state.timerTotalSec = state.timerMinutes * 60;
  state.timerSecondsLeft = state.timerTotalSec;
  if (naturalComplete) {
    engine.playSealChime();
    showToast('5m Break complete — ready for your next focus block');
  }
  render();
  syncMiniWindow();
}

function syncToneVisual(): void {
  const warmth = Math.max(0, Math.min(1, 1 - state.tone));
  document.documentElement.style.setProperty('--tone-warmth', warmth.toFixed(2));
}

function syncEngineAndVisuals(): void {
  engine.setMasterVolume(state.masterVolume);
  engine.setMasterMuted(state.masterMuted);
  engine.setTone(state.tone);
  for (const ch of CHANNELS) {
    engine.setChannelLevel(ch.id, state.mix[ch.id] ?? 0);
    engine.setChannelMuted(ch.id, state.muted[ch.id] ?? false);
    engine.setChannelPan(ch.id, state.pans[ch.id] ?? 0);
  }
  syncToneVisual();
  syncLightingAndMotionDom();
  atmosphere?.setAudioLevels(state.mix, state.muted);
}

let resumeAudioWithTimer = false;

function isSoundAudible(): boolean {
  return engine.playing && !state.masterMuted && state.masterVolume > 0.01;
}

function toggleSoundscape(): void {
  audioUnlocked = true;
  resumeAudioWithTimer = false;
  if (isSoundAudible()) {
    engine.pause();
    syncPlayButtons();
    syncMiniWindow();
  } else {
    if (state.masterMuted || state.masterVolume <= 0.01) {
      state.masterMuted = false;
      if (state.masterVolume <= 0.01) {
        state.masterVolume = 0.72;
        engine.setMasterVolume(state.masterVolume);
      }
      engine.setMasterMuted(false);
      persist();
    }
    void engine.play().then(() => {
      syncPlayButtons();
      syncMiniWindow();
    });
  }
}

function syncPlayButtons(): void {
  const btn = document.getElementById('btn-master-play');
  if (btn) {
    const audible = isSoundAudible();
    btn.classList.toggle('playing', audible);
    btn.innerHTML = audible ? SOUND_ON_SVG : SOUND_OFF_SVG;
    btn.setAttribute('aria-pressed', String(audible));
    btn.setAttribute('aria-label', audible ? 'Turn sound off' : 'Turn sound on');
    btn.setAttribute('title', audible ? 'Sound On — click to pause sound (Space)' : 'Sound Off — click to play sound (Space)');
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

function awardSealsAndNotify(playSound = true): { newlyEarned: SanctuarySealDef[]; bonusEmbers: number } {
  const newlyEarned = evaluateNewSeals(state.progress, state.customMixes.length);
  if (newlyEarned.length === 0) return { newlyEarned: [], bonusEmbers: 0 };

  const nowIso = new Date().toISOString();
  let bonusEmbers = 0;
  for (const seal of newlyEarned) {
    state.progress.unlockedSeals[seal.id] = nowIso;
    bonusEmbers += seal.reward;
  }
  state.progress.embers += bonusEmbers;
  state.progress.lifetimeEmbers += bonusEmbers;
  state.progress.hasUnseenSeal = true;
  persistProgress();

  if (playSound) {
    engine.playSealChime();
  }
  return { newlyEarned, bonusEmbers };
}

function pulseEmberPill(): void {
  const pill = document.getElementById('btn-atelier-pill');
  if (!pill || !state.motionEnabled) return;
  pill.classList.remove('ember-pulse');
  void pill.offsetWidth;
  pill.classList.add('ember-pulse');
}

function enterSanctuary(withAudio: boolean): void {
  state.showDoorway = false;
  persist();
  if (withAudio) {
    ensureAudioPlaying();
  }
  render();
  flushDispatchQueue();
}

function selectRoom(roomId: RoomId, startAudio = true): void {
  const room = ROOMS.find((r) => r.id === roomId);
  if (!room) return;
  state.roomId = room.id;

  const wasNewRoom = !state.progress.visitedRooms.includes(room.id);
  if (wasNewRoom) {
    state.progress.visitedRooms = [...state.progress.visitedRooms, room.id];
    persistProgress();
  }

  // Preserve any currently active unlocked Atelier layers while adopting the new room's core mix
  const nextMix = createDefaultMix(room.mix);
  for (const id of state.progress.unlockedSounds) {
    nextMix[id] = state.mix[id] ?? 0;
  }
  state.mix = nextMix;
  state.tone = room.tone;
  for (const ch of CORE_CHANNELS) {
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
  syncMediaSessionMetadata();
  persist();

  if (wasNewRoom) {
    const { newlyEarned, bonusEmbers } = awardSealsAndNotify(true);
    if (newlyEarned.length > 0) {
      const first = newlyEarned[0];
      enqueueDispatch({
        kicker: 'Seal Pressed',
        title: first.title,
        sub: first.rule,
        embersDelta: bonusEmbers,
        iconSvg: SEAL_ICONS[first.id],
        openTab: 'keepsakes',
      });
    }
  }
  render();
  syncMiniWindow();
}

function applySurpriseRecipe(): void {
  state.surpriseIdx = (state.surpriseIdx + 1) % SURPRISE_RECIPES.length;
  const recipe = SURPRISE_RECIPES[state.surpriseIdx];
  state.roomId = recipe.roomId;
  if (!state.progress.visitedRooms.includes(recipe.roomId)) {
    state.progress.visitedRooms = [...state.progress.visitedRooms, recipe.roomId];
    persistProgress();
  }
  const nextMix = createDefaultMix(recipe.mix);
  for (const id of state.progress.unlockedSounds) {
    nextMix[id] = state.mix[id] ?? 0;
  }
  state.mix = nextMix;
  state.tone = recipe.tone;
  for (const ch of CORE_CHANNELS) state.muted[ch.id] = false;
  document.documentElement.style.setProperty('--accent', activeRoom().accent);
  document.documentElement.style.setProperty('--room-focus-mobile', activeRoom().mobileFocus);
  syncEngineAndVisuals();
  atmosphere?.setRoom(recipe.roomId);
  ensureAudioPlaying();
  syncMediaSessionMetadata();
  persist();

  const { newlyEarned, bonusEmbers } = awardSealsAndNotify(true);
  if (newlyEarned.length > 0) {
    enqueueDispatch({
      kicker: 'Seal Pressed',
      title: newlyEarned[0].title,
      sub: newlyEarned[0].rule,
      embersDelta: bonusEmbers,
      iconSvg: SEAL_ICONS[newlyEarned[0].id],
      openTab: 'keepsakes',
    });
  }
  render();
  syncMiniWindow();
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
    showToast('Mix link copied — opens this exact room & sliders');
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

function tickTimerNow(): void {
  if (!state.timerRunning || state.timerEndAt === null) return;
  const remaining = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
  if (remaining !== state.timerSecondsLeft) {
    state.timerSecondsLeft = remaining;
    updateTimerDom();
    updateDocumentTitle();
  }
  if (remaining <= 0) {
    stopTimerInterval();
    state.timerHasStarted = false;
    if (state.timerMode === 'break') {
      endBreakMode(true);
    } else {
      completeSession();
    }
  }
}

function startCountdownTick(): void {
  if (timerInterval !== null) window.clearInterval(timerInterval);
  timerInterval = window.setInterval(tickTimerNow, 250);
}

function startOrPauseTimer(): void {
  if (state.timerRunning) {
    if (state.timerEndAt !== null) {
      state.timerSecondsLeft = Math.max(0, Math.ceil((state.timerEndAt - Date.now()) / 1000));
    }
    stopTimerInterval();
    if (state.timerMode === 'focus' && isSoundAudible()) {
      resumeAudioWithTimer = true;
      engine.pause();
    } else {
      resumeAudioWithTimer = false;
    }
    render();
    syncMiniWindow();
    return;
  }

  state.closureSessionId = null;
  const isFreshStart = !state.timerHasStarted || state.timerSecondsLeft <= 0;
  if (state.timerSecondsLeft <= 0) {
    state.timerTotalSec = (state.timerMode === 'break' ? 5 : state.timerMinutes) * 60;
    state.timerSecondsLeft = state.timerTotalSec;
  }

  state.timerHasStarted = true;
  if (isFreshStart) state.timerLoggedThisRun = false;
  state.timerRunning = true;
  state.timerEndAt = Date.now() + state.timerSecondsLeft * 1000;
  if (state.timerMode === 'focus') {
    if (isFreshStart || resumeAudioWithTimer) {
      ensureAudioPlaying();
    }
    resumeAudioWithTimer = false;
    if (isFreshStart && state.voiceCuesEnabled) {
      engine.playVoiceCue(VOICE_CUES.start.url);
    }
  }

  updateDocumentTitle();
  startCountdownTick();
  render();
  syncMiniWindow();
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
  if (state.timerMode === 'break') {
    endBreakMode(false);
    return;
  }
  stopTimerInterval();
  resumeAudioWithTimer = false;
  state.timerHasStarted = false;
  state.timerLoggedThisRun = false;
  state.timerTotalSec = state.timerMinutes * 60;
  state.timerSecondsLeft = state.timerTotalSec;
  render();
  syncMiniWindow();
}

function completeSession(overrideMinutes?: number, isDemo = false): void {
  const room = activeRoom();
  const mins = Math.max(1, Math.round(overrideMinutes ?? state.timerTotalSec / 60));
  const localDate = getLocalDateKey();
  const sessionEmbers = calculateSessionEmbers(mins);

  const entry: FocusSessionEntry = {
    id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    localDate,
    roomName: room.name,
    mood: room.mood,
    intention:
      state.intention.trim() ||
      (isDemo ? `${mins}m Demo Focus Block` : `${room.mood} session`),
    minutes: mins,
    completed: true,
    embersEarned: sessionEmbers,
    isDemo,
  };
  state.sessions = [entry, ...state.sessions];
  saveSessions(state.sessions);

  state.progress.embers += sessionEmbers;
  state.progress.lifetimeEmbers += sessionEmbers;
  state.progress.totalCompletedMinutes += mins;
  state.progress.completedSessionsCount += 1;
  state.progress.longestSessionMinutes = Math.max(state.progress.longestSessionMinutes, mins);
  if (!state.progress.quietDays.includes(localDate)) {
    state.progress.quietDays = [...state.progress.quietDays, localDate];
  }
  persistProgress();

  const { newlyEarned, bonusEmbers } = awardSealsAndNotify(false);
  const totalAwarded = sessionEmbers + bonusEmbers;
  const lanternLabel = getLanternLabel(getLanternKind(mins));

  engine.playCompletionChime();
  if (!isDemo) {
    if (state.fadeAtEndEnabled) {
      if (state.voiceCuesEnabled) engine.playVoiceCue(VOICE_CUES.winddown.url);
      engine.fadeOutAndPause(8, () => syncPlayButtons());
    } else if (state.voiceCuesEnabled) {
      engine.playVoiceCue(VOICE_CUES.break.url);
    }
  }

  const primarySeal: SealId | null = newlyEarned[0]?.id ?? null;
  state.closureSessionId = entry.id;
  state.closureEmbers = totalAwarded;
  const notice: DispatchNotice =
    newlyEarned.length > 1
      ? {
          kicker: `Session Complete · ${newlyEarned.length} Seals`,
          title: `${newlyEarned[0].title} +${newlyEarned.length - 1} more`,
          sub: `${mins}m in ${room.shortName} · ${lanternLabel} lit`,
          embersDelta: totalAwarded,
          iconSvg: SEAL_ICONS[primarySeal!],
          openTab: 'keepsakes',
          sessionId: entry.id,
          sticky: true,
        }
      : newlyEarned.length === 1
        ? {
            kicker: 'Seal Pressed',
            title: newlyEarned[0].title,
            sub: `${mins}m in ${room.shortName} · ${lanternLabel} lit`,
            embersDelta: totalAwarded,
            iconSvg: SEAL_ICONS[primarySeal!],
            openTab: 'keepsakes',
            sessionId: entry.id,
            sticky: true,
          }
        : {
            kicker: 'Session Complete',
            title: `${mins}m in ${room.shortName}`,
            sub: `${lanternLabel} lit on your Cedar Shelf`,
            embersDelta: totalAwarded,
            iconSvg: EMBER_SVG,
            openTab: 'shop',
            sessionId: entry.id,
            sticky: true,
          };

  render();
  pulseEmberPill();
  syncMiniWindow();
  enqueueDispatch(notice);
}

function logManualSession(): void {
  if (!state.timerHasStarted) {
    showToast('Start a focus block first to log elapsed time');
    return;
  }
  if (state.timerLoggedThisRun) {
    showToast('Already logged this block · finish the timer to earn Embers');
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
    embersEarned: 0,
  };
  state.timerLoggedThisRun = true;
  state.sessions = [entry, ...state.sessions];
  saveSessions(state.sessions);
  state.drawerOpen = true;
  state.drawerTab = 'journal';
  render();
  showToast(`Logged ${loggedMins}m to Journal · Finish a full timer to earn Embers`);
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
  syncMiniWindow();
}

function stopLightPreview(): void {
  if (previewLightTimer !== null) {
    window.clearTimeout(previewLightTimer);
    previewLightTimer = null;
  }
  if (state.previewLightId !== null) {
    state.previewLightId = null;
    const dialog = document.getElementById('atelier-dialog');
    dialog?.classList.remove('is-previewing-light');
    syncLightingAndMotionDom();
  }
}

function startLightPreview(modeId: LightingModeId): void {
  if (state.previewLightId === modeId) {
    stopLightPreview();
    renderAtelierDialog();
    return;
  }
  stopLightPreview();
  state.previewLightId = modeId;
  const dialog = document.getElementById('atelier-dialog');
  dialog?.classList.add('is-previewing-light');
  syncLightingAndMotionDom();
  renderAtelierDialog();
  previewLightTimer = window.setTimeout(() => {
    stopLightPreview();
    renderAtelierDialog();
  }, 10000);
}

function openAtelierDialog(tab: AtelierTab = 'shop'): void {
  state.atelierTab = tab;
  state.atelierOpen = true;
  state.confirmReset = false;
  state.demoOpen = false;
  if (tab === 'keepsakes' && state.progress.hasUnseenSeal) {
    state.progress.hasUnseenSeal = false;
    persistProgress();
  }
  const dialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (!dialog) return;
  renderAtelierDialog();
  const scrollEl = dialog.querySelector<HTMLElement>('.atelier-scroll');
  if (scrollEl) scrollEl.scrollTop = 0;
  if (!dialog.open) {
    clearToast();
    hideDispatch(false);
    dialog.showModal();
  }
  render();
}

function closeAtelierDialog(): void {
  engine.stopPreview();
  stopLightPreview();
  state.atelierOpen = false;
  state.confirmReset = false;
  const dialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (dialog && dialog.open) {
    dialog.close();
  }
  render();
  flushDispatchQueue();
}

function buyAtelierSound(id: AtelierChannelId): void {
  const def = ATELIER_CHANNELS.find((c) => c.id === id);
  if (!def) return;
  const cost = def.atelierCost ?? 45;
  if (state.progress.unlockedSounds.includes(id)) return;
  if (!Number.isFinite(state.progress.embers) || state.progress.embers < cost) {
    showToast(`Need ${cost - state.progress.embers} more Embers to unlock ${def.label}`);
    return;
  }
  engine.stopPreview();
  state.progress.embers -= cost;
  state.progress.unlockedSounds = [...state.progress.unlockedSounds, id];
  persistProgress();

  // Instant gratification: enable at a gentle 42% in the mix immediately
  state.mix[id] = 0.42;
  state.muted[id] = false;
  syncEngineAndVisuals();
  ensureAudioPlaying();
  persist();
  engine.playSealChime();
  render();
  renderAtelierDialog();
  showToast(`Unlocked ${def.label} — added to your Mixer`);
}

function buyLightingMode(id: LightingModeId): void {
  const def = LIGHTING_MODES.find((m) => m.id === id);
  if (!def || def.cost === 0) return;
  if (state.progress.unlockedLights.includes(id)) return;
  if (!Number.isFinite(state.progress.embers) || state.progress.embers < def.cost) {
    showToast(`Need ${def.cost - state.progress.embers} more Embers to unlock ${def.label}`);
    return;
  }
  stopLightPreview();
  state.progress.embers -= def.cost;
  state.progress.unlockedLights = [...state.progress.unlockedLights, id];
  state.progress.activeLight = id;
  persistProgress();
  syncLightingAndMotionDom();
  engine.playSealChime();
  render();
  renderAtelierDialog();
  showToast(`Unlocked & equipped ${def.label}`);
}

function equipLightingMode(id: LightingModeId): void {
  if (id !== 'natural' && !state.progress.unlockedLights.includes(id)) return;
  stopLightPreview();
  state.progress.activeLight = id;
  persistProgress();
  syncLightingAndMotionDom();
  render();
  renderAtelierDialog();
  const def = LIGHTING_MODES.find((m) => m.id === id);
  if (def) showToast(`Lighting: ${def.label}`);
}

function cycleEquippedLight(): void {
  const owned = LIGHTING_MODES.filter(
    (m) => m.id === 'natural' || state.progress.unlockedLights.includes(m.id)
  );
  if (owned.length <= 1) return;
  const idx = owned.findIndex((m) => m.id === state.progress.activeLight);
  const next = owned[(idx + 1) % owned.length];
  equipLightingMode(next.id);
}

function handleDemoAction(action: string): void {
  if (action === 'restore') {
    const backup = restoreDemoBackup();
    engine.stopPreview();
    stopLightPreview();
    if (backup) {
      state.progress = backup.progress;
      state.sessions = backup.sessions;
    } else {
      state.progress = createInitialProgress(state.roomId);
      state.sessions = state.sessions.filter((s) => !s.isDemo);
    }
    state.mix = clampLockedAtelierLayers(state.mix, state.progress.unlockedSounds);
    saveProgress(state.progress);
    saveSessions(state.sessions);
    syncEngineAndVisuals();
    persist();
    state.confirmReset = false;
    render();
    renderAtelierDialog();
    showToast('Restored your real progress');
    return;
  }

  if (action === 'reset') {
    if (!state.confirmReset) {
      state.confirmReset = true;
      renderAtelierDialog();
      render();
      return;
    }
    engine.stopPreview();
    stopLightPreview();
    clearDemoBackup();
    state.progress = createInitialProgress(state.roomId);
    state.sessions = [];
    state.mix = clampLockedAtelierLayers(state.mix, []);
    saveProgress(state.progress);
    saveSessions(state.sessions);
    syncEngineAndVisuals();
    persist();
    state.confirmReset = false;
    render();
    renderAtelierDialog();
    showToast('Atelier progression reset to clean state');
    return;
  }

  // Non-destructive backup before mutating with demo actions
  createDemoBackupIfNeeded(state.progress, state.sessions);
  state.progress.demoActive = true;
  state.confirmReset = false;
  persistProgress();

  if (action === 'grant-150') {
    state.progress.embers += 150;
    state.progress.lifetimeEmbers += 150;
    persistProgress();
    engine.playSealChime();
    render();
    renderAtelierDialog();
    showToast('+150 Demo Embers added');
  } else if (action === 'sim-30' || action === 'sim-60') {
    const mins = action === 'sim-60' ? 60 : 30;
    // Close modal cleanly so the user experiences the live sanctuary dispatch notification & chime
    if (state.modal === 'about') {
      state.modal = null;
    }
    closeAtelierDialog();
    completeSession(mins, true);
  }
}

function renderAtelierDialog(): void {
  const dialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (!dialog) return;

  const prevScroll = dialog.querySelector<HTMLElement>('.atelier-scroll')?.scrollTop ?? 0;
  dialog.innerHTML = renderAtelierDialogContent({
    tab: state.atelierTab,
    progress: state.progress,
    sessions: state.sessions,
    customMixesCount: state.customMixes.length,
    mix: state.mix,
    muted: state.muted,
    previewSoundId: engine.activePreviewId,
    previewLightId: state.previewLightId,
    hasBackup: hasDemoBackup(),
    confirmReset: state.confirmReset,
    demoOpen: state.demoOpen,
    blurPostcardGoal: state.blurPostcardGoal,
    hasIntention: state.intention.trim().length > 0,
    channelIcons: CHANNEL_ICONS,
  });

  const scrollEl = dialog.querySelector<HTMLElement>('.atelier-scroll');
  if (scrollEl) scrollEl.scrollTop = prevScroll;

  dialog.querySelectorAll<HTMLDetailsElement>('.demo-details').forEach((det) => {
    det.addEventListener('toggle', () => {
      state.demoOpen = det.open;
    });
  });

  dialog.querySelector('#btn-atelier-close')?.addEventListener('click', () => closeAtelierDialog());

  dialog.querySelectorAll<HTMLButtonElement>('[data-atelier-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.atelierTab as AtelierTab;
      state.atelierTab = nextTab;
      if (nextTab === 'keepsakes' && state.progress.hasUnseenSeal) {
        state.progress.hasUnseenSeal = false;
        persistProgress();
        render();
      }
      renderAtelierDialog();
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-preview-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.previewSound as AtelierChannelId;
      if (engine.activePreviewId === id) {
        engine.stopPreview();
        renderAtelierDialog();
      } else {
        void engine
          .previewAtelierChannel(id, 12000, () => {
            renderAtelierDialog();
          })
          .then(() => renderAtelierDialog());
      }
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-buy-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      buyAtelierSound(btn.dataset.buySound as AtelierChannelId);
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-toggle-sound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleSound as AtelierChannelId;
      const isActive = (state.mix[id] ?? 0) > 0.01 && !state.muted[id];
      if (isActive) {
        state.mix[id] = 0;
      } else {
        state.mix[id] = 0.42;
        state.muted[id] = false;
        ensureAudioPlaying();
      }
      syncEngineAndVisuals();
      persist();
      render();
      renderAtelierDialog();
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-jump-mixer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAtelierDialog();
      state.drawerOpen = true;
      state.drawerTab = 'mixer';
      state.zenMode = false;
      render();
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-preview-light]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startLightPreview(btn.dataset.previewLight as LightingModeId);
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-buy-light]').forEach((btn) => {
    btn.addEventListener('click', () => {
      buyLightingMode(btn.dataset.buyLight as LightingModeId);
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-equip-light]').forEach((btn) => {
    btn.addEventListener('click', () => {
      equipLightingMode(btn.dataset.equipLight as LightingModeId);
    });
  });

  dialog.querySelectorAll<HTMLButtonElement>('[data-demo-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleDemoAction(btn.dataset.demoAction ?? '');
    });
  });

  dialog.querySelector('#chk-blur-goal')?.addEventListener('change', (e) => {
    state.blurPostcardGoal = (e.target as HTMLInputElement).checked;
  });

  dialog.querySelector('#btn-export-postcard')?.addEventListener('click', () => {
    const btn = dialog.querySelector('#btn-export-postcard') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    void exportSanctuaryPostcardPng({
      room: activeRoom(),
      activeLight: state.progress.activeLight,
      mix: state.mix,
      muted: state.muted,
      tone: state.tone,
      intention: state.intention,
      blurGoal: state.blurPostcardGoal,
      progress: state.progress,
    })
      .then(() => {
        showToast('Saved Sanctuary Postcard (.png)');
      })
      .catch(() => {
        showToast('Could not generate Postcard PNG');
      })
      .finally(() => {
        if (btn) btn.disabled = false;
      });
  });

  const readoutEl = dialog.querySelector<HTMLElement>('#mosaic-readout');
  if (readoutEl) {
    const defaultText = readoutEl.dataset.default ?? readoutEl.textContent ?? '';
    dialog.querySelectorAll<SVGRectElement>('.mosaic-cell').forEach((cell) => {
      const label = cell.dataset.mosaicLabel;
      if (!label) return;
      const show = () => {
        readoutEl.textContent = label;
      };
      cell.addEventListener('pointerenter', show);
      cell.addEventListener('focus', show);
      cell.addEventListener('click', show);
    });
    dialog.querySelector('.quiet-mosaic-svg')?.addEventListener('pointerleave', () => {
      readoutEl.textContent = defaultText;
    });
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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadMarkdownLog(): void {
  const md = sessionsToMarkdown(state.sessions);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `elsewhere-journal-${getLocalDateKey()}.md`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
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

function setupNativeDialogLightDismiss(dialog: HTMLDialogElement): void {
  dialog.addEventListener('close', () => {
    engine.stopPreview();
    stopLightPreview();
    state.atelierOpen = false;
    state.confirmReset = false;
    render();
    flushDispatchQueue();
  });

  // Safari fallback for closedby="any" per Modern Web Guidance
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    });
  }
}

function mountShell(): void {
  const root = document.getElementById('app')!;
  root.innerHTML = `
    <div class="sanctuary-stage" data-lighting="${state.progress.activeLight}">
      <div id="sanctuary-art" class="sanctuary-art"></div>
      <canvas id="sanctuary-canvas" class="sanctuary-canvas"></canvas>
      <div class="sanctuary-light-layer" aria-hidden="true"></div>
      <div class="sanctuary-tone-wash" aria-hidden="true"></div>
      <div class="sanctuary-vignette" aria-hidden="true"></div>
    </div>
    <div id="ui-root"></div>
    <div id="toast-pill" class="toast-pill" role="status" aria-live="polite" style="display:none"></div>
    <div class="notice-region" role="region" aria-label="Sanctuary notifications">
      <div id="seal-dispatch" class="seal-dispatch" popover="manual"></div>
    </div>
    <div id="sr-announcer" class="sr-only" aria-live="polite"></div>
    <dialog id="atelier-dialog" class="atelier-dialog" closedby="any" aria-labelledby="atelier-dialog-title"></dialog>
  `;

  const canvas = document.getElementById('sanctuary-canvas') as HTMLCanvasElement;
  atmosphere = new RoomAtmosphereCanvas(canvas, state.motionEnabled);
  atmosphere.setRoom(state.roomId);
  atmosphere.setLightingMode(state.progress.activeLight);

  engine.onAtmosphereEvent((ev) => {
    if (ev.type === 'lightning' && state.motionEnabled) {
      atmosphere?.triggerLightning(ev.intensity, ev.pan);
    }
  });

  engine.onPlaybackChange((playing) => {
    mediaSession.setPlaying(playing);
    syncPlayButtons();
    syncMiniWindow();
  });

  mediaSession.bindActions({
    onPlay: () => {
      audioUnlocked = true;
      void engine.play().then(() => syncPlayButtons());
    },
    onPause: () => {
      engine.pause();
      syncPlayButtons();
    },
    onPrevRoom: () => cycleRoomStep(-1),
    onNextRoom: () => cycleRoomStep(1),
  });
  syncMediaSessionMetadata();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.timerRunning) {
      tickTimerNow();
    }
  });

  const dispatchEl = document.getElementById('seal-dispatch');
  if (dispatchEl) {
    dispatchEl.addEventListener('pointerenter', () => {
      dispatchPaused = true;
      if (dispatchTimer !== null) window.clearTimeout(dispatchTimer);
    });
    dispatchEl.addEventListener('pointerleave', () => {
      dispatchPaused = false;
      if (activeDispatch) scheduleDispatchAutoDismiss();
    });
    dispatchEl.addEventListener('focusin', () => {
      dispatchPaused = true;
      if (dispatchTimer !== null) window.clearTimeout(dispatchTimer);
    });
    dispatchEl.addEventListener('focusout', () => {
      dispatchPaused = false;
      if (activeDispatch) scheduleDispatchAutoDismiss();
    });
  }

  const atelierDialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (atelierDialog) {
    setupNativeDialogLightDismiss(atelierDialog);
  }

  document.documentElement.style.setProperty('--accent', activeRoom().accent);
  document.documentElement.style.setProperty('--room-focus-mobile', activeRoom().mobileFocus);
  syncEngineAndVisuals();
  render();
  void initOfflinePackState();

  if (state.sharedBannerTitle) {
    showToast(
      state.sharedHadLockedLayers
        ? `Loaded ${state.sharedBannerTitle} · Some Atelier layers are locked`
        : `Loaded shared room: ${state.sharedBannerTitle}`
    );
    state.sharedBannerTitle = '';
  }
}

function captureUiState() {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const focusId = active?.id || '';
  const focusRoom = active?.dataset.room || '';
  const focusTab = active?.dataset.tab || '';
  const selectionStart = active instanceof HTMLInputElement ? active.selectionStart : null;
  const selectionEnd = active instanceof HTMLInputElement ? active.selectionEnd : null;

  return {
    focusId,
    focusRoom,
    focusTab,
    selectionStart,
    selectionEnd,
    drawerScroll: document.querySelector<HTMLElement>('.drawer-body')?.scrollTop ?? 0,
    logScroll: document.querySelector<HTMLElement>('.log-list')?.scrollTop ?? 0,
    stripScroll: document.querySelector<HTMLElement>('.room-strip')?.scrollLeft ?? 0,
    aboutScroll: document.querySelector<HTMLElement>('.about-scroll-body')?.scrollTop ?? 0,
    prefsScroll: document.querySelector<HTMLElement>('.pref-pills')?.scrollLeft ?? 0,
  };
}

function restoreUiState(snap: ReturnType<typeof captureUiState>): void {
  const drawerBody = document.querySelector<HTMLElement>('.drawer-body');
  if (drawerBody) drawerBody.scrollTop = snap.drawerScroll;
  const logList = document.querySelector<HTMLElement>('.log-list');
  if (logList) logList.scrollTop = snap.logScroll;
  const roomStrip = document.querySelector<HTMLElement>('.room-strip');
  if (roomStrip) roomStrip.scrollLeft = snap.stripScroll;
  const aboutScroll = document.querySelector<HTMLElement>('.about-scroll-body');
  if (aboutScroll) aboutScroll.scrollTop = snap.aboutScroll;
  const prefsScroll = document.querySelector<HTMLElement>('.pref-pills');
  if (prefsScroll) prefsScroll.scrollLeft = snap.prefsScroll;

  // Do not steal focus if native Atelier dialog is open
  const dialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (dialog?.open) return;

  let target: HTMLElement | null = null;
  if (snap.focusId) target = document.getElementById(snap.focusId);
  else if (snap.focusRoom) target = document.querySelector(`[data-room="${snap.focusRoom}"]`);
  else if (snap.focusTab) target = document.querySelector(`[data-tab="${snap.focusTab}"]`);

  if (target && target !== document.activeElement) {
    target.focus({ preventScroll: true });
    if (
      target instanceof HTMLInputElement &&
      snap.selectionStart !== null &&
      snap.selectionEnd !== null
    ) {
      try {
        target.setSelectionRange(snap.selectionStart, snap.selectionEnd);
      } catch {
        // Non-text inputs
      }
    }
  }
}

function render(): void {
  const snap = captureUiState();
  const room = activeRoom();
  updateSanctuaryBackdrop();
  syncLightingAndMotionDom();

  const totalSec = Math.max(1, state.timerTotalSec);
  const progressPct = Math.round(Math.max(0, Math.min(100, ((totalSec - state.timerSecondsLeft) / totalSec) * 100)));
  const isPausedMidway = !state.timerRunning && state.timerHasStarted && state.timerSecondsLeft > 0;
  const timerCta = state.timerRunning ? 'Pause' : isPausedMidway ? 'Resume' : 'Start Focus';
  const masterFill = state.masterMuted ? 0 : Math.round(state.masterVolume * 100);
  const toneFill = Math.round(state.tone * 100);
  const hasUnlockedLights = state.progress.unlockedLights.length > 1;
  const activeLightDef = LIGHTING_MODES.find((m) => m.id === state.progress.activeLight) ?? LIGHTING_MODES[0];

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
          <button
            id="btn-atelier-pill"
            class="icon-btn ember-pill ${state.atelierOpen ? 'on' : ''}"
            title="The Atelier — Embers, Shop & Keepsakes (A)"
            aria-label="Open The Atelier · ${state.progress.embers} Embers"
          >
            <span class="ember-glyph">${EMBER_SVG}</span>
            <span class="ember-count mono">${state.progress.embers}</span>
            <span class="ember-unit">${state.progress.embers === 0 ? '· Atelier' : 'Embers'}</span>
            ${state.progress.hasUnseenSeal ? '<span class="seal-pip" aria-hidden="true"></span>' : ''}
          </button>
          ${
            CAN_USE_PIP
              ? `<button
                  id="btn-pip"
                  class="icon-btn pip-btn ${state.pipOpen ? 'on' : ''}"
                  title="Mini Window — Float timer & sound over other apps (P)"
                  aria-label="Toggle Mini Window"
                  aria-pressed="${state.pipOpen}"
                >
                  ${PIP_SVG}
                </button>`
              : ''
          }
          <button
            id="btn-zen"
            class="icon-btn zen-btn ${state.zenMode ? 'on' : ''}"
            title="Zen View (F)"
            aria-label="Zen View"
            aria-pressed="${state.zenMode}"
          >
            ${ZEN_SVG}<span class="zen-label">Zen View</span>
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
            placeholder="${escapeHtml(state.intentionPlaceholder)}"
            value="${escapeHtml(state.intention)}"
          />
        </section>
      </main>

      <footer class="dock-wrap">
        <div class="sanctuary-dock ${state.timerMode === 'break' ? 'is-break-mode' : ''}" role="region" aria-label="Sanctuary controls">
          <progress
            id="dock-progress"
            class="dock-progress"
            value="${progressPct}"
            max="100"
            aria-label="${state.timerMode === 'break' ? 'Break progress' : 'Focus session progress'}"
            aria-valuetext="${formatTime(state.timerSecondsLeft)} remaining"
          ></progress>

          <button
            id="btn-master-play"
            class="play-btn ${isSoundAudible() ? 'playing' : ''}"
            aria-pressed="${isSoundAudible()}"
            aria-label="${isSoundAudible() ? 'Turn sound off' : 'Turn sound on'}"
            title="${isSoundAudible() ? 'Sound On — click to pause sound (Space)' : 'Sound Off — click to play sound (Space)'}"
          >
            ${isSoundAudible() ? SOUND_ON_SVG : SOUND_OFF_SVG}
          </button>

          <div class="dock-divider" aria-hidden="true"></div>

          <div class="chrono-cluster">
            ${state.timerMode === 'break' ? '<span class="break-badge">Break</span>' : ''}
            <div id="timer-display" class="timer-display">${formatTime(state.timerSecondsLeft)}</div>

            ${
              state.timerMode === 'focus'
                ? `<button
                    id="btn-mobile-dur"
                    class="btn-secondary mobile-dur-btn"
                    title="Change focus duration (earns +${calculateSessionEmbers(state.timerMinutes)} Embers)"
                  >
                    ${state.timerMinutes}m ▾
                  </button>`
                : ''
            }

            <button id="btn-timer-toggle" class="btn-primary">${timerCta}</button>

            ${
              state.timerMode === 'break'
                ? `<button id="btn-break-breath" class="btn-secondary" title="1-Minute Breathing Reset">Breathe</button>
                   <button id="btn-timer-reset" class="btn-secondary" title="End break and return to focus">Skip</button>`
                : state.timerHasStarted
                  ? `<button id="btn-timer-extend" class="btn-secondary" title="Add 5 minutes">+5m</button>
                     <button id="btn-timer-reset" class="btn-secondary" title="Reset timer">Reset</button>`
                  : `<div class="duration-chips" role="group" aria-label="Focus length">
                      ${FOCUS_DURATIONS.map(
                        (mins) => `
                        <button
                          class="preset-chip ${state.timerMinutes === mins ? 'active' : ''}"
                          data-mins="${mins}"
                          title="${mins} minutes · Earns +${calculateSessionEmbers(mins)} Embers"
                        >
                          ${mins}m
                        </button>
                      `
                      ).join('')}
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
        <button id="btn-drawer-close" class="drawer-close-btn" aria-label="Close panel">×</button>
      </div>

      <div class="drawer-body">
        ${state.drawerTab === 'mixer' ? renderMixerTab(masterFill, toneFill) : ''}
        ${state.drawerTab === 'saved' ? renderSavedTab() : ''}
        ${state.drawerTab === 'journal' ? renderJournalTab() : ''}
      </div>

      ${
        state.drawerTab === 'mixer'
          ? `<div class="drawer-prefs">
              <button
                type="button"
                id="btn-offline-toggle"
                class="offline-strip ${state.offlineStatus === 'ready' ? 'active' : ''}"
                data-offline-state="${state.offlineStatus}"
                style="--offline-pct:${getOfflineProgressPct()}%;"
                title="${escapeHtml(getOfflineSwitchTooltip())}"
                aria-pressed="${state.offlineStatus === 'ready'}"
                ${state.offlineStatus === 'downloading' ? 'disabled' : ''}
              >
                ${renderOfflineStripInner()}
              </button>
              <div class="pref-pills" role="group" aria-label="Mixer preferences">
                <button id="btn-voice-toggle" class="btn-secondary ${state.voiceCuesEnabled ? 'active' : ''}" title="Optional spoken cues when focus begins or ends">
                  Cues: ${state.voiceCuesEnabled ? 'On' : 'Off'}
                </button>
                <button id="btn-motion-toggle" class="btn-secondary ${state.motionEnabled ? 'active' : ''}" title="Toggle live room animation">
                  Motion: ${state.motionEnabled ? 'On' : 'Still'}
                </button>
                <button id="btn-fade-end" class="btn-secondary ${state.fadeAtEndEnabled ? 'active' : ''}" title="Fade soundscape gently to silence when timer finishes">
                  Fade End: ${state.fadeAtEndEnabled ? 'On' : 'Off'}
                </button>
                ${
                  hasUnlockedLights
                    ? `<button id="btn-cycle-light" class="btn-secondary ${state.progress.activeLight !== 'natural' ? 'active' : ''}" title="Cycle unlocked atmospheric lighting modes">
                        Light: ${escapeHtml(activeLightDef.shortLabel)}
                      </button>`
                    : ''
                }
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
  restoreUiState(snap);
}

function renderDoorway(): string {
  const room = activeRoom();
  return `
    <div class="doorway-backdrop" id="doorway-backdrop" role="dialog" aria-modal="true" aria-label="Enter Elsewhere">
      <div class="doorway-card">
        <span class="doorway-kicker">${escapeHtml(room.name)} · ${escapeHtml(room.mood)}</span>
        <h2 class="doorway-title">Elsewhere</h2>
        <p class="doorway-copy">
          Step into quiet architectural rooms you can hear. Sculpt rain, fire, and warm tape chords — toggle Offline in the Mixer whenever you want to work without Wi&#8209;Fi.
        </p>
        <div class="doorway-cta-row">
          <button id="btn-enter-listen" class="btn-primary doorway-cta">
            ${PLAY_SVG}<span>Step Inside &amp; Listen</span>
          </button>
          <button id="btn-enter-quiet" class="btn-ghost">Enter quietly</button>
        </div>
        <span class="doorway-meta">100% local &amp; private · Zero accounts · Optional offline mode</span>
      </div>
    </div>
  `;
}

function renderChannelRow(ch: (typeof CHANNELS)[number], isRare = false): string {
  const lvl = state.mix[ch.id] ?? 0;
  const pct = Math.round(lvl * 100);
  const muted = state.muted[ch.id] ?? false;
  const pan = state.pans[ch.id] ?? 0;
  const active = lvl > 0.01 && !muted;
  return `
    <div class="channel-row ${active ? 'active-layer' : ''} ${muted ? 'muted' : ''} ${isRare ? 'rare-layer' : ''}" style="--ch-accent:${ch.accent};">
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
}

function renderMixerTab(masterFill: number, toneFill: number): string {
  const unlockedAtelierDefs = ATELIER_CHANNELS.filter((ch) =>
    state.progress.unlockedSounds.includes(ch.id as AtelierChannelId)
  );
  const lockedCount = ATELIER_CHANNELS.length - unlockedAtelierDefs.length;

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

    <div class="mixer-util-bar">
      <span class="mixer-util-label">Sound Layers</span>
      <div class="mixer-util-actions">
        <button id="btn-stereo-toggle" class="btn-secondary mixer-util-btn ${state.showStereo ? 'active' : ''}" title="Adjust left/right balance per channel">L/R Pan</button>
        ${isMixModified() ? `<button id="btn-reset-mix" class="btn-secondary mixer-util-btn">Reset Mix</button>` : ''}
      </div>
    </div>

    <div class="channels-list">
      ${CORE_CHANNELS.map((ch) => renderChannelRow(ch, false)).join('')}

      ${
        unlockedAtelierDefs.length > 0
          ? `<div class="mixer-divider"><span>Atelier Layers</span></div>
             ${unlockedAtelierDefs.map((ch) => renderChannelRow(ch, true)).join('')}`
          : ''
      }

      ${
        lockedCount > 0
          ? `<button type="button" id="btn-mixer-atelier-invite" class="atelier-invite-card">
              <span class="ember-glyph">${EMBER_SVG}</span>
              <span>${lockedCount} rare sound ${lockedCount === 1 ? 'layer' : 'layers'} in The Atelier</span>
              <span class="atelier-invite-arrow">Explore →</span>
            </button>`
          : ''
      }
    </div>
  `;
}

function renderSavedTab(): string {
  return `
    <div class="panel-stack">
      <div class="save-mix-row">
        <input
          id="input-mix-name"
          type="text"
          placeholder="Name your sculpted mix..."
          aria-label="Custom mix name"
          value="${escapeHtml(state.draftMixName)}"
        />
        <button id="btn-save-mix" class="btn-primary">Save</button>
      </div>
      ${
        state.customMixes.length === 0
          ? `<div class="empty-state">Save your favorite soundscapes locally (earns the <strong>Mix Alchemist</strong> Seal), or click <strong>Share</strong> in the dock to copy a zero-server mix link.</div>`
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
        ${
          state.timerHasStarted && state.timerMode === 'focus'
            ? `<button
                id="btn-log-now"
                class="btn-secondary"
                ${state.timerLoggedThisRun ? 'disabled' : ''}
                title="Saves elapsed time to Journal only. Finish a full timer to earn Embers & Seals."
              >
                Log Partial Block
              </button>`
            : ''
        }
        <button id="btn-open-breath" class="btn-secondary">
          1-Min Breathing Reset
        </button>
      </div>

      ${
        state.sessions.length === 0
          ? `<div class="empty-state">Completed focus blocks appear here automatically, earn Embers for The Atelier, and export cleanly to Obsidian or Notion.</div>`
          : `<div class="log-list">${state.sessions
              .map(
                (s) => `
              <div class="list-card">
                <div class="list-card-main">
                  <div class="list-card-title">${escapeHtml(s.intention)}</div>
                  <div class="list-card-sub">${escapeHtml(s.roomName)} · ${s.minutes}m · ${s.localDate || s.timestamp.slice(0, 10)}${s.outcome ? ` · ${formatOutcomeLabel(s.outcome)}` : ''}</div>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  ${
                    s.completed
                      ? `<span class="status-pill earned-pill mono">+${s.embersEarned ?? calculateSessionEmbers(s.minutes)} ✦</span>`
                      : `<span class="status-pill">Partial</span>`
                  }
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
        <div class="sheet-handle about-sheet-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <h2 class="modal-title">About Elsewhere</h2>
          <button id="btn-close-modal" class="drawer-close-btn" aria-label="Close About dialog">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="modal-body about-scroll-body">
          <p class="about-lead">
            <strong>Elsewhere</strong> is a quiet, living window for deep work. Zero accounts, zero feeds, zero tracking.
            Turn on the <strong>Offline</strong> switch in the Mixer to save a local copy (~6&nbsp;MB) for flights, trains, and café sessions without Wi&#8209;Fi.
          </p>

          <section class="offline-card" aria-label="Offline mode status">
            <div class="offline-card-top">
              <div class="feedback-label">Offline Copy</div>
              <span id="about-offline-status" class="status-pill ${state.offlineStatus === 'ready' ? 'offline-ready-pill' : ''}">
                ${
                  state.offlineStatus === 'ready'
                    ? 'Ready ✓'
                    : state.offlineStatus === 'downloading'
                      ? state.offlineProgress && state.offlineProgress.totalFiles > 0
                        ? `Saving ${state.offlineProgress.doneFiles}/${state.offlineProgress.totalFiles}`
                        : 'Saving…'
                      : state.offlineStatus === 'error'
                        ? 'Retry needed'
                        : state.offlineStatus === 'missing'
                          ? 'Missing'
                          : 'Off'
                }
              </span>
            </div>
            <div class="offline-meta-grid">
              <span>Size: <strong class="mono">${state.offlineFileCount > 0 ? `${formatBytes(state.offlineTotalBytes)} · ${state.offlineFileCount} files` : getOfflineSizeLabel()}</strong></span>
              <span>Saved: <strong class="mono">${state.offlineSavedAt ? new Date(state.offlineSavedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not yet'}</strong></span>
              ${
                state.offlineStatus === 'ready'
                  ? `<span>Storage: <strong class="mono">${
                      state.offlinePersisted === true
                        ? 'Protected'
                        : state.offlinePersisted === false
                          ? 'Browser-managed'
                          : 'Standard'
                    }</strong></span>`
                  : ''
              }
            </div>
            <p class="offline-note">
              Offline caching is strictly opt&#8209;in — nothing is stored until you turn it on. Room videos are excluded to keep the download light and smoothly fall back to illustrated stills offline.
            </p>
            <div class="offline-actions">
              <button
                type="button"
                id="btn-about-offline"
                class="${state.offlineStatus === 'ready' ? 'btn-secondary' : 'btn-primary'}"
                ${state.offlineStatus === 'downloading' ? 'disabled' : ''}
              >
                ${
                  state.offlineStatus === 'ready'
                    ? 'Remove Offline Copy'
                    : state.offlineStatus === 'error'
                      ? 'Retry Offline Download'
                      : `Save for Offline (${getOfflineSizeLabel()})`
                }
              </button>
              ${
                state.offlineStatus === 'ready' && state.canInstallApp
                  ? `<button type="button" id="btn-install-app" class="btn-secondary">Install App</button>`
                  : state.offlineStatus === 'ready' && IS_SAFARI
                    ? `<span class="offline-safari-hint">Safari: File → Add to Dock</span>`
                    : ''
              }
            </div>
          </section>

          <section class="feedback-card" aria-label="Send feedback">
            <div class="feedback-top">
              <div class="feedback-label">Feedback &amp; Ideas</div>
              <span class="feedback-email">${FEEDBACK_EMAIL}</span>
            </div>
            <p class="feedback-sub">Spotted a bug, want a new room, or have a thought? Write directly to the maker.</p>
            <div class="feedback-actions">
              <a id="btn-send-feedback" class="btn-secondary feedback-cta-sec" href="${mailtoHref}">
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
            <div class="shortcut-item"><span>Open The Atelier</span><kbd>A</kbd></div>
            <div class="shortcut-item"><span>Surprise Mix</span><kbd>R</kbd></div>
            <div class="shortcut-item"><span>Toggle Zen View</span><kbd>F</kbd></div>
            ${CAN_USE_PIP ? '<div class="shortcut-item"><span>Toggle Mini Window</span><kbd>P</kbd></div>' : ''}
            <div class="shortcut-item"><span>Hardware Keys</span><kbd>Media</kbd></div>
          </div>

          <details class="demo-details about-demo">
            <summary class="demo-summary">
              <span>Demo &amp; Testing Controls</span>
              ${state.progress.demoActive ? '<span class="demo-badge">Demo Active</span>' : ''}
            </summary>
            <div class="demo-controls">
              <div class="demo-btn-row">
                <button type="button" class="btn-secondary demo-btn" data-about-demo="sim-30">Simulate 30m Focus</button>
                <button type="button" class="btn-secondary demo-btn" data-about-demo="grant-150">+150 Embers</button>
                ${
                  hasDemoBackup()
                    ? `<button type="button" class="btn-secondary demo-btn" data-about-demo="restore">Restore Real Progress</button>`
                    : `<button type="button" class="btn-secondary demo-btn ${state.confirmReset ? 'active' : ''}" data-about-demo="reset">${state.confirmReset ? 'Confirm Reset?' : 'Reset Progress'}</button>`
                }
              </div>
            </div>
          </details>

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

  document.getElementById('btn-atelier-pill')?.addEventListener('click', () => {
    openAtelierDialog(state.progress.hasUnseenSeal ? 'keepsakes' : 'shop');
  });

  document.getElementById('btn-mixer-atelier-invite')?.addEventListener('click', () => {
    state.drawerOpen = false;
    openAtelierDialog('shop');
  });

  document.getElementById('btn-cycle-light')?.addEventListener('click', cycleEquippedLight);

  document.getElementById('btn-pip')?.addEventListener('click', () => {
    void toggleMiniWindow();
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
    clearToast();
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
    flushDispatchQueue();
  });

  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'modal-backdrop') {
      stopBreathingCycle(false);
      state.modal = null;
      render();
      flushDispatchQueue();
    }
  });

  document.getElementById('btn-start-breath')?.addEventListener('click', runBreathingCycle);

  document.querySelectorAll<HTMLButtonElement>('[data-about-demo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleDemoAction(btn.dataset.aboutDemo ?? '');
    });
  });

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
    syncMediaSessionMetadata();
    syncMiniWindow();
  });

  document.getElementById('input-mix-name')?.addEventListener('input', (e) => {
    state.draftMixName = (e.target as HTMLInputElement).value;
  });

  document.getElementById('btn-mobile-dur')?.addEventListener('click', () => {
    const curIdx = FOCUS_DURATIONS.indexOf(state.timerMinutes as (typeof FOCUS_DURATIONS)[number]);
    const nextMins = FOCUS_DURATIONS[(curIdx + 1) % FOCUS_DURATIONS.length];
    stopTimerInterval();
    state.timerHasStarted = false;
    state.timerLoggedThisRun = false;
    state.timerMinutes = nextMins;
    state.timerTotalSec = nextMins * 60;
    state.timerSecondsLeft = state.timerTotalSec;
    render();
    showToast(`Focus length: ${nextMins}m · Earns +${calculateSessionEmbers(nextMins)} Embers`);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-mins]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTimerInterval();
      state.timerHasStarted = false;
      state.timerLoggedThisRun = false;
      state.timerMinutes = Number(btn.dataset.mins);
      state.timerTotalSec = state.timerMinutes * 60;
      state.timerSecondsLeft = state.timerTotalSec;
      render();
    });
  });

  document.getElementById('btn-timer-toggle')?.addEventListener('click', startOrPauseTimer);
  document.getElementById('btn-timer-reset')?.addEventListener('click', resetTimer);
  document.getElementById('btn-timer-extend')?.addEventListener('click', () => extendTimer(5));
  document.getElementById('btn-break-breath')?.addEventListener('click', () => {
    stopBreathingCycle(false);
    state.drawerOpen = false;
    state.modal = 'breath';
    render();
    runBreathingCycle();
  });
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
    state.mix = createDefaultMix(room.mix);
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
    syncLightingAndMotionDom();
    persist();
    render();
  });

  document.getElementById('btn-fade-end')?.addEventListener('click', () => {
    state.fadeAtEndEnabled = !state.fadeAtEndEnabled;
    persist();
    render();
    showToast(state.fadeAtEndEnabled ? 'Audio will fade softly when timer ends' : 'Fade at end turned off');
  });

  document.getElementById('btn-offline-toggle')?.addEventListener('click', () => {
    void toggleOfflineMode();
  });

  document.getElementById('btn-about-offline')?.addEventListener('click', () => {
    void toggleOfflineMode();
  });

  document.getElementById('btn-install-app')?.addEventListener('click', () => {
    void promptInstallApp();
  });

  document.getElementById('btn-master-play')?.addEventListener('click', toggleSoundscape);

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
    const name = state.draftMixName.trim() || `${activeRoom().shortName} Mix`;
    const item: CustomMix = {
      id: `${Date.now()}`,
      name,
      roomId: state.roomId,
      mix: createDefaultMix(state.mix),
      pans: createDefaultPans(state.pans),
      tone: state.tone,
      createdAt: new Date().toISOString(),
    };
    state.customMixes = [item, ...state.customMixes];
    state.draftMixName = '';
    saveCustomMixes(state.customMixes);

    const { newlyEarned, bonusEmbers } = awardSealsAndNotify(true);
    render();
    showToast(`Saved "${name}"`);
    if (newlyEarned.length > 0) {
      enqueueDispatch({
        kicker: 'Seal Pressed',
        title: newlyEarned[0].title,
        sub: newlyEarned[0].rule,
        embersDelta: bonusEmbers,
        iconSvg: SEAL_ICONS[newlyEarned[0].id],
        openTab: 'keepsakes',
      });
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-load-mix]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.customMixes.find((m) => m.id === btn.dataset.loadMix);
      if (!found) return;
      state.roomId = found.roomId;
      const wasNewRoom = !state.progress.visitedRooms.includes(found.roomId);
      if (wasNewRoom) {
        state.progress.visitedRooms = [...state.progress.visitedRooms, found.roomId];
        persistProgress();
      }
      state.mix = clampLockedAtelierLayers(found.mix, state.progress.unlockedSounds);
      state.pans = createDefaultPans(found.pans);
      state.tone = found.tone;
      for (const ch of CHANNELS) state.muted[ch.id] = false;
      document.documentElement.style.setProperty('--accent', activeRoom().accent);
      document.documentElement.style.setProperty('--room-focus-mobile', activeRoom().mobileFocus);
      atmosphere?.setRoom(found.roomId);
      syncEngineAndVisuals();
      ensureAudioPlaying();
      syncMediaSessionMetadata();
      persist();
      state.drawerTab = 'mixer';
      if (wasNewRoom) {
        const { newlyEarned, bonusEmbers } = awardSealsAndNotify(true);
        if (newlyEarned.length > 0) {
          enqueueDispatch({
            kicker: 'Seal Pressed',
            title: newlyEarned[0].title,
            sub: newlyEarned[0].rule,
            embersDelta: bonusEmbers,
            iconSvg: SEAL_ICONS[newlyEarned[0].id],
            openTab: 'keepsakes',
          });
        }
      }
      render();
      syncMiniWindow();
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
      reconcileProgressFromSessions();
      render();
      showToast('Entry removed');
    });
  });

  document.getElementById('btn-copy-md')?.addEventListener('click', () => void copyMarkdownLog());
  document.getElementById('btn-export-md')?.addEventListener('click', downloadMarkdownLog);
}

// Strictly guard modifier keys so Cmd+S / Cmd+F / Cmd+1..6 / Cmd+M / Cmd+A are NEVER hijacked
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

  // Native <dialog> handles Escape on its own; skip background shortcuts while Atelier dialog is open
  const atelierDialog = document.getElementById('atelier-dialog') as HTMLDialogElement | null;
  if (atelierDialog?.open) {
    if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      closeAtelierDialog();
    }
    return;
  }

  if (e.code === 'Space' && tag !== 'BUTTON') {
    e.preventDefault();
    toggleSoundscape();
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    startOrPauseTimer();
  } else if (e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    openAtelierDialog(state.progress.hasUnseenSeal ? 'keepsakes' : 'shop');
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    applySurpriseRecipe();
  } else if (e.key === 'f' || e.key === 'F') {
    state.zenMode = !state.zenMode;
    if (state.zenMode) state.drawerOpen = false;
    render();
  } else if ((e.key === 'p' || e.key === 'P') && CAN_USE_PIP) {
    e.preventDefault();
    void toggleMiniWindow();
  } else if (e.key === 'm' || e.key === 'M') {
    state.masterMuted = !state.masterMuted;
    if (!state.masterMuted && state.masterVolume <= 0.01) {
      state.masterVolume = 0.5;
      engine.setMasterVolume(state.masterVolume);
      persist();
    }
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
      flushDispatchQueue();
    } else if (state.drawerOpen) {
      state.drawerOpen = false;
      render();
    } else if (activeDispatch) {
      hideDispatch(true);
    }
  }
});

// Keep isAtelierChannel imported/referenced for future utilities
void isAtelierChannel;

registerOfflineWorker();
mountShell();
