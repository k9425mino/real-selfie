// M1 반전 스파이크용 임시 화면. main에 머지하지 않고 검증 후 제거한다 (docs/milestones/M1-mirroring-spike.md).
// 개발자 전용이라 문구를 i18n 키로 만들지 않는다.
// 네이티브 콜백 안에서 카메라 ref를 읽고 출력 객체를 직접 memo하므로 React Compiler 규칙을 끈다 (임시 코드).
/* eslint-disable react-hooks/refs, react-hooks/preserve-manual-memoization */
import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Camera,
  CommonResolutions,
  useCameraDevice,
  useCameraDevices,
  useCameraPermission,
  usePhotoOutput,
  type CameraRef,
  type CameraSessionConfig,
  type Constraint,
} from 'react-native-vision-camera';
import { createFaceDetectorOutput, type Face } from 'react-native-vision-camera-face-detector';

const SMALL_4_3 = { width: 1080, height: 1440 };

type Box = { x: number; y: number; width: number; height: number };
type FaceInfo = { raw: Box; frameWidth: number; frameHeight: number; converted?: Box };
type PhotoInfo = {
  uri: string;
  width: number;
  height: number;
  orientation: string;
  isMirrored: boolean;
};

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
  const devices = useCameraDevices();
  const defaultFront = useCameraDevice('front');
  const fronts = devices.filter((d) => d.position === 'front');
  const [frontIndex, setFrontIndex] = useState<number>(); // 미선택이면 기본 전면 카메라
  const device = frontIndex == null ? defaultFront : fronts[frontIndex];
  const camera = useRef<CameraRef>(null);
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 });

  const [mirrored, setMirrored] = useState(false); // 컨테이너 scaleX = -1
  const [autoMode, setAutoMode] = useState(false); // false: 원시 좌표, true: 플러그인 변환 + 뷰 변환
  const [fps60, setFps60] = useState(true);
  const [maxPhoto, setMaxPhoto] = useState(true); // 60fps 제한 원인 확인용
  const [faceOn, setFaceOn] = useState(true); // 60fps 제한 원인 확인용
  const [showPhoto, setShowPhoto] = useState(false);

  const [faces, setFaces] = useState<FaceInfo[]>([]);
  const [faceError, setFaceError] = useState<string>();
  const [sessionInfo, setSessionInfo] = useState<string>('-');
  const [photo, setPhoto] = useState<PhotoInfo>();
  const [captureError, setCaptureError] = useState<string>();
  const [capturing, setCapturing] = useState(false);

  const photoOutput = usePhotoOutput({
    targetResolution: maxPhoto ? CommonResolutions.HIGHEST_4_3 : SMALL_4_3,
    qualityPrioritization: 'quality',
  });

  // 출력 객체는 autoMode가 바뀔 때만 다시 만든다 (플러그인 훅은 렌더마다 새로 만든다).
  const faceOutput = useMemo(
    () =>
      createFaceDetectorOutput({
        performanceMode: 'fast',
        trackingEnabled: true,
        cameraFacing: 'front',
        mirrorMode: 'off',
        autoMode,
        onFacesDetected: (detected: Face[]) =>
          setFaces(
            detected.map((f) => ({
              raw: { ...f.bounds },
              frameWidth: f.frameWidth,
              frameHeight: f.frameHeight,
              converted: autoMode ? cameraBoxToView(f.bounds, camera) : undefined,
            })),
          ),
        onError: (e) => setFaceError(e.message),
      }),
    [autoMode],
  );

  // autoMode: 플러그인 변환 + 뷰 변환 결과. 원시: 프레임 크기 기준 단순 비례 배치 (회전·반전 보정 없음).
  const toView = (f: FaceInfo): Box =>
    f.converted ?? {
      x: (f.raw.x / f.frameWidth) * viewSize.width,
      y: (f.raw.y / f.frameHeight) * viewSize.height,
      width: (f.raw.width / f.frameWidth) * viewSize.width,
      height: (f.raw.height / f.frameHeight) * viewSize.height,
    };

  const constraints = useMemo<Constraint[]>(
    () =>
      fps60 ? [{ resolutionBias: photoOutput }, { fps: 60 }] : [{ resolutionBias: photoOutput }],
    [fps60, photoOutput],
  );

  const onSessionConfigSelected = useCallback(
    (config: CameraSessionConfig) => {
      const res = photoOutput.currentResolution;
      setSessionInfo(
        `selectedFPS=${config.selectedFPS ?? '-'} binned=${config.isBinned} ` +
          `photoRes=${res ? `${res.width}x${res.height}` : '-'}`,
      );
    },
    [photoOutput],
  );

  const capture = useCallback(async () => {
    setCapturing(true);
    setCaptureError(undefined);
    try {
      const p = await photoOutput.capturePhoto({ enableShutterSound: false }, {});
      try {
        const path = await p.saveToTemporaryFileAsync();
        setPhoto({
          uri: path.startsWith('file://') ? path : `file://${path}`,
          width: p.width,
          height: p.height,
          orientation: p.orientation,
          isMirrored: p.isMirrored,
        });
        setShowPhoto(true);
      } finally {
        p.dispose();
      }
    } catch (e) {
      setCaptureError(e instanceof Error ? e.message : String(e));
    } finally {
      setCapturing(false);
    }
  }, [photoOutput]);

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
          ref={camera}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive
          mirrorMode="off"
          // 기본값(SurfaceView)은 컨테이너 scaleX가 적용되지 않는다
          implementationMode="compatible"
          resizeMode="cover"
          outputs={faceOn ? [photoOutput, faceOutput] : [photoOutput]}
          constraints={constraints}
          onSessionConfigSelected={onSessionConfigSelected}
          onError={(e) => setCaptureError(`camera: ${e.message}`)}
        />
        {(faceOn ? faces : []).map((f, i) => {
          const v = toView(f);
          return (
            <View
              key={i}
              pointerEvents="none"
              style={[styles.faceBox, { left: v.x, top: v.y, width: v.width, height: v.height }]}
            />
          );
        })}
        {showPhoto && photo ? (
          <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : null}
      </View>

      <ScrollView style={styles.panel} contentContainerStyle={styles.panelContent}>
        <View style={styles.row}>
          <Button
            label={mirrored ? '거울 (scaleX -1)' : '실물 (scaleX 1)'}
            onPress={() => setMirrored((v) => !v)}
          />
          <Button
            label={autoMode ? '얼굴: autoMode' : '얼굴: 원시'}
            onPress={() => setAutoMode((v) => !v)}
          />
          <Button label={fps60 ? 'fps60 ON' : 'fps60 OFF'} onPress={() => setFps60((v) => !v)} />
          <Button
            label={maxPhoto ? '사진: 최대' : '사진: 작게'}
            onPress={() => setMaxPhoto((v) => !v)}
          />
          <Button
            label={`전면 id=${device.id} (총 ${fronts.length}개)`}
            onPress={() => setFrontIndex((v) => ((v ?? -1) + 1) % fronts.length)}
            disabled={fronts.length < 2}
          />
          <Button label={faceOn ? '얼굴 ON' : '얼굴 OFF'} onPress={() => setFaceOn((v) => !v)} />
        </View>
        <View style={styles.row}>
          <Button
            label={capturing ? '촬영 중…' : '촬영'}
            onPress={() => void capture()}
            disabled={capturing}
          />
          <Button
            label={showPhoto ? '프리뷰 보기' : '사진 보기'}
            onPress={() => setShowPhoto((v) => !v)}
            disabled={!photo}
          />
        </View>

        <Text style={styles.mono}>
          view={Math.round(viewSize.width)}x{Math.round(viewSize.height)} {sessionInfo}
        </Text>
        <Text style={styles.mono}>
          fpsRanges={device.supportedFPSRanges.map((x) => `${x.min}-${x.max}`).join(' ')}
        </Text>
        {devices.map((d) => (
          <Text key={d.id} style={styles.mono}>
            cam {d.id} {d.position} 최대 {Math.max(...d.supportedFPSRanges.map((x) => x.max))}fps
          </Text>
        ))}
        <Text style={styles.mono}>
          photo=
          {photo
            ? `${photo.width}x${photo.height} orientation=${photo.orientation} isMirrored=${photo.isMirrored}`
            : '-'}
        </Text>
        {photo ? <Text style={styles.mono}>{photo.uri}</Text> : null}
        {faces.map((f, i) => (
          <Text key={i} style={styles.mono}>
            face{i} frame={f.frameWidth}x{f.frameHeight} raw=({fmt(f.raw)}) view=({fmt(toView(f))})
          </Text>
        ))}
        {faceError ? <Text style={styles.error}>face error: {faceError}</Text> : null}
        {captureError ? <Text style={styles.error}>{captureError}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

// 플러그인 autoMode 좌표(카메라 좌표)를 프리뷰 뷰 좌표로 변환한다.
function cameraBoxToView(b: Box, ref: RefObject<CameraRef | null>): Box | undefined {
  const cam = ref.current;
  if (cam == null) return undefined;
  const a = cam.convertCameraPointToViewPoint({ x: b.x, y: b.y });
  const c = cam.convertCameraPointToViewPoint({ x: b.x + b.width, y: b.y + b.height });
  return {
    x: Math.min(a.x, c.x),
    y: Math.min(a.y, c.y),
    width: Math.abs(c.x - a.x),
    height: Math.abs(c.y - a.y),
  };
}

function fmt(b: Box) {
  return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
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
  panel: { flex: 1 },
  panelContent: { padding: 8, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  button: { backgroundColor: '#333', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
  buttonDisabled: { opacity: 0.4 },
  text: { color: '#fff' },
  mono: { color: '#ccc', fontFamily: 'monospace', fontSize: 11 },
  error: { color: '#FF6B6B', fontSize: 12 },
});
