/**
 * Turns raw screenshots (Instagram posts, ordering-app modals) into clean menu photography.
 *
 *   assets-src/screenshots/*.png + assets-src/sequence/*.jpg
 *     → public/menu/<id>.webp        (4:3, graded, sharpened, soft vignette)
 *     → public/brand/logo.png|webp   (circular cut-out with real alpha)
 *     → app/icon.png, app/apple-icon.png, app/opengraph-image.jpg
 *     → data/menu-images.json        (src, size, tiny blur placeholder per photo)
 *
 * Adding a dish photo later = add one entry to PHOTOS below and run `npm run assets`.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets-src');
const PUBLIC = path.join(ROOT, 'public');
const VOID = '#050505';
const MAX_WIDTH = 880;

/**
 * crop: [left, top, width, height] in source pixels (aim for 4:3).
 * padTo: widen a narrow crop to 4:3 by feathering it onto the void colour.
 */
const PHOTOS = [
  { id: 'maro-hout-full', src: 'sequence/ezgif-frame-112.jpg', crop: [200, 50, 880, 660], alt: 'مارو والحوت مع كأس عصير بيصام' },
  { id: 'maro-hout-half', src: 'screenshots/17.png', crop: [62, 114, 360, 270], alt: 'نصف ماكلة مارو والحوت' },
  { id: 'maro-coreen', src: 'screenshots/18.png', crop: [225, 84, 331, 248], alt: 'مارو كوريين بقطعة حوت مشوية وليمون' },
  { id: 'tabsil-6', src: 'screenshots/07.png', crop: [92, 87, 409, 307], alt: 'طبسيل مارو والحوت لستة أشخاص' },
  { id: 'maro-family', src: 'screenshots/19.png', crop: [100, 77, 380, 285], alt: 'صينية مارو والحوت العائلية' },
  { id: 'kabsa-plate', src: 'screenshots/03.png', crop: [138, 432, 380, 285], alt: 'كبسة دجاج بالأرز المتبل واللوز' },
  { id: 'kabsa-1', src: 'screenshots/09.png', crop: [192, 196, 250, 188], alt: 'كبسة بفخذ دجاج واحد' },
  { id: 'kabsa-2', src: 'screenshots/16.png', crop: [240, 199, 212, 159], alt: 'كبسة بفخذين دجاج' },
  { id: 'kabsa-3', src: 'screenshots/15.png', crop: [254, 210, 230, 172], alt: 'كبسة بثلاثة أفخاذ دجاج' },
  { id: 'basmati-plain', src: 'screenshots/10.png', crop: [188, 206, 216, 162], alt: 'أرز بسمتي متبل بدون دجاج' },
  { id: 'bissam', src: 'sequence/ezgif-frame-112.jpg', crop: [828, 95, 452, 510], padTo: [680, 510], alt: 'كأس عصير بيصام بالثلج والليمون' },
  { id: 'yassa', src: 'screenshots/05.png', crop: [40, 266, 496, 372], alt: 'طبق ياسا بالدجاج والبصل' },
  { id: 'kej-maro', src: 'screenshots/04.png', crop: [98, 430, 410, 308], alt: 'كج مارو، أرز بالدجاج والخضر' },
];

const LOGO = { src: 'screenshots/12.png', cx: 126.5, cy: 127.5, r: 74 };

const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

const vignette = (w, h) =>
  svg(
    w,
    h,
    `<defs><radialGradient id="v" cx="50%" cy="46%" r="72%">
      <stop offset="55%" stop-color="${VOID}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${VOID}" stop-opacity="0.5"/>
    </radialGradient></defs><rect width="100%" height="100%" fill="url(#v)"/>`,
  );

/** Narrow crop → 4:3 canvas: horizontal alpha feather so the crop melts into the void. */
async function padToCanvas(buf, cropW, cropH, [W, H]) {
  const feather = Math.round(cropW * 0.12);
  const mask = svg(
    cropW,
    cropH,
    `<defs><linearGradient id="m" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="${feather / cropW}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="${1 - feather / cropW}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#m)"/>`,
  );
  const faded = await sharp(buf).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  return sharp({ create: { width: W, height: H, channels: 3, background: '#070707' } })
    .composite([{ input: faded, left: Math.round((W - cropW) / 2), top: Math.round((H - cropH) / 2) }])
    .png()
    .toBuffer();
}

