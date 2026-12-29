import type { Settings } from './types';

/** Starting values (also the base every preset is merged onto). */
export const DEFAULT_SETTINGS: Settings = {
  colorMode: 'palette',
  colors: 12,
  colorSensitivity: 15,
  threshold: 128,
  speckle: 8,
  smoothness: 5,
  corners: 50,
  precision: 1,
  blur: 0,
  contrast: 0,
  posterize: 0,
  invert: false,
  removeBg: false,
  bgAuto: true,
  bgColor: '#ffffff',
  bgTolerance: 12,
  bgContiguous: true,
  layering: 'stacked',
  shapeStyle: 'fill',
  strokeWidth: 1,
  workingSize: 1000,
  bwEngine: 'potrace',
};

type NumKey = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
type BoolKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];
type StrKey = { [K in keyof Settings]: Settings[K] extends string ? K : never }[keyof Settings];

interface Base {
  label: string;
  help?: string;
  /** Only show this control when it returns true. */
  show?: (s: Settings) => boolean;
}
export type Control =
  | (Base & { kind: 'range'; key: NumKey; min: number; max: number; step: number; format?: (v: number) => string })
  | (Base & { kind: 'toggle'; key: BoolKey })
  | (Base & { kind: 'select'; key: StrKey; options: { value: string; label: string }[] })
  | (Base & { kind: 'color'; key: StrKey });

export interface ControlGroup {
  id: string;
  title: string;
  controls: Control[];
  collapsed?: boolean;
}

const notBw = (s: Settings) => s.colorMode !== 'bw';
const isBw = (s: Settings) => s.colorMode === 'bw';

