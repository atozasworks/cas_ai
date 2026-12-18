import { useEffect } from 'react';

/** Keeps the screen on while `active`: browsers stop GPS when it locks. */
export function useScreenOn(active) {
  useEffect(() => {
    if (!active) return undefined;
    let stopped = false;
    let lock = null;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const granted = await navigator.wakeLock?.request('screen');
        if (stopped) granted?.release();
        else lock = granted;
      } catch (_) { /* not supported or refused */ }
    };
    request();
    // The lock is lost when the app is hidden.
    document.addEventListener('visibilitychange', request);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release().catch(() => {});
    };
  }, [active]);
}
