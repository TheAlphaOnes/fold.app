/**
 * useStampSave — saves a stamp to the phone's photos as it looks: cut edge,
 * lettering and postmark, on a transparent ground. `save()` lays the stamp
 * out off screen, captures it at 3× once its photo has drawn, then hands it
 * to the gallery. Render `element` anywhere in the screen.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { StampView, STAMP_ASPECT } from '@/components/stamps/stamp-view';
import { track, trackError } from '@/services/analytics';
import { saveToGallery } from '@/services/media-save.service';
import type { Stamp } from '@/types/stamp';

const WIDTH = 360;
/** Room for the postmark, which hangs past the right edge, kept even all round. */
const MARGIN = 32;
const SIZE = { width: WIDTH + MARGIN * 2, height: WIDTH * STAMP_ASPECT + MARGIN * 2 };
/** If the photo never reports that it drew. */
const GIVE_UP_MS = 4000;

export function useStampSave(): { save: (stamp: Stamp, serial?: number) => void; element: React.ReactNode } {
  const [job, setJob] = useState<{ stamp: Stamp; serial?: number } | null>(null);
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const capturing = useRef(false);

  useEffect(() => {
    if (!job) return undefined;
    const timer = setTimeout(() => {
      if (capturing.current) return;
      setJob(null);
      Alert.alert('Couldn’t save', 'The stamp’s photo could not be read.');
    }, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [job]);

  const capture = async () => {
    if (capturing.current) return;
    capturing.current = true;
    try {
      const uri = await captureRef(ref, { format: 'png', quality: 1, width: SIZE.width * 3, height: SIZE.height * 3 });
      if (await saveToGallery(uri)) track('stamp_saved', {});
    } catch (error) {
      trackError(error, 'stamp_save');
      Alert.alert('Couldn’t save', 'Please try again.');
    } finally {
      capturing.current = false;
      setJob(null);
    }
  };

  const element = job ? (
    <View style={styles.offscreen} pointerEvents="none">
      <View ref={ref} collapsable={false} style={styles.sheet}>
        <StampView
          imageUri={job.stamp.imageUri}
          place={job.stamp.place}
          createdAt={job.stamp.createdAt}
          width={WIDTH}
          serial={job.serial}
          // One frame after the photo arrives, so it's on the stamp.
          onPhotoLoad={() => requestAnimationFrame(() => setTimeout(() => void capture(), 80))}
        />
      </View>
    </View>
  ) : null;

  return { save: (stamp, serial) => setJob((current) => current ?? { stamp, serial }), element };
}

const styles = StyleSheet.create({
  offscreen: { position: 'absolute', left: -10000, top: 0 },
  sheet: { ...SIZE, padding: MARGIN },
});
