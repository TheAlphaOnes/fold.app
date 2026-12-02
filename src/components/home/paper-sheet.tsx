/** A sheet of paper on home's pile: an old photo or video's cover as a print, or today's blank page. */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useVideoThumbnail } from '@/hooks/use-video-thumbnail';
import type { PileSheet } from '@/home/pile';

const PAPER = '#F4EFE6';
const INK = '#1A1A1A';
const FOLD = 44;

interface PaperSheetProps {
  size: number;
  /** null: today's blank sheet, its corner folded. */
  sheet: PileSheet | null;
}

export function PaperSheet({ size, sheet }: PaperSheetProps) {
  const thumb = useVideoThumbnail(sheet?.type === 'video' ? sheet.uri : undefined);
  if (!sheet) {
    return (
      <View style={[styles.paper, styles.blank, { width: size, height: size * 1.16 }]}>
        <ThemedText style={styles.today}>today?</ThemedText>
        <Svg width={FOLD} height={FOLD} style={styles.corner}>
          <Path d={`M0 ${FOLD}L${FOLD} 0L0 0Z`} fill="#D9D0C0" />
          <Path d={`M${FOLD} 0L${FOLD} ${FOLD}L0 ${FOLD}Z`} fill="#FF4B00" />
        </Svg>
      </View>
    );
  }
  const uri = sheet.type === 'video' ? thumb : sheet.uri;
  return (
    <View style={[styles.paper, { width: size, height: size * 1.16, padding: size * 0.06 }]}>
      <View style={styles.photo}>
        {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" recyclingKey={String(sheet.id)} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: PAPER,
    borderRadius: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  photo: { flex: 1, borderRadius: 2, overflow: 'hidden', backgroundColor: '#DDD5C7' },
  blank: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  today: { fontFamily: 'JetBrainsMono-Medium', fontSize: 26, lineHeight: 36, color: INK, alignSelf: 'stretch', textAlign: 'center' },
  corner: { position: 'absolute', right: 0, bottom: 0 },
});
