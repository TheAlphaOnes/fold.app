/**
 * DoodleShareCard — one earned doodle as a share image: the doodle on Fold's
 * hatch, its serial, name and date, and the crane in the corner. Laid out off
 * screen at a fixed size and captured by the caller, so the spotlight and the
 * reveal share exactly the same picture.
 */

import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

import { DiagonalStripes } from '@/components/diagonal-stripes';
import { ShareCrane } from '@/components/almanac/share-crane';
import { ThemedText } from '@/components/themed-text';
import { DayDoodle } from '@/doodles/day-doodle';
import type { LibraryDoodle } from '@/doodles/types';
import { useTheme } from '@/hooks/use-theme';

/** Portrait 4:5, captured at 3×. */
const DOODLE_CARD = { width: 360, height: 450 };

interface DoodleShareCardProps {
  doodle: LibraryDoodle;
  /** "No. 321" */
  serial: string;
  /** "kept 17 nov 2026" */
  date: string;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
}

export function DoodleShareCard({ doodle, serial, date, ref }: DoodleShareCardProps) {
  const theme = useTheme();
  return (
    <View ref={ref} collapsable={false} style={[styles.card, { backgroundColor: theme.background }]}>
      <DiagonalStripes color={theme.textMuted} opacity={0.1} />
      <View style={styles.art}>
        <DayDoodle doodle={doodle} size={296} moving={false} />
      </View>
      <View style={styles.foot}>
        <View style={styles.text}>
          <ThemedText numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {doodle.name}
          </ThemedText>
          <ThemedText style={[styles.note, { color: theme.textMuted }]}>{`${serial} · ${date}`}</ThemedText>
        </View>
        <ShareCrane height={24} color={theme.text} />
      </View>
    </View>
  );
}

/** Captures the card and hands it to the share sheet; true if the sheet opened. Never throws. */
export async function shareDoodleCard(
  ref: React.RefObject<React.ComponentRef<typeof View> | null>,
  title: string,
): Promise<boolean> {
  try {
    const uri = await captureRef(ref, { format: 'png', quality: 1, width: DOODLE_CARD.width * 3, height: DOODLE_CARD.height * 3 });
    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(uri, { dialogTitle: title, mimeType: 'image/png' });
    return true;
  } catch (error) {
    console.warn('Failed to share doodle', error);
    Alert.alert('Couldn’t share', 'Please try again.');
    return false;
  }
}

const styles = StyleSheet.create({
  card: { position: 'absolute', left: -10000, top: 0, width: DOODLE_CARD.width, height: DOODLE_CARD.height, padding: 24, overflow: 'hidden' },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 },
  text: { flexShrink: 1, gap: 4 },
  name: { fontFamily: 'JetBrainsMono-Medium', fontSize: 24, lineHeight: 32 },
  note: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20 },
});