async function processPhoto(photo) {
  const [left, top, width, height] = photo.crop;
  let buf = await sharp(path.join(SRC, photo.src)).removeAlpha().extract({ left, top, width, height }).toBuffer();
  let w = width;
  let h = height;
  if (photo.padTo) {
    buf = await padToCanvas(buf, width, height, photo.padTo);
    [w, h] = photo.padTo;
  }

  // Upscale small screenshot crops 2x (capped), then restore micro-contrast.
  const outW = Math.min(MAX_WIDTH, Math.round(w * 2));
  const outH = Math.round((outW / w) * h);

  const graded = await sharp(buf)
    .resize(outW, outH, { kernel: 'lanczos3' })
    .modulate({ saturation: 1.08, brightness: 1.01 })
    .linear(1.05, -4)
    .sharpen({ sigma: 0.9, m1: 0.6, m2: 2.2 })
    .composite([{ input: vignette(outW, outH) }])
    .toBuffer();

  const file = path.join(PUBLIC, 'menu', `${photo.id}.webp`);
  await sharp(graded).webp({ quality: 80, effort: 6 }).toFile(file);

  const tiny = await sharp(graded).resize(16, 12, { fit: 'cover' }).webp({ quality: 40 }).toBuffer();
  return {
    id: photo.id,
    src: `/menu/${photo.id}.webp`,
    width: outW,
    height: outH,
    alt: photo.alt,
    blurDataURL: `data:image/webp;base64,${tiny.toString('base64')}`,
  };
}

async function processLogo() {
  const { cx, cy, r } = LOGO;
  const size = Math.ceil(r * 2);
  const left = Math.round(cx - r);
  const top = Math.round(cy - r);
  const crop = await sharp(path.join(SRC, LOGO.src)).removeAlpha().extract({ left, top, width: size, height: size }).toBuffer();

  const OUT = 320;
  const upscaled = await sharp(crop).resize(OUT, OUT, { kernel: 'lanczos3' }).sharpen({ sigma: 0.7 }).toBuffer();
  const circle = svg(OUT, OUT, `<circle cx="${OUT / 2}" cy="${OUT / 2}" r="${OUT / 2 - 3}" fill="#fff"/>`);
  const logo = await sharp(upscaled).ensureAlpha().composite([{ input: circle, blend: 'dest-in' }]).png().toBuffer();

  await fs.mkdir(path.join(PUBLIC, 'brand'), { recursive: true });
  await sharp(logo).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC, 'brand', 'logo.png'));
  await sharp(logo).webp({ quality: 88, alphaQuality: 100 }).toFile(path.join(PUBLIC, 'brand', 'logo.webp'));

  // Favicon (transparent) + Apple touch icon (opaque void background, iOS ignores alpha).
  await sharp(logo).resize(256, 256).png().toFile(path.join(ROOT, 'app', 'icon.png'));
  const apple = await sharp(logo).resize(150, 150).toBuffer();
  await sharp({ create: { width: 180, height: 180, channels: 4, background: VOID } })
    .composite([{ input: apple, left: 15, top: 15 }])
    .png()
    .toFile(path.join(ROOT, 'app', 'apple-icon.png'));
  return logo;
}

async function processOpenGraph(logo) {
  const W = 1200;
  const H = 630;
  const hero = await sharp(path.join(SRC, 'sequence', 'ezgif-frame-112.jpg'))
    .resize(W, H, { fit: 'cover', position: 'centre' })
    .modulate({ saturation: 1.06 })
    .toBuffer();
  const fade = svg(
    W,
    H,
    `<defs><linearGradient id="f" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="${VOID}" stop-opacity="0.55"/>
      <stop offset="0.35" stop-color="${VOID}" stop-opacity="0"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#f)"/>`,
  );
  const badge = await sharp(logo).resize(132, 132).toBuffer();
  await sharp(hero)
    .composite([{ input: fade }, { input: badge, left: W - 132 - 40, top: 32 }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(ROOT, 'app', 'opengraph-image.jpg'));
}

async function main() {
  await fs.rm(path.join(PUBLIC, 'menu'), { recursive: true, force: true });
  await fs.mkdir(path.join(PUBLIC, 'menu'), { recursive: true });

  const images = {};
  for (const photo of PHOTOS) {
    const meta = await processPhoto(photo);
    images[photo.id] = meta;
  }
  await fs.writeFile(path.join(ROOT, 'data', 'menu-images.json'), JSON.stringify(images, null, 2) + '\n');

  const logo = await processLogo();
  await processOpenGraph(logo);

  console.log(`images: ${PHOTOS.length} menu photos, logo, icons, og image`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
