export const FIGMA_TRANSITION_MS = 300;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function scrollOneCard(rail: HTMLElement | null, direction: 'prev' | 'next') {
  if (!rail) return;
  const firstCard = rail.firstElementChild;
  if (!firstCard) return;
  const step = firstCard.getBoundingClientRect().width +
    (parseFloat(getComputedStyle(rail).columnGap) || 0);
  const rtl = getComputedStyle(rail).direction === 'rtl';
  const delta = step * (direction === 'next' ? 1 : -1) * (rtl ? -1 : 1);
  const bound = rail.scrollWidth - rail.clientWidth;
  const end = Math.min(rtl ? 0 : bound, Math.max(rtl ? -bound : 0, rail.scrollLeft + delta));
  const active = railScrolls.get(rail);
  if (active) active();
  if (prefersReducedMotion()) {
    rail.scrollTo({ left: end, behavior: 'instant' });
    return;
  }

  const previousSnap = rail.style.scrollSnapType;
  rail.style.scrollSnapType = 'none';
  const start = rail.scrollLeft;
  const began = performance.now();
  let frame = 0;
  const stop = () => {
    window.cancelAnimationFrame(frame);
    rail.style.scrollSnapType = previousSnap;
    railScrolls.delete(rail);
  };
  const tick = (now: number) => {
    const progress = Math.min(1, (now - began) / FIGMA_TRANSITION_MS);
    rail.scrollTo({ left: start + (end - start) * figmaEaseOut(progress), behavior: 'instant' });
    if (progress === 1 || !rail.isConnected) stop();
    else frame = window.requestAnimationFrame(tick);
  };
  railScrolls.set(rail, stop);
  frame = window.requestAnimationFrame(tick);
}

const railScrolls = new WeakMap<HTMLElement, () => void>();

function figmaEaseOut(progress: number) {
  if (progress === 1) return 1;
  let low = 0;
  let high = 1;
  for (let iteration = 0; iteration < 12; iteration += 1) {
    const t = (low + high) / 2;
    const x = 3 * (1 - t) * t * t * 0.58 + t * t * t;
    if (x < progress) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  return 3 * (1 - t) * t * t + t * t * t;
}

export function scrollToFigmaTarget(target: HTMLElement, offset = 0) {
  const start = window.scrollY;
  const end = Math.max(0, start + target.getBoundingClientRect().top - offset);
  if (prefersReducedMotion()) {
    window.scrollTo({ top: end, behavior: 'instant' });
    return;
  }

  // Figma ease-out: solve x(t) for the recorded cubic, then evaluate y(t).
  const began = performance.now();
  const tick = (now: number) => {
    const progress = Math.min(1, (now - began) / FIGMA_TRANSITION_MS);
    window.scrollTo({ top: start + (end - start) * figmaEaseOut(progress), behavior: 'instant' });
    if (progress < 1) window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}
