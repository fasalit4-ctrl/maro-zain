'use client';

import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { useReveal } from './useReveal';

interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** Stagger delay in ms. */
  delay?: number;
  /** Animate even when already on screen at mount. */
  appear?: boolean;
  children: ReactNode;
}

/** Fade + rise into view once (opacity/translate only — composited, no layout or repaint). */
export function Reveal({ as: Tag = 'div', delay = 0, appear = false, style, children, ...rest }: RevealProps) {
  const { ref, state, revealAttr } = useReveal<HTMLElement>({ appear, delay });
  const staggered = delay > 0 && (state === 'armed' || state === 'shown');
  return (
    <Tag ref={ref} data-reveal={revealAttr} style={staggered ? { ...style, transitionDelay: `${delay}ms` } : style} {...rest}>
      {children}
    </Tag>
  );
}
