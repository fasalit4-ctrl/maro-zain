/**
 * Memory-bounded frame cache for the hero image sequence.
 *
 * Why: 96 decoded frames are ~350 MB (desktop) / ~225 MB (mobile). Phones evict decoded
 * <img> data under that pressure and then re-decode synchronously inside drawImage(), which
 * is exactly the scroll jank people feel. Instead we:
 *   1. keep every frame as a small compressed Blob (~2–3 MB for the whole sequence),
 *   2. decode off the main thread with createImageBitmap(), at most MAX_PARALLEL at a time,
 *   3. hold only a sliding window of decoded frames around the scroll position (biased toward
 *      the scroll direction), closing bitmaps that fall outside the budget,
 *   4. drop everything but one frame while the hero is off-screen.
 */

export interface DecodedFrame {
  source: CanvasImageSource;
  release: () => void;
}

const MAX_PARALLEL = 2;

async function decodeBlob(blob: Blob): Promise<DecodedFrame> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    return { source: bitmap, release: () => bitmap.close() };
  }
  // Very old browsers: decode through an <img> (still async, still bounded by the window).
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  return { source: img, release: () => img.removeAttribute('src') };
}

/** How many decoded frames this device can comfortably hold. */
export function frameBudget(width: number, height: number, count: number, mobile: boolean) {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memoryGb = nav.deviceMemory ?? (mobile ? 4 : 8);
  const budgetMb = memoryGb >= 8 ? 200 : memoryGb >= 4 ? 120 : 64;
  const perFrame = width * height * 4;
  return Math.max(12, Math.min(count, Math.floor((budgetMb * 1024 * 1024) / perFrame)));
}

export class FrameStore {
  private blobs: Array<Blob | null>;
  private frames = new Map<number, DecodedFrame>();
  private decoding = new Set<number>();
  private focusIndex = 0;
  private direction = 1;
  private active = true;
  private disposed = false;

  constructor(
    readonly count: number,
    private readonly budget: number,
    private readonly onDecoded: (index: number) => void,
    private readonly onFailed: (index: number) => void,
  ) {
    this.blobs = new Array<Blob | null>(count).fill(null);
  }

  addBlob(index: number, blob: Blob) {
    if (this.disposed) return;
    this.blobs[index] = blob;
    this.pump();
  }

  /** Tell the store which frame is on screen now; decoding follows it. */
  setFocus(index: number) {
    if (index === this.focusIndex) return;
    this.direction = index > this.focusIndex ? 1 : -1;
    this.focusIndex = index;
    this.pump();
  }

  /** Off-screen: keep a single frame. Back on screen: refill the window. */
  setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active) this.pump();
    else this.trimToNearest();
  }

  /** Closest decoded frame to `index` (or null while nothing is decoded yet). */
  nearest(index: number): { source: CanvasImageSource; index: number } | null {
    for (let d = 0; d < this.count; d++) {
      const before = this.frames.get(index - d);
      if (before) return { source: before.source, index: index - d };
      const after = this.frames.get(index + d);
      if (after) return { source: after.source, index: index + d };
    }
    return null;
  }

  dispose() {
    this.disposed = true;
    this.frames.forEach((f) => f.release());
    this.frames.clear();
    this.blobs = [];
  }

  private window(): [number, number] {
    const lead = Math.ceil((this.budget - 1) * 0.65);
    const trail = this.budget - 1 - lead;
    return this.direction > 0 ? [this.focusIndex - trail, this.focusIndex + lead] : [this.focusIndex - lead, this.focusIndex + trail];
  }

  private pickNext(): number {
    const [lo, hi] = this.window();
    const reach = Math.max(this.focusIndex - lo, hi - this.focusIndex);
    for (let d = 0; d <= reach; d++) {
      for (const i of [this.focusIndex + this.direction * d, this.focusIndex - this.direction * d]) {
        if (i < lo || i > hi || i < 0 || i >= this.count) continue;
        if (this.blobs[i] && !this.frames.has(i) && !this.decoding.has(i)) return i;
      }
    }
    return -1;
  }

  private pump() {
    if (this.disposed || !this.active) return;
    while (this.decoding.size < MAX_PARALLEL) {
      const next = this.pickNext();
      if (next === -1) return;
      this.decode(next);
    }
  }

  private decode(index: number) {
    const blob = this.blobs[index];
    if (!blob) return;
    this.decoding.add(index);
    decodeBlob(blob).then(
      (frame) => {
        this.decoding.delete(index);
        if (this.disposed) return frame.release();
        this.frames.set(index, frame);
        this.trim();
        if (this.frames.has(index)) this.onDecoded(index);
        this.pump();
      },
      () => {
        this.decoding.delete(index);
        this.blobs[index] = null; // never retry a broken frame
        this.onFailed(index);
        this.pump();
      },
    );
  }

  /** Evict the frames farthest from the focus until we are back under budget. */
  private trim() {
    while (this.frames.size > this.budget) {
      let worst = -1;
      let worstDistance = -1;
      this.frames.forEach((_, i) => {
        const distance = Math.abs(i - this.focusIndex);
        if (distance > worstDistance) {
          worst = i;
          worstDistance = distance;
        }
      });
      if (worst === -1) return;
      this.frames.get(worst)?.release();
      this.frames.delete(worst);
    }
  }

  private trimToNearest() {
    const keep = this.nearest(this.focusIndex)?.index;
    this.frames.forEach((frame, i) => {
      if (i !== keep) {
        frame.release();
        this.frames.delete(i);
      }
    });
  }
}
