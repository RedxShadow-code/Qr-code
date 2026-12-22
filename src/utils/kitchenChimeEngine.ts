/**
 * Shared Web Audio API Chime Engine for Kitchen Display System (KDS)
 *
 * Uses a single reusable AudioContext to avoid browser context limits,
 * supports persistent user preferences (volume, tone, rush escalation, repeat reminder),
 * and exposes autoplay unlock helpers for locked kiosk/tablet browsers.
 */

export type ChimeTonePreset = 'classic-bell' | 'crisp-ding' | 'urgent-triple' | 'brass-gong';

export type KitchenAudioState = 'running' | 'suspended' | 'unavailable';

export type ChimeStationChannel = 'dine-in' | 'delivery' | 'pickup';

export interface KitchenChimeSettings {
  enabled: boolean;
  volume: number; // 0.1 to 1.0
  tone: ChimeTonePreset;
  escalateRushToTriple: boolean;
  repeatIntervalSec: 0 | 15 | 30 | 60; // 0 = off
  mutedUntilMs: number; // 0 = not snoozed, otherwise epoch ms when snooze expires
  chimeStations: Record<ChimeStationChannel, boolean>;
}

export interface ChimeToneMeta {
  id: ChimeTonePreset;
  label: string;
  description: string;
}

export const CHIME_TONE_PRESETS: ChimeToneMeta[] = [
  {
    id: 'classic-bell',
    label: 'Classic Pass Bell',
    description: 'Resonant two-tone kitchen service bell'
  },
  {
    id: 'crisp-ding',
    label: 'Crisp Counter Ding',
    description: 'Bright high-pitched counter ding that cuts through exhaust noise'
  },
  {
    id: 'urgent-triple',
    label: 'Urgent Triple-Tone',
    description: 'Ascending three-note alert for peak rush hours'
  },
  {
    id: 'brass-gong',
    label: 'Warm Brass Chime',
    description: 'Deeper harmonic chord ideal for calmer dining kitchens'
  }
];

export const DEFAULT_CHIME_SETTINGS: KitchenChimeSettings = {
  enabled: true,
  volume: 0.85,
  tone: 'classic-bell',
  escalateRushToTriple: true,
  repeatIntervalSec: 0,
  mutedUntilMs: 0,
  chimeStations: {
    'dine-in': true,
    delivery: true,
    pickup: true
  }
};

export const CHIME_STORAGE_KEY = 'sri_harivansh_kds_chime_settings';

/**
 * Clamp chime volume safely between 0.1 and 1.0
 */
export function clampChimeVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CHIME_SETTINGS.volume;
  return Math.max(0.1, Math.min(1.0, Math.round(value * 100) / 100));
}

/**
 * Validate chime preset ID against allowed values
 */
function isValidTonePreset(tone: unknown): tone is ChimeTonePreset {
  return (
    tone === 'classic-bell' ||
    tone === 'crisp-ding' ||
    tone === 'urgent-triple' ||
    tone === 'brass-gong'
  );
}

/**
 * Validate repeat interval against allowed values
 */
function isValidRepeatInterval(val: unknown): val is 0 | 15 | 30 | 60 {
  return val === 0 || val === 15 || val === 30 || val === 60;
}

/**
 * Load persisted KDS chime settings from localStorage
 */
