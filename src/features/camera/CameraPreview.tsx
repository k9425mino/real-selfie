import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { Camera, type CameraOutput, type Constraint } from 'react-native-vision-camera';

import { TextButton } from '@/shared/ui/TextButton';

const FPS: Constraint[] = [{ fps: 30 }];
const KEEP_AWAKE_TAG = 'camera-preview';

type Props = {
  mirrored: boolean;
  /** 사진 목록을 보는 동안처럼 카메라를 잠시 멈출 때 true */
  paused: boolean;
  outputs: CameraOutput[];
};

/** 부모 크기를 채우는 전면 카메라 프리뷰. 카메라는 항상 비반전이고 거울은 화면에서만 뒤집는다. */
export function CameraPreview({ mirrored, paused, outputs }: Props) {
  const { t } = useTranslation();
  const isActive = useIsAppActive() && !paused;
  const [isBroken, setIsBroken] = useState(false);
  const [attempt, setAttempt] = useState(0); // 바뀌면 카메라를 처음부터 다시 연결한다

  const retry = () => {
    setIsBroken(false);
    setAttempt((n) => n + 1);
  };

  // 앱으로 돌아오면 끊긴 카메라를 자동으로 한 번 다시 연결한다
  const [wasActive, setWasActive] = useState(isActive);
  if (wasActive !== isActive) {
    setWasActive(isActive);
    if (isActive && isBroken) retry();
  }

  const isRunning = isActive && !isBroken;
  useEffect(() => {
    if (!isRunning) return;
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    return () => void deactivateKeepAwake(KEEP_AWAKE_TAG);
  }, [isRunning]);

  return (
    <>
      <View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: mirrored ? -1 : 1 }] }]}>
        <Camera
          key={attempt}
          style={StyleSheet.absoluteFill}
          device="front"
          isActive={isActive}
          mirrorMode="off"
          // 기본값(SurfaceView)은 컨테이너 scaleX가 적용되지 않는다
          implementationMode="compatible"
          resizeMode="cover"
          outputs={outputs}
          constraints={FPS}
          onStarted={() => setIsBroken(false)}
          onInterruptionStarted={() => setIsBroken(true)}
          onInterruptionEnded={() => setIsBroken(false)}
          onError={(e) => {
            console.warn('카메라 오류', e);
            setIsBroken(true);
          }}
        />
      </View>
      {isBroken ? (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          <Text style={styles.text}>{t('camera.broken')}</Text>
          <TextButton label={t('camera.retry')} onPress={retry} />
        </View>
      ) : null}
    </>
  );
}

function useIsAppActive(): boolean {
  const [isActive, setIsActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setIsActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return isActive;
}

const styles = StyleSheet.create({
  message: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#111111',
  },
  text: { color: '#FFFFFF', fontSize: 16, textAlign: 'center' },
});
