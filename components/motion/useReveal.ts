'use client';

import { useEffect, useRef, useState } from 'react';

/** idle: untouched (server markup) · armed: hidden, waiting · shown: transitioning in · done: attribute removed */
export type RevealState = 'idle' | 'armed' | 'shown' | 'done';

interface UseRevealOptions {
  /** Animate even if the element is already on screen when it mounts (e.g. after a filter change). */
  appear?: boolean;
  /** Delay before this element starts its transition, in ms (used for staggering). */
  delay?: number;
  rootMargin?: string;
}

/**
 * One-shot scroll reveal driven by a single IntersectionObserver per element.
 * Only elements that start below the fold are hidden ("armed"), so server-rendered content
 * never flashes, stays visible without JavaScript, and nothing is hidden under reduced motion.
 * After the transition the data attribute is removed, so the element's own hover transitions apply again.
 */
export function useReveal<T extends HTMLElement>({ appear = false, delay = 0, rootMargin = '0px 0px -8% 0px' }: UseRevealOptions = {}) {
  const ref = useRef<T>(null);
  const [state, setState] = useState<RevealState>('idle');
  // Mount-time options only: changing them later must never re-hide visible content.
  const initial = useRef({ appear, delay, rootMargin });

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { appear: animateInView, delay: wait, rootMargin: margin } = initial.current;

    const rect = el.getBoundingClientRect();
    const inView = rect.top < window.innerHeight && rect.bottom > 0;
    if (inView && !animateInView) return;

    setState('armed');
    let doneTimer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        setState('shown');
        doneTimer = window.setTimeout(() => setState('done'), wait + 900);
      },
      { rootMargin: margin },
    );
    // Start observing on the next frame so the hidden state is painted before it transitions.
    const raf = requestAnimationFrame(() => io.observe(el));
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(doneTimer);
      io.disconnect();
    };
  }, []);

  return { ref, state, revealAttr: state === 'armed' || state === 'shown' ? state : undefined };
}
