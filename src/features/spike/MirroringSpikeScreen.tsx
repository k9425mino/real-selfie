// M1 반전 스파이크용 임시 화면. main에 머지하지 않고 검증 후 제거한다 (docs/milestones/M1-mirroring-spike.md).
// 개발자 전용이라 문구를 i18n 키로 만들지 않는다.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Camera,
  CommonResolutions,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  type Constraint,
} from 'react-native-vision-camera';
import { createFaceDetectorOutput, type Face } from 'react-native-vision-camera-face-detector';

import { PhotoLibrary } from '@/features/photos/PhotoLibrary';
import { listPhotos, savePhoto } from '@/features/photos/photoStore';

type Box = { x: number; y: number; width: number; height: number };
type FaceInfo = { bounds: Box; frameWidth: number; frameHeight: number };

export function MirroringSpikeScreen() {
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>카메라 권한 필요</Text>
        {canRequestPermission ? (
          <Button label="권한 요청" onPress={() => void requestPermission()} />
        ) : (
          <Text style={styles.text}>설정 앱에서 카메라 권한을 허용하세요</Text>
        )}
      </SafeAreaView>
    );
  }
  return <SpikeCamera />;
}

function SpikeCamera() {
  const device = useCameraDevice('front');
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 });
  const [mirrored, setMirrored] = useState(false); // 컨테이너 scaleX = -1
  const [faceOn, setFaceOn] = useState(true);
  const [faces, setFaces] = useState<FaceInfo[]>([]);
  const [photoCount, setPhotoCount] = useState(() => listPhotos().length);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string>();

  const photoOutput = usePhotoOutput({
    targetResolution: CommonResolutions.HIGHEST_4_3,
    qualityPrioritization: 'quality',
  });

  // 플러그인 훅은 렌더마다 출력을 새로 만들어 직접 memo한다.
  const faceOutput = useMemo(
    () =>
      createFaceDetectorOutput({
        performanceMode: 'fast',
        trackingEnabled: true,
        cameraFacing: 'front',
        mirrorMode: 'off',
        autoMode: false, // 켜면 비반전 프리뷰에서 좌우가 반대로 나온다
        onFacesDetected: (detected: Face[]) =>
          setFaces(
            detected.map((f) => ({
              bounds: { ...f.bounds },
              frameWidth: f.frameWidth,
              frameHeight: f.frameHeight,
            })),
          ),
        onError: (e) => setError(`face: ${e.message}`),
      }),
    [],
  );

  const constraints = useMemo<Constraint[]>(
    () => [{ resolutionBias: photoOutput }, { fps: 30 }],
    [photoOutput],
  );

  // mirrored는 버튼을 누른 순간의 값으로 고정된다
  const capture = async () => {
    setCapturing(true);
    setError(undefined);
    try {
      const photo = await photoOutput.capturePhoto({ enableShutterSound: false }, {});
      try {
        await savePhoto(photo, mirrored);
        setPhotoCount(listPhotos().length);
      } finally {
        photo.dispose();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setCapturing(false);
  };

  if (device == null) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>전면 카메라 없음</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <View
        style={[styles.preview, { transform: [{ scaleX: mirrored ? -1 : 1 }] }]}
        onLayout={(e) => setViewSize(e.nativeEvent.layout)}
      >
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={!libraryOpen}
          mirrorMode="off"
          // 기본값(SurfaceView)은 컨테이너 scaleX가 적용되지 않는다
          implementationMode="compatible"
          resizeMode="cover"
          outputs={faceOn ? [photoOutput, faceOutput] : [photoOutput]}
          constraints={constraints}
          onError={(e) => setError(`camera: ${e.message}`)}
        />
        {(faceOn ? faces : []).map((f, i) => (
          <View
            key={i}
            pointerEvents="none"
            style={[
              styles.faceBox,
              {
                left: (f.bounds.x / f.frameWidth) * viewSize.width,
                top: (f.bounds.y / f.frameHeight) * viewSize.height,
                width: (f.bounds.width / f.frameWidth) * viewSize.width,
                height: (f.bounds.height / f.frameHeight) * viewSize.height,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.row}>
        <Button label={mirrored ? '거울' : '실물'} onPress={() => setMirrored((v) => !v)} />
        <Button label={faceOn ? '얼굴 ON' : '얼굴 OFF'} onPress={() => setFaceOn((v) => !v)} />
        <Button
          label={capturing ? '저장 중…' : '촬영'}
          onPress={() => void capture()}
          disabled={capturing}
        />
        <Button
          label={`사진 (${photoCount})`}
          onPress={() => setLibraryOpen(true)}
          disabled={capturing}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {libraryOpen ? (
        <PhotoLibrary
          onClose={() => {
            setPhotoCount(listPhotos().length);
            setLibraryOpen(false);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

function Button({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    gap: 12,
  },
  preview: { width: '100%', aspectRatio: 3 / 4, overflow: 'hidden', backgroundColor: '#111' },
  faceBox: { position: 'absolute', borderWidth: 2, borderColor: '#FFFFFF' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8 },
  button: { backgroundColor: '#333', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 6 },
  buttonDisabled: { opacity: 0.4 },
  text: { color: '#fff' },
  error: { color: '#FF6B6B', fontSize: 12, padding: 8 },
});
