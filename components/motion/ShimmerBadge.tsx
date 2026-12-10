import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'primary' | 'hibiscus' | 'success' | 'neutral';

const TONES: Record<Tone, string> = {
  primary: 'border-primary/30 bg-primary/10 text-primary-soft',
  hibiscus: 'border-hibiscus-soft/30 bg-hibiscus/15 text-hibiscus-soft',
  success: 'border-success/30 bg-success/10 text-success',
  neutral: 'border-white/10 bg-white/[0.06] text-white/80',
};

interface ShimmerBadgeProps {
  children: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  shimmer?: boolean;
  className?: string;
}

/** Pill label with an optional light sweep — for promos, status and section eyebrows. */
export function ShimmerBadge({ children, icon, tone = 'primary', shimmer = true, className }: ShimmerBadgeProps) {
  return (
    <span
      className={cn(
        'relative inline-flex items-center gap-1.5 overflow-hidden rounded-pill border px-3 py-1 text-xs font-semibold leading-5',
        TONES[tone],
        className,
      )}
    >
      {icon ? <span aria-hidden="true" className="-ms-0.5 inline-flex shrink-0">{icon}</span> : null}
      <span className="relative">{children}</span>
      {shimmer ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent motion-reduce:hidden"
        />
      ) : null}
    </span>
  );
}
