/**
 * Which old memories make up home's paper pile, and in what order: this
 * date in past years first, then memories about a week, a month and 100
 * days old, then the rest as drawn. Only memories with a photo or video of
 * their own. Pure, so it's tested.
 */

import type { Composition, MediaElement } from '@/types/journal';
import { isDecorativeMedia } from '@/utils/media-kind';
import { howLongAgo } from '@/widgets/model';

export const PILE_SIZE = 5;
const DAY_MS = 86_400_000;
/** Ages (days) worth resurfacing, and how far off still counts. */
const MILESTONES = [
  { days: 7, slack: 1 },
  { days: 30, slack: 2 },
  { days: 100, slack: 4 },
];

/** One old memory, reduced to what its sheet shows. */
export interface PileSheet {
  id: number;
  uri: string;
  type: 'image' | 'video';
  /** "3 weeks ago · goa" */
  caption: string;
}

/** The memory's first photo or video (GIFs and stamps are decoration). */
const mediaOf = (memory: Composition): MediaElement | undefined =>
  memory.mediaElements.find((m) => m.type !== 'audio' && !isDecorativeMedia(m));

/** `anniversaries` may include this year; `others` come in the order to fall back on. */
export function pileSheets(anniversaries: readonly Composition[], others: readonly Composition[], now: Date): PileSheet[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const past = [...anniversaries.filter((m) => new Date(m.createdAt).getFullYear() < now.getFullYear()), ...others].filter(
    (m) => m.createdAt < startOfToday && mediaOf(m) !== undefined,
  );
  const age = (m: Composition) => (startOfToday - m.createdAt) / DAY_MS;
  const rank = (m: Composition) => {
    if (anniversaries.includes(m)) return 0;
    const i = MILESTONES.findIndex(({ days, slack }) => Math.abs(age(m) - days) <= slack);
    return i === -1 ? MILESTONES.length + 1 : i + 1;
  };
  const seen = new Set<number>();
  return past
    .filter((m) => !seen.has(m.id) && seen.add(m.id))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, PILE_SIZE)
    .flatMap((m) => {
      const media = mediaOf(m);
      if (!media || media.type === 'audio') return [];
      const place = m.location?.name?.trim().toLowerCase();
      const when = howLongAgo(m.createdAt, now);
      return [{ id: m.id, uri: media.uri, type: media.type, caption: place ? `${when} · ${place}` : when }];
    });
}
