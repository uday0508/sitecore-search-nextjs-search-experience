'use client';

import { useSyncExternalStore } from 'react';
import { isTrackingReady, onTrackingReadyChange } from '@/lib/sitecore-search/events';

/** True once the browser Cloud SDK is initialized (i.e. after consent). */
export function useTrackingReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const off = onTrackingReadyChange(() => cb());
      return () => {
        off();
      };
    },
    isTrackingReady,
    () => false,
  );
}
