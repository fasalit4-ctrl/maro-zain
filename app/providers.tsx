'use client';

import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/cart/CartProvider';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import { LenisProvider } from '@/components/motion/LenisProvider';

/**
 * LazyMotion + `m` components keep Framer Motion's footprint small (domAnimation feature set);
 * `strict` throws if a full `motion.*` component slips in. reducedMotion="user" honours the OS setting.
 * LanguageProvider sits outside the cart so announcements and the WhatsApp message use the active language.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <LanguageProvider>
          <LenisProvider>
            <CartProvider>{children}</CartProvider>
          </LenisProvider>
        </LanguageProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
