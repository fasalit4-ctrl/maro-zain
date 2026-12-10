'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useCart } from './cart/CartProvider';

const OrderDrawer = dynamic(() => import('./OrderDrawer'), { ssr: false });

/**
 * The order drawer (form, validation, WhatsApp builder) is code-split: it is prefetched
 * when the browser is idle and mounted the first time the visitor opens their order.
 */
export function OrderDrawerLazy() {
  const { isOpen } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isOpen) setMounted(true);
  }, [isOpen]);

  useEffect(() => {
    const prefetch = () => void import('./OrderDrawer');
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 2500);
    return () => clearTimeout(id);
  }, []);

  return mounted ? <OrderDrawer /> : null;
}
