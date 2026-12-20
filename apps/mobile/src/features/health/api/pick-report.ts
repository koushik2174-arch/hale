import { REPORT_MAX_BASE64 } from '@hale/contracts';
import type { ReadReportRequest } from '@hale/contracts';
import * as DocumentPicker from 'expo-document-picker';
import { readAsBase64 } from '@/shared/lib/files';
import { pickPhoto } from '@/shared/lib/photo';
import type { PhotoSource } from '@/shared/lib/photo';

export type PickedReport =
  | { kind: 'file'; request: ReadReportRequest }
  | { kind: 'cancelled' }
  | { kind: 'denied' }
  | { kind: 'too_big' }
  | { kind: 'unsupported' };

const MAX_BYTES = 8 * 1024 * 1024;

/** Small print on lab reports needs far more pixels than a meal photo. */
const REPORT_PHOTO = { longEdge: 2200, compress: 0.85 };

const SUPPORTED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;
const isSupported = (type: string): type is ReadReportRequest['mimeType'] =>
  SUPPORTED.some((t) => t === type);

/** A PDF (or image) from files. Size is checked before reading, so 50 MB never loads. */
export async function pickReportFile(): Promise<PickedReport> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: [...SUPPORTED],
    copyToCacheDirectory: true,
  });
  const asset = picked.canceled ? undefined : picked.assets[0];
  if (!asset) return { kind: 'cancelled' };
  if (asset.size !== undefined && asset.size > MAX_BYTES) return { kind: 'too_big' };
  const { base64, mimeType } = await readAsBase64(asset.uri);
  const type = asset.mimeType ?? mimeType;
  if (!isSupported(type)) return { kind: 'unsupported' };
  if (base64.length > REPORT_MAX_BASE64) return { kind: 'too_big' };
  return { kind: 'file', request: { fileBase64: base64, mimeType: type } };
}

export async function takeReportPhoto(source: PhotoSource): Promise<PickedReport> {
  const photo = await pickPhoto(source, REPORT_PHOTO);
  if (photo.kind !== 'photo') return photo;
  if (photo.base64.length > REPORT_MAX_BASE64) return { kind: 'too_big' };
  return { kind: 'file', request: { fileBase64: photo.base64, mimeType: photo.mimeType } };
}
