export type ThemePreset = 'classic' | 'christmas' | 'cool' | 'worker';
export type HeadAccessory = 'none' | 'santaHat' | 'cap';
export type FaceNeckAccessory = 'none' | 'scarf' | 'sunglasses' | 'glassesBadge';
export type KeyboardSkin = 'default' | 'christmas' | 'obsidian' | 'wood';
export type DeskProp = 'none' | 'snowGlobe' | 'coolDuck' | 'icedCoffee';

export interface CustomSettings {
  theme: ThemePreset;
  headAccessory: HeadAccessory;
  faceNeckAccessory: FaceNeckAccessory;
  keyboardSkin: KeyboardSkin;
  deskProp: DeskProp;
  easterEggsEnabled: boolean;
  cameoEnabled: boolean;
  reminderEnabled: boolean;
  reminderMinutes: number;
}

export interface ThemePresetDefinition {
  label: string;
  headAccessory: HeadAccessory;
  faceNeckAccessory: FaceNeckAccessory;
  keyboardSkin: KeyboardSkin;
  deskProp: DeskProp;
}

export const themePresets: Record<ThemePreset, ThemePresetDefinition> = {
  classic: {
    label: '原版默认',
    headAccessory: 'none',
    faceNeckAccessory: 'none',
    keyboardSkin: 'default',
    deskProp: 'none',
  },
  christmas: {
    label: '圣诞冬日',
    headAccessory: 'santaHat',
    faceNeckAccessory: 'scarf',
    keyboardSkin: 'christmas',
    deskProp: 'snowGlobe',
  },
  cool: {
    label: '酷盖墨镜',
    headAccessory: 'none',
    faceNeckAccessory: 'sunglasses',
    keyboardSkin: 'obsidian',
    deskProp: 'coolDuck',
  },
  worker: {
    label: '打工人咖啡',
    headAccessory: 'none',
    faceNeckAccessory: 'glassesBadge',
    keyboardSkin: 'wood',
    deskProp: 'icedCoffee',
  },
};

export const defaultCustomSettings: CustomSettings = {
  theme: 'christmas',
  ...themePresets.christmas,
  easterEggsEnabled: true,
  cameoEnabled: true,
  reminderEnabled: true,
  reminderMinutes: 45,
};

const STORAGE_KEY = 'yierbubu.custom.v1';
const CHANNEL_NAME = 'yierbubu-custom-channel';

export type CustomBroadcastMessage =
  | { type: 'settings'; settings: CustomSettings }
  | { type: 'summonCameo' }
  | { type: 'summonMassage' }
  | { type: 'triggerReminder' };

const headAccessories: readonly HeadAccessory[] = ['none', 'santaHat', 'cap'];
const faceNeckAccessories: readonly FaceNeckAccessory[] = ['none', 'scarf', 'sunglasses', 'glassesBadge'];
const keyboardSkins: readonly KeyboardSkin[] = ['default', 'christmas', 'obsidian', 'wood'];
const deskProps: readonly DeskProp[] = ['none', 'snowGlobe', 'coolDuck', 'icedCoffee'];
const themes: readonly ThemePreset[] = ['classic', 'christmas', 'cool', 'worker'];

function clampMinutes(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return defaultCustomSettings.reminderMinutes;
  return Math.max(5, Math.min(120, Math.round(num)));
}

export function sanitizeCustomSettings(raw: unknown): CustomSettings {
  if (!raw || typeof raw !== 'object') return { ...defaultCustomSettings };
  const obj = raw as Record<string, unknown>;
  const theme: ThemePreset = themes.includes(obj.theme as ThemePreset)
    ? (obj.theme as ThemePreset)
    : defaultCustomSettings.theme;
  const preset = themePresets[theme];
  return {
    theme,
    headAccessory: headAccessories.includes(obj.headAccessory as HeadAccessory)
      ? (obj.headAccessory as HeadAccessory)
      : preset.headAccessory,
    faceNeckAccessory: faceNeckAccessories.includes(obj.faceNeckAccessory as FaceNeckAccessory)
      ? (obj.faceNeckAccessory as FaceNeckAccessory)
      : preset.faceNeckAccessory,
    keyboardSkin: keyboardSkins.includes(obj.keyboardSkin as KeyboardSkin)
      ? (obj.keyboardSkin as KeyboardSkin)
      : preset.keyboardSkin,
    deskProp: deskProps.includes(obj.deskProp as DeskProp)
      ? (obj.deskProp as DeskProp)
      : preset.deskProp,
    easterEggsEnabled: typeof obj.easterEggsEnabled === 'boolean' ? obj.easterEggsEnabled : true,
    cameoEnabled: typeof obj.cameoEnabled === 'boolean' ? obj.cameoEnabled : true,
    reminderEnabled: typeof obj.reminderEnabled === 'boolean' ? obj.reminderEnabled : true,
    reminderMinutes: clampMinutes(obj.reminderMinutes),
  };
}

export function applyThemePreset(current: CustomSettings, theme: ThemePreset): CustomSettings {
  const preset = themePresets[theme];
  return {
    ...current,
    theme,
    headAccessory: preset.headAccessory,
    faceNeckAccessory: preset.faceNeckAccessory,
    keyboardSkin: preset.keyboardSkin,
    deskProp: preset.deskProp,
  };
}

export function loadCustomSettings(): CustomSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultCustomSettings };
    return sanitizeCustomSettings(JSON.parse(raw));
  } catch {
    return { ...defaultCustomSettings };
  }
}

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function saveCustomSettings(settings: CustomSettings): CustomSettings {
  const clean = sanitizeCustomSettings(settings);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or private mode errors.
  }
  getChannel()?.postMessage({ type: 'settings', settings: clean } satisfies CustomBroadcastMessage);
  return clean;
}

export function broadcastCustomAction(type: 'summonCameo' | 'summonMassage' | 'triggerReminder'): void {
  getChannel()?.postMessage({ type } satisfies CustomBroadcastMessage);
}

export function subscribeCustomMessages(handler: (message: CustomBroadcastMessage) => void): () => void {
  const bc = getChannel();
  const onChannel = (event: MessageEvent<CustomBroadcastMessage>) => {
    if (event.data && typeof event.data === 'object' && 'type' in event.data) {
      handler(event.data);
    }
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      handler({ type: 'settings', settings: sanitizeCustomSettings(JSON.parse(event.newValue)) });
    } catch {
      // Ignore malformed storage payload.
    }
  };
  bc?.addEventListener('message', onChannel);
  window.addEventListener('storage', onStorage);
  return () => {
    bc?.removeEventListener('message', onChannel);
    window.removeEventListener('storage', onStorage);
  };
}
