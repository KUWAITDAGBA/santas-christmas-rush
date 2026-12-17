export type GraphicsQuality = 'low' | 'medium' | 'high';
export type CameraDistancePreset = 'close' | 'normal' | 'wide';

export type KeyAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'rock'
  | 'toggleTarget'
  | 'closestTarget'
  | 'boost'
  | 'climbUp'
  | 'climbDown'
  | 'pause';

export type GameSettings = {
  graphicsQuality: GraphicsQuality;
  resolutionScale: number;
  sfxVolume: number;
  musicVolume: number;
  turnSensitivity: number;
  cameraDistance: CameraDistancePreset;
  cameraShake: boolean;
  showMinimap: boolean;
  keyBindings: Record<KeyAction, string>;
};

export const DEFAULT_KEY_BINDINGS: Record<KeyAction, string> = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  rock: 'Space',
  toggleTarget: 'Tab',
  closestTarget: 'KeyF',
  boost: 'ShiftLeft',
  climbUp: 'KeyE',
  climbDown: 'KeyQ',
  pause: 'Escape',
};

const SETTINGS_KEY = 'santas_christmas_rush_settings_v1';

function createDefaultSettings(): GameSettings {
  return {
    graphicsQuality: 'high',
    resolutionScale: 1,
    sfxVolume: 85,
    musicVolume: 75,
    turnSensitivity: 1.0,
    cameraDistance: 'normal',
    cameraShake: true,
    showMinimap: true,
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
  };
}

function loadSettings(): GameSettings {
  const base = createDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...base,
      ...p,
      keyBindings: { ...base.keyBindings, ...(p.keyBindings ?? {}) },
    };
  } catch {
    return base;
  }
}

export const settings: GameSettings = loadSettings();

const listeners = new Set<() => void>();

export function subscribeSettings(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
  for (const fn of listeners) fn();
}

export function updateSettings(patch: Partial<GameSettings>) {
  Object.assign(settings, patch);
  saveSettings();
}

export function setKeyBinding(action: KeyAction, code: string) {
  settings.keyBindings[action] = code;
  saveSettings();
}

export function resetSettingsToDefaults() {
  const def = createDefaultSettings();
  Object.assign(settings, def);
  settings.keyBindings = { ...DEFAULT_KEY_BINDINGS };
  saveSettings();
}

export function formatKeyCode(code: string): string {
  if (code === 'Space') return 'SPACE';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'CTRL';
  if (code === 'Escape') return 'ESC';
  if (code === 'Tab') return 'TAB';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
  return code.toUpperCase();
}
