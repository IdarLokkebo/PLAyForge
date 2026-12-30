// Shared types between the UI thread and the tracing worker.

export type ColorMode = 'color' | 'palette' | 'grayscale' | 'bw';
export type Layering = 'stacked' | 'cutout';
export type BwEngine = 'potrace' | 'imagetracer';
export type ShapeStyle = 'fill' | 'outline';

/**
 * Every user-adjustable setting. A preset is simply a full Settings object.
 * How each value is turned into tracer parameters lives in src/worker/paramMapping.ts.
 */
export interface Settings {
  colorMode: ColorMode;
  /** Target number of colors for Limited palette / Grayscale (2–64). */
  colors: number;
  /** 0–100. Palette colors closer than this are merged into one region. */
  colorSensitivity: number;
  /** 0–255. B/W mode: pixels darker than this become foreground. */
  threshold: number;
  /** Regions smaller than this many pixels are absorbed by their neighbour. */
  speckle: number;
  /** 0–10. Higher = fewer nodes, smoother/looser curves. */
  smoothness: number;
  /** 0–100. 0 = sharp corners / straight lines, 100 = round everything into curves. */
  corners: number;
  /** Decimal places written into SVG coordinates (0–3). */
  precision: number;

  // Pre-processing
  blur: number; // 0–5 px
  contrast: number; // -100..100
  posterize: number; // 0/1 = off, 2–16 levels per channel
  invert: boolean;
  removeBg: boolean;
  bgAuto: boolean;
  bgColor: string; // #rrggbb, used when bgAuto is false
  bgTolerance: number; // 0–100
  bgContiguous: boolean;

  layering: Layering;
  /** Filled shapes, or only their outlines (stroked paths, no fill). */
  shapeStyle: ShapeStyle;
  /** Outline thickness in pixels of the output image (0.25–20). */
  strokeWidth: number;
  /** Longest side (px) the image is scaled down to before tracing. */
  workingSize: number;
  bwEngine: BwEngine;
}

export interface PaletteEntry {
  /** Output color (#rrggbb). */
  color: string;
  /** Image colors whose pixels map to this entry. Editing `color` recolors without remapping. */
  match: string[];
  locked: boolean;
  /** Pixel count in the last trace (informational). */
  count?: number;
}

export type PaletteRequest =
  | { mode: 'auto' }
  | { mode: 'custom'; entries: PaletteEntry[] }
  | { mode: 'seeded'; locked: PaletteEntry[] };

export interface RawImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface TraceRequest {
  type: 'trace';
  id: number;
  image: RawImage;
  settings: Settings;
  palette: PaletteRequest;
  /** Size written to the SVG width/height attributes (original image size). */
  outWidth: number;
  outHeight: number;
}

export interface TraceStats {
  paths: number;
  colors: number;
  bytes: number;
  ms: number;
  engine: string;
  width: number;
  height: number;
}

export type WorkerMessage =
  | { type: 'progress'; id: number; value: number; label: string }
  | {
      type: 'result';
      id: number;
      svg: string;
      stats: TraceStats;
      palette: PaletteEntry[];
      notice?: string;
    }
  | { type: 'error'; id: number; message: string };
