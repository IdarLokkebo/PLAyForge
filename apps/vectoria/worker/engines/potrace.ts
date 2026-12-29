/**
 * Potrace (via esm-potrace-wasm) for black & white mode.
 * Loaded lazily the first time B/W + Potrace is used.
 *
 * License note: esm-potrace-wasm is GPL-2.0 (inherited from Potrace). Fine for
 * personal use; if you distribute the app, either comply with the GPL or switch
 * the default B/W engine to 'imagetracer' and remove this file + the dependency.
 */
type PotraceModule = typeof import('esm-potrace-wasm');

let modPromise: Promise<PotraceModule> | null = null;

async function load(): Promise<PotraceModule> {
  if (!modPromise) {
    modPromise = import('esm-potrace-wasm').then(async (m) => {
      await m.init();
      return m;
    });
    modPromise.catch(() => (modPromise = null));
  }
  return modPromise;
}

export interface PotraceParams {
  turdsize: number;
  turnpolicy: number;
  alphamax: number;
  opticurve: number;
  opttolerance: number;
}

/** Traces a binary mask (1 = foreground). Returns path `d` strings in pixel coordinates. */
export async function tracePotrace(mask: Uint8Array, w: number, h: number, params: PotraceParams): Promise<string[]> {
  const m = await load();
  const data = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const v = mask[p] ? 0 : 255; // black foreground on white
    const i = p * 4;
    data[i] = data[i + 1] = data[i + 2] = v;
    data[i + 3] = 255;
  }
  const img = new ImageData(data, w, h);
  const out = await m.potrace(img, {
    ...params,
    pathonly: true,
    extractcolors: false,
    posterizelevel: 2,
    posterizationalgorithm: 0,
  });
  return Array.isArray(out) ? out : [out];
}
