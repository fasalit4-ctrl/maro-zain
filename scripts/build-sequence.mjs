/**
 * Builds the scroll-synced hero sequence.
 *
 *   assets-src/sequence/*.jpg  →  public/sequence/{desktop,mobile}/frame_<i>.webp
 *                              →  data/sequence.json (frame count + cache-busting version)
 *
 * - Drops byte-identical consecutive frames (the GIF export duplicates ~1 in 7).
 * - Feathers every edge into the page void (#050505) so the canvas has no visible border.
 *
 * Run: npm run assets   (or: node scripts/build-sequence.mjs)
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets-src', 'sequence');
const OUT = path.join(ROOT, 'public', 'sequence');
const MANIFEST = path.join(ROOT, 'data', 'sequence.json');

const VOID = { r: 5, g: 5, b: 5 };
const VARIANTS = [
  { name: 'desktop', width: 1280, quality: 74 },
  { name: 'mobile', width: 1024, quality: 64 },
];

/** RGBA overlay: transparent centre, solid void at the edges (smoothstep falloff). */
function edgeFeather(width, height) {
  const fx = Math.round(width * 0.075);
  const fy = Math.round(height * 0.11);
  const buf = Buffer.alloc(width * height * 4);
  const smooth = (t) => {
    const c = Math.min(1, Math.max(0, t));
    return c * c * (3 - 2 * c);
  };
  for (let y = 0; y < height; y++) {
    const sy = smooth(Math.min(y, height - 1 - y) / fy);
    for (let x = 0; x < width; x++) {
      const sx = smooth(Math.min(x, width - 1 - x) / fx);
      const i = (y * width + x) * 4;
      buf[i] = VOID.r;
      buf[i + 1] = VOID.g;
      buf[i + 2] = VOID.b;
      buf[i + 3] = Math.round((1 - sx * sy) * 255);
    }
  }
  return sharp(buf, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

async function main() {
  const files = (await fs.readdir(SRC))
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  if (files.length === 0) throw new Error(`No frames found in ${SRC}`);

  // 1. De-duplicate consecutive identical frames.
  const unique = [];
  let prevHash = '';
  for (const f of files) {
    const bytes = await fs.readFile(path.join(SRC, f));
    const hash = createHash('sha1').update(bytes).digest('hex');
    if (hash !== prevHash) unique.push({ file: f, bytes });
    prevHash = hash;
  }

  const meta = await sharp(unique[0].bytes).metadata();
  const srcW = meta.width ?? 1280;
  const srcH = meta.height ?? 720;

  await fs.rm(OUT, { recursive: true, force: true });
  const version = createHash('sha1');
  const sizes = {};

  for (const variant of VARIANTS) {
    const dir = path.join(OUT, variant.name);
    await fs.mkdir(dir, { recursive: true });
    const height = Math.round((variant.width / srcW) * srcH);
    // sharp resizes before compositing, so the feather mask is built at the output size.
    const feather = await edgeFeather(variant.width, height);
    let total = 0;
    for (let i = 0; i < unique.length; i++) {
      const out = await sharp(unique[i].bytes)
        .resize(variant.width, height, { kernel: 'lanczos3' })
        .composite([{ input: feather }])
        .webp({ quality: variant.quality, effort: 5, smartSubsample: true })
        .toBuffer();
      await fs.writeFile(path.join(dir, `frame_${i}.webp`), out);
      version.update(out);
      total += out.length;
    }
    sizes[variant.name] = { width: variant.width, height, totalKB: Math.round(total / 1024) };
  }

  const manifest = {
    frameCount: unique.length,
    sourceFrames: files.length,
    background: '#050505',
    version: version.digest('hex').slice(0, 10),
    variants: {
      desktop: { path: '/sequence/desktop', width: sizes.desktop.width, height: sizes.desktop.height },
      mobile: { path: '/sequence/mobile', width: sizes.mobile.width, height: sizes.mobile.height },
    },
  };
  await fs.mkdir(path.dirname(MANIFEST), { recursive: true });
  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

  console.log(
    `sequence: ${files.length} source → ${unique.length} unique frames | ` +
      Object.entries(sizes)
        .map(([k, v]) => `${k} ${v.width}x${v.height} ${(v.totalKB / 1024).toFixed(2)}MB`)
        .join(' | '),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
