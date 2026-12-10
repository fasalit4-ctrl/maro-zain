const isDev = process.env.NODE_ENV !== 'production';

/**
 * Content-Security-Policy.
 * - script-src needs 'unsafe-inline': the App Router streams its RSC payload in inline
 *   <script> tags on statically rendered pages (a nonce would force dynamic rendering).
 *   'unsafe-eval' and ws: are only added for `next dev` (React Refresh / HMR).
 * - style-src needs 'unsafe-inline' for server-rendered style attributes (Framer Motion, next/image).
 * - The only third-party content is the click-to-load Google Maps iframe.
 * - WhatsApp / tel: / Maps links are plain navigations, which CSP does not restrict.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? ' ws: wss:' : ''}`,
  'frame-src https://www.google.com https://maps.google.com',
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
  // Keeps window.open(…) working for the WhatsApp hand-off while isolating this window from others.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  // Ignored by browsers on plain http (local dev); enforced once the site is served over HTTPS.
  ...(isDev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // WebP only: AVIF is ~20% smaller but several times slower to decode on phones and
    // to encode on a cold image cache, which made the menu feel heavy on first scroll.
    formats: ['image/webp'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // Frame URLs carry a ?v=<hash> from data/sequence.json, so they can be cached forever.
        source: '/sequence/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // Order numbers must never be cached by a browser or CDN.
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
};

export default nextConfig;
