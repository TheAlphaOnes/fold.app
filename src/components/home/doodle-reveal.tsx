/**
 * DoodleReveal — the moment a day's doodle is earned. After the first memory
 * kept on a day, home shows the doodle drawing itself in, with a little pop
 * and sparkle, its serial and its name. The very first memory ever gets the
 * version that explains the almanac.
 *
 * Share sends the doodle card (the same picture as the spotlight's); the
 * other action opens the almanac. Tap outside to close.
 */

import React, { useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import Animated, { ZoomIn, useReducedMotion } from 'react-native-reanimated';

import { DoodleView } from '@/canvas/render/doodle-view';
import type { DoodleLayer } from '@/canvas/types';
import { DoodleCard, doodleCardArt } from '@/components/almanac/doodle-card';
import { DoodleShareCard, shareDoodleCard } from '@/components/almanac/doodle-share-card';
import { doodleForDate, serialOf, slotOf } from '@/doodles/library';
import { hueOf, strokeHex } from '@/doodles/palette';
import { useDoodleRevealStore } from '@/hooks/use-doodle-reveal';
import { useTheme } from '@/hooks/use-theme';
import { track } from '@/services/analytics';
import { haptic } from '@/services/haptics';
import { navigate } from '@/utils/navigation';
import { longDate } from '@/widgets/model';

/** Four sparkles around the doodle, each arriving on its own beat. */
const SPARKLES = [
  { x: -0.42, y: -0.34, size: 14, delay: 520 },
  { x: 0.4, y: -0.2, size: 10, delay: 640 },
  { x: 0.34, y: 0.36, size: 12, delay: 760 },
  { x: -0.36, y: 0.3, size: 9, delay: 880 },
] as const;

export function DoodleReveal() {
  const reveal = useDoodleRevealStore((state) => state.reveal);
  const dismiss = useDoodleRevealStore((state) => state.dismiss);
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const [sharing, setSharing] = useState(false);
  const shareRef = useRef<React.ComponentRef<typeof View>>(null);

  const today = new Date();
  const doodle = doodleForDate(today);
  const serial = serialOf(slotOf(today));
  const kept = `kept ${longDate(today.getTime())}`;
  const size = doodleCardArt(width);

  const layer = useMemo<DoodleLayer>(() => {
    const hue = hueOf(doodle.strokes);
    return {
      id: `reveal-${doodle.name}`,
      kind: 'doodle',
      x: 0.5,
      y: 0.5,
      scale: 0.8,
      rotation: 0,
      color: null,
      width: 0.022,
      strokes: doodle.strokes.map((s) => ({ points: s.points, color: strokeHex(s.ink, hue) })),
    };
  }, [doodle]);

  const share = async () => {
    if (sharing) return;
    setSharing(true);
    haptic.tap();
    try {
      if (await shareDoodleCard(shareRef, `Share ${doodle.name}`)) track('doodle_shared', { surface: 'reveal' });
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal visible={reveal !== null} transparent animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={dismiss} accessibilityRole="button" accessibilityLabel="Close">
        {reveal && (
          <DoodleCard
            kicker={reveal.first ? 'your first doodle' : 'earned today'}
            name={doodle.name}
            serial={serial}
            note={reveal.first ? 'one a day. 365 to go.' : kept}
            art={
              <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                <DoodleView layer={layer} width={size} moving />
                {!reduced &&
                  SPARKLES.map((s, i) => (
                    <Animated.View
                      key={i}
                      entering={ZoomIn.delay(s.delay).duration(260)}
                      style={[styles.sparkle, { left: size / 2 + s.x * size, top: size / 2 + s.y * size }]}
                    >
                      <Sparkles size={s.size} color={theme.accentWarm} />
                    </Animated.View>
                  ))}
              </View>
            }
            action={{
              label: 'see your almanac',
              onPress: () => {
                haptic.press();
                dismiss();
                track('almanac_opened', { from: 'reveal' });
                navigate.push('/almanac');
              },
            }}
            onShare={share}
            sharing={sharing}
          />
        )}
      </Pressable>
      {/* The share image, laid out off screen and captured on demand. */}
      {reveal && <DoodleShareCard ref={shareRef} doodle={doodle} serial={serial} date={kept} />}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  sparkle: { position: 'absolute' },
});
