import { CHANNELS, ChannelId, ROOMS, RoomId } from '../data/catalog';

export interface CustomMix {
  id: string;
  name: string;
  roomId: RoomId;
  mix: Record<ChannelId, number>;
  pans: Record<ChannelId, number>;
  tone: number;
  createdAt: string;
}

export interface FocusSessionEntry {
  id: string;
  timestamp: string;
  localDate?: string;
  roomName: string;
  mood: string;
  intention: string;
  minutes: number;
  completed: boolean;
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
  intention: string;
}

export interface SharedMixPayload {
  roomId: RoomId;
  mix: Record<ChannelId, number>;
  tone: number;
  minutes: number;
  title?: string;
}

const KEYS = {
  prefs: 'elsewhere:prefs:v2',
  mixes: 'elsewhere:custom-mixes:v1',
  sessions: 'elsewhere:sessions:v1',
};

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadPrefs(): Partial<PersistedPrefs> {
  try {
    const raw = localStorage.getItem(KEYS.prefs);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedPrefs> & { warmth?: number; sleepFadeEnabled?: boolean };
    return {
      ...parsed,
      tone: parsed.tone ?? parsed.warmth,
      fadeAtEndEnabled: parsed.fadeAtEndEnabled ?? parsed.sleepFadeEnabled,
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
    return list.map((m) => ({ ...m, tone: m.tone ?? m.warmth ?? 0.62 }));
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

export function sessionsToMarkdown(sessions: FocusSessionEntry[]): string {
  const totalMins = sessions.reduce((acc, s) => acc + s.minutes, 0);
  const header = [
    '# Elsewhere Focus Journal',
    `Exported: ${getLocalDateKey()} · Total: ${totalMins}m across ${sessions.length} blocks`,
    '',
    '| Date | Room | Mode | Duration | Status | Focus Note |',
    '|---|---|---|---:|---|---|',
  ];
  const rows = sessions.map((s) => {
    const date = s.localDate || getLocalDateKey(new Date(s.timestamp));
    const safeIntent = (s.intention || '—').replace(/\|/g, '\\|');
    return `| ${date} | ${s.roomName} | ${s.mood} | ${s.minutes}m | ${s.completed ? 'Completed' : 'Logged'} | ${safeIntent} |`;
  });
  return [...header, ...rows, ''].join('\n');
}

/**
 * Zero-backend URL hash transport (#mix=room:v1-v2-...:t62:d45:Title)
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
    if (nums.length !== CHANNELS.length || nums.some((n) => Number.isNaN(n))) return null;
    const mix = {} as Record<ChannelId, number>;
    CHANNELS.forEach((ch, idx) => {
      mix[ch.id] = Math.max(0, Math.min(1, nums[idx] / 100));
    });

    const toneMatch = /^t(\d+)$/.exec(parts[2]);
    const durMatch = /^d(\d+)$/.exec(parts[3]);
    const tone = toneMatch ? Math.max(0, Math.min(1, Number(toneMatch[1]) / 100)) : 0.62;
    const minutes = durMatch ? Math.max(5, Math.min(120, Number(durMatch[1]))) : 45;
    const title = parts[4] ? decodeURIComponent(parts.slice(4).join(':')).slice(0, 48) : undefined;
    return { roomId, mix, tone, minutes, title };
  } catch {
    return null;
  }
}
