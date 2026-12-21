import { useCallback, useMemo, useRef } from 'react';
import type { Image } from 'react-native-nitro-image';
import {
  HybridFrameConverter,
  useFrameOutput,
  type Frame,
  type Size,
} from 'react-native-vision-camera';
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';

/**
 * 사진 촬영 기능 대신 카메라 프레임 한 장을 이미지로 가져온다.
 * 삼성 한국 기기는 사진 촬영 때 시스템이 소리를 내므로 이를 피하기 위한 방식이다.
 */
export function useFrameCapture(targetResolution: Size) {
  const requested = useMemo(() => createSynchronizable(false), []);
  const pending = useRef<{ resolve: (image: Image) => void; reject: (e: Error) => void }>(null);

  const onImage = useCallback((image: Image) => {
    if (pending.current) pending.current.resolve(image);
    else image.dispose(); // 시간 초과 뒤에 도착한 프레임
  }, []);
  const onError = useCallback((message: string) => pending.current?.reject(new Error(message)), []);

  // 렌더마다 다시 등록되지 않게 고정한다
  const onFrame = useCallback(
    (frame: Frame) => {
      'worklet';
      try {
        if (!requested.getBlocking()) return;
        requested.setBlocking(false);
        const image = HybridFrameConverter.convertFrameToImage(frame);
        // VisionCamera 5.2.3의 변환은 세로로 든 기기에서 180도 돌아간 이미지를 준다
        if (frame.orientation === 'left' || frame.orientation === 'right') {
          const upright = image.rotate(180);
          image.dispose();
          scheduleOnRN(onImage, upright);
        } else {
          scheduleOnRN(onImage, image);
        }
      } catch (e) {
        scheduleOnRN(onError, String(e));
      } finally {
        frame.dispose();
      }
    },
    [requested, onImage, onError],
  );
  const output = useFrameOutput({ targetResolution, pixelFormat: 'yuv', onFrame });

  const capture = () =>
    new Promise<Image>((resolve, reject) => {
      pending.current = { resolve, reject };
      requested.setBlocking(true);
      setTimeout(() => reject(new Error('프레임을 받지 못함')), 5000);
    }).finally(() => {
      pending.current = null;
      requested.setBlocking(false);
    });

  return { output, capture };
}
