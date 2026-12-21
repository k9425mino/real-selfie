import { Directory, File, Paths } from 'expo-file-system';
import type { Photo } from 'react-native-vision-camera';

// 앱 전용 폴더. 휴대폰 갤러리에 나타나지 않고 앱을 삭제하면 함께 지워진다.
const photosDir = new Directory(Paths.document, 'photos');

/** 저장된 사진의 URI를 최신순으로 반환한다. 파일 이름이 저장 시각(ms)이다. */
export function listPhotos(): string[] {
  if (!photosDir.exists) return [];
  return photosDir
    .list()
    .map((entry) => entry.uri)
    .filter((uri) => uri.endsWith('.jpg'))
    .sort()
    .reverse();
}

/** 비반전으로 촬영된 사진을 저장한다. mirrored면 좌우를 뒤집어 저장한다. */
export async function savePhoto(photo: Photo, mirrored: boolean): Promise<void> {
  photosDir.create({ intermediates: true, idempotent: true });
  const file = new File(photosDir, `${Date.now()}.jpg`);
  const path = decodeURIComponent(file.uri.replace('file://', ''));
  try {
    if (mirrored) {
      await saveMirrored(photo, path);
    } else {
      await photo.saveToFileAsync(path);
    }
  } catch (e) {
    // 쓰다 만 파일이 목록에 보이지 않게 한다
    if (file.exists) file.delete();
    throw e;
  }
}

export function deletePhoto(uri: string): void {
  new File(uri).delete();
}

async function saveMirrored(photo: Photo, path: string): Promise<void> {
  const image = await photo.toImageAsync();
  try {
    const flipped = await image.mirrorHorizontallyAsync();
    try {
      await flipped.saveToFileAsync(path, 'jpg', 95);
    } finally {
      flipped.dispose();
    }
  } finally {
    image.dispose();
  }
}
