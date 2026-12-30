import ImageTracer from 'imagetracerjs';
import type { TracedPath } from '../svgbuild';

export type ImageTracerOptions = Record<string, unknown>;

export interface MaskTraceResult {
  layer: TracedPath[];
  /** Offset to add to every coordinate (the mask is cropped to its bounding box). */
  ox: number;
  oy: number;
}

/**
 * Traces a binary mask (1 = inside) with ImageTracer.
 * The mask is cropped to its bounding box first, which makes small layers much faster.
 *
 * Fast path: feeds ImageTracer's internal pipeline (pathscan -> internodes ->
 * batchtracepaths) directly, skipping its color quantization. This is exactly
 * what imagedataToTracedata() does internally for one color layer. If the
 * internals ever change, we fall back to the public API.
 */
export function traceMask(mask: Uint8Array, w: number, h: number, options: ImageTracerOptions): MaskTraceResult | null {
  // Bounding box
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (mask[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < cw && y < ch && mask[(y + minY) * w + x + minX] ? 1 : 0);

  const opts = ImageTracer.checkoptions({ ...options });
  const it = ImageTracer as unknown as Record<string, (...a: unknown[]) => unknown>;

  if (typeof it.pathscan === 'function' && typeof it.internodes === 'function' && typeof it.batchtracepaths === 'function') {
    try {
      // Same layout as ImageTracer.layeringstep(): (h+2) x (w+2) with 4-bit edge codes.
      const ah = ch + 2, aw = cw + 2;
      const layer: number[][] = new Array(ah);
      for (let j = 0; j < ah; j++) {
        const row = new Array<number>(aw).fill(0);
        if (j > 0) {
          for (let i = 1; i < aw; i++) {
            row[i] = at(i - 2, j - 2) * 1 + at(i - 1, j - 2) * 2 + at(i - 2, j - 1) * 8 + at(i - 1, j - 1) * 4;
          }
        }
        layer[j] = row;
      }
      const paths = it.pathscan(layer, opts.pathomit);
      const nodes = it.internodes(paths, opts);
      const traced = it.batchtracepaths(nodes, opts.ltres, opts.qtres) as TracedPath[];
      return { layer: traced, ox: minX, oy: minY };
    } catch (err) {
      console.warn('ImageTracer fast path failed, using public API', err);
    }
  }

  // Public API fallback: 2-color image, palette [outside, inside], take layer 1.
  const data = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      const v = at(x, y) ? 255 : 0;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  const td = ImageTracer.imagedataToTracedata(
    { width: cw, height: ch, data },
    { ...opts, pal: [{ r: 0, g: 0, b: 0, a: 255 }, { r: 255, g: 255, b: 255, a: 255 }] },
  );
  return { layer: td.layers[1] as TracedPath[], ox: minX, oy: minY };
}