export function getStoredChimeSettings(): KitchenChimeSettings {
  if (typeof window === 'undefined') return DEFAULT_CHIME_SETTINGS;
  try {
    const raw = window.localStorage.getItem(CHIME_STORAGE_KEY);
    if (!raw) return DEFAULT_CHIME_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<KitchenChimeSettings>;
    const rawStations = parsed.chimeStations;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CHIME_SETTINGS.enabled,
      volume: typeof parsed.volume === 'number' ? clampChimeVolume(parsed.volume) : DEFAULT_CHIME_SETTINGS.volume,
      tone: isValidTonePreset(parsed.tone) ? parsed.tone : DEFAULT_CHIME_SETTINGS.tone,
      escalateRushToTriple:
        typeof parsed.escalateRushToTriple === 'boolean'
          ? parsed.escalateRushToTriple
          : DEFAULT_CHIME_SETTINGS.escalateRushToTriple,
      repeatIntervalSec: isValidRepeatInterval(parsed.repeatIntervalSec)
        ? parsed.repeatIntervalSec
        : DEFAULT_CHIME_SETTINGS.repeatIntervalSec,
      mutedUntilMs:
        typeof parsed.mutedUntilMs === 'number' && Number.isFinite(parsed.mutedUntilMs) && parsed.mutedUntilMs > 0
          ? parsed.mutedUntilMs
          : 0,
      chimeStations: {
        'dine-in': typeof rawStations?.['dine-in'] === 'boolean' ? rawStations['dine-in'] : true,
        delivery: typeof rawStations?.delivery === 'boolean' ? rawStations.delivery : true,
        pickup: typeof rawStations?.pickup === 'boolean' ? rawStations.pickup : true
      }
    };
  } catch {
    return DEFAULT_CHIME_SETTINGS;
  }
}

/**
 * Check if chime is currently snoozed
 */
export function isChimeSnoozed(settings: Pick<KitchenChimeSettings, 'mutedUntilMs'>, nowMs: number = Date.now()): boolean {
  return settings.mutedUntilMs > nowMs;
}

/**
 * Remaining snooze duration in whole seconds (0 when active/un-snoozed)
 */
export function getSnoozeRemainingSeconds(
  settings: Pick<KitchenChimeSettings, 'mutedUntilMs'>,
  nowMs: number = Date.now()
): number {
  if (settings.mutedUntilMs <= nowMs) return 0;
  return Math.ceil((settings.mutedUntilMs - nowMs) / 1000);
}

/**
 * Determine whether an incoming order should ring based on master toggle, snooze timer, and station filters
 */
export function shouldPlayChimeForOrderType(
  settings: Pick<KitchenChimeSettings, 'enabled' | 'mutedUntilMs' | 'chimeStations'>,
  orderType?: string,
  nowMs: number = Date.now()
): boolean {
  if (!settings.enabled) return false;
  if (isChimeSnoozed(settings, nowMs)) return false;
  if (orderType === 'dine-in' || orderType === 'delivery' || orderType === 'pickup') {
    return settings.chimeStations[orderType] !== false;
  }
  return true;
}

/**
 * Save KDS chime settings to localStorage
 */
export function saveChimeSettings(settings: KitchenChimeSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized: KitchenChimeSettings = {
      ...settings,
      volume: clampChimeVolume(settings.volume)
    };
    window.localStorage.setItem(CHIME_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn('Failed to persist KDS chime settings:', err);
  }
}

// Module-level singleton AudioContext so browsers don't exhaust context limits
let sharedAudioCtx: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  return win.AudioContext || win.webkitAudioContext || null;
}

function getOrCreateAudioContext(): AudioContext | null {
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

/**
 * Inspect current browser AudioContext state without forcing creation
 */
export function getKitchenAudioState(): KitchenAudioState {
  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return 'unavailable';
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    return 'suspended';
  }
  return sharedAudioCtx.state === 'running' ? 'running' : 'suspended';
}

/**
 * Unlock audio playback in response to a user gesture (pointerdown / click / keydown)
 */
export async function unlockKitchenAudio(): Promise<KitchenAudioState> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return 'unavailable';
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running' ? 'running' : 'suspended';
  } catch {
    return 'suspended';
  }
}

interface ToneNote {
  freq: number;
  start: number;
  duration: number;
  gain: number;
  type: OscillatorType;
}

/**
 * Build deterministic note schedule for a given preset and priority
 */
