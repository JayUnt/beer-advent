import { useCallback, useEffect, useState } from 'react';
import { SHEET_URL } from '../config';
import { BUNDLED, REFRESH_MS, cachedSheetData, fetchSheetData, type SheetData } from '../lib/sheet';

export interface SheetState {
  data: SheetData;
  /** True only on a cold load with no saved copy, until the first read finishes. */
  loading: boolean;
  /** Re-reads the sheet now, e.g. right after a rating is saved. */
  refresh: () => Promise<void>;
}

/**
 * Reads the Google Sheet. Shows the last saved copy right away, re-reads it every
 * REFRESH_MS, and keeps the current data if a read fails. With no SHEET_URL set,
 * it uses the data bundled in the code.
 */
export function useSheetData(): SheetState {
  const [live, setLive] = useState<SheetData | null>(() =>
    SHEET_URL ? cachedSheetData() : null,
  );
  const [settled, setSettled] = useState(!SHEET_URL);

  const refresh = useCallback(async () => {
    if (!SHEET_URL) return;
    try {
      setLive(await fetchSheetData(SHEET_URL));
    } catch {
      // Keep showing the saved or bundled data.
    }
  }, []);

  useEffect(() => {
    if (!SHEET_URL) return;
    let cancelled = false;

    const load = () => {
      fetchSheetData(SHEET_URL)
        .then((next) => {
          if (!cancelled) setLive(next);
        })
        .catch(() => {
          // Keep showing the saved or bundled data.
        })
        .finally(() => {
          if (!cancelled) setSettled(true);
        });
    };

    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return { data: live ?? BUNDLED, loading: !settled && live === null, refresh };
}
