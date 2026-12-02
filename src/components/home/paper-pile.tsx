/**
 * PaperPile — home before anything is kept today: a small pile of old
 * memories with today's blank sheet among them, shuffling itself in a loop.
 *
 *   loop   every few seconds the top sheet slides off and tucks under
 *   flick  sideways, either way, to shuffle by hand
 *   hold   pauses it
 *   tap    opens the memory on top, or a new page for today's sheet
 *
 * One number drives it all: `turn`, how many sheets have gone under. Each
 * sheet reads its place from it, so the loop, a flick and a half-finished
 * drag are the same motion. The top sheet floats on its own slower clock
 * and the caption fades on a third, so nothing moves in lockstep. Runs only
 * while `active`; Reduce Motion gets a still pile that can be flicked.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { PaperSheet } from '@/components/home/paper-sheet';
import { ThemedText } from '@/components/themed-text';
import { EASE_IN_OUT, SPRING_GESTURE, fadeIn } from '@/constants/motion';
import type { PileSheet } from '@/home/pile';
import { useTheme } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';

const LOOP_MS = 4000;
const SLIDE_MS = 900;
const FLOAT_MS = 2600;
/** Share of a sheet's width a drag must cover, or the speed, to turn it. */
const TURN_AT = 0.28;
const FLICK = 600;
/** Each sheet's own resting tilt, so the pile looks put down by hand. */
const TILTS = [-3, 4, -6, 2, 6, -4];

interface PaperPileProps {
  sheets: PileSheet[];
  size: number;
  active: boolean;
  onMemory: (id: number) => void;
  onToday: () => void;
}

export function PaperPile({ sheets, size, active, onMemory, onToday }: PaperPileProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const pile: (PileSheet | null)[] = [...sheets, null];
  const count = pile.length;
  const [turned, setTurned] = useState(0);
  const [held, setHeld] = useState(false);
  const turn = useSharedValue(0);
  const side = useSharedValue(1);
  const float = useSharedValue(0);
  // The sheet on top, followed through a turn rather than at its end.
  const [shown, setShown] = useState(0);
  useAnimatedReaction(
    () => Math.round(turn.get()),
    (now, before) => {
      if (now !== before) runOnJS(setShown)(now);
    },
  );
  const top = pile[shown % count];
  const running = active && !reduced;

  // The loop: one sheet under at a time, resting while it's held.
  useEffect(() => {
    if (!running || held || count < 2) return undefined;
    const timer = setTimeout(() => {
      side.set(turned % 2 === 0 ? 1 : -1);
      turn.set(
        withTiming(turned + 1, { duration: SLIDE_MS, easing: EASE_IN_OUT }, (done) => {
          if (done) runOnJS(setTurned)(turned + 1);
        }),
      );
    }, LOOP_MS - SLIDE_MS);
    return () => clearTimeout(timer);
  }, [running, held, count, turned, turn, side]);

  useEffect(() => {
    if (!running) {
      cancelAnimation(float);
      float.set(0);
      return undefined;
    }
    float.set(withRepeat(withTiming(1, { duration: FLOAT_MS, easing: EASE_IN_OUT }), -1, true));
    return () => cancelAnimation(float);
  }, [running, float]);

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .enabled(count > 1)
    .onStart(() => {
      cancelAnimation(turn);
    })
    .onUpdate((e) => {
      side.set(e.translationX < 0 ? -1 : 1);
      // Half a turn is the sheet fully out to the side.
      turn.set(turned + Math.min(0.5, (Math.abs(e.translationX) / size) * 0.5));
    })
    .onEnd((e) => {
      const go = Math.abs(e.translationX) > size * TURN_AT || Math.abs(e.velocityX) > FLICK;
      if (go) runOnJS(haptic.tap)();
      turn.set(
        withSpring(turned + (go ? 1 : 0), SPRING_GESTURE, (done) => {
          if (done && go) runOnJS(setTurned)(turned + 1);
        }),
      );
    });

  const open = () => {
    haptic.press();
    if (top) onMemory(top.id);
    else onToday();
  };
  const tap = Gesture.Tap()
    .maxDuration(260)
    .onEnd(() => {
      runOnJS(open)();
    });
  // Any touch holds the pile still, whatever it turns out to be.
  const hold = Gesture.Manual()
    .onTouchesDown(() => {
      runOnJS(setHeld)(true);
    })
    .onTouchesUp(() => {
      runOnJS(setHeld)(false);
    })
    .onTouchesCancelled(() => {
      runOnJS(setHeld)(false);
    });

  const caption = top?.caption ?? 'tap to keep today';
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * float.get() }] }));

  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={Gesture.Simultaneous(hold, Gesture.Exclusive(pan, tap))}>
        <Animated.View
          style={[{ width: size, height: size * 1.16 }, floatStyle]}
          accessible
          accessibilityRole="button"
          accessibilityLabel={top ? `A memory from ${caption}. Opens it.` : 'Today. Opens a new page.'}
          accessibilityActions={[{ name: 'activate' }, { name: 'increment', label: 'Next' }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'activate') return open();
            turn.set(turned + 1);
            setTurned(turned + 1);
          }}
        >
          {pile.map((sheet, i) => (
            <Sheet key={sheet?.id ?? 'today'} index={i} count={count} turn={turn} side={side} size={size}>
              <PaperSheet size={size} sheet={sheet} />
            </Sheet>
          ))}
        </Animated.View>
      </GestureDetector>
      {/* One line, at a fixed height, so a longer place never moves the pile. */}
      <View style={styles.caption}>
        <Animated.View key={`${shown}-${caption}`} entering={reduced ? undefined : fadeIn(320, 60)}>
          <ThemedText numberOfLines={1} style={[styles.captionText, { color: top ? theme.textMuted : theme.text }]}>
            {caption}
          </ThemedText>
        </Animated.View>
      </View>
    </View>
  );
}

interface SheetProps {
  index: number;
  count: number;
  turn: SharedValue<number>;
  side: SharedValue<number>;
  size: number;
  children: React.ReactNode;
}

function Sheet({ index, count, turn, side, size, children }: SheetProps) {
  const tilt = TILTS[index % TILTS.length];
  const style = useAnimatedStyle(() => {
    // How deep this sheet lies: 0 on top; past the last place, it's on its way under.
    const raw = (((index - turn.get()) % count) + count) % count;
    const leaving = count > 1 && raw > count - 1 ? count - raw : 0;
    const depth = leaving > 0 ? leaving * (count - 1) : raw;
    const out = Math.sin(Math.PI * leaving);
    return {
      zIndex: leaving > 0 ? (leaving < 0.5 ? count + 1 : 0) : count - Math.round(raw),
      opacity: depth > 3.5 ? Math.max(0, 4.5 - depth) : 1,
      transform: [
        { translateX: side.get() * out * size * 0.78 },
        { translateY: depth * 5 },
        { rotate: `${tilt + side.get() * out * 9}deg` },
        { scale: 1 - Math.min(depth, 4) * 0.03 },
      ],
    };
  });
  return <Animated.View style={[styles.sheet, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 44 },
  sheet: { position: 'absolute', left: 0, top: 0 },
  caption: { height: 22, justifyContent: 'center', alignSelf: 'stretch' },
  captionText: { fontFamily: 'JetBrainsMono-Regular', fontSize: 14, lineHeight: 22, textAlign: 'center' },
});
