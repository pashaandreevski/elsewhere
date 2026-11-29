import {
  ATELIER_CHANNELS,
  AtelierChannelId,
  CHANNELS,
  CORE_CHANNELS,
  ChannelId,
  ROOMS,
  RoomId,
  createDefaultMix,
  createDefaultMuted,
  createDefaultPans,
} from '../data/catalog';
import {
  LIGHTING_MODES,
  LightingModeId,
  ProgressionState,
  SANCTUARY_SEALS,
  SealId,
  calculateSessionEmbers,
} from '../data/atelier';

export interface CustomMix {
  id: string;
  name: string;
  roomId: RoomId;
  mix: Record<ChannelId, number>;
  pans: Record<ChannelId, number>;
  tone: number;
  createdAt: string;
}

export type SessionOutcome = 'shipped' | 'in-progress' | 'next-step';

export interface FocusSessionEntry {
  id: string;
  timestamp: string;
  localDate?: string;
  roomName: string;
  mood: string;
  intention: string;
  minutes: number;
  completed: boolean;
  embersEarned?: number;
  outcome?: SessionOutcome;
  isDemo?: boolean;
}

export interface PersistedPrefs {
  hasEntered: boolean;
  roomId: RoomId;
  masterVolume: number;
  tone: number;
  mix: Record<ChannelId, number>;
  pans: Record<ChannelId, number>;
  muted: Record<ChannelId, boolean>;
  motionEnabled: boolean;
  voiceCuesEnabled: boolean;
  fadeAtEndEnabled: boolean;
  offlineEnabled: boolean;
  offlineSavedAt?: string;
  offlinePersisted?: boolean | null;
  intention: string;
}

export interface SharedMixPayload {
  roomId: RoomId;
  mix: Record<ChannelId, number>;
  tone: number;
  minutes: number;
  title?: string;
  hadAtelierLayers?: boolean;
}

interface DemoBackupPayload {
  progress: ProgressionState;
  sessions: FocusSessionEntry[];
}

const KEYS = {
  prefs: 'elsewhere:prefs:v2',
  mixes: 'elsewhere:custom-mixes:v1',
  sessions: 'elsewhere:sessions:v1',
  progress: 'elsewhere:progress:v1',
  demoBackup: 'elsewhere:demo-backup:v1',
};

const VALID_ROOMS = new Set<string>(ROOMS.map((r) => r.id));
const VALID_SOUNDS = new Set<string>(ATELIER_CHANNELS.map((c) => c.id));
const VALID_LIGHTS = new Set<string>(LIGHTING_MODES.map((l) => l.id));
const VALID_SEALS = new Set<string>(SANCTUARY_SEALS.map((s) => s.id));

const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidLocalDateKey(value: unknown): value is string {
  return typeof value === 'string' && LOCAL_DATE_RE.test(value);
}

