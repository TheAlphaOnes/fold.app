/**
 * YearShareCard — the whole year in one picture, for sharing: every day of
 * it in one field, a tile each, a kept day's holding its doodle,
 * under the year and its count, on Fold's hatch with the crane in the
 * corner. Laid out at a fixed 360 × 640 (9:16) and captured larger, so the
 * image is the same on every phone.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { DiagonalStripes } from '@/components/diagonal-stripes';
import { ShareCrane } from '@/components/almanac/share-crane';
import { ThemedText } from '@/components/themed-text';
import type { AlmanacMonth } from '@/doodles/almanac';
import { DayDoodle } from '@/doodles/day-doodle';
import { DOODLES } from '@/doodles/library';
import { INKS, hueOf } from '@/doodles/palette';
import { useTheme } from '@/hooks/use-theme';

export const YEAR_CARD_WIDTH = 360;
export const YEAR_CARD_HEIGHT = 640;
const MARGIN = 24;
const FIELD = YEAR_CARD_WIDTH - MARGIN * 2;
/** 16 × 23 holds a leap year; 16 tiles of 17 leave gaps that land on whole pixels at 3×. */
const COLUMNS = 16;
const TILE = 17;
const GAP = (FIELD - TILE * COLUMNS) / (COLUMNS - 1);

interface YearShareCardProps {
  months: AlmanacMonth[];
  year: number;
  kept: number;
  total: number;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
}

export function YearShareCard({ months, year, kept, total, ref }: YearShareCardProps) {
  const theme = useTheme();
  const days = months.flatMap((m) => m.days);
  // Cut into rows here: left to wrap on its own, a rounding error drops a column.
  const rows = Array.from({ length: Math.ceil(days.length / COLUMNS) }, (_, i) => days.slice(i * COLUMNS, (i + 1) * COLUMNS));

  return (
    <View ref={ref} collapsable={false} style={[styles.card, { backgroundColor: theme.background }]}>
      <DiagonalStripes color={theme.textMuted} opacity={0.08} />
      <View style={styles.row}>
        <ThemedText style={[styles.year, { color: theme.text }]}>{String(year)}</ThemedText>
        <ThemedText style={[styles.note, { color: theme.textMuted }]}>{`${kept} / ${total} kept`}</ThemedText>
      </View>
      <View style={styles.field}>
        {rows.map((row) => (
          <View key={row[0].key} style={styles.days}>
            {row.map((d) => {
              const hue = d.kept ? INKS[hueOf(DOODLES[d.slot].strokes)] : null;
              return (
                <View
                  key={d.key}
                  style={[
                    styles.tile,
                    { backgroundColor: theme.backgroundSelected, opacity: d.isFuture ? 0.4 : 1 },
                    hue !== null && { backgroundColor: `${hue}33` },
                    d.isToday && !d.kept && { borderWidth: 1, borderColor: theme.accentWarm },
                  ]}
                >
                  {d.kept && <DayDoodle doodle={DOODLES[d.slot]} size={TILE * 1.15} moving={false} />}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.row}>
        <ThemedText style={[styles.note, { color: theme.textMuted }]}>a year of doodles</ThemedText>
        <ShareCrane height={24} color={theme.text} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: YEAR_CARD_WIDTH,
    height: YEAR_CARD_HEIGHT,
    paddingHorizontal: MARGIN,
    paddingVertical: 32,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  year: { fontFamily: 'JetBrainsMono-Medium', fontSize: 32, lineHeight: 40 },
  note: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20 },
  field: { gap: GAP },
  days: { flexDirection: 'row', gap: GAP },
  tile: { width: TILE, height: TILE, borderRadius: 4, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
