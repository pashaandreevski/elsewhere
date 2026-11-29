export type CoreChannelId =
  | 'rain'
  | 'hearth'
  | 'ocean'
  | 'cafe'
  | 'wind'
  | 'pad'
  | 'hum'
  | 'brown';

export type AtelierChannelId = 'vinyl' | 'chimes' | 'crickets' | 'thunder';

export type ChannelId = CoreChannelId | AtelierChannelId;

export interface SoundChannelDef {
  id: ChannelId;
  label: string;
  subtitle: string;
  accent: string;
  icon: string;
  atelierCost?: number;
  atelierNote?: string;
}

export type RoomId =
  | 'rainy-study'
  | 'alpine-cabin'
  | 'coastal-loft'
  | 'botanical-cafe'
  | 'cloud-library'
  | 'zen-courtyard';

export interface RoomPreset {
  id: RoomId;
  shortName: string;
  name: string;
  mood: string;
  tagline: string;
  defaultMinutes: number;
  accent: string;
  imageUrl: string;
  videoUrl?: string;
  mobileFocus: string;
  mix: Record<ChannelId, number>;
  /** Audio tone: 0 = ultra-cozy warm (1100 Hz), 1 = crisp open (16.5 kHz) */
  tone: number;
}

export interface SurpriseRecipe {
  title: string;
  roomId: RoomId;
  tone: number;
  mix: Record<ChannelId, number>;
}

export interface VoiceCueDef {
  id: 'start' | 'break' | 'breath' | 'winddown';
  label: string;
  url: string;
  transcript: string;
}

export const CORE_CHANNELS: SoundChannelDef[] = [
  { id: 'rain', label: 'Rain on Glass', subtitle: 'Soft twilight shower', accent: '#7bb0df', icon: 'rain' },
  { id: 'hearth', label: 'Hearth Fire', subtitle: 'Cedar logs & crackle', accent: '#e79e63', icon: 'fire' },
  { id: 'ocean', label: 'Midnight Ocean', subtitle: 'Slow tidal surf', accent: '#5ea4be', icon: 'wave' },
  { id: 'cafe', label: 'Timber Café', subtitle: 'Soft room murmur', accent: '#d2ae82', icon: 'cup' },
  { id: 'wind', label: 'Alpine Wind', subtitle: 'Pines in dusk breeze', accent: '#8ec0ac', icon: 'wind' },
  { id: 'pad', label: 'Warm Lo-Fi', subtitle: 'Soft drifting chords', accent: '#e0ad86', icon: 'music' },
  { id: 'hum', label: 'Focus Hum', subtitle: 'Gentle 136 Hz drone', accent: '#a899d6', icon: 'pulse' },
  { id: 'brown', label: 'Brown Noise', subtitle: 'Deep mask for chatter', accent: '#b3a392', icon: 'noise' },
];

export const ATELIER_CHANNELS: SoundChannelDef[] = [
  {
    id: 'vinyl',
    label: 'Vinyl Crackle',
    subtitle: '33⅓ RPM record warmth',
    accent: '#d8a878',
    icon: 'vinyl',
    atelierCost: 45,
    atelierNote: 'Soft stylus dust and gentle analog pops for cozy desk focus.',
  },
  {
    id: 'chimes',
    label: 'Wind Chimes',
    subtitle: 'Pentatonic brass fūrin',
    accent: '#d9c58e',
    icon: 'chimes',
    atelierCost: 75,
    atelierNote: 'Sparse D-major brass harmonics stirred by an evening breeze.',
  },
  {
    id: 'crickets',
    label: 'Night Crickets',
    subtitle: 'Distant meadow chorus',
    accent: '#8cc29e',
    icon: 'crickets',
    atelierCost: 95,
    atelierNote: 'Softly filtered twilight stridulation beyond the windowpane.',
  },
  {
    id: 'thunder',
    label: 'Distant Thunder',
    subtitle: 'Horizon rumbles & glow',
    accent: '#8fa8cf',
    icon: 'thunder',
    atelierCost: 120,
    atelierNote: 'Slow rolling storm cells paired with subtle window sheet-lightning.',
  },
];

/** Preserves original 8 core channel indices 0..7 for backward-compatible #mix= share links */
export const CHANNELS: SoundChannelDef[] = [...CORE_CHANNELS, ...ATELIER_CHANNELS];

