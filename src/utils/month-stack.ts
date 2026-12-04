/**
 * The expanded calendar: every month from now back to the first memory,
 * with how many days and memories each one holds. Pure, so it's tested.
 */

import { toDayKey } from '@/utils/format-date';

export interface StackDay {
  key: string;
  day: number;
  /** Memories kept that day. */
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface StackMonth {
  /** "YYYY-MM" */
  key: string;
  year: number;
  /** 0-based. */
  month: number;
  /** Whole Monday-to-Sunday weeks; null pads the days outside the month. */
  weeks: (StackDay | null)[][];
  keptDays: number;
  memories: number;
  /** Set on the newest month shown of each year: that year's days kept. */
  yearDays: number | null;
}

export function monthStack(counts: Readonly<Record<string, number>>, now: Date): StackMonth[] {
  const kept = Object.keys(counts).filter((key) => counts[key] > 0).sort();
  const today = toDayKey(now);
  const first = kept[0] && kept[0] < today ? kept[0] : today;
  const firstIndex = Number(first.slice(0, 4)) * 12 + Number(first.slice(5, 7)) - 1;
  const lastIndex = now.getFullYear() * 12 + now.getMonth();

  return Array.from({ length: lastIndex - firstIndex + 1 }, (_, i) => {
    const year = Math.floor((lastIndex - i) / 12);
    const month = (lastIndex - i) % 12;
    const length = new Date(year, month + 1, 0).getDate();
    const days: StackDay[] = Array.from({ length }, (_unused, d) => {
      const key = toDayKey(new Date(year, month, d + 1));
      return { key, day: d + 1, count: counts[key] ?? 0, isToday: key === today, isFuture: key > today };
    });
    const lead = (new Date(year, month, 1).getDay() + 6) % 7;
    const cells: (StackDay | null)[] = [...Array<null>(lead).fill(null), ...days];
    while (cells.length % 7 !== 0) cells.push(null);
    const key = `${year}-${String(month + 1).padStart(2, '0')}`;
    return {
      key,
      year,
      month,
      weeks: Array.from({ length: cells.length / 7 }, (_unused, w) => cells.slice(w * 7, w * 7 + 7)),
      keptDays: days.filter((d) => d.count > 0).length,
      memories: days.reduce((n, d) => n + d.count, 0),
      yearDays: i === 0 || month === 11 ? kept.filter((k) => k.startsWith(`${year}-`)).length : null,
    };
  });
}
