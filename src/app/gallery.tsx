/**
 * Gallery — every photo and video in the journal, newest first, by month.
 * A tap opens the memory on that very photo.
 */

import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { Play } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BalancedText } from '@/components/balanced-text';
import { CloseButton, ROUND_BUTTON_SIZE } from '@/components/round-button';
import { ThemedText } from '@/components/themed-text';
import { getMemoriesWithMedia } from '@/db/journal-repository';
import { useTheme } from '@/hooks/use-theme';
import { useVideoThumbnail } from '@/hooks/use-video-thumbnail';
import { trackError } from '@/services/analytics';
import { haptic } from '@/services/haptics';
import { galleryRows, type GalleryItem } from '@/utils/gallery';
import { goBack, navigate } from '@/utils/navigation';

const COLUMNS = 3;
const MARGIN = 16;
const GAP = 4;
/** Portrait tiles, height per unit of width. */
const TILE_ASPECT = 4 / 3;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

type Memories = Awaited<ReturnType<typeof getMemoriesWithMedia>>;

export default function GalleryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [memories, setMemories] = useState<Memories | null>(null);
  const [failed, setFailed] = useState(false);

  // Read again on return, in case a memory was edited or deleted.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      getMemoriesWithMedia()
        .then((all) => {
          if (!live) return;
          setMemories(all);
          setFailed(false);
        })
        .catch((error) => {
          trackError(error, 'gallery_load');
          if (live) setFailed(true);
        });
      return () => {
        live = false;
      };
    }, []),
  );

  const rows = useMemo(() => galleryRows(memories ?? [], COLUMNS), [memories]);
  const tile = Math.floor(((width - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS) * 2) / 2;
  const note = failed && !memories ? 'the gallery could not be opened. come back and try again.' : 'photos and videos you keep show up here.';

  return (
    <View style={[styles.page, { backgroundColor: theme.background, paddingTop: insets.top + 8 }]}>
      <View style={styles.bar}>
        <CloseButton onPress={() => goBack('/')} />
        <ThemedText style={[styles.title, { color: theme.text }]}>gallery</ThemedText>
        <View style={styles.balance} />
      </View>
      {(memories || failed) && rows.length === 0 ? (
        <View style={styles.empty}>
          <BalancedText style={[styles.note, styles.centred, { color: theme.textMuted }]}>{note}</BalancedText>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={({ item: row }) =>
            row.kind === 'month' ? (
              <View style={styles.month}>
                <ThemedText style={[styles.name, { color: theme.text }]}>{`${MONTHS[row.month]} ${row.year}`}</ThemedText>
                <ThemedText style={[styles.note, { color: theme.textMuted }]}>{String(row.count)}</ThemedText>
              </View>
            ) : (
              <View style={styles.row}>
                {row.items.map((item) => (
                  <Tile key={item.mediaId} item={item} width={tile} />
                ))}
              </View>
            )
          }
          contentContainerStyle={{ paddingHorizontal: MARGIN, paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          windowSize={7}
          removeClippedSubviews
        />
      )}
    </View>
  );
}

const Tile = memo(function Tile({ item, width }: { item: GalleryItem; width: number }) {
  const theme = useTheme();
  const thumb = useVideoThumbnail(item.type === 'video' ? item.uri : undefined);
  const uri = item.type === 'video' ? thumb : item.uri;
  return (
    <Pressable
      onPress={() => {
        haptic.press();
        navigate.push(`/memory/${item.memoryId}?media=${encodeURIComponent(item.mediaId)}`);
      }}
      accessibilityRole="imagebutton"
      accessibilityLabel={item.type === 'video' ? 'Video' : 'Photo'}
      accessibilityHint="Opens its memory"
      style={({ pressed }) => [styles.tile, { width, height: Math.round(width * TILE_ASPECT), backgroundColor: theme.backgroundSelected, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
    >
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" recyclingKey={uri} transition={120} /> : null}
      {item.type === 'video' && (
        <View style={styles.play}>
          <Play size={12} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  page: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: MARGIN, paddingBottom: 8 },
  title: { fontFamily: 'JetBrainsMono-Medium', fontSize: 17, lineHeight: 24 },
  balance: { width: ROUND_BUTTON_SIZE },
  month: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 24, paddingBottom: 12 },
  name: { fontFamily: 'JetBrainsMono-Medium', fontSize: 17, lineHeight: 24 },
  note: { fontFamily: 'JetBrainsMono-Regular', fontSize: 13, lineHeight: 20 },
  centred: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: GAP, marginBottom: GAP },
  tile: { borderRadius: 8, overflow: 'hidden' },
  play: { position: 'absolute', right: 8, bottom: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  empty: { flex: 1, justifyContent: 'center', paddingHorizontal: 48, paddingBottom: 64 },
});
