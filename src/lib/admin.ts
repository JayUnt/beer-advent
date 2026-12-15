const MAX_WIDTH = 900;
const MAX_HEIGHT = 1200;
const JPEG_QUALITY = 0.82;

export interface ResizedPhoto {
  /** Base64 JPEG payload (without the data: prefix), ready for Apps Script. */
  base64: string;
  /** Data URL for local preview before uploading. */
  previewUrl: string;
}

/**
 * Resizes an image file in the browser to fit within 900×1200 JPEG so phone
 * uploads are fast and small. Browsers automatically honor EXIF orientation.
 */
export async function resizePhotoToBase64(file: File): Promise<ResizedPhoto> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image file.'));
      el.src = url;
    });

    const scale = Math.min(1, MAX_WIDTH / img.naturalWidth, MAX_HEIGHT / img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable in this browser.');
    ctx.drawImage(img, 0, 0, w, h);

    const previewUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const base64 = previewUrl.replace(/^data:image\/jpeg;base64,/, '');
    return { base64, previewUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface AdminUpdate {
  pin: string;
  day: number;
  brewery: string;
  beer: string;
  photoBase64?: string;
}

export async function submitAdminUpdate(
  url: string,
  input: AdminUpdate,
): Promise<{ photoUrl: string | null }> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'adminUpdate',
        pin: input.pin.trim(),
        day: input.day,
        brewery: input.brewery.trim(),
        beer: input.beer.trim(),
        ...(input.photoBase64 ? { photoBase64: input.photoBase64 } : {}),
      }),
    });
  } catch {
    throw new Error("Couldn't reach the sheet. Check your connection and try again.");
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON reply means the Apps Script hasn't been redeployed yet.
  }
  if (!res.ok || !body || typeof body !== 'object') {
    throw new Error("Couldn't save changes. Make sure the latest Apps Script is deployed.");
  }
  const obj = body as { error?: unknown; photoUrl?: unknown };
  if (typeof obj.error === 'string') throw new Error(obj.error);
  return { photoUrl: typeof obj.photoUrl === 'string' ? obj.photoUrl : null };
}
