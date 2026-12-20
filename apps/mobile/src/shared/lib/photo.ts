import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageResult } from 'expo-image-manipulator';
import { readAsBase64 } from './files';

export type PhotoSource = 'camera' | 'library';

export type PickedPhoto =
  | { kind: 'photo'; base64: string; mimeType: 'image/jpeg'; bytes: number }
  | { kind: 'cancelled' }
  | { kind: 'denied' };

/**
 * The camera, or the photo library / file picker, downsized to `longEdge` and saved as JPEG.
 * Callers pick the size: a meal needs far fewer pixels than the small print on a lab report.
 */
export async function pickPhoto(
  source: PhotoSource,
  { longEdge, compress }: { longEdge: number; compress: number },
): Promise<PickedPhoto> {
  const permission =
    source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : { granted: true };
  if (!permission.granted) return { kind: 'denied' };
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const picked =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.canceled ? undefined : picked.assets[0];
  if (!asset) return { kind: 'cancelled' };

  const wide = asset.width >= asset.height;
  const context = ImageManipulator.manipulate(asset.uri);
  let saved: ImageResult;
  try {
    context.resize(wide ? { width: longEdge } : { height: longEdge });
    const image = await context.renderAsync();
    try {
      saved = await image.saveAsync({ compress, format: SaveFormat.JPEG, base64: true });
    } finally {
      // Free native image memory now rather than whenever the collector runs.
      image.release();
    }
  } finally {
    context.release();
  }
  const base64 = saved.base64 ?? (await readAsBase64(saved.uri)).base64;
  return {
    kind: 'photo',
    base64,
    mimeType: 'image/jpeg',
    bytes: Math.floor((base64.length * 3) / 4),
  };
}
