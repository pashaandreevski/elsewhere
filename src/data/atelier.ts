import { AtelierChannelId, ROOMS, RoomId } from './catalog';

export type LightingModeId =
  | 'natural'
  | 'candlelight'
  | 'golden-hour'
  | 'passing-storm'
  | 'midnight-aurora';

export type SealId =
  | 'first-ember'
  | 'quarter-hour'
  | 'half-hour'
  | 'deep-study'
  | 'full-hour'
  | 'room-wanderer'
  | 'mix-alchemist'
  | 'three-hours'
  | 'keeper';

export type LanternKind = 'tealight' | 'taper' | 'storm' | 'stone';

export interface LightingModeDef {
  id: LightingModeId;
  label: string;
  shortLabel: string;
  subtitle: string;
  cost: number;
  swatch: string;
}

export interface SanctuarySealDef {
  id: SealId;
  title: string;
  rule: string;
  reward: number;
}

export interface ProgressionState {
  schemaVersion: 1;
  embers: number;
  lifetimeEmbers: number;
  totalCompletedMinutes: number;
  completedSessionsCount: number;
  longestSessionMinutes: number;
  quietDays: string[];
  visitedRooms: RoomId[];
  unlockedSounds: AtelierChannelId[];
  unlockedLights: LightingModeId[];
  unlockedSeals: Partial<Record<SealId, string>>;
  activeLight: LightingModeId;
  hasUnseenSeal: boolean;
  migratedFromV1: boolean;
  demoActive: boolean;
}

export const FOCUS_DURATIONS = [15, 30, 45, 60] as const;

export const LIGHTING_MODES: LightingModeDef[] = [
  {
    id: 'natural',
    label: 'Natural Light',
    shortLabel: 'Natural',
    subtitle: 'Original room',
    cost: 0,
    swatch: 'linear-gradient(135deg, #252e3f 0%, #5b4b3d 55%, #8f745c 100%)',
  },
  {
    id: 'candlelight',
    label: 'Candlelight',
    shortLabel: 'Candlelight',
    subtitle: 'Warm 2200K glow',
    cost: 40,
    swatch: 'linear-gradient(135deg, #2b150a 0%, #b56024 52%, #f4b262 100%)',
  },
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    shortLabel: 'Golden',
    subtitle: 'Rose-gold beams',
    cost: 70,
    swatch: 'linear-gradient(135deg, #432535 0%, #c9725c 52%, #f7c782 100%)',
  },
  {
    id: 'passing-storm',
    label: 'Passing Storm',
    shortLabel: 'Storm',
    subtitle: 'Indigo mist',
    cost: 105,
    swatch: 'linear-gradient(135deg, #0d182d 0%, #2a4670 55%, #7da3cf 100%)',
  },
  {
    id: 'midnight-aurora',
    label: 'Midnight Aurora',
    shortLabel: 'Aurora',
    subtitle: 'Northern veil',
    cost: 125,
    swatch: 'linear-gradient(135deg, #0f2532 0%, #4cb89d 54%, #8d76d1 100%)',
  },
];

export const SANCTUARY_SEALS: SanctuarySealDef[] = [
  {
    id: 'first-ember',
    title: 'First Ember',
    rule: 'Complete 1st session',
    reward: 15,
  },
  {
    id: 'quarter-hour',
    title: 'Quarter-Hour Stillness',
    rule: '15m focus block',
    reward: 20,
  },
  {
    id: 'half-hour',
    title: 'Half-Hour Cadence',
    rule: '30m focus block',
    reward: 30,
  },
  {
    id: 'deep-study',
    title: 'Deep Study',
    rule: '45m focus block',
    reward: 40,
  },
  {
    id: 'full-hour',
    title: 'Full-Hour Devotion',
    rule: '60m focus block',
    reward: 55,
  },
  {
    id: 'room-wanderer',
    title: 'Room Wanderer',
    rule: 'Visit all 6 rooms',
    reward: 25,
  },
  {
    id: 'mix-alchemist',
    title: 'Mix Alchemist',
    rule: 'Save 1 custom mix',
    reward: 20,
  },
  {
    id: 'three-hours',
    title: 'Three Hours Gathered',
    rule: '3 hours focused',
    reward: 45,
  },
  {
    id: 'keeper',
    title: 'Keeper of the Sanctuary',
    rule: '10 hours focused',
    reward: 65,
  },
];

