'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

interface AmbientBackdropProps {
  /** Which warm glow leads: saffron (menu) or hibiscus (info / Bissam). */
  tone?: 'saffron' | 'hibiscus';
  className?: string;
}

/**
 * Atmospheric layer: two drifting radial glows, a masked hairline grid and film grain.
 *
 * Performance notes:
 * - The glows are pre-blurred gradients moved with transform only (own compositor layers).
 * - Grain uses normal blending: `mix-blend-mode` forced the browser to re-blend the whole
 *   section every frame the glows moved. It is skipped on small screens, where it is invisible anyway.
 * - `contain: strict` keeps the layer's paint isolated from the content above it.
 * - The parent section gets data-anim="paused" while off-screen or when the tab is hidden,
 *   which pauses every CSS animation inside it (glows, shimmer badges, status dots).
 */
export function AmbientBackdrop({ tone = 'saffron', className }: AmbientBackdropProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    let inView = false;
    const update = () => {
      host.dataset.anim = inView && document.visibilityState === 'visible' ? 'running' : 'paused';
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting;
      update();
    });
    io.observe(host);
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
      delete host.dataset.anim;
    };
  }, []);

  const lead = tone === 'saffron' ? 'var(--primary)' : 'var(--hibiscus)';
  const second = tone === 'saffron' ? 'var(--hibiscus)' : 'var(--primary)';

  return (
    <div ref={ref} aria-hidden="true" className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden [contain:strict]', className)}>
      <div
        className="absolute -top-[20%] right-[-10%] h-[70vmax] w-[70vmax] animate-drift rounded-full opacity-[0.16] will-change-transform"
        style={{ background: `radial-gradient(closest-side, rgb(${lead}) 0%, rgb(${lead} / 0.35) 45%, transparent 100%)` }}
      />
      <div
        className="absolute -bottom-[25%] left-[-15%] h-[60vmax] w-[60vmax] animate-drift-slow rounded-full opacity-[0.1] will-change-transform"
        style={{ background: `radial-gradient(closest-side, rgb(${second}) 0%, rgb(${second} / 0.3) 50%, transparent 100%)` }}
      />
      <div className="bg-hairline-grid absolute inset-0 opacity-[0.35]" />
      <div className="bg-grain absolute inset-0 hidden opacity-[0.035] md:block" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-void to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-void to-transparent" />
    </div>
  );
}