export function getChimeNoteSchedule(
  tone: ChimeTonePreset,
  volume: number,
  isHighPriority: boolean,
  orderCount: number = 1
): ToneNote[] {
  const v = clampChimeVolume(volume);
  let base: ToneNote[];

  switch (tone) {
    case 'crisp-ding':
      base = [
        { freq: 1174.66, start: 0, duration: 0.42, gain: 0.32 * v, type: 'sine' },
        { freq: 2349.32, start: 0.01, duration: 0.28, gain: 0.14 * v, type: 'triangle' }
      ];
      break;
    case 'urgent-triple':
      base = [
        { freq: 987.77, start: 0, duration: 0.22, gain: 0.36 * v, type: 'triangle' },
        { freq: 1318.51, start: 0.14, duration: 0.22, gain: 0.38 * v, type: 'triangle' },
        { freq: 1760, start: 0.28, duration: 0.55, gain: 0.34 * v, type: 'triangle' }
      ];
      break;
    case 'brass-gong':
      base = [
        { freq: 392, start: 0, duration: 0.9, gain: 0.3 * v, type: 'sine' },
        { freq: 587.33, start: 0.03, duration: 0.78, gain: 0.22 * v, type: 'triangle' },
        { freq: 783.99, start: 0.06, duration: 0.65, gain: 0.16 * v, type: 'sine' }
      ];
      break;
    case 'classic-bell':
    default:
      base = [
        { freq: 880, start: 0, duration: 0.45, gain: 0.34 * v, type: 'sine' },
        { freq: 1318.51, start: 0.12, duration: 0.65, gain: 0.28 * v, type: 'sine' },
        { freq: 1760, start: 0.12, duration: 0.35, gain: 0.1 * v, type: 'triangle' }
      ];
      break;
  }

  // Slight follow-up accent when multiple orders land in a single burst
  if (orderCount > 1) {
    const burstStart = isHighPriority ? 0.56 : 0.44;
    base.push({
      freq: isHighPriority ? 1975.53 : 1567.98,
      start: burstStart,
      duration: 0.28,
      gain: 0.24 * v,
      type: 'sine'
    });
  }

  return base;
}

/**
 * Resolve which tone preset should actually play for an order
 */
export function resolveChimeTone(
  settings: Pick<KitchenChimeSettings, 'tone' | 'escalateRushToTriple'>,
  isHighPriority: boolean
): ChimeTonePreset {
  if (isHighPriority && settings.escalateRushToTriple) {
    return 'urgent-triple';
  }
  return settings.tone;
}

export interface PlayKitchenChimeOptions {
  isHighPriority?: boolean;
  tone?: ChimeTonePreset;
  volume?: number;
  escalateRushToTriple?: boolean;
  orderCount?: number;
  bypassEnabled?: boolean;
}

/**
 * Play a kitchen notification chime through the shared Web Audio API context.
 * Returns true if tones were scheduled successfully, or false if unavailable/suspended.
 */
export function playKitchenChime(options: PlayKitchenChimeOptions = {}): boolean {
  const stored = getStoredChimeSettings();
  if (!options.bypassEnabled && !stored.enabled) {
    return false;
  }

  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;

  const isHighPriority = Boolean(options.isHighPriority);
  const effectiveTone = resolveChimeTone(
    {
      tone: options.tone ?? stored.tone,
      escalateRushToTriple: options.escalateRushToTriple ?? stored.escalateRushToTriple
    },
    isHighPriority
  );
  const effectiveVolume = clampChimeVolume(options.volume ?? stored.volume);
  const notes = getChimeNoteSchedule(
    effectiveTone,
    effectiveVolume,
    isHighPriority,
    options.orderCount ?? 1
  );

  const scheduleNotes = () => {
    try {
      const baseTime = ctx.currentTime;
      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = note.type;
        osc.frequency.setValueAtTime(note.freq, baseTime + note.start);
        gain.gain.setValueAtTime(Math.max(0.001, note.gain), baseTime + note.start);
        gain.gain.exponentialRampToValueAtTime(0.001, baseTime + note.start + note.duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(baseTime + note.start);
        osc.stop(baseTime + note.start + note.duration + 0.02);
      }
      return true;
    } catch {
      return false;
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (ctx.state === 'running') {
        scheduleNotes();
      }
    }).catch(() => {
      // Autoplay blocked until next user gesture
    });
    return false;
  }

  return scheduleNotes();
}

/**
 * Helper exclusively for unit tests to reset the module-level AudioContext
 */
export function resetKitchenAudioContextForTests(): void {
  sharedAudioCtx = null;
}
