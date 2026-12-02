/** Where and when a gallery photo says it was taken, from its EXIF. Pure, so it's tested. */

export interface PhotoOrigin {
  position: { latitude: number; longitude: number } | null;
  takenAt: number | null;
}

/** A coordinate with its hemisphere: iOS gives a size and a letter, Android a signed number. */
function coordinate(value: unknown, ref: unknown, limit: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || Math.abs(n) > limit) return null;
  const letter = typeof ref === 'string' ? ref.trim().toUpperCase()[0] : undefined;
  if (letter === 'S' || letter === 'W') return -Math.abs(n);
  if (letter === 'N' || letter === 'E') return Math.abs(n);
  return n;
}

export function photoOrigin(exif: Record<string, unknown> | null | undefined, now: number): PhotoOrigin {
  if (!exif) return { position: null, takenAt: null };
  const latitude = coordinate(exif.GPSLatitude, exif.GPSLatitudeRef, 90);
  const longitude = coordinate(exif.GPSLongitude, exif.GPSLongitudeRef, 180);
  // 0, 0 is what cameras write when they have no fix.
  const position = latitude !== null && longitude !== null && (latitude !== 0 || longitude !== 0) ? { latitude, longitude } : null;

  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(String(exif.DateTimeOriginal ?? exif.DateTime ?? ''));
  const at = m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : NaN;
  return { position, takenAt: Number.isFinite(at) && at > 0 && at <= now ? at : null };
}

/** The largest centred part of a photo with a stamp's shape (`aspect` = height ÷ width). */
export function centreCrop(photo: { width: number; height: number }, aspect: number) {
  const width = Math.min(photo.width, Math.floor(photo.height / aspect));
  const height = Math.min(photo.height, Math.floor(width * aspect));
  return { originX: Math.floor((photo.width - width) / 2), originY: Math.floor((photo.height - height) / 2), width, height };
}
