import { describe, expect, it } from 'vitest';

import { monthStack } from '@/utils/month-stack';

const now = new Date(2026, 11, 2, 16);

describe('monthStack', () => {
  it('runs from this month back to the first memory', () => {
    const stack = monthStack({ '2025-11-30': 2, '2026-12-02': 1 }, now);
    expect(stack).toHaveLength(14);
    expect(stack[0].key).toBe('2026-12');
    expect(stack[13].key).toBe('2025-11');
  });

  it('counts days and memories per month, and days per year on its newest month', () => {
    const stack = monthStack({ '2025-12-01': 1, '2026-11-01': 3, '2026-11-09': 2, '2026-12-02': 1 }, now);
    expect(stack[1]).toMatchObject({ keptDays: 2, memories: 5, yearDays: null });
    expect(stack[0].yearDays).toBe(3);
    expect(stack.find((m) => m.key === '2025-12')?.yearDays).toBe(1);
  });

  it('pads each month into Monday-first weeks', () => {
    const [december] = monthStack({}, now); // 1 Dec 2026 is a Tuesday
    expect(december.weeks[0][0]).toBeNull();
    expect(december.weeks[0][1]?.day).toBe(1);
    expect(december.weeks.every((w) => w.length === 7)).toBe(true);
    expect(december.weeks[0][2]).toMatchObject({ isToday: true, isFuture: false });
    expect(december.weeks[0][3]?.isFuture).toBe(true);
  });
});
