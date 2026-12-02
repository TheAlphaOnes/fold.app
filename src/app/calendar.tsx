/**
 * The expanded calendar, opened from the profile's calendar card: every
 * month stacked, newest first, back to the first memory. A day opens in
 * the Time Machine.
 */

import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalendarMonth } from '@/components/calendar-month';
import { CloseButton, ROUND_BUTTON_SIZE } from '@/components/round-button';
import { ThemedText } from '@/components/themed-text';
import { getAllDayCounts } from '@/db/journal-repository';
import { useTheme } from '@/hooks/use-theme';
import { trackError } from '@/services/analytics';
import { haptic } from '@/services/haptics';
import { monthStack } from '@/utils/month-stack';
import { goBack, navigate } from '@/utils/navigation';

const MARGIN = 16;
const GAP = 4;
const WEEKDAYS = ['m', 't', 'w', 't', 'f', 's', 's'];

export default function CalendarScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [now] = useState(() => new Date());
  const [counts, setCounts] = useState<Record<string, number> | null>(null);

  // Read again on return, in case a day was changed in the Time Machine.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      getAllDayCounts()
        .then((all) => live && setCounts(all))
        .catch((error) => {
          trackError(error, 'calendar_counts');
          if (live) setCounts((c) => c ?? {});
        });
      return () => {
        live = false;
      };
    }, []),
  );

  const months = useMemo(() => (counts ? monthStack(counts, now) : []), [counts, now]);
  const cell = Math.floor(((width - MARGIN * 2 - GAP * 6) / 7) * 2) / 2;
  const openDay = useCallback((key: string) => {
    haptic.press();
    navigate.push(`/time-machine?day=${key}`);
  }, []);

  return (
    <View style={[styles.page, { backgroundColor: theme.background, paddingTop: insets.top + 8 }]}>
      <View style={styles.bar}>
        <CloseButton onPress={() => goBack('/')} />
        <ThemedText style={[styles.title, { color: theme.text }]}>calendar</ThemedText>
        <View style={styles.balance} />
      </View>
      <View style={[styles.weekdays, { gap: GAP, borderBottomColor: theme.border }]}>
        {WEEKDAYS.map((d, i) => (
          <ThemedText key={i} style={[styles.weekday, { width: cell, color: theme.textMuted }]}>
            {d}
          </ThemedText>
        ))}
      </View>
      <FlatList
        data={months}
        keyExtractor={(m) => m.key}
        renderItem={({ item }) => <CalendarMonth month={item} cell={cell} gap={GAP} onDay={openDay} />}
        contentContainerStyle={{ paddingHorizontal: MARGIN, paddingTop: 24, paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={3}
        maxToRenderPerBatch={2}
        windowSize={5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: MARGIN, paddingBottom: 16 },
  title: { fontFamily: 'JetBrainsMono-Medium', fontSize: 17, lineHeight: 24 },
  balance: { width: ROUND_BUTTON_SIZE },
  weekdays: { flexDirection: 'row', paddingHorizontal: MARGIN, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  weekday: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
