import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageResult } from 'expo-image-manipulator';
import { VoiceMimeType } from '@hale/contracts';
import type { AnalyzeMealRequest } from '@hale/contracts';
import { readAsBase64 } from '@/shared/lib/files';

export type PhotoSource = 'camera' | 'library';
export { DEFAULT_PHOTO_SOURCE } from './photo-source';

export type PhotoResult =
  { kind: 'photo'; request: AnalyzeMealRequest } | { kind: 'cancelled' } | { kind: 'denied' };

/** 1024 px is plenty to tell dal from sambar, and keeps an upload near 150 KB. */
const LONG_EDGE = 1024;

/** The camera, or the photo library / file picker. */
export async function takeMealPhoto(source: PhotoSource): Promise<PhotoResult> {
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
    context.resize(wide ? { width: LONG_EDGE } : { height: LONG_EDGE });
    const image = await context.renderAsync();
    try {
      saved = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
    } finally {
      // Free native image memory now rather than whenever the collector runs.
      image.release();
    }
  } finally {
    context.release();
  }
  const base64 = saved.base64 ?? (await readAsBase64(saved.uri)).base64;
  return { kind: 'photo', request: { kind: 'photo', imageBase64: base64, mimeType: 'image/jpeg' } };
}

/** A finished recording as an analyse request; m4a from phones, webm from browsers. */
export async function recordingRequest(uri: string): Promise<AnalyzeMealRequest> {
  const { base64, mimeType } = await readAsBase64(uri);
  const normalised = mimeType === 'audio/x-m4a' || mimeType === '' ? 'audio/mp4' : mimeType;
  return {
    kind: 'voice',
    audioBase64: base64,
    // Unknown labels fall back to mp4, what phones record; the AI reads the bytes either way.
    mimeType: VoiceMimeType.safeParse(normalised).data ?? 'audio/mp4',
  };
}
