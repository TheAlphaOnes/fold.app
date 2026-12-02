import { describe, expect, it } from 'vitest';

import { PILE_SIZE, pileSheets } from '@/home/pile';
import type { Composition } from '@/types/journal';

const now = new Date(2026, 11, 2, 16);
const memory = (id: number, daysAgo: number, over: Partial<Composition> = {}): Composition => ({
  id,
  textContent: '',
  mediaElements: [{ id: 'm', uri: `file:///${id}.jpg`, type: 'image', x_pos: 0, y_pos: 0 }],
  createdAt: new Date(2026, 11, 2 - daysAgo, 12).getTime(),
  fontFamily: 'x',
  fontSize: 12,
  storyIds: [],
  ...over,
});

describe('pileSheets', () => {
  it('puts this date in past years first, then milestones, then the rest', () => {
    const lastYear = memory(1, 0, { createdAt: new Date(2025, 11, 2, 9).getTime() });
    const sheets = pileSheets([lastYear], [memory(2, 50), memory(3, 100), memory(4, 30), memory(5, 7)], now);
    expect(sheets.map((s) => s.id)).toEqual([1, 5, 4, 3, 2]);
    expect(sheets[0].caption).toBe('1 year ago');
  });

  it('leaves out today, repeats and memories without media', () => {
    const repeat = memory(2, 20);
    const sheets = pileSheets([memory(1, 0)], [repeat, repeat, memory(3, 9, { textContent: 'only words', mediaElements: [] })], now);
    expect(sheets.map((s) => s.id)).toEqual([2]);
  });

  it('names the place and keeps the pile small', () => {
    const many = Array.from({ length: 12 }, (_, i) => memory(i + 1, 10 + i, { location: { latitude: 0, longitude: 0, name: 'Goa' } }));
    const sheets = pileSheets([], many, now);
    expect(sheets).toHaveLength(PILE_SIZE);
    expect(sheets[0].caption).toBe('10 days ago · goa');
  });

  it('is empty for a new journal', () => {
    expect(pileSheets([], [], now)).toEqual([]);
  });
});
