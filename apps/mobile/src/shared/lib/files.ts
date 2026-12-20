/**
 * Reads a local file (a camera photo, a recording) as base64, on native and web alike:
 * fetch understands file:// and blob: URIs, and FileReader exists in both runtimes.
 */
export async function readAsBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  const blob = await (await fetch(uri)).blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the file'));
    };
    reader.onerror = () => {
      reject(new Error('Could not read the file'));
    };
    reader.readAsDataURL(blob);
  });
  const comma = dataUrl.indexOf(',');
  // "data:audio/webm;codecs=opus;base64,...": the type without its parameters.
  const mimeType = dataUrl.slice(5, comma).split(';')[0] ?? '';
  return { base64: dataUrl.slice(comma + 1), mimeType: mimeType || blob.type };
}
