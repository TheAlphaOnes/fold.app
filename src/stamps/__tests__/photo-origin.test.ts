import { describe, expect, it } from 'vitest';

import { centreCrop, photoOrigin } from '@/stamps/photo-origin';

const now = new Date(2026, 11, 2).getTime();

describe('photoOrigin', () => {
  it('reads a place from either platform and a date', () => {
    expect(photoOrigin({ GPSLatitude: 33.86, GPSLatitudeRef: 'S', GPSLongitude: 151.2, GPSLongitudeRef: 'E' }, now).position).toEqual({ latitude: -33.86, longitude: 151.2 });
    expect(photoOrigin({ GPSLatitude: -33.86, GPSLongitude: 151.2 }, now).position).toEqual({ latitude: -33.86, longitude: 151.2 });
    expect(photoOrigin({ DateTimeOriginal: '2025:03:04 10:20:30' }, now).takenAt).toBe(new Date(2025, 2, 4, 10, 20, 30).getTime());
  });

  it('refuses a missing, zero or impossible place and a future date', () => {
    expect(photoOrigin(null, now)).toEqual({ position: null, takenAt: null });
    expect(photoOrigin({ GPSLatitude: 0, GPSLongitude: 0 }, now).position).toBeNull();
    expect(photoOrigin({ GPSLatitude: 120, GPSLongitude: 10 }, now).position).toBeNull();
    expect(photoOrigin({ DateTimeOriginal: '2030:01:01 00:00:00' }, now).takenAt).toBeNull();
  });
});

describe('centreCrop', () => {
  it('keeps the shape and stays inside the photo', () => {
    expect(centreCrop({ width: 4000, height: 3000 }, 1.25)).toEqual({ originX: 800, originY: 0, width: 2400, height: 3000 });
    const tall = centreCrop({ width: 1000, height: 3000 }, 1.25);
    expect(tall).toEqual({ originX: 0, originY: 875, width: 1000, height: 1250 });
  });
});
