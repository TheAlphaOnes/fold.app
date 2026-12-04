/**
 * CalendarMonth — one month of the expanded calendar: its name and what it
 * holds, then its days. A kept day shows its photo, or a dot for words; its
 * photos load when the month first comes near the screen.
 */

import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CalendarDayPhoto } from '@/components/calendar-day-photo';
import { ThemedText } from '@/components/themed-text';
import { useProfileDataStore } from '@/hooks/use-profile-data';
import { useTheme } from '@/hooks/use-theme';
import type { StackMonth } from '@/utils/month-stack';

const NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

interface CalendarMonthProps {
  month: StackMonth;
  cell: number;
  gap: number;
  onDay: (key: string) => void;
}

export const CalendarMonth = memo(function CalendarMonth({ month, cell, gap, onDay }: CalendarMonthProps) {
  const theme = useTheme();
  const covers = useProfileDataStore((state) => state.covers[month.key]);
  const ensureCovers = useProfileDataStore((state) => state.ensureCovers);
  const wanted = month.keptDays > 0 && !covers;
  useEffect(() => {
    if (wanted) void ensureCovers(month.key);
  }, [wanted, ensureCovers, month.key]);

  return (
    <View style={styles.month}>
      {month.yearDays !== null && (
        <View style={styles.row}>
          <ThemedText style={[styles.year, { color: theme.text }]}>{String(month.year)}</ThemedText>
          <ThemedText style={[styles.note, { color: theme.textMuted }]}>{`${plural(month.yearDays, 'day')} kept`}</ThemedText>
        </View>
      )}
      <View style={styles.row}>
        <ThemedText style={[styles.name, { color: theme.text }]}>{NAMES[month.month]}</ThemedText>
        <ThemedText style={[styles.note, { color: theme.textMuted }]}>
          {month.keptDays > 0 ? `${plural(month.keptDays, 'day')} · ${plural(month.memories, 'memory', 'memories')}` : 'nothing kept'}
        </ThemedText>
      </View>
      <View style={{ gap }}>
        {month.weeks.map((week, w) => (
          <View key={w} style={[styles.week, { gap }]}>
            {week.map((d, i) => {
              if (!d) return <View key={i} style={{ width: cell, height: cell }} />;
              const cover = covers?.[d.key];
              return (
                <Pressable
                  key={d.key}
                  disabled={d.isFuture}
                  onPress={() => onDay(d.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.day} ${NAMES[month.month]}, ${d.count > 0 ? plural(d.count, 'memory', 'memories') : 'nothing kept'}`}
                  style={({ pressed }) => [
                    styles.day,
                    { width: cell, height: cell, opacity: d.isFuture ? 0.4 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
                    d.isToday && { borderWidth: 1, borderColor: theme.accentWarm },
                  ]}
                >
                  {cover && <CalendarDayPhoto cover={cover} pressed={false} />}
                  <ThemedText style={[styles.number, { color: cover ? '#FFFFFF' : d.count > 0 || d.isToday ? theme.text : theme.textMuted }]}>
                    {String(d.day)}
                  </ThemedText>
                  {d.count > 0 && !cover && <View style={[styles.dot, { backgroundColor: theme.accentWarm }]} />}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  month: { gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  year: { fontFamily: 'JetBrainsMono-Medium', fontSize: 32, lineHeight: 40 },
  name: { fontFamily: 'JetBrainsMono-Medium', fontSize: 17, lineHeight: 24 },
  note: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20 },
  week: { flexDirection: 'row' },
  day: { borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  number: { fontFamily: 'JetBrainsMono-Medium', fontSize: 13, lineHeight: 20 },
  dot: { position: 'absolute', bottom: 6, width: 4, height: 4, borderRadius: 2 },
});