export function getLocalDateKey(date = new Date()): string {
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const y = safe.getFullYear();
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const d = String(safe.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialProgress(initialRoomId: RoomId): ProgressionState {
  return {
    schemaVersion: 1,
    embers: 0,
    lifetimeEmbers: 0,
    totalCompletedMinutes: 0,
    completedSessionsCount: 0,
    longestSessionMinutes: 0,
    quietDays: [],
    visitedRooms: [initialRoomId],
    unlockedSounds: [],
    unlockedLights: ['natural'],
    unlockedSeals: {},
    activeLight: 'natural',
    hasUnseenSeal: false,
    migratedFromV1: true,
    demoActive: false,
  };
}

export function loadProgress(
  initialRoomId: RoomId,
  existingSessions: FocusSessionEntry[]
): ProgressionState {
  const fallback = createInitialProgress(initialRoomId);
  try {
    const raw = localStorage.getItem(KEYS.progress);
    if (!raw) {
      // Idempotent 1-time migration from pre-existing v1 completed sessions
      const completed = existingSessions.filter((s) => s.completed);
      if (completed.length > 0) {
        const totalMins = completed.reduce((acc, s) => acc + Math.max(0, Math.round(s.minutes)), 0);
        const longest = completed.reduce((acc, s) => Math.max(acc, Math.round(s.minutes)), 0);
        const quietDays = Array.from(
          new Set(completed.map((s) => s.localDate || getLocalDateKey(new Date(s.timestamp))))
        );
        const migratedEmbers = completed.reduce((acc, s) => acc + calculateSessionEmbers(s.minutes), 0);
        fallback.embers = migratedEmbers;
        fallback.lifetimeEmbers = migratedEmbers;
        fallback.totalCompletedMinutes = totalMins;
        fallback.completedSessionsCount = completed.length;
        fallback.longestSessionMinutes = longest;
        fallback.quietDays = quietDays;
      }
      saveProgress(fallback);
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<ProgressionState>;
    const unlockedSounds = Array.from(
      new Set((parsed.unlockedSounds ?? []).filter((id): id is AtelierChannelId => VALID_SOUNDS.has(id)))
    );
    const unlockedLights = Array.from(
      new Set<LightingModeId>([
        'natural',
        ...(parsed.unlockedLights ?? []).filter((id): id is LightingModeId => VALID_LIGHTS.has(id)),
      ])
    );
    const visitedRooms = Array.from(
      new Set<RoomId>([
        initialRoomId,
        ...(parsed.visitedRooms ?? []).filter((id): id is RoomId => VALID_ROOMS.has(id)),
      ])
    );
    const unlockedSeals: Partial<Record<SealId, string>> = {};
    if (parsed.unlockedSeals && typeof parsed.unlockedSeals === 'object') {
      for (const [k, v] of Object.entries(parsed.unlockedSeals)) {
        if (VALID_SEALS.has(k) && typeof v === 'string') {
          unlockedSeals[k as SealId] = v;
        }
      }
    }

    const activeLight: LightingModeId =
      parsed.activeLight && unlockedLights.includes(parsed.activeLight) ? parsed.activeLight : 'natural';

    const safeInt = (n: unknown) => {
      const v = Number(n);
      return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
    };

    return {
      schemaVersion: 1,
      embers: safeInt(parsed.embers),
      lifetimeEmbers: safeInt(parsed.lifetimeEmbers),
      totalCompletedMinutes: safeInt(parsed.totalCompletedMinutes),
      completedSessionsCount: safeInt(parsed.completedSessionsCount),
      longestSessionMinutes: safeInt(parsed.longestSessionMinutes),
      quietDays: Array.from(new Set((parsed.quietDays ?? []).filter((d): d is string => isValidLocalDateKey(d)))),
      visitedRooms,
      unlockedSounds,
      unlockedLights,
      unlockedSeals,
      activeLight,
      hasUnseenSeal: Boolean(parsed.hasUnseenSeal),
      migratedFromV1: true,
      demoActive: Boolean(parsed.demoActive),
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: ProgressionState): void {
  try {
    localStorage.setItem(KEYS.progress, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasDemoBackup(): boolean {
  try {
    return localStorage.getItem(KEYS.demoBackup) !== null;
  } catch {
    return false;
  }
}

export function createDemoBackupIfNeeded(
  progress: ProgressionState,
  sessions: FocusSessionEntry[]
): void {
  try {
    if (localStorage.getItem(KEYS.demoBackup) !== null) return;
    const payload: DemoBackupPayload = {
      progress: { ...progress, demoActive: false },
      sessions: sessions.filter((s) => !s.isDemo),
    };
    localStorage.setItem(KEYS.demoBackup, JSON.stringify(payload));
  } catch {
    // Ignore
  }
}

export function restoreDemoBackup(): DemoBackupPayload | null {
  try {
    const raw = localStorage.getItem(KEYS.demoBackup);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoBackupPayload;
    localStorage.removeItem(KEYS.demoBackup);
    return parsed;
  } catch {
    return null;
  }
}

export function clearDemoBackup(): void {
  try {
    localStorage.removeItem(KEYS.demoBackup);
  } catch {
    // Ignore
  }
}

export function loadPrefs(): Partial<PersistedPrefs> {
  try {
    const raw = localStorage.getItem(KEYS.prefs);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedPrefs> & {
      warmth?: number;
      sleepFadeEnabled?: boolean;
    };
    return {
      ...parsed,
      tone: parsed.tone ?? parsed.warmth,
      fadeAtEndEnabled: parsed.fadeAtEndEnabled ?? parsed.sleepFadeEnabled,
      mix: parsed.mix ? createDefaultMix(parsed.mix) : undefined,
      pans: parsed.pans ? createDefaultPans(parsed.pans) : undefined,
      muted: parsed.muted ? createDefaultMuted(parsed.muted) : undefined,
    };
  } catch {
    return {};
  }
}

export function savePrefs(prefs: PersistedPrefs): void {
  try {
    localStorage.setItem(KEYS.prefs, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomMixes(): CustomMix[] {
  try {
    const raw = localStorage.getItem(KEYS.mixes);
    if (!raw) return [];
    const list = JSON.parse(raw) as (CustomMix & { warmth?: number })[];
    return list.map((m) => ({
      ...m,
      mix: createDefaultMix(m.mix),
      pans: createDefaultPans(m.pans),
      tone: m.tone ?? m.warmth ?? 0.62,
    }));
  } catch {
    return [];
  }
}

export function saveCustomMixes(mixes: CustomMix[]): void {
  try {
    localStorage.setItem(KEYS.mixes, JSON.stringify(mixes.slice(0, 60)));
  } catch {
    // Ignore
  }
}

export function loadSessions(): FocusSessionEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.sessions);
    if (!raw) return [];
    const list = JSON.parse(raw) as (FocusSessionEntry & { ritual?: string })[];
    return list.map((s) => ({
      ...s,
      mood: s.mood ?? s.ritual ?? 'Focus',
      localDate: s.localDate ?? getLocalDateKey(new Date(s.timestamp)),
    }));
  } catch {
    return [];
  }
}

export function saveSessions(sessions: FocusSessionEntry[]): void {
  try {
    localStorage.setItem(KEYS.sessions, JSON.stringify(sessions.slice(0, 2000)));
  } catch {
    // Ignore
  }
}

export function formatOutcomeLabel(outcome?: SessionOutcome): string {
  if (outcome === 'shipped') return 'Shipped';
  if (outcome === 'in-progress') return 'In Progress';
  if (outcome === 'next-step') return 'Next Step';
  return '—';
}

export function sessionsToMarkdown(sessions: FocusSessionEntry[]): string {
  const totalMins = sessions.reduce((acc, s) => acc + s.minutes, 0);
  const header = [
    '# Elsewhere Focus Journal',
    `Exported: ${getLocalDateKey()} · Total: ${totalMins}m across ${sessions.length} blocks`,
    '',
    '| Date | Room | Mode | Duration | Status | Outcome | Embers | Focus Note |',
    '|---|---|---|---:|---|---|---:|---|',
  ];
  const rows = sessions.map((s) => {
    const date = isValidLocalDateKey(s.localDate) ? s.localDate : getLocalDateKey(new Date(s.timestamp));
    const safeIntent = (s.intention || '—').replace(/\|/g, '\\|');
    const embers = s.completed ? `+${s.embersEarned ?? calculateSessionEmbers(s.minutes)}` : '0';
    return `| ${date} | ${s.roomName} | ${s.mood} | ${s.minutes}m | ${s.completed ? 'Completed' : 'Partial'} | ${formatOutcomeLabel(s.outcome)} | ${embers} | ${safeIntent} |`;
  });
  return [...header, ...rows, ''].join('\n');
}

/**
 * Zero-backend URL hash transport (#mix=room:v1-v2-...:t62:d45:Title)
 * Accepts both legacy 8-channel v1 links and 12-channel v2 links.
 */
export function encodeShareHash(payload: SharedMixPayload): string {
  const levels = CHANNELS.map((ch) => Math.round(Math.max(0, Math.min(1, payload.mix[ch.id] ?? 0)) * 100)).join('-');
  const tone = Math.round(Math.max(0, Math.min(1, payload.tone)) * 100);
  const mins = Math.max(5, Math.min(120, Math.round(payload.minutes)));
  const slug = payload.title ? `:${encodeURIComponent(payload.title.slice(0, 42))}` : '';
  return `#mix=${payload.roomId}:${levels}:t${tone}:d${mins}${slug}`;
}

export function decodeShareHash(hash: string): SharedMixPayload | null {
  try {
    if (!hash || !hash.startsWith('#mix=')) return null;
    const raw = hash.slice(5);
    const parts = raw.split(':');
    if (parts.length < 4) return null;
    const roomId = parts[0] as RoomId;
    if (!ROOMS.some((r) => r.id === roomId)) return null;

    const nums = parts[1].split('-').map((n) => Number(n));
    const validLen = nums.length === CORE_CHANNELS.length || nums.length === CHANNELS.length;
    if (!validLen || nums.some((n) => !Number.isFinite(n))) return null;

    const mix = createDefaultMix();
    let hadAtelierLayers = false;
    CHANNELS.forEach((ch, idx) => {
      const val = idx < nums.length ? Math.max(0, Math.min(1, nums[idx] / 100)) : 0;
      mix[ch.id] = val;
      if (idx >= CORE_CHANNELS.length && val > 0.01) {
        hadAtelierLayers = true;
      }
    });

    const toneMatch = /^t(\d+)$/.exec(parts[2]);
    const durMatch = /^d(\d+)$/.exec(parts[3]);
    const tone = toneMatch ? Math.max(0, Math.min(1, Number(toneMatch[1]) / 100)) : 0.62;
    const minutes = durMatch ? Math.max(5, Math.min(120, Number(durMatch[1]))) : 45;
    const title = parts[4] ? decodeURIComponent(parts.slice(4).join(':')).slice(0, 48) : undefined;
    return { roomId, mix, tone, minutes, title, hadAtelierLayers };
  } catch {
    return null;
  }
}
