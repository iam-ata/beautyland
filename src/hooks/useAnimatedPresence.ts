import { useEffect, useState } from 'react';

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Keeps an overlay, modal, drawer, or popover mounted long enough for its
 * exit animation to finish cleanly while rendering immediately on enter.
 */
export function useAnimatedPresence(
  isOpen: boolean,
  exitDurationMs = 220
): { shouldRender: boolean; isExiting: boolean } {
  const [isMounted, setIsMounted] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      return;
    }
    if (!isMounted) return;

    const delay = prefersReducedMotion() ? 0 : exitDurationMs;
    const timer = window.setTimeout(() => {
      setIsMounted(false);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isOpen, isMounted, exitDurationMs]);

  return {
    shouldRender: isOpen || isMounted,
    isExiting: !isOpen && isMounted,
  };
}