export function isAtelierChannel(id: ChannelId): id is AtelierChannelId {
  return id === 'vinyl' || id === 'chimes' || id === 'crickets' || id === 'thunder';
}

export function createDefaultMix(overrides: Partial<Record<ChannelId, number>> = {}): Record<ChannelId, number> {
  return {
    rain: 0,
    hearth: 0,
    ocean: 0,
    cafe: 0,
    wind: 0,
    pad: 0,
    hum: 0,
    brown: 0,
    vinyl: 0,
    chimes: 0,
    crickets: 0,
    thunder: 0,
    ...overrides,
  };
}

export function createDefaultPans(overrides: Partial<Record<ChannelId, number>> = {}): Record<ChannelId, number> {
  return {
    rain: -0.15,
    hearth: -0.25,
    ocean: 0.12,
    cafe: 0.2,
    wind: 0.05,
    pad: 0,
    hum: 0,
    brown: 0,
    vinyl: 0,
    chimes: 0.18,
    crickets: -0.2,
    thunder: 0,
    ...overrides,
  };
}

export function createDefaultMuted(overrides: Partial<Record<ChannelId, boolean>> = {}): Record<ChannelId, boolean> {
  return {
    rain: false,
    hearth: false,
    ocean: false,
    cafe: false,
    wind: false,
    pad: false,
    hum: false,
    brown: false,
    vinyl: false,
    chimes: false,
    crickets: false,
    thunder: false,
    ...overrides,
  };
}

export const ROOMS: RoomPreset[] = [
  {
    id: 'rainy-study',
    shortName: 'Kyoto Study',
    name: 'Rainy Kyoto Study',
    mood: 'Deep Writing',
    tagline: 'Cedar desk, rain-streaked glass, and warm brass lamplight.',
    defaultMinutes: 45,
    accent: '#e7a968',
    imageUrl: './rooms/rainy-study.jpg',
    videoUrl: './video/vid_rainy_study.mp4',
    mobileFocus: '68% 52%',
    tone: 0.62,
    mix: createDefaultMix({ rain: 0.74, cafe: 0.12, wind: 0.18, pad: 0.48, hum: 0.14, brown: 0.24 }),
  },
  {
    id: 'alpine-cabin',
    shortName: 'Alpine Cabin',
    name: 'Hearthside Cabin',
    mood: 'Big-Picture Thinking',
    tagline: 'Crackling stone hearth and quiet blue-hour snow outside.',
    defaultMinutes: 60,
    accent: '#e9965b',
    imageUrl: './rooms/alpine-cabin.jpg',
    videoUrl: './video/vid_alpine_cabin.mp4',
    mobileFocus: '36% 54%',
    tone: 0.54,
    mix: createDefaultMix({ hearth: 0.8, wind: 0.36, pad: 0.32, hum: 0.26, brown: 0.16 }),
  },
  {
    id: 'coastal-loft',
    shortName: 'Coastal Loft',
    name: 'Midnight Coastal Loft',
    mood: 'Late-Night Flow',
    tagline: 'Moonlit slate sea and low indirect light for uninterrupted focus.',
    defaultMinutes: 45,
    accent: '#7db4d8',
    imageUrl: './rooms/coastal-loft.jpg',
    mobileFocus: '60% 50%',
    tone: 0.64,
    mix: createDefaultMix({ rain: 0.14, ocean: 0.76, wind: 0.16, pad: 0.44, hum: 0.38, brown: 0.22 }),
  },
  {
    id: 'botanical-cafe',
    shortName: 'Glasshouse',
    name: 'Botanical Glasshouse',
    mood: 'Clear the Queue',
    tagline: 'Morning golden mist, arched glass, and gentle café warmth.',
    defaultMinutes: 30,
    accent: '#98c79d',
    imageUrl: './rooms/botanical-cafe.jpg',
    mobileFocus: '58% 52%',
    tone: 0.78,
    mix: createDefaultMix({ rain: 0.24, cafe: 0.56, wind: 0.2, pad: 0.52, brown: 0.12 }),
  },
  {
    id: 'cloud-library',
    shortName: 'Cloud Library',
    name: 'High-Altitude Library',
    mood: 'Quiet Reading',
    tagline: 'Arched timber overlooking a slow sea of rose-gold dusk clouds.',
    defaultMinutes: 30,
    accent: '#e3a598',
    imageUrl: './rooms/cloud-library.jpg',
    mobileFocus: '52% 52%',
    tone: 0.7,
    mix: createDefaultMix({ hearth: 0.16, wind: 0.34, pad: 0.66, hum: 0.32, brown: 0.14 }),
  },
  {
    id: 'zen-courtyard',
    shortName: 'Moss Courtyard',
    name: 'Twilight Moss Courtyard',
    mood: 'Unwind & Reset',
    tagline: 'Rain-dampened moss and a glowing stone lantern to clear your head.',
    defaultMinutes: 15,
    accent: '#8dc4b5',
    imageUrl: './rooms/zen-courtyard.jpg',
    videoUrl: './video/vid_zen_courtyard.mp4',
    mobileFocus: '70% 55%',
    tone: 0.58,
    mix: createDefaultMix({ rain: 0.52, ocean: 0.3, wind: 0.22, pad: 0.26, hum: 0.46, brown: 0.1 }),
  },
];

