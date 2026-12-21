import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCameraPermission } from 'react-native-vision-camera';

import { GridOverlay } from '@/features/overlay/GridOverlay';
import { useSettings } from '@/shared/settings/SettingsContext';
import { TextButton } from '@/shared/ui/TextButton';

import { CameraPreview } from './CameraPreview';
import { PermissionScreen } from './PermissionScreen';

export function CameraScreen() {
  const { t } = useTranslation();
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();
  const { settings, updateSettings } = useSettings();
  const [area, setArea] = useState({ width: 0, height: 0 });

  if (!hasPermission) {
    return <PermissionScreen canRequest={canRequestPermission} onRequest={requestPermission} />;
  }

  const mirrored = settings.mode === 'mirror';
  // 버튼을 뺀 남은 공간 안에 들어가는 가장 큰 3:4 크기
  const width = Math.min(area.width, area.height * (3 / 4));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.bar}>
        <Text style={styles.mode} accessibilityLiveRegion="polite">
          {t(mirrored ? 'camera.mirror' : 'camera.real')}
        </Text>
        <TextButton
          label={t('camera.grid')}
          checked={settings.showGrid}
          onPress={() => updateSettings({ showGrid: !settings.showGrid })}
        />
      </View>

      <View style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
        <View style={[styles.preview, { width, height: width * (4 / 3) }]}>
          <CameraPreview mirrored={mirrored} />
          {settings.showGrid ? <GridOverlay /> : null}
        </View>
      </View>

      <View style={[styles.bar, styles.bottom]}>
        <TextButton
          label={t(mirrored ? 'camera.toReal' : 'camera.toMirror')}
          onPress={() => updateSettings({ mode: mirrored ? 'real' : 'mirror' })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bottom: { justifyContent: 'flex-end', paddingVertical: 16 },
  mode: { color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  preview: { overflow: 'hidden', backgroundColor: '#111111' },
});
