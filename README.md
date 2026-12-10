# Marouzine — مارو زين

Scrollytelling landing page + WhatsApp ordering for Marouzine (African cuisine & Kabsa, Laayoune).
Next.js 14 (App Router) · Tailwind CSS · Framer Motion · GSAP ScrollTrigger · Lenis.

## Run

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
```

Canonical / Open Graph URLs use `NEXT_PUBLIC_SITE_URL` when set (custom domain); on Vercel they fall back to the
project's production domain automatically.

Deploy: the repo is a standard Next.js app — `vercel --prod`, or import it in Vercel (framework preset: Next.js).
Optional env vars for a shared order counter: see [Orders](#orders) and `.env.example`.

## Update content

| What | Where |
| --- | --- |
| Phones, hours, address, delivery fee, social links | `lib/site.ts` |
| Dishes, portions, prices, perks (بيصام مجاني / توصيل مجاني / عائلي) — Arabic + French text | `data/menu.ts` |
| Interface copy (Arabic MSA / French) | `lib/i18n/ar.ts`, `lib/i18n/fr.ts` |
| Dish photos | `scripts/process-images.mjs` → `PHOTOS` |
| Hero frame sequence | `assets-src/sequence/*.jpg` |

`assets-src/` (original screenshots and video frames) is kept out of git; its processed outputs are committed
(`public/menu`, `public/sequence`, `data/*.json`), so the site builds without it.

**New dish photo:** put the screenshot in `assets-src/screenshots/`, add a crop entry to `PHOTOS`
(`[left, top, width, height]`, aim for 4:3), run `npm run assets`, then reference its `id` in `data/menu.ts`.
The script crops, upscales, colour-grades, sharpens, adds a soft vignette and writes `public/menu/<id>.webp`
plus a blur placeholder (`data/menu-images.json`).

**New hero video:** export the frames as JPG into `assets-src/sequence/` and run `npm run assets`
(duplicates are removed, edges are feathered into `#050505`, desktop + mobile WebP sets are written to
`public/sequence/`). If that folder is empty, the hero draws an animated fallback instead.

## Languages

- Header toggle **عربي | FR**: Arabic (MSA, `dir="rtl"`) ⇄ French (`dir="ltr"`), no reload. `<html lang/dir>` and the
  page title follow; the choice is saved in `localStorage` (`marouzine:lang:v1`) and shared between open tabs.
- Every string lives in `lib/i18n/ar.ts`; `fr.ts` must have the same shape (TypeScript fails on a missing key).
  Dish names/descriptions/portions are in `data/menu.ts` (`name`/`nameFr`, `description`/`descriptionFr`, `label`/`labelFr`).
- The page is pre-rendered in Arabic; a saved French choice applies right after hydration. The switch runs as a
  React transition (the toggle reacts on the tap's frame; scrolling and animations keep running).
- Use logical utilities (`ms-`/`me-`, `start-`/`end-`, `text-start`) so layouts mirror; for an LTR value
  (phone, Plus Code) that should hug the label's edge in Arabic only, use `rtl:text-end`.

## Orders

- The order drawer builds the WhatsApp message **in the customer's language** and opens `wa.me/<line>`
  (primary or secondary number). French messages keep each dish's Arabic name in brackets for the kitchen.
- **Order number** — assigned automatically when the customer taps «إرسال الطلب عبر واتساب» and written as the
  first line of the message: `Commande #23 (طلب رقم 23)` in Arabic, `Commande #23` in French. It is never shown or
  editable on the site (no test box, no reset button).
  - **Shared counter (recommended for production):** create a free Upstash Redis database and set
    `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV's `KV_REST_API_URL` + `KV_REST_API_TOKEN`)
    as server environment variables. `POST /api/order-number` then hands out one sequence for all customers
    (#1, #2 … #23). Same-origin only, rate-limited per visitor, `no-store`. See `.env.example`.
  - **Without those variables** the route answers 503 and each device keeps its own sequence in `localStorage`
    (every new phone starts at #1). To restart the shared numbering, delete the `marouzine:order-seq` key in Redis.
- Delivery: one flat fee (7 DH) per order, free as soon as the order contains a dish marked «توصيل مجاني».
  Take-away has no fee.
- City label: always `Laayoune — مدينة العيون` in Arabic and `Laayoune — Ville de Laâyoune` in French
  (`CITY` in `lib/site.ts`, `<CityName />` in JSX). Arabic copy says «مدينة العيون» (e.g. «في قلب مدينة العيون»).
- Cart: saved per device (`marouzine:cart:v2`) for 6 hours, mirrored across open tabs. Each dish's "+" badge reads
  only its own cart line (`itemId:variantId` of the selected portion), so it appears for exactly what was added and
  updates or disappears as soon as that line changes in the drawer.

## Performance notes

- Hero frames are downloaded once as compressed blobs and decoded off the main thread (`createImageBitmap`);
  only a window of frames around the scroll position stays decoded (`lib/frameStore.ts`).
- Canvas backing store capped at 1.5× / 2.4 MP; Lenis uses `lerp` (no fixed-duration easing); one light spring.
- Animations use `transform` / `opacity` (and the individual `scale` / `translate` properties) only — no animated
  blur filters, no backdrop blur on phones, no `mix-blend-mode` over moving layers. Sections pause their CSS
  animations while off-screen or when the tab is hidden; everything respects `prefers-reduced-motion`.
- Judge smoothness on `npm run build && npm start`; `npm run dev` is much slower by design.

## Security

- Security headers (CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, COOP, HSTS) in `next.config.mjs`.
- Customer input is bounded and stripped of control / bidi characters as it is typed and cleaned again before the
  message is built (`lib/sanitize.ts`); the WhatsApp text is URL-encoded with `encodeURIComponent`.
- All `target="_blank"` links use `rel="noopener noreferrer"`; the Google Maps iframe is sandboxed and click-to-load.

## Structure

```
app/                 layout (fonts, metadata, schema.org), page, global tokens (globals.css)
components/
  DishScrollCanvas   400vh sticky canvas, frame preloader, camera pans, 4 story beats
  MenuSection        categories, search (Arabic/French), quick filters, dish grid
  menu/DishCard      portion picker, "+" with exact per-portion quantity badge
  i18n/              LanguageProvider (locale, html lang/dir), LanguageSwitcher (header toggle)
  OrderSummaryBar    floating bag/total bar with call + WhatsApp
  OrderDrawer        cart, delivery/take-away, customer form, WhatsApp launcher (lazy-loaded)
  CityName           "Laayoune — مدينة العيون" / "Laayoune — Ville de Laâyoune" label (bidi-safe)
  InfoSection        live open/closed status (Africa/Casablanca), hours, map, phones, socials
  motion/            LenisProvider, SplitTextReveal, BlurText, Reveal, ShimmerBadge, AmbientBackdrop
app/api/order-number shared order counter (Upstash Redis REST)
data/                menu + generated asset manifests
lib/                 i18n dictionaries, pricing, WhatsApp message, order counter, sanitising, frame cache, hours, search
scripts/             asset pipeline (sharp)
assets-src/          original screenshots and video frames (not served)
```
