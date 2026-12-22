import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useDeviceLanguage } from '@/shared/i18n';
import { SettingsProvider } from '@/shared/settings/SettingsContext';

export default function RootLayout() {
  useDeviceLanguage();

  return (
    <SettingsProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </SettingsProvider>
  );
}
