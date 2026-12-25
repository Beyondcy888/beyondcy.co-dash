import { useEffect, useRef } from 'react';

/** How old numbers may be before coming back to the tab reads them again. */
export const FRESH = 60 * 1000;

/** Calls `read` when the tab gets the focus again, at most once per minute. `readAt()` = when it was read last. */
export function useReread(read, readAt) {
  const latest = useRef({ read, readAt });
  useEffect(() => {
    latest.current = { read, readAt };
  });
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - latest.current.readAt() >= FRESH) latest.current.read();
    };
    window.addEventListener('focus', onBack);
    document.addEventListener('visibilitychange', onBack);
    return () => {
      window.removeEventListener('focus', onBack);
      document.removeEventListener('visibilitychange', onBack);
    };
  }, []);
}
