import { createContext, use, useState, type ReactNode } from 'react';

import { loadSettings, saveSettings, type Settings } from './storage';

type SettingsContextValue = {
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  // MMKV는 동기로 읽으므로 첫 렌더부터 마지막 설정이 적용된다
  const [settings, setSettings] = useState(loadSettings);

  const updateSettings = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes };
    setSettings(next);
    saveSettings(next);
  };

  return <SettingsContext value={{ settings, updateSettings }}>{children}</SettingsContext>;
}

export function useSettings(): SettingsContextValue {
  const value = use(SettingsContext);
  if (value == null) throw new Error('useSettings는 SettingsProvider 안에서만 쓸 수 있다');
  return value;
}