export const GROUPS: ControlGroup[] = [
  {
    id: 'color',
    title: 'Color',
    controls: [
      {
        kind: 'select',
        key: 'colorMode',
        label: 'Color mode',
        options: [
          { value: 'color', label: 'Full color' },
          { value: 'palette', label: 'Limited palette' },
          { value: 'grayscale', label: 'Grayscale' },
          { value: 'bw', label: 'Black & white' },
        ],
      },
      {
        kind: 'range',
        key: 'colors',
        label: 'Number of colors',
        min: 2,
        max: 64,
        step: 1,
        show: (s) => s.colorMode === 'palette' || s.colorMode === 'grayscale',
      },
      {
        kind: 'range',
        key: 'colorSensitivity',
        label: 'Color sensitivity',
        help: 'How different two neighbouring colors must be to stay separate regions. Higher = more merging.',
        min: 0,
        max: 100,
        step: 1,
        show: notBw,
      },
      {
        kind: 'range',
        key: 'threshold',
        label: 'Threshold',
        help: 'Pixels darker than this become shapes.',
        min: 0,
        max: 255,
        step: 1,
        show: isBw,
      },
      {
        kind: 'select',
        key: 'bwEngine',
        label: 'B/W engine',
        options: [
          { value: 'potrace', label: 'Potrace (smoothest)' },
          { value: 'imagetracer', label: 'ImageTracer' },
        ],
        show: isBw,
      },
    ],
  },
  {
    id: 'shape',
    title: 'Shapes & curves',
    controls: [
      {
        kind: 'range',
        key: 'speckle',
        label: 'Speckle filter',
        help: 'Remove regions smaller than this many pixels.',
        min: 0,
        max: 300,
        step: 1,
        format: (v) => (v <= 1 ? 'Off' : `${v} px`),
      },
      {
        kind: 'range',
        key: 'smoothness',
        label: 'Curve smoothness',
        help: 'Higher = fewer nodes and looser fit. 0 = exact pixel edges (pixel art).',
        min: 0,
        max: 10,
        step: 0.5,
        format: (v) => (v === 0 ? 'Exact pixels' : String(v)),
      },
      {
        kind: 'range',
        key: 'corners',
        label: 'Corners',
        help: 'Left: sharp corners and straight lines. Right: smooth curves.',
        min: 0,
        max: 100,
        step: 1,
        format: (v) => (v < 34 ? `Sharp (${v})` : v > 66 ? `Smooth (${v})` : `Balanced (${v})`),
      },
      {
        kind: 'select',
        key: 'layering',
        label: 'Layering',
        help: 'Stacked: shapes overlap, no gaps. Cut-out: shapes never overlap.',
        options: [
          { value: 'stacked', label: 'Stacked (no gaps)' },
          { value: 'cutout', label: 'Cut-out (no overlap)' },
        ],
        // Outlines always use cut-out shapes, so each line follows one color region.
        show: (s) => notBw(s) && s.shapeStyle === 'fill',
      },
      {
        kind: 'select',
        key: 'shapeStyle',
        label: 'Style',
        help: 'Filled shapes, or only their outlines as lines.',
        options: [
          { value: 'fill', label: 'Filled shapes' },
          { value: 'outline', label: 'Outlines only' },
        ],
      },
      {
        kind: 'range',
        key: 'strokeWidth',
        label: 'Line thickness',
        help: 'Width of the outlines, in pixels of the original image size.',
        min: 0.25,
        max: 20,
        step: 0.25,
        format: (v) => `${v} px`,
        show: (s) => s.shapeStyle === 'outline',
      },
      {
        kind: 'range',
        key: 'precision',
        label: 'Path precision',
        help: 'Decimal places in coordinates. Lower = smaller file.',
        min: 0,
        max: 3,
        step: 1,
      },
    ],
  },
  {
    id: 'pre',
    title: 'Pre-processing',
    controls: [
      { kind: 'range', key: 'blur', label: 'Blur / denoise', min: 0, max: 5, step: 0.5, format: (v) => (v === 0 ? 'Off' : `${v} px`) },
      { kind: 'range', key: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
      {
        kind: 'range',
        key: 'posterize',
        label: 'Posterize',
        help: 'Levels per channel before tracing.',
        min: 0,
        max: 16,
        step: 1,
        format: (v) => (v < 2 ? 'Off' : `${v} levels`),
      },
      { kind: 'toggle', key: 'invert', label: 'Invert colors' },
      {
        kind: 'range',
        key: 'workingSize',
        label: 'Working resolution',
        help: 'Longest side used for tracing. Higher = more detail, slower.',
        min: 256,
        max: 4096,
        step: 64,
        format: (v) => `${v} px`,
      },
    ],
  },
  {
    id: 'bg',
    title: 'Background removal',
    collapsed: true,
    controls: [
      { kind: 'toggle', key: 'removeBg', label: 'Make background transparent' },
      { kind: 'toggle', key: 'bgAuto', label: 'Detect color from corners', show: (s) => s.removeBg },
      { kind: 'color', key: 'bgColor', label: 'Background color', show: (s) => s.removeBg && !s.bgAuto },
      { kind: 'range', key: 'bgTolerance', label: 'Tolerance', min: 0, max: 100, step: 1, show: (s) => s.removeBg },
      {
        kind: 'toggle',
        key: 'bgContiguous',
        label: 'Only connected to edges',
        help: 'Keeps same-colored areas inside the subject.',
        show: (s) => s.removeBg,
      },
    ],
  },
];

const ALL_CONTROLS = GROUPS.flatMap((g) => g.controls);

/** Clamp/validate anything (e.g. imported JSON) into a complete, safe Settings object. */
export function sanitizeSettings(raw: unknown): Settings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const c of ALL_CONTROLS) {
    const v = src[c.key];
    if (c.kind === 'range') {
      const n = typeof v === 'number' ? v : Number(v);
      if (Number.isFinite(n)) (out[c.key] as number) = Math.min(c.max, Math.max(c.min, n));
    } else if (c.kind === 'toggle') {
      if (typeof v === 'boolean') (out[c.key] as boolean) = v;
    } else if (c.kind === 'select') {
      if (typeof v === 'string' && c.options.some((o) => o.value === v)) (out[c.key] as string) = v;
    } else if (c.kind === 'color') {
      if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) (out[c.key] as string) = v.toLowerCase();
    }
  }
  return out;
}

export function settingsEqual(a: Settings, b: Settings): boolean {
  return (Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]).every((k) => a[k] === b[k]);
}
