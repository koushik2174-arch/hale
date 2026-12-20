import { VoiceMimeType } from '@hale/contracts';
import type { AnalyzeMealRequest } from '@hale/contracts';
import { readAsBase64 } from '@/shared/lib/files';

import { pickPhoto } from '@/shared/lib/photo';
import type { PhotoSource } from '@/shared/lib/photo';

export type { PhotoSource };
export { DEFAULT_PHOTO_SOURCE } from '@/shared/lib/photo-source';

export type PhotoResult =
  { kind: 'photo'; request: AnalyzeMealRequest } | { kind: 'cancelled' } | { kind: 'denied' };

/** 1024 px is plenty to tell dal from sambar, and keeps an upload near 150 KB. */
const MEAL_PHOTO = { longEdge: 1024, compress: 0.7 };

/** The camera, or the photo library / file picker. */
export async function takeMealPhoto(source: PhotoSource): Promise<PhotoResult> {
  const photo = await pickPhoto(source, MEAL_PHOTO);
  if (photo.kind !== 'photo') return photo;
  return {
    kind: 'photo',
    request: { kind: 'photo', imageBase64: photo.base64, mimeType: photo.mimeType },
  };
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
