/** The gallery: every photo and video, newest first, laid into rows by month. Pure, so it's tested. */

import type { MediaElement } from '@/types/journal';
import { isDecorativeMedia } from '@/utils/media-kind';

export interface GalleryItem {
  memoryId: number;
  mediaId: string;
  uri: string;
  type: 'image' | 'video';
}

export type GalleryRow =
  | { kind: 'month'; key: string; year: number; month: number; count: number }
  | { kind: 'media'; key: string; items: GalleryItem[] };

/** `memories` newest first. Songs, GIFs and stamps stay out. */
export function galleryRows(memories: readonly { id: number; createdAt: number; mediaElements: MediaElement[] }[], columns: number): GalleryRow[] {
  const months = new Map<string, { year: number; month: number; items: GalleryItem[] }>();
  for (const memory of memories) {
    const d = new Date(memory.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    for (const m of memory.mediaElements) {
      if (m.type === 'audio' || isDecorativeMedia(m)) continue;
      const group = months.get(key) ?? { year: d.getFullYear(), month: d.getMonth(), items: [] };
      group.items.push({ memoryId: memory.id, mediaId: m.id, uri: m.uri, type: m.type });
      months.set(key, group);
    }
  }
  return [...months].flatMap(([key, { year, month, items }]): GalleryRow[] => [
    { kind: 'month', key, year, month, count: items.length },
    ...Array.from({ length: Math.ceil(items.length / columns) }, (_, r): GalleryRow => ({
      kind: 'media',
      key: `${key}-${r}`,
      items: items.slice(r * columns, (r + 1) * columns),
    })),
  ]);
}
