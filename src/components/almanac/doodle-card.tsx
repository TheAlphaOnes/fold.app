/**
 * DoodleCard — an earned doodle as a card, for the spotlight and the reveal.
 * One grid: 16 of padding all round, the art on its own surface, and every
 * line of text and button on the same left and right edges.
 *
 *   ┌────────────────────────┐
 *   │ ┌────────────────────┐ │   art (radius 4 = 20 − 16)
 *   │ │                    │ │
 *   │ └────────────────────┘ │
 *   │ yo-yo          No. 319 │   name and number share a baseline
 *   │ kept 14 nov 2026       │
 *   │ ( OPEN THIS DAY ) ( ↗ )│   48 tall
 *   └────────────────────────┘
 */

import React from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Share2 } from 'lucide-react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { POP } from '@/doodles/day-doodle';
import { useTheme } from '@/hooks/use-theme';

const PADDING = 16;
const RADIUS = 20;

/** The side of the art's square at a screen width. */
export const doodleCardArt = (screenWidth: number) => Math.min(328, screenWidth - 64) - PADDING * 2;

interface DoodleCardProps {
  name: string;
  serial: string;
  /** One line under the name. */
  note: string;
  /** Drawn in a square of `doodleCardArt`. */
  art: React.ReactNode;
  /** Why it's showing ("earned today"), on the art. */
  kicker?: string;
  action: { label: string; onPress: () => void };
  onShare: () => void;
  sharing: boolean;
}

export function DoodleCard({ name, serial, note, art, kicker, action, onShare, sharing }: DoodleCardProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const side = doodleCardArt(width);

  return (
    <Animated.View entering={reduced ? undefined : POP} style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      {/* Takes the tap, so a touch on the card never closes it. */}
      <Pressable onPress={() => undefined} accessible={false} style={styles.inner}>
        <View style={[styles.art, { width: side, height: side, backgroundColor: theme.background }]}>
          {art}
          {kicker ? <ThemedText style={[styles.note, styles.kicker, { color: theme.accentWarm }]}>{kicker}</ThemedText> : null}
        </View>

        <Animated.View entering={reduced ? undefined : FadeIn.delay(320).duration(240)} style={styles.text}>
          <View style={styles.title}>
            <ThemedText numberOfLines={1} style={[styles.name, { color: theme.text }]}>
              {name}
            </ThemedText>
            <ThemedText style={[styles.note, { color: theme.textMuted }]}>{serial}</ThemedText>
          </View>
          <ThemedText style={[styles.note, { color: theme.textMuted }]}>{note}</ThemedText>
        </Animated.View>

        <Animated.View entering={reduced ? undefined : FadeIn.delay(400).duration(240)} style={styles.actions}>
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primary, { backgroundColor: theme.text, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
          >
            <ThemedText numberOfLines={1} style={[styles.label, { color: theme.background }]}>
              {action.label}
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={onShare}
            disabled={sharing}
            accessibilityRole="button"
            accessibilityLabel={`Share ${name}`}
            style={({ pressed }) => [styles.share, { borderColor: theme.border, opacity: sharing ? 0.4 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
          >
            <Share2 size={16} color={theme.text} />
          </Pressable>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADIUS,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.3), 0px 16px 40px rgba(0, 0, 0, 0.35)',
  },
  inner: { padding: PADDING, gap: 16 },
  art: { borderRadius: RADIUS - PADDING, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kicker: { position: 'absolute', left: 12, top: 12 },
  text: { gap: 4 },
  title: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  name: { flexShrink: 1, fontFamily: 'JetBrainsMono-Medium', fontSize: 20, lineHeight: 28 },
  note: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8 },
  primary: { flex: 1, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { fontFamily: 'JetBrainsMono-Bold', fontSize: 13, lineHeight: 20 },
  share: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