export function calculateSessionEmbers(minutes: number): number {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 5) return 0;
  const depthBonus =
    safe >= 60 ? 25 :
    safe >= 45 ? 15 :
    safe >= 30 ? 8 :
    safe >= 15 ? 3 : 0;
  return safe + depthBonus;
}

export function getLanternKind(minutes: number): LanternKind {
  if (minutes >= 60) return 'stone';
  if (minutes >= 45) return 'storm';
  if (minutes >= 30) return 'taper';
  return 'tealight';
}

export function getLanternLabel(kind: LanternKind): string {
  switch (kind) {
    case 'stone':
      return 'Kyoto Stone Lantern';
    case 'storm':
      return 'Fluted Storm-Lantern';
    case 'taper':
      return 'Beeswax Taper';
    default:
      return 'Brass Tea-Light';
  }
}

export function formatFocusHours(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
}

export function getSealProgress(
  sealId: SealId,
  progress: ProgressionState,
  customMixesCount: number
): { current: number; target: number; label: string } {
  switch (sealId) {
    case 'first-ember':
      return {
        current: Math.min(1, progress.completedSessionsCount),
        target: 1,
        label: `${Math.min(1, progress.completedSessionsCount)} / 1 session`,
      };
    case 'quarter-hour':
      return {
        current: Math.min(15, progress.longestSessionMinutes),
        target: 15,
        label: `${Math.min(15, progress.longestSessionMinutes)} / 15m best`,
      };
    case 'half-hour':
      return {
        current: Math.min(30, progress.longestSessionMinutes),
        target: 30,
        label: `${Math.min(30, progress.longestSessionMinutes)} / 30m best`,
      };
    case 'deep-study':
      return {
        current: Math.min(45, progress.longestSessionMinutes),
        target: 45,
        label: `${Math.min(45, progress.longestSessionMinutes)} / 45m best`,
      };
    case 'full-hour':
      return {
        current: Math.min(60, progress.longestSessionMinutes),
        target: 60,
        label: `${Math.min(60, progress.longestSessionMinutes)} / 60m best`,
      };
    case 'room-wanderer':
      return {
        current: Math.min(ROOMS.length, progress.visitedRooms.length),
        target: ROOMS.length,
        label: `${Math.min(ROOMS.length, progress.visitedRooms.length)} / ${ROOMS.length} rooms`,
      };
    case 'mix-alchemist':
      return {
        current: Math.min(1, customMixesCount),
        target: 1,
        label: `${Math.min(1, customMixesCount)} / 1 mix`,
      };
    case 'three-hours':
      return {
        current: Math.min(180, progress.totalCompletedMinutes),
        target: 180,
        label: `${Math.min(180, progress.totalCompletedMinutes)} / 180m`,
      };
    case 'keeper':
      return {
        current: Math.min(600, progress.totalCompletedMinutes),
        target: 600,
        label: `${Math.min(600, progress.totalCompletedMinutes)} / 600m`,
      };
  }
}

/**
 * Pure, idempotent seal evaluator. Returns only seals newly satisfied that are not yet recorded.
 */
export function evaluateNewSeals(
  progress: ProgressionState,
  customMixesCount: number
): SanctuarySealDef[] {
  const earned: SanctuarySealDef[] = [];
  const check = (id: SealId, condition: boolean) => {
    if (condition && !progress.unlockedSeals[id]) {
      const def = SANCTUARY_SEALS.find((s) => s.id === id);
      if (def) earned.push(def);
    }
  };

  check('first-ember', progress.completedSessionsCount >= 1);
  check('quarter-hour', progress.longestSessionMinutes >= 15);
  check('half-hour', progress.longestSessionMinutes >= 30);
  check('deep-study', progress.longestSessionMinutes >= 45);
  check('full-hour', progress.longestSessionMinutes >= 60);
  check('room-wanderer', progress.visitedRooms.length >= ROOMS.length);
  check('mix-alchemist', customMixesCount >= 1);
  check('three-hours', progress.totalCompletedMinutes >= 180);
  check('keeper', progress.totalCompletedMinutes >= 600);

  return earned;
}
