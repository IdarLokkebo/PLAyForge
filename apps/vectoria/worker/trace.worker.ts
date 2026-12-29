/// <reference lib="webworker" />
import type { PaletteEntry, Settings, TraceRequest, WorkerMessage } from '../types';
import { adjustColors, blur, flattenAlpha, removeBackground, resize } from './preprocess';
import { buildPalette, indexPixels } from './quantize';
import { removeSpeckles } from './speckle';
import { buildSvg, layerToPathData, makeFormatter, potracePathToPixels } from './svgbuild';
import { traceMask } from './engines/imagetracer';
import { tracePotrace } from './engines/potrace';
import { tracePixelEdges } from './engines/pixel';
import { imageTracerOptions, mergeDistance, minRegionArea, pixelExact, potraceOptions, targetColorCount } from './paramMapping';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const post = (m: WorkerMessage) => ctx.postMessage(m);

ctx.onmessage = async (e: MessageEvent<TraceRequest>) => {
  const req = e.data;
  if (req.type !== 'trace') return;
  try {
    await run(req);
  } catch (err) {
    post({ type: 'error', id: req.id, message: err instanceof Error ? err.message : String(err) });
  }
};

async function run(req: TraceRequest) {
  const t0 = performance.now();
  const { id, settings: s } = req;
  const progress = (value: number, label: string) => post({ type: 'progress', id, value, label });

  // 1. Pre-process ----------------------------------------------------------
  progress(0.02, 'Preparing image');
  const img = resize(req.image, s.workingSize);
  const { width: w, height: h } = img;
  if (s.removeBg) removeBackground(img, s);
  blur(img, s.blur);
  adjustColors(img, s, s.colorMode === 'grayscale' || s.colorMode === 'bw');
  flattenAlpha(img);
  const fmt = makeFormatter(s.precision);

  if (s.colorMode === 'bw') {
    return runBw(req, img.data, w, h, fmt, t0, progress);
  }

  // 2. Palette --------------------------------------------------------------
  progress(0.1, 'Building palette');
  let entries: PaletteEntry[];
  const pr = req.palette;
  if (pr.mode === 'custom' && pr.entries.length > 0) {
    entries = pr.entries.map((e) => ({ ...e, match: [...e.match] }));
  } else {
    const locked = pr.mode === 'seeded' ? pr.locked : [];
    entries = buildPalette(img, Math.max(targetColorCount(s), locked.length), mergeDistance(s), locked);
  }

  // 3. Index map + speckle filter --------------------------------------------
  progress(0.25, 'Mapping colors');
  const index = indexPixels(img, entries);
  removeSpeckles(index, w, h, minRegionArea(s));
  const counts = new Array(entries.length).fill(0);
  for (let p = 0; p < index.length; p++) if (index[p] >= 0) counts[index[p]]++;
  entries.forEach((e, i) => (e.count = counts[i]));
  // The palette shown in the UI: in auto mode, hide colors the speckle filter emptied.
  const shownPalette = pr.mode === 'custom' ? entries : entries.filter((e) => e.locked || (e.count ?? 0) > 0);

  // Draw order: biggest area at the bottom. In stacked mode each layer also
  // covers every layer drawn above it, so shapes overlap and no gaps can appear.
  const order = entries.map((_, i) => i).filter((i) => counts[i] > 0).sort((a, b) => counts[b] - counts[a]);
  const rank = new Int16Array(entries.length).fill(-1);
  order.forEach((ei, r) => (rank[ei] = r));

  // 4. Trace each layer -------------------------------------------------------
  const opts = imageTracerOptions(s);
  const exact = pixelExact(s);
  const mask = new Uint8Array(w * h);
  // Outlines: each line must follow the edge of its own color region, so always use cut-out shapes.
  const stacked = s.layering === 'stacked' && s.shapeStyle === 'fill';
  const layers: { color: string; d: string }[] = [];
  let paths = 0;
  for (let r = 0; r < order.length; r++) {
    progress(0.3 + (0.65 * r) / order.length, `Tracing color ${r + 1} of ${order.length}`);
    for (let p = 0; p < index.length; p++) {
      const ix = index[p];
      mask[p] = ix >= 0 && (stacked ? rank[ix] >= r : rank[ix] === r) ? 1 : 0;
    }
    let d = '';
    let count = 0;
    if (exact) {
      ({ d, count } = tracePixelEdges(mask, w, h, fmt));
    } else {
      const res = traceMask(mask, w, h, opts);
      if (res) ({ d, count } = layerToPathData(res.layer, fmt, res.ox, res.oy));
    }
    if (!d) continue;
    layers.push({ color: entries[order[r]].color, d });
    paths += count;
  }

  // 5. Build SVG ------------------------------------------------------------
  progress(0.98, 'Writing SVG');
  const svg = buildSvg(w, h, req.outWidth, req.outHeight, layers, strokeOf(s));
  post({
    type: 'result',
    id,
    svg,
    palette: shownPalette,
    stats: {
      paths,
      colors: layers.length,
      bytes: new TextEncoder().encode(svg).length,
      ms: performance.now() - t0,
      engine: exact ? 'Pixel edges' : 'ImageTracer',
      width: w,
      height: h,
    },
  });
}

async function runBw(
  req: TraceRequest,
  data: Uint8ClampedArray,
  w: number,
  h: number,
  fmt: (v: number) => string,
  t0: number,
  progress: (v: number, l: string) => void,
) {
  const s: Settings = req.settings;
  progress(0.2, 'Thresholding');
  // Image is already grayscale (and inverted if requested): dark = foreground.
  const index = new Int16Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    index[p] = data[i + 3] > 0 && data[i] < s.threshold ? 1 : 0;
  }
  removeSpeckles(index, w, h, minRegionArea(s));
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) mask[p] = index[p] === 1 ? 1 : 0;

  progress(0.4, 'Tracing');
  let d = '';
  let engine = 'ImageTracer';
  let notice: string | undefined;
  if (pixelExact(s)) {
    d = tracePixelEdges(mask, w, h, fmt).d;
    engine = 'Pixel edges';
  } else if (s.bwEngine === 'potrace') {
    try {
      const parts = await tracePotrace(mask, w, h, potraceOptions(s));
      d = parts.map((x) => potracePathToPixels(x, h, fmt)).join('');
      engine = 'Potrace';
    } catch (err) {
      console.warn('Potrace failed', err);
      notice = 'Potrace could not run here, so ImageTracer was used instead.';
    }
  }
  if (engine === 'ImageTracer') {
    const res = traceMask(mask, w, h, imageTracerOptions(s));
    if (res) d = layerToPathData(res.layer, fmt, res.ox, res.oy).d;
  }

  const svg = buildSvg(w, h, req.outWidth, req.outHeight, d ? [{ color: '#000000', d }] : [], strokeOf(s));
  post({
    type: 'result',
    id: req.id,
    svg,
    palette: [],
    notice,
    stats: {
      paths: (d.match(/[Mm]/g) ?? []).length,
      colors: d ? 1 : 0,
      bytes: new TextEncoder().encode(svg).length,
      ms: performance.now() - t0,
      engine,
      width: w,
      height: h,
    },
  });
}

/** Stroke options for the outline style (undefined = filled shapes). */
function strokeOf(s: Settings) {
  return s.shapeStyle === 'outline' ? { width: s.strokeWidth } : undefined;
}
