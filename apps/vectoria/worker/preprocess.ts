import type { RawImage, Settings } from '../types';
import { bgDistance, contrastFactor } from './paramMapping';
import { colorDist, hexToRgb } from './color';

/** Downscale so the longest side is at most maxDim (area averaging). Never upscales. */
export function resize(img: RawImage, maxDim: number): RawImage {
  const { width: w, height: h, data } = img;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  if (scale >= 1) return { width: w, height: h, data: new Uint8ClampedArray(data) };
  const nw = Math.max(1, Math.round(w * scale));
  const nh = Math.max(1, Math.round(h * scale));
  const out = new Uint8ClampedArray(nw * nh * 4);
  const sx = w / nw;
  const sy = h / nh;
  for (let y = 0; y < nh; y++) {
    const y0 = Math.floor(y * sy);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < nw; x++) {
      const x0 = Math.floor(x * sx);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) {
        let i = (yy * w + x0) * 4;
        for (let xx = x0; xx < x1; xx++, i += 4) {
          const al = data[i + 3];
          // Alpha-weighted so transparent pixels don't darken edges.
          r += data[i] * al;
          g += data[i + 1] * al;
          b += data[i + 2] * al;
          a += al;
          n++;
        }
      }
      const o = (y * nw + x) * 4;
      if (a > 0) {
        out[o] = r / a;
        out[o + 1] = g / a;
        out[o + 2] = b / a;
      }
      out[o + 3] = a / n;
    }
  }
  return { width: nw, height: nh, data: out };
}

/** Makes background pixels transparent (alpha = 0). */
export function removeBackground(img: RawImage, s: Settings) {
  const { width: w, height: h, data } = img;
  let bg: [number, number, number];
  if (s.bgAuto) {
    // Most common of the four corner colors (ties -> top-left).
    const corners = [0, w - 1, (h - 1) * w, h * w - 1].map((p) => [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]] as [number, number, number]);
    let best = corners[0];
    let bestVotes = -1;
    for (const c of corners) {
      const votes = corners.filter((o) => colorDist(c[0], c[1], c[2], o[0], o[1], o[2]) < 10).length;
      if (votes > bestVotes) {
        bestVotes = votes;
        best = c;
      }
    }
    bg = best;
  } else {
    bg = hexToRgb(s.bgColor);
  }
  const maxD = Math.max(1, bgDistance(s));
  const isBg = (p: number) => {
    const i = p * 4;
    return data[i + 3] > 0 && colorDist(data[i], data[i + 1], data[i + 2], bg[0], bg[1], bg[2]) <= maxD;
  };

  if (!s.bgContiguous) {
    for (let p = 0; p < w * h; p++) if (isBg(p)) data[p * 4 + 3] = 0;
    return;
  }
  // Flood fill from every border pixel that matches.
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const push = (p: number) => {
    if (!seen[p] && isBg(p)) {
      seen[p] = 1;
      stack[sp++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (sp > 0) {
    const p = stack[--sp];
    data[p * 4 + 3] = 0;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < (h - 1) * w) push(p + w);
  }
}

/** Separable box blur, applied twice (close to a gaussian). Radius may be fractional. */
export function blur(img: RawImage, radius: number) {
  if (radius <= 0) return;
  const r = Math.max(1, Math.round(radius));
  const passes = radius < 1 ? 1 : 2;
  const { width: w, height: h, data } = img;
  const tmp = new Float32Array(w * h * 4);
  for (let pass = 0; pass < passes; pass++) {
    boxPass(data, tmp, w, h, r, true);
    boxPass(data, tmp, w, h, r, false);
  }
}

function boxPass(data: Uint8ClampedArray, tmp: Float32Array, w: number, h: number, r: number, horizontal: boolean) {
  const len = horizontal ? w : h;
  const lines = horizontal ? h : w;
  const step = horizontal ? 4 : w * 4;
  for (let l = 0; l < lines; l++) {
    const start = horizontal ? l * w * 4 : l * 4;
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      // Running window with clamped edges.
      for (let k = -r; k <= r; k++) sum += data[start + Math.min(len - 1, Math.max(0, k)) * step + c];
      for (let i = 0; i < len; i++) {
        tmp[start + i * step + c] = sum / (2 * r + 1);
        const add = Math.min(len - 1, i + r + 1);
        const rem = Math.max(0, i - r);
        sum += data[start + add * step + c] - data[start + rem * step + c];
      }
    }
  }
  for (let i = 0; i < data.length; i++) {
    // Keep fully transparent pixels transparent so removed backgrounds stay removed.
    if ((i & 3) === 3 && data[i] === 0) continue;
    data[i] = tmp[i];
  }
}

/** Contrast, grayscale, invert and posterize in one pass. */
export function adjustColors(img: RawImage, s: Settings, gray: boolean) {
  const data = img.data;
  const f = contrastFactor(s);
  const doContrast = s.contrast !== 0;
  const levels = s.posterize >= 2 ? s.posterize : 0;
  const step = levels ? 255 / (levels - 1) : 0;
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i], g = data[i + 1], b = data[i + 2];
    if (doContrast) {
      r = f * (r - 128) + 128;
      g = f * (g - 128) + 128;
      b = f * (b - 128) + 128;
    }
    if (gray) r = g = b = 0.299 * r + 0.587 * g + 0.114 * b;
    if (s.invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }
    if (levels) {
      r = Math.round(Math.max(0, Math.min(255, r)) / step) * step;
      g = Math.round(Math.max(0, Math.min(255, g)) / step) * step;
      b = Math.round(Math.max(0, Math.min(255, b)) / step) * step;
    }
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}

/** Composite semi-transparent pixels onto white; returns true if any pixel is (nearly) transparent. */
export function flattenAlpha(img: RawImage): boolean {
  const d = img.data;
  let hasTransparent = false;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 128) {
      d[i + 3] = 0;
      hasTransparent = true;
    } else if (a < 255) {
      const k = a / 255;
      d[i] = d[i] * k + 255 * (1 - k);
      d[i + 1] = d[i + 1] * k + 255 * (1 - k);
      d[i + 2] = d[i + 2] * k + 255 * (1 - k);
      d[i + 3] = 255;
    }
  }
  return hasTransparent;
}
