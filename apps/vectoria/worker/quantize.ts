import type { PaletteEntry, RawImage } from '../types';
import { colorDist, hexToRgb, rgbToHex } from './color';

interface Center {
  r: number;
  g: number;
  b: number;
  n: number;
  fixed: boolean;
  entry?: PaletteEntry; // locked entry this center came from
}

/** Deterministic PRNG so the same image + settings always give the same palette. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Up to ~60k opaque pixels as a flat [r,g,b,...] array. */
function samplePixels(img: RawImage): Float32Array {
  const d = img.data;
  const total = img.width * img.height;
  const stride = Math.max(1, Math.floor(total / 60000));
  const out: number[] = [];
  for (let p = 0; p < total; p += stride) {
    const i = p * 4;
    if (d[i + 3] === 0) continue;
    out.push(d[i], d[i + 1], d[i + 2]);
  }
  return Float32Array.from(out);
}

/**
 * k-means++ in RGB, with optional fixed (locked) centers that never move.
 * Then merges centers closer than `mergeDist` (color sensitivity).
 */
export function buildPalette(img: RawImage, k: number, mergeDist: number, locked: PaletteEntry[] = []): PaletteEntry[] {
  const s = samplePixels(img);
  const n = s.length / 3;
  if (n === 0) return locked.map((e) => ({ ...e }));
  const rand = mulberry32(12345);

  const centers: Center[] = locked.map((e) => {
    const [r, g, b] = hexToRgb(e.match[0] ?? e.color);
    return { r, g, b, n: 0, fixed: true, entry: e };
  });

  // Distinct colors in the sample: if fewer than k, use them directly (exact, ideal for pixel art).
  const distinct = new Map<number, number>();
  for (let i = 0; i < n && distinct.size <= k + 1; i++) {
    const key = (s[i * 3] << 16) | (s[i * 3 + 1] << 8) | s[i * 3 + 2];
    distinct.set(key, (distinct.get(key) ?? 0) + 1);
  }

  if (distinct.size <= k) {
    for (const [key, cnt] of distinct) {
      const r = (key >> 16) & 255, g = (key >> 8) & 255, b = key & 255;
      if (centers.some((c) => c.fixed && colorDist(c.r, c.g, c.b, r, g, b) < 1)) continue;
      centers.push({ r, g, b, n: cnt, fixed: false });
    }
  } else {
    // k-means++ seeding
    const dist = new Float32Array(n).fill(Infinity);
    const updateDist = (c: Center) => {
      for (let i = 0; i < n; i++) {
        const d = colorDist(s[i * 3], s[i * 3 + 1], s[i * 3 + 2], c.r, c.g, c.b);
        if (d < dist[i]) dist[i] = d;
      }
    };
    centers.forEach(updateDist);
    if (centers.length === 0) {
      const i = Math.floor(rand() * n);
      const c = { r: s[i * 3], g: s[i * 3 + 1], b: s[i * 3 + 2], n: 0, fixed: false };
      centers.push(c);
      updateDist(c);
    }
    while (centers.length < k) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += dist[i] * dist[i];
      if (sum === 0) break;
      let target = rand() * sum;
      let pick = n - 1;
      for (let i = 0; i < n; i++) {
        target -= dist[i] * dist[i];
        if (target <= 0) {
          pick = i;
          break;
        }
      }
      const c = { r: s[pick * 3], g: s[pick * 3 + 1], b: s[pick * 3 + 2], n: 0, fixed: false };
      centers.push(c);
      updateDist(c);
    }

    // Lloyd iterations
    const assign = new Int32Array(n);
    for (let iter = 0; iter < 10; iter++) {
      const acc = centers.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const r = s[i * 3], g = s[i * 3 + 1], b = s[i * 3 + 2];
        let best = 0, bd = Infinity;
        for (let c = 0; c < centers.length; c++) {
          const d = colorDist(r, g, b, centers[c].r, centers[c].g, centers[c].b);
          if (d < bd) {
            bd = d;
            best = c;
          }
        }
        assign[i] = best;
        const a = acc[best];
        a[0] += r;
        a[1] += g;
        a[2] += b;
        a[3]++;
      }
      let moved = 0;
      centers.forEach((c, ci) => {
        const a = acc[ci];
        c.n = a[3];
        if (c.fixed || a[3] === 0) return;
        const nr = a[0] / a[3], ng = a[1] / a[3], nb = a[2] / a[3];
        moved += Math.abs(nr - c.r) + Math.abs(ng - c.g) + Math.abs(nb - c.b);
        c.r = nr;
        c.g = ng;
        c.b = nb;
      });
      if (moved < 0.5) break;
    }
  }

  // Color sensitivity: repeatedly merge the closest pair under the threshold.
  let list = centers.filter((c) => c.n > 0 || c.fixed);
  if (mergeDist > 0) {
    for (;;) {
      let bi = -1, bj = -1, bd = mergeDist;
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          if (list[i].fixed && list[j].fixed) continue;
          const d = colorDist(list[i].r, list[i].g, list[i].b, list[j].r, list[j].g, list[j].b);
          if (d < bd) {
            bd = d;
            bi = i;
            bj = j;
          }
        }
      if (bi < 0) break;
      const a = list[bi], b = list[bj];
      // A locked color absorbs the other; otherwise weighted average.
      const keep = a.fixed ? a : b.fixed ? b : a;
      const drop = keep === a ? b : a;
      if (!keep.fixed) {
        const t = keep.n + drop.n || 1;
        keep.r = (keep.r * keep.n + drop.r * drop.n) / t;
        keep.g = (keep.g * keep.n + drop.g * drop.n) / t;
        keep.b = (keep.b * keep.n + drop.b * drop.n) / t;
      }
      keep.n += drop.n;
      list = list.filter((c) => c !== drop);
    }
  }

  return list
    .sort((a, b) => b.n - a.n)
    .map((c) => {
      if (c.entry) return { ...c.entry, match: [...c.entry.match], locked: true };
      const hex = rgbToHex(c.r, c.g, c.b);
      return { color: hex, match: [hex], locked: false };
    });
}

/**
 * Maps every pixel to a palette entry index (-1 = transparent).
 * Each entry may list several `match` colors (after merges); the nearest match wins.
 */
export function indexPixels(img: RawImage, entries: PaletteEntry[]): Int16Array {
  const targets: { r: number; g: number; b: number; e: number }[] = [];
  entries.forEach((en, e) => {
    for (const m of en.match.length ? en.match : [en.color]) {
      const [r, g, b] = hexToRgb(m);
      targets.push({ r, g, b, e });
    }
  });
  const d = img.data;
  const total = img.width * img.height;
  const out = new Int16Array(total);
  const cache = new Map<number, number>();
  for (let p = 0; p < total; p++) {
    const i = p * 4;
    if (d[i + 3] === 0 || targets.length === 0) {
      out[p] = -1;
      continue;
    }
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    let idx = cache.get(key);
    if (idx === undefined) {
      let bd = Infinity;
      idx = 0;
      for (const t of targets) {
        const dd = colorDist(d[i], d[i + 1], d[i + 2], t.r, t.g, t.b);
        if (dd < bd) {
          bd = dd;
          idx = t.e;
        }
      }
      cache.set(key, idx);
    }
    out[p] = idx;
  }
  return out;
}
