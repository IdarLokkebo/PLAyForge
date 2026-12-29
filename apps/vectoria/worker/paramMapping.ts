/**
 * ============================================================================
 *  SLIDER -> TRACER PARAMETER MAPPING
 * ============================================================================
 * This is the one file to read when tuning presets. Every UI setting
 * (src/types.ts -> Settings) is turned into engine parameters here.
 *
 * Pipeline (src/worker/trace.worker.ts):
 *   1. pre-process   (resize, background removal, blur, contrast, gray, invert, posterize)
 *   2. palette       (k-means color quantization + "color sensitivity" merging)
 *   3. index map     (every pixel -> palette entry) + speckle filter
 *   4. trace         (one binary mask per color -> ImageTracer or Potrace)
 *   5. build SVG     (one <path> per color, coordinates rounded to `precision`)
 * ============================================================================
 */
import type { Settings } from '../types';

// ---------------------------------------------------------------------------
// Palette / quantization
// ---------------------------------------------------------------------------

/**
 * How many clusters k-means starts with.
 *  - Full color: always 64, then "color sensitivity" merges similar ones away,
 *    so the final count follows the image (a flat logo ends up with few colors).
 *  - Limited palette / Grayscale: the "Number of colors" slider.
 */
export function targetColorCount(s: Settings): number {
  if (s.colorMode === 'color') return 64;
  return Math.round(s.colors);
}

/**
 * "Color sensitivity" (0–100) -> merge distance in weighted RGB space.
 * Two palette colors closer than this are merged into one region (the
 * "border color" sensitivity: neighbours that differ less are not separate shapes).
 *   0   -> 0     (never merge; pixel art keeps every color)
 *   15  -> ~24   (merges anti-aliasing shades / JPEG noise)
 *   50  -> ~80   (merges clearly different but related tones)
 *   100 -> 160
 * Quadratic curve: fine control at the low end where it matters most.
 * The distance is sqrt(2*dR² + 4*dG² + 3*dB²) / 3, roughly on a 0..255 scale.
 */
export function mergeDistance(s: Settings): number {
  const t = s.colorSensitivity / 100;
  return 160 * (0.6 * t + 0.4 * t * t);
}

// ---------------------------------------------------------------------------
// Speckle filter
// ---------------------------------------------------------------------------

/**
 * "Speckle filter" -> minimum region area in pixels (of the *working* image).
 * Connected regions smaller than this are repainted with their most common
 * neighbour color before tracing. 0/1 = off.
 */
export function minRegionArea(s: Settings): number {
  return s.speckle <= 1 ? 0 : Math.round(s.speckle);
}

// ---------------------------------------------------------------------------
// Exact pixel mode
// ---------------------------------------------------------------------------

/**
 * "Curve smoothness" = 0 switches to the exact pixel-edge tracer
 * (src/worker/engines/pixel.ts): every pixel becomes a perfect square, no
 * curve fitting at all. Ideal for pixel art; also works in B/W mode.
 * (ImageTracer and Potrace both round off single pixels by design.)
 */
export function pixelExact(s: Settings): boolean {
  return s.smoothness <= 0;
}

// ---------------------------------------------------------------------------
// ImageTracer (color modes, and B/W when that engine is selected)
// ---------------------------------------------------------------------------

/**
 * ImageTracer fits each outline with straight lines (error limit `ltres`)
 * and quadratic curves (error limit `qtres`). It tries a line first; if the
 * line misses by more than ltres it tries a curve.
 *
 *  - "Curve smoothness" (0–10) sets the overall error budget, exponentially:
 *       0 -> 0.1 px (hugs every pixel step, pixel-art look)
 *       5 -> ~1 px  (ImageTracer default)
 *      10 -> 8 px   (very loose, few nodes)
 *  - "Corners" (0–100) shifts that budget between lines and curves:
 *       0   -> lines get 4x the budget, curves 1/4: sharp, polygonal
 *       50  -> balanced
 *       100 -> curves get 4x, lines 1/4: everything rounded
 *  - rightangleenhance keeps 90° corners crisp; on for the sharper half.
 *  - pathomit drops outlines with fewer than N nodes. Area-based speckle
 *    removal already ran, so this only cleans up leftovers.
 */
export function imageTracerOptions(s: Settings) {
  const base = 0.1 * Math.pow(2, (s.smoothness / 10) * 6.32); // 0.1 .. ~8
  const bias = Math.pow(2, (s.corners - 50) / 25); // 0.25 .. 4
  return {
    ltres: +(base / bias).toFixed(4),
    qtres: +(base * bias).toFixed(4),
    pathomit: s.speckle <= 1 ? 0 : Math.min(8, Math.round(s.speckle / 2)),
    rightangleenhance: s.corners < 50,
    // The options below are fixed: we do quantization, blur etc. ourselves.
    colorsampling: 0,
    numberofcolors: 2,
    colorquantcycles: 1,
    blurradius: 0,
    layering: 0,
    linefilter: false,
    roundcoords: -1,
    scale: 1,
  };
}

// ---------------------------------------------------------------------------
// Potrace (B/W mode)
// ---------------------------------------------------------------------------

/**
 * Potrace parameters:
 *  - turdsize: speckles up to this area are suppressed (we also pre-filter).
 *  - alphamax: corner threshold. 0 = every corner sharp (polygon),
 *    1.0 = Potrace default, 1.334 = no corners at all. Mapped from "Corners".
 *  - opttolerance: how far curve optimization may deviate when joining
 *    segments. Mapped from "Curve smoothness": 0 -> 0.05, 10 -> 1.05.
 *  - opticurve: 0 disables curve optimization (more nodes, more exact). We
 *    switch it off at smoothness 0 for a pixel-exact result.
 */
export function potraceOptions(s: Settings) {
  return {
    turdsize: Math.max(0, Math.round(s.speckle)),
    turnpolicy: 4, // "minority": ambiguous pixels follow the minority color (Potrace default)
    alphamax: +((s.corners / 100) * 1.334).toFixed(3),
    opticurve: s.smoothness <= 0 ? 0 : 1,
    opttolerance: +(0.05 + s.smoothness * 0.1).toFixed(3),
  };
}

// ---------------------------------------------------------------------------
// Pre-processing
// ---------------------------------------------------------------------------

/** "Contrast" (-100..100) -> standard contrast factor applied around mid-gray. */
export function contrastFactor(s: Settings): number {
  const c = s.contrast * 2.55;
  return (259 * (c + 255)) / (255 * (259 - c));
}

/** "Tolerance" (0–100) -> max color distance (same metric as mergeDistance). */
export function bgDistance(s: Settings): number {
  return s.bgTolerance * 1.6;
}
