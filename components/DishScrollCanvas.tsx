'use client';

import { m, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { ArrowDown, Bike, Flame, Leaf, MapPin, Snowflake, Sparkles, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import sequence from '@/data/sequence.json';
import { cn } from '@/lib/cn';
import { FrameStore, frameBudget } from '@/lib/frameStore';
import { otherLocale } from '@/lib/i18n';
import { PHONES, SITE, waHref } from '@/lib/site';
import { CityName } from './CityName';
import { useLocale } from './i18n/LanguageProvider';
import { WhatsAppIcon } from './icons/BrandIcons';
import { ShimmerBadge } from './motion/ShimmerBadge';
import { useSmoothScroll } from './motion/LenisProvider';

/* ───────────────────────── Sequence & camera config ───────────────────────── */

/** Camera space = source frame pixels. Every variant (desktop/mobile) is drawn into it. */
const FRAME_W = 1280;
const FRAME_H = 720;
/** The dish is complete at 90% scroll, so it rests under the final call-to-action. */
const FRAME_END = 0.9;
const LOAD_CONCURRENCY = 6;
const VOID = '#050505';
/**
 * Canvas backing store limits. The source frames are 1280×720 (desktop) / 1024×576 (mobile), so
 * a backing store beyond ~1.5× CSS pixels adds no detail — it only multiplies the pixels filled
 * per scroll frame (a 1440×900 screen at DPR 2 was 5.2 MP per frame; now ≤ 2.4 MP).
 */
const MAX_BACKING_DPR = 1.5;
const MAX_BACKING_PIXELS = 2_400_000;
/** Light smoothing on top of Lenis: hides frame stepping without the ~1 s trailing lag of a soft spring. */
const PROGRESS_SPRING = { stiffness: 300, damping: 40, restDelta: 0.001 };

type RenderMode = 'loading' | 'sequence' | 'fallback';
type VariantName = keyof typeof sequence.variants;

/** fx/fy: point in the frame · sx/sy: where it lands on screen (0–1) · z: zoom over "fit". */
interface CameraKey {
  p: number;
  fx: number;
  fy: number;
  sx: number;
  sy: number;
  z: number;
}

// Landscape: headline above the plate → plate slides right (copy on the left) → glass slides left (copy on the right) → full dish.
const LANDSCAPE: CameraKey[] = [
  { p: 0, fx: 640, fy: 400, sx: 0.5, sy: 0.66, z: 0.84 },
  { p: 0.16, fx: 640, fy: 400, sx: 0.5, sy: 0.66, z: 0.86 },
  { p: 0.27, fx: 520, fy: 405, sx: 0.64, sy: 0.53, z: 1.1 },
  { p: 0.45, fx: 520, fy: 405, sx: 0.64, sy: 0.53, z: 1.15 },
  { p: 0.53, fx: 935, fy: 380, sx: 0.36, sy: 0.52, z: 1.2 },
  { p: 0.7, fx: 935, fy: 380, sx: 0.36, sy: 0.52, z: 1.24 },
  { p: 0.79, fx: 645, fy: 380, sx: 0.5, sy: 0.4, z: 0.88 },
  { p: 1, fx: 645, fy: 380, sx: 0.5, sy: 0.4, z: 0.86 },
];

// Portrait phones: frame is a band; the camera zooms onto the plate, then the glass. Copy sits below.
const PORTRAIT: CameraKey[] = [
  { p: 0, fx: 600, fy: 420, sx: 0.5, sy: 0.62, z: 1.25 },
  { p: 0.16, fx: 600, fy: 420, sx: 0.5, sy: 0.62, z: 1.25 },
  { p: 0.27, fx: 515, fy: 410, sx: 0.5, sy: 0.4, z: 1.55 },
  { p: 0.45, fx: 515, fy: 410, sx: 0.5, sy: 0.4, z: 1.6 },
  { p: 0.53, fx: 940, fy: 370, sx: 0.5, sy: 0.4, z: 1.85 },
  { p: 0.7, fx: 940, fy: 370, sx: 0.5, sy: 0.4, z: 1.9 },
  { p: 0.79, fx: 642, fy: 390, sx: 0.5, sy: 0.38, z: 1.04 },
  { p: 1, fx: 642, fy: 390, sx: 0.5, sy: 0.38, z: 1.02 },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function sampleCamera(keys: CameraKey[], p: number): CameraKey {
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;
  if (p <= first.p) return first;
  if (p >= last.p) return last;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (p >= a.p && p <= b.p) {
      const t = smoothstep(a.p, b.p, p);
      const mix = (x: number, y: number) => x + (y - x) * t;
      return { p, fx: mix(a.fx, b.fx), fy: mix(a.fy, b.fy), sx: mix(a.sx, b.sx), sy: mix(a.sy, b.sy), z: mix(a.z, b.z) };
    }
  }
  return last;
}

/** Empty plate in frame 0: rim-to-rim height (frame px, incl. shadow) and vertical centre. */
const PLATE_H = 430;
const PLATE_CY = 426;

/**
 * Opening shot fitted to the real layout: the plate sits in the band between the bottom of the
 * headline block (measured from the DOM) and the scroll cue, so short laptop screens never put
 * the white plate behind the headline copy.
 */
function introKey(base: CameraKey, W: number, H: number, fit: number, textBottom: number, portrait: boolean): CameraKey {
  if (!textBottom) return base;
  const top = textBottom + H * 0.03;
  const bottom = H * (portrait ? 0.88 : 0.93);
  const avail = Math.max(H * 0.22, bottom - top);
  const s = Math.min(fit * base.z, avail / PLATE_H);
  const centerY = top + Math.min(avail, PLATE_H * s) / 2;
  return { ...base, fy: PLATE_CY, sy: centerY / H, z: s / fit };
}

/** Coarse-to-fine order: first & last frame, then every 8th, 4th, 2nd… so scrubbing works early. */
function buildLoadOrder(count: number) {
  const order: number[] = [];
  const seen = new Set<number>([0]);
  const push = (i: number) => {
    if (i >= 0 && i < count && !seen.has(i)) {
      seen.add(i);
      order.push(i);
    }
  };
  push(count - 1);
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < count; i += step) push(i);
  return order;
}

function chooseVariant(): VariantName {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'mobile';
  return window.innerWidth < 768 || Math.min(window.innerWidth, window.innerHeight) < 520 ? 'mobile' : 'desktop';
}

/** Drawn stand-in used when /public/sequence has no frames (or they fail to load). */
function drawFallback(ctx: CanvasRenderingContext2D, p: number) {
  const glow = ctx.createRadialGradient(640, 380, 40, 640, 380, 640);
  glow.addColorStop(0, 'rgba(249,115,22,0.16)');
  glow.addColorStop(1, 'rgba(5,5,5,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FRAME_W, FRAME_H);

  const circle = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  };
  // Plate
  ctx.fillStyle = '#e9e4dc';
  circle(510, 380, 285);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.1)';
  ctx.lineWidth = 3;
  circle(510, 380, 248);
  ctx.stroke();
  // Rice mound grows in
  const rice = smoothstep(0.12, 0.45, p);
  if (rice > 0) {
    const g = ctx.createRadialGradient(510, 380, 10, 510, 380, 225 * rice);
    g.addColorStop(0, '#c98a3c');
    g.addColorStop(1, '#8f5420');
    ctx.fillStyle = g;
    circle(510, 380, 225 * rice);
    ctx.fill();
  }
  // Fish & vegetables land
  const top = smoothstep(0.3, 0.58, p);
  if (top > 0) {
    ctx.globalAlpha = top;
    ctx.fillStyle = '#5b3a22';
    ctx.beginPath();
    ctx.ellipse(500, 372 - (1 - top) * 120, 150, 52, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0702a';
    ctx.beginPath();
    ctx.ellipse(600, 430 - (1 - top) * 160, 95, 18, -0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d6322a';
    circle(430, 470 - (1 - top) * 140, 20);
    ctx.fill();
    ctx.fillStyle = '#a5d66a';
    circle(360, 300 - (1 - top) * 180, 36);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Bissam glass fills up
  const fill = smoothstep(0.45, 0.75, p);
  const h = 395 * fill;
  const liquid = ctx.createLinearGradient(0, 575 - h, 0, 575);
  liquid.addColorStop(0, '#c0182f');
  liquid.addColorStop(1, '#4e0613');
  ctx.fillStyle = liquid;
  ctx.fillRect(872, 575 - h, 156, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(865, 150, 170, 432, 16);
  else ctx.rect(865, 150, 170, 432);
  ctx.stroke();
}

/* ───────────────────────── Text beats ───────────────────────── */

function useBeat(progress: MotionValue<number>, start: number, end: number, holdFromStart = false) {
  const fade = 0.05;
  const input = holdFromStart ? [0, end - fade, end] : [start, start + fade, end - fade, end];
  const opacity = useTransform(progress, input, holdFromStart ? [1, 1, 0] : [0, 1, 1, 0]);
  const y = useTransform(progress, input, holdFromStart ? [0, 0, -20] : [24, 0, 0, -20]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.6 ? 'auto' : 'none'));
  return { opacity, y, pointerEvents };
}

function Beat({
  progress,
  range,
  hold,
  className,
  innerClassName,
  innerRef,
  children,
}: {
  innerRef?: Ref<HTMLDivElement>;
  progress: MotionValue<number>;
  range: [number, number];
  hold?: boolean;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  const style = useBeat(progress, range[0], range[1], hold);
  return (
    <div className={cn('pointer-events-none absolute', className)}>
      <m.div ref={innerRef} style={style} className={cn('will-change-transform', innerClassName)}>
        {children}
      </m.div>
    </div>
  );
}

function BeatChip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-pill border border-white/10 bg-void/55 px-3 py-1 text-xs font-medium text-white/80">
      <span aria-hidden="true" className="text-primary-soft">
        {icon}
      </span>
      {children}
    </li>
  );
}

/* ───────────────────────── Component ───────────────────────── */

export function DishScrollCanvas() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const storeRef = useRef<FrameStore | null>(null);
  /** Frame the sequence should show now, and the frame actually on the canvas. */
  const targetFrameRef = useRef(0);
  const drawnFrameRef = useRef(-1);
  const modeRef = useRef<RenderMode>('loading');
  const rafRef = useRef(0);
  const cueRef = useRef<HTMLDivElement>(null);
  const introTextRef = useRef<HTMLDivElement>(null);
  /** Bottom edge of the opening headline block, in canvas (device) pixels. */
  const introBottomRef = useRef(0);

  const [mode, setMode] = useState<RenderMode>('loading');
  const [loadingDone, setLoadingDone] = useState(false);
  /** 0–1 download progress as a MotionValue: the preloader updates without re-rendering the hero. */
  const loaded = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const { scrollTo } = useSmoothScroll();
  const { t, locale } = useLocale();
  const alt = otherLocale(locale);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const smoothed = useSpring(scrollYProgress, PROGRESS_SPRING);
  const progress = reduceMotion ? scrollYProgress : smoothed;
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const draw = useCallback(() => {
    rafRef.current = 0;
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const p = clamp01(progressRef.current.get());

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, W, H);

    const portrait = W / H < 0.9;
    const keys = portrait ? PORTRAIT : LANDSCAPE;
    const fit = portrait ? W / 900 : Math.min(W / FRAME_W, H / FRAME_H);
    const intro = introKey(keys[0]!, W, H, fit, introBottomRef.current, portrait);
    const cam = sampleCamera([{ ...intro, p: keys[0]!.p }, { ...intro, p: keys[1]!.p }, ...keys.slice(2)], p);
    const s = fit * cam.z;
    const dx = cam.sx * W - cam.fx * s;
    const dy = cam.sy * H - cam.fy * s;

    if (modeRef.current === 'fallback') {
      ctx.setTransform(s, 0, 0, s, dx, dy);
      drawFallback(ctx, p);
      return;
    }

    const store = storeRef.current;
    if (!store) return;
    const target = Math.round(clamp01(p / FRAME_END) * (store.count - 1));
    targetFrameRef.current = target;
    store.setFocus(target);
    // Nearest decoded frame (prefers the one just before, so motion never jumps ahead).
    const frame = store.nearest(target);
    if (!frame) return;
    ctx.drawImage(frame.source, dx, dy, FRAME_W * s, FRAME_H * s);
    drawnFrameRef.current = frame.index;
  }, []);

  const requestDraw = useCallback(() => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(draw);
  }, [draw]);

  useMotionValueEvent(progress, 'change', requestDraw);

  // Canvas sizing (DPR capped at 2) — redraw synchronously so a resize never flashes empty.
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    ctxRef.current = canvas.getContext('2d', { alpha: false });
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.max(
        0.5,
        Math.min(window.devicePixelRatio || 1, MAX_BACKING_DPR, Math.sqrt(MAX_BACKING_PIXELS / Math.max(1, rect.width * rect.height))),
      );
      const intro = introTextRef.current?.getBoundingClientRect();
      introBottomRef.current = intro ? Math.max(0, intro.bottom - rect.top) * dpr : 0;
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        const ctx = ctxRef.current;
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          // Bilinear: the frames are only upscaled slightly; 'high' (bicubic) costs far more per frame.
          ctx.imageSmoothingQuality = 'medium';
        }
      }
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    if (introTextRef.current) ro.observe(introTextRef.current);
    resize();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      ctxRef.current = null;
    };
  }, [draw]);

  // Download the sequence (coarse-to-fine) and decode frames on demand (graceful fallback when frames are missing).
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const count = sequence.frameCount;
    const setRenderMode = (next: RenderMode) => {
      if (modeRef.current === next) return;
      modeRef.current = next;
      setMode(next);
      requestDraw();
    };
    const finish = () => {
      loaded.set(1);
      setLoadingDone(true);
    };

    if (!count) {
      setRenderMode('fallback');
      finish();
      return;
    }

    const variantName = chooseVariant();
    const variant = sequence.variants[variantName];
    const store = new FrameStore(
      count,
      frameBudget(variant.width, variant.height, count, variantName === 'mobile'),
      (index) => {
        if (cancelled) return;
        if (modeRef.current === 'loading') setRenderMode('sequence');
        // Redraw only when the new frame is closer to the target than what is on screen.
        const target = targetFrameRef.current;
        if (drawnFrameRef.current < 0 || Math.abs(index - target) < Math.abs(drawnFrameRef.current - target)) requestDraw();
      },
      (index) => {
        if (!cancelled && index === 0 && modeRef.current === 'loading') {
          setRenderMode('fallback');
          finish();
        }
      },
    );
    storeRef.current = store;

    const fetchFrame = async (i: number) => {
      const res = await fetch(`${variant.path}/frame_${i}.webp?v=${sequence.version}`, {
        signal: controller.signal,
        ...(i === 0 ? { priority: 'high' as const } : {}),
      });
      if (!res.ok) throw new Error(`frame ${i}: ${res.status}`);
      return res.blob();
    };

    let settled = 0;
    const markSettled = () => {
      settled += 1;
      loaded.set(settled / count);
      if (settled === count) finish();
    };

    (async () => {
      try {
        store.addBlob(0, await fetchFrame(0));
      } catch {
        if (cancelled) return;
        setRenderMode('fallback');
        finish();
        return;
      }
      if (cancelled) return;
      markSettled();
      const queue = buildLoadOrder(count);
      let cursor = 0;
      const worker = async () => {
        while (!cancelled && cursor < queue.length) {
          const next = queue[cursor++];
          if (next === undefined) continue;
          try {
            const blob = await fetchFrame(next);
            if (!cancelled) store.addBlob(next, blob);
          } catch {
            /* a missing frame is skipped; its neighbours are drawn instead */
          }
          if (!cancelled) markSettled();
        }
      };
      await Promise.all(Array.from({ length: LOAD_CONCURRENCY }, worker));
    })();

    // Free decoded frames while the hero is far off-screen (e.g. while browsing the menu).
    const section = sectionRef.current;
    const io = section
      ? new IntersectionObserver(([entry]) => store.setActive(!!entry?.isIntersecting), { rootMargin: '50% 0px' })
      : null;
    if (section) io?.observe(section);

    return () => {
      cancelled = true;
      controller.abort();
      io?.disconnect();
      store.dispose();
      storeRef.current = null;
      drawnFrameRef.current = -1;
    };
  }, [requestDraw, loaded]);

  /* Overlay motion values */
  const cueOpacity = useTransform(progress, [0, 0.06, 0.1], [1, 1, 0]);
  const railScale = useTransform(progress, [0, 1], [0, 1]);
  const loadedText = useTransform(loaded, (v) => `${Math.round(v * 100)}%`);

  // The looping scroll cue stops animating once it has faded out.
  useMotionValueEvent(progress, 'change', (v) => {
    const cue = cueRef.current;
    const next = v < 0.12 ? 'running' : 'paused';
    if (cue && cue.dataset.anim !== next) cue.dataset.anim = next;
  });

  /** Keyboard users tabbing into the final beat: bring that part of the story on screen. */
  const revealFinalBeat = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const travel = section.offsetHeight - window.innerHeight;
    if (progressRef.current.get() < 0.78) scrollTo(top + travel * 0.86, { offset: 0, immediate: true });
  }, [scrollTo]);

  const loading = mode === 'loading' || !loadingDone;

  return (
    <section ref={sectionRef} aria-label={t.hero.sectionLabel} className="relative h-[400vh] bg-void">
      <div ref={stageRef} className="sticky top-0 h-svh w-full overflow-hidden">
        {/* Placeholder glow while the first frame decodes */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 transition-opacity duration-700',
            mode === 'loading' ? 'opacity-100' : 'opacity-0',
          )}
          style={{ background: 'radial-gradient(40% 35% at 50% 62%, rgb(var(--primary) / 0.12), transparent 70%)' }}
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t.hero.canvasLabel}
          className={cn('absolute inset-0 h-full w-full transition-opacity duration-700', mode === 'loading' ? 'opacity-0' : 'opacity-100')}
        />

        {/* Readability scrims (top for the headline, bottom for portrait copy) */}
        <div aria-hidden="true" className="scrim-top pointer-events-none absolute inset-x-0 top-0 h-[44%]" />
        <div aria-hidden="true" className="scrim-bottom pointer-events-none absolute inset-x-0 bottom-0 h-[46%] wide:h-[30%]" />

        {/* Beat A — brand */}
        <Beat
          progress={progress}
          range={[0, 0.2]}
          hold
          innerRef={introTextRef}
          className="inset-x-0 top-0 px-4 pt-[calc(var(--nav-height)+2.25rem)] sm:pt-[calc(var(--nav-height)+3rem)]"
          innerClassName="mx-auto flex max-w-4xl flex-col items-center text-center"
        >
          <ShimmerBadge icon={<MapPin size={14} />}>
            {t.hero.badge} · <CityName />
          </ShimmerBadge>
          <h1 className="mt-5 flex flex-col items-center gap-1 sm:gap-2">
            <span lang="fr" dir="ltr" className="font-latin text-[clamp(2.75rem,10vw,7.25rem)] font-black leading-[0.9] tracking-[-0.045em] text-white/95">
              MAROUZINE
            </span>
            <span className="font-arabic text-[clamp(1.5rem,4.6vw,3rem)] font-extrabold leading-tight text-primary">
              <span aria-hidden="true" className="text-white/30">— </span>
              مارو زين
              <span aria-hidden="true" className="text-white/30"> —</span>
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-white/75 sm:text-lg">
            {locale === 'fr' ? SITE.taglineFr : SITE.tagline}
          </p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-white/70">
            <li className="inline-flex items-center gap-1.5">
              <Star size={15} className="fill-primary text-primary" aria-hidden="true" />
              <span className="font-semibold text-white/90 tabular-nums">{SITE.rating.value}</span>
              <span>{t.hero.reviews(SITE.rating.count)}</span>
            </li>
            <li aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-white/25 sm:block" />
            <li className="inline-flex items-center gap-1.5">
              <Bike size={15} className="text-primary-soft" aria-hidden="true" />
              {t.hero.doorstep}
            </li>
          </ul>
        </Beat>

        {/* Scroll cue */}
        <m.div
          ref={cueRef}
          style={{ opacity: cueOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 text-center"
        >
          <span className="text-xs font-medium text-white/70">{t.hero.scroll}</span>
          <span lang="en" dir="ltr" className="font-latin text-[10px] font-semibold uppercase tracking-[0.35em] text-white/55">
            Scroll to Explore
          </span>
          <span aria-hidden="true" className="relative mt-1 h-10 w-px overflow-hidden bg-white/15">
            <span className="absolute inset-x-0 top-0 h-1/2 animate-scroll-cue bg-gradient-to-b from-transparent to-primary" />
          </span>
        </m.div>

        {/* Beat B — rice & fish (copy on the left on wide screens, plate on the right) */}
        <Beat
          progress={progress}
          range={[0.25, 0.45]}
          className="inset-x-0 bottom-0 px-5 pb-[max(2.75rem,env(safe-area-inset-bottom))] wide:bottom-auto wide:left-[6%] wide:right-auto wide:top-1/2 wide:w-[min(36%,460px)] wide:-translate-y-1/2 wide:p-0"
          innerClassName="mx-auto max-w-md text-center wide:mx-0 wide:text-start"
        >
          <p className="eyebrow">
            <span className="tabular-nums">01</span> — {t.hero.fish.eyebrow} · <span lang={alt}>{t.hero.fish.eyebrowAlt}</span>
          </p>
          <h2 className="mt-3 text-balance text-3xl font-extrabold leading-tight text-white/95 sm:text-4xl lg:text-5xl">{t.hero.fish.title}</h2>
          <p className="mt-4 text-pretty text-base leading-relaxed text-white/70">{t.hero.fish.body}</p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2 wide:justify-start">
            {t.hero.fish.chips.map((chip, i) => (
              <BeatChip key={chip} icon={i === 0 ? <Flame size={13} /> : i === 1 ? <Sparkles size={13} /> : <Leaf size={13} />}>
                {chip}
              </BeatChip>
            ))}
          </ul>
        </Beat>

        {/* Beat C — Bissam (copy on the right, glass on the left) */}
        <Beat
          progress={progress}
          range={[0.5, 0.7]}
          className="inset-x-0 bottom-0 px-5 pb-[max(2.75rem,env(safe-area-inset-bottom))] wide:bottom-auto wide:left-auto wide:right-[6%] wide:top-1/2 wide:w-[min(36%,460px)] wide:-translate-y-1/2 wide:p-0"
          innerClassName="mx-auto max-w-md text-center wide:mx-0 wide:text-start"
        >
          <p className="eyebrow !text-hibiscus-soft">
            <span className="tabular-nums">02</span> — {t.hero.bissam.eyebrow} · <span lang={alt}>{t.hero.bissam.eyebrowAlt}</span>
          </p>
          <h2 className="mt-3 text-balance text-3xl font-extrabold leading-tight text-white/95 sm:text-4xl lg:text-5xl">{t.hero.bissam.title}</h2>
          <p className="mt-4 text-pretty text-base leading-relaxed text-white/70">
            {t.hero.bissam.bodyBefore}{' '}
            <span dir="ltr" className="font-latin tabular-nums">
              10 DH
            </span>
            {t.hero.bissam.bodyAfter}
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2 wide:justify-start">
            <BeatChip icon={<Leaf size={13} />}>{t.hero.bissam.natural}</BeatChip>
            <BeatChip icon={<Snowflake size={13} />}>{t.hero.bissam.iced}</BeatChip>
          </ul>
        </Beat>

        {/* Beat D — order CTA */}
        <Beat
          progress={progress}
          range={[0.75, 0.96]}
          className="inset-x-0 bottom-0 px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] wide:pb-[7vh]"
          innerClassName="mx-auto flex max-w-2xl flex-col items-center text-center"
        >
          <p className="eyebrow">
            <span className="tabular-nums">03</span> — {t.hero.order.eyebrow}
          </p>
          <h2 className="mt-3 text-balance text-3xl font-extrabold leading-tight text-white/95 sm:text-4xl lg:text-5xl">{t.hero.order.title}</h2>
          <p className="mt-3 text-pretty text-base text-white/75 sm:text-lg">{t.hero.order.subtitle}</p>
          <div className="mt-6 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            <a
              href="#menu"
              onFocus={revealFinalBeat}
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#menu');
              }}
              className="btn-primary group w-full sm:w-auto"
            >
              {t.hero.order.browse}
              <ArrowDown size={18} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5" />
            </a>
            <a
              href={waHref(PHONES.primary, t.quickWa)}
              target="_blank"
              rel="noopener noreferrer"
              onFocus={revealFinalBeat}
              className="btn-ghost w-full sm:w-auto"
            >
              <WhatsAppIcon size={18} />
              {t.hero.order.whatsapp}
            </a>
          </div>
          <p className="mt-4 text-xs text-white/60">
            {t.hero.order.schedule} ·{' '}
            <span dir="ltr" className="tabular-nums">
              {SITE.hours.openLabel} – {SITE.hours.closeLabel}
            </span>{' '}
            · {t.hero.order.closedDay}
          </p>
        </Beat>

        {/* Story progress rail (wide screens) */}
        <div aria-hidden="true" className="absolute left-6 top-1/2 hidden h-36 w-px -translate-y-1/2 bg-white/10 wide:block">
          <m.div style={{ scaleY: railScale }} className="h-full w-full origin-top bg-gradient-to-b from-primary to-hibiscus" />
        </div>

        {/* Preloader */}
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute left-1/2 top-[calc(var(--nav-height)+0.75rem)] flex -translate-x-1/2 items-center gap-3 rounded-pill border border-white/10 bg-void/85 px-3 py-1.5 text-[11px] font-medium text-white/70 transition-opacity duration-500 wide:top-auto wide:bottom-6',
            loading ? 'opacity-100' : 'opacity-0',
          )}
        >
          {loading ? (
            <>
              <span>{t.hero.preparing}</span>
              <span className="relative h-1 w-20 overflow-hidden rounded-full bg-white/10">
                <m.span className="absolute inset-0 origin-left rounded-full bg-primary rtl:origin-right" style={{ scaleX: loaded }} />
              </span>
              <m.span className="tabular-nums" dir="ltr">
                {loadedText}
              </m.span>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
