# 반전 스파이크 결과 (M1)

| 항목 | 내용 |
|---|---|
| 관련 문서 | [TECH_SPEC §4.4](./TECH_SPEC.md#44-검증이-필요한-가정), [M1](./milestones/M1-mirroring-spike.md), §15 #3, #18 |
| 기기 | Galaxy S23 (Android) |
| 버전 | `react-native-vision-camera` 5.2.3, `react-native-vision-camera-face-detector` 2.1.0 |
| 상태 | 검증 중 |

## 검증 화면

`feat/mirroring-spike` 브랜치의 임시 화면 (`src/features/spike/MirroringSpikeScreen.tsx`). main에 머지하지 않는다.

- 카메라: 전면, `mirrorMode="off"`, 3:4 컨테이너, `resizeMode="cover"`
- 사진 출력: `CommonResolutions.HIGHEST_4_3`, `resolutionBias`로 사진 해상도 우선
- 버튼
  - `실물/거울`: 컨테이너 `scaleX` 1 ↔ -1
  - `얼굴: 원시/autoMode`: 원시는 플러그인 좌표를 프레임 크기 비율로만 배치(보정 없음). autoMode는 플러그인 변환 후 `convertCameraPointToViewPoint`로 배치
  - `fps60 ON/OFF`: `{ fps: 60 }` 제약 추가 여부
  - `사진: 최대/작게`, `얼굴 ON/OFF`: 60fps를 막는 원인 확인용. 작게는 1080x1440 목표
  - `촬영` / `사진 보기`: 찍은 사진을 프리뷰와 같은 3:4 영역에 겹쳐 표시
- 하단 정보: 뷰 크기, 선택된 FPS, 사진 출력 해상도, 사진 크기·`orientation`·`isMirrored`, 얼굴 원시 좌표

## 판별 방법

준비물: 종이에 크게 쓴 글자 **"ABC 123"**, 화면 네 모서리 근처에 둘 작은 물체 (예: 포스트잇).

| 확인 | 방법 | 통과 기준 |
|---|---|---|
| 좌우 방향 | 종이를 얼굴 옆에 들고 `실물` 상태로 본다 | 글자가 **정상으로 읽힌다** (거울이면 뒤집혀 보임) |
| 오른손 테스트 | 오른손을 든다 | 화면의 **왼쪽**에서 손이 올라간다 (마주 본 사람이 보는 모습) |
| 경계 | 포스트잇을 프리뷰 가장자리에 걸치게 둔다 | 사진에서도 같은 위치에서 잘린다 |

## 결과

각 항목에 통과/실패, 근거(스크린샷 파일명·하단 정보 값)를 적는다.

| # | 항목 | 방법 | 결과 | 근거 | 설계 영향 |
|---|---|---|---|---|---|
| 1 | `mirrorMode: 'off'` 프리뷰가 비반전인가 | `실물`에서 좌우 방향·오른손 테스트 | 통과 | 2026-12-21 개발자 확인: `실물`에서 비반전 | 없음 |
| 2 | 사진이 프리뷰와 좌우 일치하는가 (EXIF 포함) | 촬영 → `사진 보기`로 글자 방향 비교. `orientation`·`isMirrored` 값 기록. 갤러리 앱 등 다른 뷰어에서도 확인 | 일부 통과 | `실물`·`거울` 모두 `사진 보기`가 프리뷰와 좌우 일치. `4000x3000 orientation=right isMirrored=false`. 다른 뷰어에서의 확인은 남음 | 거울 상태의 파일은 비반전이며 화면에서만 뒤집힌다. 저장 전 flip이 필요하다 (§4.2 그대로) |
| 3 | 얼굴 좌표계가 미러링 기준인가 | `원시`·`autoMode` 각각에서 얼굴을 좌우로 움직여 박스가 같은 방향으로 따라오는지, 축이 돌아가 있지 않은지 확인. `frame` 크기와 `raw` 값 기록 | 비반전 기준 (`autoMode` 끔) | `원시`(회전만 보정된 프레임 좌표를 비례 배치)에서 박스가 얼굴을 따라옴. `autoMode`(`convertCameraPointToViewPoint` 변환)에서는 좌우 반대로 움직임. 좌표 값은 기록하지 않음 | `autoMode: false`로 쓰고 `coords.ts`에서 x 반전 없이 크기만 맞춘다. 거울 모드 반전은 컨테이너가 처리 |
| 4 | 4:3 프리뷰와 사진의 화각이 같은가 | 경계 테스트. 촬영 직후 `사진 보기`↔`프리뷰 보기`를 번갈아 눌러 포스트잇 위치가 같은지 비교 | 통과 | 가장자리에 물건을 두고 `사진 보기`↔`프리뷰 보기` 비교, 같은 위치에서 잘림 (개발자 확인) | S23에서는 추가 크롭 보정 불필요 |
| 5 | Android 프리뷰에 컨테이너 transform이 적용되는가 | `거울`로 바꿨을 때 프리뷰가 즉시 뒤집히는가 | 통과 (`compatible`일 때만) | 기본 `implementationMode`(`performance`, SurfaceView)에서는 `거울`로 바꿔도 프리뷰가 뒤집히지 않음. `compatible`(TextureView)로 바꾼 뒤 즉시 뒤집힘 | `implementationMode="compatible"` 필수 |
| 6 | 최대 사진 해상도와 60fps를 동시에 쓸 수 있는가 | `fps60 ON`에서 `selectedFPS`와 `photoRes`를 기록하고, `OFF`일 때와 비교 | 60fps 확인 중 | 기본 전면 카메라의 `supportedFPSRanges`: 10-10, 7-15, 15-15, 24-24, 7-30, 30-30, `selectedFPS=30`. 삼성 기본 카메라 앱은 전면 FHD 60fps 동영상을 지원하므로(개발자 확인) 하드웨어 한계는 아님. 다른 전면 카메라 id의 지원 범위 확인 필요 | — |

## 추가 발견: 촬영음

`enableShutterSound: false`로도 S23에서 촬영음이 난다. VisionCamera 5.2.3의 `HybridPhotoOutput.kt`는 이 값과 관계없이 `CameraInfo.mustPlayShutterSound()`가 `true`이면 소리를 재생한다. 소리는 OS가 아니라 라이브러리가 재생한다.

## 결론

(검증 후 작성)
