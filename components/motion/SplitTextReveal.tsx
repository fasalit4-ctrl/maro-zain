'use client';

import { useRef, type ElementType } from 'react';
import { cn } from '@/lib/cn';
import { gsap, useGSAP } from '@/lib/gsap';

interface SplitTextRevealProps {
  text: string;
  as?: ElementType;
  className?: string;
  /** Words (exact match) rendered in the accent colour. */
  highlight?: string[];
  highlightClassName?: string;
  delay?: number;
  stagger?: number;
  /** ScrollTrigger start position. */
  start?: string;
  id?: string;
}

/**
 * React Bits-style staggered reveal, word by word (never per letter: splitting
 * Arabic into letters breaks its cursive joining). Each word rises out of a mask
 * once the heading scrolls into view.
 *
 * Performance: transform + opacity only (no filter: blur, which repaints every word on
 * every frame), one ScrollTrigger with `once`, and useGSAP's gsap.context reverts the
 * tween + trigger on unmount. Inline styles are cleared at the end so no layer lingers.
 */
export function SplitTextReveal({
  text,
  as: Tag = 'h2',
  className,
  highlight = [],
  highlightClassName = 'text-primary',
  delay = 0,
  stagger = 0.07,
  start = 'top 85%',
  id,
}: SplitTextRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-word]', {
          yPercent: 110,
          rotate: 2,
          opacity: 0,
          duration: 0.85,
          ease: 'expo.out',
          stagger,
          delay,
          force3D: true,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: ref.current, start, once: true },
        });
      });
      return () => mm.revert();
    },
    // New text (language switch) → revert the old tween/trigger and reveal the new words once.
    { scope: ref, dependencies: [text], revertOnUpdate: true },
  );

  return (
    <Tag ref={ref} id={id} aria-label={text} className={cn('text-balance', className)}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true">
          <span className="-my-[0.18em] inline-block overflow-hidden py-[0.18em] align-baseline">
            <span data-word className={cn('inline-block', highlight.includes(word) && highlightClassName)}>
              {word}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
