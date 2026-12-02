import { describe, expect, it } from 'vitest';

import type { MediaElement } from '@/types/journal';
import { galleryRows } from '@/utils/gallery';

const media = (id: string, over: Partial<MediaElement> = {}): MediaElement => ({ id, uri: `file:///${id}.jpg`, type: 'image', x_pos: 0, y_pos: 0, ...over });

describe('galleryRows', () => {
  it('groups by month and cuts into rows', () => {
    const rows = galleryRows(
      [
        { id: 2, createdAt: new Date(2026, 11, 2).getTime(), mediaElements: [media('a'), media('b'), media('c'), media('d')] },
        { id: 1, createdAt: new Date(2026, 10, 9).getTime(), mediaElements: [media('e', { type: 'video' })] },
      ],
      3,
    );
    expect(rows.map((r) => (r.kind === 'month' ? `${r.month}:${r.count}` : r.items.map((i) => i.mediaId).join('')))).toEqual(['11:4', 'abc', 'd', '10:1', 'e']);
  });

  it('leaves out songs, GIFs and stamps, and months with nothing else', () => {
    const only = [media('s', { type: 'audio' }), media('g', { isGif: true }), media('p', { isStamp: true })];
    expect(galleryRows([{ id: 1, createdAt: 0, mediaElements: only }], 3)).toEqual([]);
  });
});