export const SURPRISE_RECIPES: SurpriseRecipe[] = [
  {
    title: 'Monsoon Library',
    roomId: 'cloud-library',
    tone: 0.46,
    mix: createDefaultMix({ rain: 0.82, hearth: 0.28, wind: 0.42, pad: 0.54, hum: 0.2, brown: 0.22 }),
  },
  {
    title: 'Midnight Night Train',
    roomId: 'coastal-loft',
    tone: 0.42,
    mix: createDefaultMix({ rain: 0.48, ocean: 0.32, wind: 0.28, pad: 0.38, hum: 0.34, brown: 0.62 }),
  },
  {
    title: 'Cedar Storm Shelter',
    roomId: 'alpine-cabin',
    tone: 0.48,
    mix: createDefaultMix({ rain: 0.68, hearth: 0.88, wind: 0.56, pad: 0.22, hum: 0.18, brown: 0.24 }),
  },
  {
    title: 'Golden Rain Conservatory',
    roomId: 'botanical-cafe',
    tone: 0.72,
    mix: createDefaultMix({ rain: 0.64, cafe: 0.44, wind: 0.24, pad: 0.6, brown: 0.08 }),
  },
  {
    title: '3 AM Lantern Calm',
    roomId: 'zen-courtyard',
    tone: 0.38,
    mix: createDefaultMix({ rain: 0.44, hearth: 0.22, ocean: 0.52, wind: 0.18, pad: 0.36, hum: 0.58, brown: 0.26 }),
  },
  {
    title: 'Velvet Cedar Study',
    roomId: 'rainy-study',
    tone: 0.44,
    mix: createDefaultMix({ rain: 0.58, hearth: 0.46, cafe: 0.18, wind: 0.12, pad: 0.62, hum: 0.22, brown: 0.34 }),
  },
];

export const AUDIO_STEMS: Partial<Record<ChannelId, string>> = {
  pad: './audio/stem_lofi_pad.ogg',
  hum: './audio/stem_binaural_hum.ogg',
};

export const VOICE_CUES: Record<VoiceCueDef['id'], VoiceCueDef> = {
  start: {
    id: 'start',
    label: 'Begin Focus',
    url: './voices/cue_start_sprint.ogg',
    transcript: 'Take one slow breath. Set aside every other tab. Your deep work session begins now.',
  },
  break: {
    id: 'break',
    label: 'Break Transition',
    url: './voices/cue_break_time.ogg',
    transcript: 'Session complete. Step back from the screen, roll your shoulders, and rest your eyes.',
  },
  breath: {
    id: 'breath',
    label: 'Breathing Reset',
    url: './voices/cue_breathing_reset.ogg',
    transcript: 'Let us reset together. Breathe in slowly for four. Hold gently for seven. And release completely for eight.',
  },
  winddown: {
    id: 'winddown',
    label: 'Evening Wind-Down',
    url: './voices/cue_evening_winddown.ogg',
    transcript: 'You did good work today. Let the soundscape fade slowly, and carry a quiet mind into the evening.',
  },
};

export function pickRoomForTimeOfDay(hour = new Date().getHours()): RoomId {
  if (hour >= 6 && hour < 12) return 'botanical-cafe';
  if (hour >= 12 && hour < 17) return 'cloud-library';
  if (hour >= 17 && hour < 22) return 'rainy-study';
  return 'coastal-loft';
}
