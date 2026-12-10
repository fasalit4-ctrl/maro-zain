'use client';

import type { ElementType } from 'react';
import { cn } from '@/lib/cn';
import { useReveal } from './useReveal';

interface BlurTextProps {
  text: string;
  as?: ElementType;
  className?: string;
  /** Delay between words, in ms (total cascade is capped at 700 ms). */
  stagger?: number;
  delay?: number;
}

/**
 * Word-by-word focus-in when the block enters the viewport.
 * Opacity + translate only: animating `filter: blur()` on every word repainted the whole
 * paragraph each frame while the page was scrolling, so the "blur" is now a soft rise.
 * One IntersectionObserver, CSS transitions, nothing hidden without JS or under reduced motion.
 */
export function BlurText({ text, as: Tag = 'p', className, stagger = 28, delay = 0 }: BlurTextProps) {
  const { ref, revealAttr } = useReveal<HTMLElement>();
  const words = text.split(/\s+/).filter(Boolean);
  const step = Math.min(stagger, 700 / Math.max(1, words.length));

  return (
    <Tag ref={ref} data-reveal={revealAttr} className={cn('blur-text', className)}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span data-blur-word style={{ transitionDelay: `${Math.round(delay + i * step)}ms` }}>
            {word}
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
