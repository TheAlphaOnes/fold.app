/**
 * TodayDoodle — home's first page. Before anything is kept today it's a
 * pile of old memories with today's blank sheet among them (PaperPile).
 * Once something is, today's doodle lies on paper where the pile was, with
 * its name and the month's count, and opens large in the spotlight.
 */

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, Keyframe, useReducedMotion } from 'react-native-reanimated';

import { PaperPile } from '@/components/home/paper-pile';
import { ThemedText } from '@/components/themed-text';
import { Type } from '@/constants/theme';
import { DayDoodle } from '@/doodles/day-doodle';
import { doodleForDate } from '@/doodles/library';
import { useTheme } from '@/hooks/use-theme';
import { usePile } from '@/hooks/use-pile';
import { track } from '@/services/analytics';
import { haptic } from '@/services/haptics';
import { navigate } from '@/utils/navigation';

/** Today's sheet coming down onto the page: it falls, presses in, and settles askew. */
const LAND = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -90 }, { rotate: '7deg' }, { scale: 1.12 }] },
  55: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '-3deg' }, { scale: 0.97 }], easing: Easing.in(Easing.quad) },
  100: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '-2deg' }, { scale: 1 }], easing: Easing.out(Easing.quad) },
}).duration(520);

interface TodayDoodleProps {
  width: number;
  height: number;
  /** Home is in front with this page centred, so the pile may move. */
  active?: boolean;
  /** Something was kept today: the doodle is earned. */
  kept?: boolean;
  /** Days kept this month, shown on the earned page. */
  monthDays?: number;
  /** Opens the earned doodle large. */
  onOpen?: () => void;
}

export function TodayDoodle({ width, height, active = true, kept = false, monthDays, onOpen }: TodayDoodleProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const pile = usePile();
  const today = new Date();
  const doodle = doodleForDate(today);
  const art = Math.min(width * 0.66, height * 0.44);
  const earnedLine = monthDays === undefined ? 'kept today' : `kept today · ${String(monthDays).padStart(2, '0')} this month`;

  const page = (
    <View style={[styles.page, { width: width - 48, height: height - 16 }]}>
      {kept ? (
        <>
          <View
            style={styles.middle}
            accessible
            accessibilityLabel={`Today's doodle: ${doodle.name}`}
          >
            <Animated.View entering={reduced ? undefined : LAND} style={styles.paper}>
              <DayDoodle doodle={doodle} size={art} moving />
            </Animated.View>
          </View>
          <Animated.View entering={FadeIn.delay(140).duration(320)} style={styles.earned}>
            <ThemedText style={[styles.name, { color: theme.text }]}>{doodle.name}</ThemedText>
            <ThemedText style={[Type.rail, { color: theme.textMuted }]}>{earnedLine}</ThemedText>
          </Animated.View>
        </>
      ) : (
        <View style={styles.waiting}>
          <PaperPile
            sheets={pile}
            size={Math.min(width * 0.62, height * 0.42)}
            active={active}
            onMemory={(id) => {
              track('pile_used', { action: 'memory' });
              navigate.push(`/memory/${id}`);
            }}
            onToday={() => {
              track('pile_used', { action: 'today' });
              navigate.push('/compose');
            }}
          />
        </View>
      )}
    </View>
  );

  if (!kept || !onOpen) return page;
  return (
    <Pressable
      onPress={() => {
        haptic.press();
        onOpen();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Today's doodle: ${doodle.name}. Opens it large.`}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      {page}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { justifyContent: 'space-between' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  paper: { padding: 14, borderRadius: 4, backgroundColor: '#F4EFE6', transform: [{ rotate: '-2deg' }] },
  earned: { alignItems: 'center', gap: 8, paddingBottom: 14 },
  name: { fontFamily: 'JetBrainsMono-Medium', fontSize: 20 },
});
