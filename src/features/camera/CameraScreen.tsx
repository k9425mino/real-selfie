import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonResolutions, useCameraPermission } from 'react-native-vision-camera';

import { GridOverlay } from '@/features/overlay/GridOverlay';
import { PhotoLibrary } from '@/features/photos/PhotoLibrary';
import { listPhotos, savePhoto } from '@/features/photos/photoStore';
import { useSettings } from '@/shared/settings/SettingsContext';

import { CameraPreview } from './CameraPreview';
import { PermissionScreen } from './PermissionScreen';
import { useFrameCapture } from './useFrameCapture';

const TOP_GAP = 56; // 프리뷰 위 여백. 모드 표시가 이 가운데에 온다
const MIN_CONTROLS_HEIGHT = 120; // 프리뷰 아래 버튼 영역의 최소 높이
const SIDE_SHIFT = 16; // 양옆 버튼을 바깥쪽으로 옮기는 거리

export function CameraScreen() {
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();

  if (!hasPermission) {
    return <PermissionScreen canRequest={canRequestPermission} onRequest={requestPermission} />;
  }
  return <Camera />;
}

function Camera() {
  const { t } = useTranslation();
  const { settings, updateSettings } = useSettings();
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const [latestPhoto, setLatestPhoto] = useState(() => listPhotos()[0]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState(false);
  const frameCapture = useFrameCapture(CommonResolutions.HIGHEST_4_3);

  const mirrored = settings.mode === 'mirror';
  // 아래 버튼 영역을 남기고 들어가는 가장 큰 3:4 크기
  const width = Math.min(screen.width, (screen.height - TOP_GAP - MIN_CONTROLS_HEIGHT) * (3 / 4));

  // 모드는 셔터를 누른 순간의 값으로 고정한다 (TECH_SPEC §7)
  const capture = async () => {
    const captureMirrored = mirrored;
    setCapturing(true);
    setError(false);
    try {
      const image = await frameCapture.capture();
      try {
        await savePhoto(image, captureMirrored);
      } finally {
        image.dispose();
      }
      setLatestPhoto(listPhotos()[0]);
    } catch (e) {
      console.warn('촬영 실패', e);
      setError(true);
    }
    setCapturing(false);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.root} onLayout={(e) => setScreen(e.nativeEvent.layout)}>
        <View style={styles.topGap}>
          <Text style={styles.mode} accessibilityLiveRegion="polite">
            {t(mirrored ? 'camera.mirror' : 'camera.real')}
          </Text>
        </View>

        <View style={[styles.preview, { width, height: width * (4 / 3) }]}>
          <CameraPreview mirrored={mirrored} paused={libraryOpen} outputs={[frameCapture.output]} />
          <GridOverlay />
        </View>

        <View style={styles.controls}>
          <View style={[styles.side, styles.left]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('camera.openPhotos')}
              onPress={() => setLibraryOpen(true)}
              disabled={capturing}
              style={({ pressed }) => [styles.thumbnail, pressed && styles.pressed]}
            >
              {latestPhoto ? (
                <Image
                  source={{ uri: latestPhoto }}
                  style={StyleSheet.absoluteFill}
                  resizeMethod="resize"
                />
              ) : null}
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('camera.shutter')}
            onPress={() => void capture()}
            disabled={capturing}
            style={({ pressed }) => [
              styles.shutter,
              (pressed || capturing) && styles.shutterPressed,
            ]}
          >
            <View style={styles.shutterInner} />
          </Pressable>

          <View style={[styles.side, styles.right]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(mirrored ? 'camera.toReal' : 'camera.toMirror')}
              onPress={() => updateSettings({ mode: mirrored ? 'real' : 'mirror' })}
              style={({ pressed }) => [styles.flip, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="flip-horizontal" size={30} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {error ? <Text style={styles.error}>{t('camera.saveFailed')}</Text> : null}
      </View>

      {libraryOpen ? (
        <PhotoLibrary
          onClose={() => {
            setLatestPhoto(listPhotos()[0]);
            setLibraryOpen(false);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  topGap: { height: TOP_GAP, alignItems: 'center', justifyContent: 'center' },
  mode: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  preview: { alignSelf: 'center', overflow: 'hidden', backgroundColor: '#111111' },
  controls: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  side: { flex: 1, alignItems: 'center' },
  // 양옆 버튼을 셔터에서 조금 더 떨어뜨린다
  left: { paddingRight: SIDE_SHIFT * 2 },
  right: { paddingLeft: SIDE_SHIFT * 2 },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#222222',
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' },
  shutterPressed: { opacity: 0.5 },
  flip: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2A2A2A',
  },
  pressed: { opacity: 0.6 },
  error: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    color: '#FF6B6B',
    fontSize: 14,
  },
});
