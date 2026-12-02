/** The old memories on home's paper pile, drawn again whenever the journal's size changes. */

import { useEffect, useState } from 'react';

import { getOnThisDayCompositions } from '@/db/journal-repository';
import { pileSheets, type PileSheet } from '@/home/pile';
import { useJournalStore } from '@/hooks/use-journal';
import { trackError } from '@/services/analytics';
import { findRandomPastMemories } from '@/services/resurface.service';

export function usePile(): PileSheet[] {
  const [sheets, setSheets] = useState<PileSheet[]>([]);
  const size = useJournalStore((state) => state.totalMemories);

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    Promise.all([getOnThisDayCompositions(now.getMonth() + 1, now.getDate()), findRandomPastMemories(30, now)])
      .then(([anniversaries, others]) => {
        if (!cancelled) setSheets(pileSheets(anniversaries, others, now));
      })
      .catch((error) => trackError(error, 'home_pile'));
    return () => {
      cancelled = true;
    };
  }, [size]);

  return sheets;
}
