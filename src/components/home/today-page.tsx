/**
 * TodayPage — home's first page while nothing is kept yet today (and the
 * whole of home before the first memory): a pile of old memories with
 * today's blank sheet among them. Keeping anything replaces it with the
 * memory itself; the day's doodle shows in the reveal and the almanac.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { PaperPile } from '@/components/home/paper-pile';
import { usePile } from '@/hooks/use-pile';
import { track } from '@/services/analytics';
import { navigate } from '@/utils/navigation';

interface TodayPageProps {
  width: number;
  height: number;
  /** Home is in front with this page centred, so the pile may move. */
  active?: boolean;
}

export function TodayPage({ width, height, active = true }: TodayPageProps) {
  const sheets = usePile();
  return (
    <View style={[styles.page, { width, height }]}>
      <PaperPile
        sheets={sheets}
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
  );
}

const styles = StyleSheet.create({
  page: { alignItems: 'center', justifyContent: 'center' },
});
