# 0005. 촬영음은 VisionCamera를 패치해 끈다

| 항목 | 내용 |
|---|---|
| 상태 | 승인 |
| 결정일 | 2026-12-21 |
| 관련 | [PRD F5](../PRD.md#f5-사진-촬영--저장--p0) · [TECH_SPEC §7](../TECH_SPEC.md#7-촬영--저장--공유) · [§15 #21](../TECH_SPEC.md#15-미결정-항목) |

## 맥락

혼자 조용히 쓰는 셀피 앱이라 촬영음이 없어야 한다. 그런데 S23에서 `enableShutterSound: false`로 촬영해도 소리가 났다.

VisionCamera 5.2.3은 Android의 `mustPlayShutterSound()`가 `true`인 기기(촬영음 강제 지역)에서 설정과 관계없이 소리를 재생한다. 소리는 OS가 아니라 라이브러리가 낸다.

규정은 2026-12-21에 웹 검색으로 확인했다.

- 한국의 촬영음 규정은 법이 아니라 민간 표준(TTA)이라고 [보도됐다](https://www.newsis.com/view/NISX20231106_0002510974).
- [Android 문서](https://developer.android.com/reference/android/media/MediaActionSound)는 `mustPlayShutterSound()`가 `true`이면 소리를 재생하도록 강력히 권장한다.

## 결정

`patch-package`로 VisionCamera의 강제 재생 조건을 제거하고 `enableShutterSound: false`로 촬영한다.

## 검토한 대안

- **프리뷰 화면 캡처(`takeSnapshot`)**: 새 빌드 없이 소리를 피할 수 있지만, 해상도가 화면 크기 수준이라 PRD의 최대 사진 해상도 요구를 지킬 수 없다.
- **촬영음 유지**: Android 권장을 따르지만 앱의 용도에 맞지 않는다.

## 결과

- 최대 해상도를 유지하면서 소리 없이 촬영한다.
- Android 권장 사항을 따르지 않으므로 스토어 심사에서 문제가 될 수 있다. 출시 전에 정책을 다시 확인한다 (§15 #21).
- VisionCamera 버전을 바꾸면 패치를 다시 만들어야 한다. 버전이 맞지 않으면 `postinstall`이 실패해 알 수 있다.
- iOS는 이 패치의 대상이 아니다. M9에서 확인한다.
