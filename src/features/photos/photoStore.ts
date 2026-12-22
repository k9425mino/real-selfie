import { Directory, File, Paths } from 'expo-file-system';
import type { Image } from 'react-native-nitro-image';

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

/** 비반전 이미지를 저장한다. mirrored면 좌우를 뒤집어 저장한다. */
export async function savePhoto(image: Image, mirrored: boolean): Promise<void> {
  photosDir.create({ intermediates: true, idempotent: true });
  const file = new File(photosDir, `${Date.now()}.jpg`);
  const path = decodeURIComponent(file.uri.replace('file://', ''));
  const output = mirrored ? await image.mirrorHorizontallyAsync() : image;
  try {
    await output.saveToFileAsync(path, 'jpg', 95);
  } catch (e) {
    // 쓰다 만 파일이 목록에 보이지 않게 한다
    if (file.exists) file.delete();
    throw e;
  } finally {
    if (mirrored) output.dispose();
  }
}

export function deletePhoto(uri: string): void {
  new File(uri).delete();
}
