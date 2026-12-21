import { createMMKV } from 'react-native-mmkv';

export type MirrorMode = 'real' | 'mirror';

export type Settings = {
  mode: MirrorMode;
  showGrid: boolean;
};

export const DEFAULT_SETTINGS: Settings = { mode: 'real', showGrid: true };

export const SETTINGS_KEY = 'settings.v1';

export const storage = createMMKV();

/** 저장된 설정을 읽는다. 손상되었거나 없는 값은 기본값으로 채운다. */
export function loadSettings(): Settings {
  const saved = parseObject(storage.getString(SETTINGS_KEY));
  return {
    mode: saved.mode === 'real' || saved.mode === 'mirror' ? saved.mode : DEFAULT_SETTINGS.mode,
    showGrid: typeof saved.showGrid === 'boolean' ? saved.showGrid : DEFAULT_SETTINGS.showGrid,
  };
}

export function saveSettings(settings: Settings): void {
  storage.set(SETTINGS_KEY, JSON.stringify(settings));
}

function parseObject(json: string | undefined): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json ?? '{}');
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
