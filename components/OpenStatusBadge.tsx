'use client';

import { cn } from '@/lib/cn';
import { useOpenStatus } from '@/lib/hooks';

interface OpenStatusBadgeProps {
  className?: string;
  /** Show the secondary line ("مفتوح حتى 23:30"). */
  withDetail?: boolean;
  size?: 'sm' | 'md';
}

/** Live "مفتوح / مغلق" pill — colour is always paired with a text label. */
export function OpenStatusBadge({ className, withDetail = false, size = 'sm' }: OpenStatusBadgeProps) {
  const status = useOpenStatus();

  if (!status) {
    return (
      <span
        aria-hidden="true"
        className={cn('inline-block animate-pulse rounded-pill bg-white/[0.06]', size === 'sm' ? 'h-7 w-24' : 'h-9 w-36', className)}
      />
    );
  }

  const tone = status.isOpen ? (status.closingSoon ? 'amber' : 'open') : 'closed';
  const dot = tone === 'open' ? 'bg-success' : tone === 'amber' ? 'bg-primary' : 'bg-hibiscus-soft';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-pill border font-semibold',
        size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm',
        tone === 'open' && 'border-success/30 bg-success/10 text-success',
        tone === 'amber' && 'border-primary/30 bg-primary/10 text-primary-soft',
        tone === 'closed' && 'border-hibiscus-soft/30 bg-hibiscus/10 text-hibiscus-soft',
        className,
      )}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {status.isOpen ? <span className={cn('absolute inline-flex h-full w-full animate-pulse-dot rounded-full', dot)} /> : null}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', dot)} />
      </span>
      <span>{status.label}</span>
      {withDetail && status.detail ? <span className="font-normal opacity-80">· {status.detail}</span> : null}
    </span>
  );
}
