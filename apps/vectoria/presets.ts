import type { Settings } from './types';
import { DEFAULT_SETTINGS } from './settingsSchema';

export interface Preset {
  id: string;
  name: string;
  description?: string;
  builtin: boolean;
  settings: Settings;
}

/**
 * Built-in presets. Each one only lists the values that differ from DEFAULT_SETTINGS
 * (src/settingsSchema.ts); everything else is inherited. Tune freely: what each value
 * does to the tracer is documented in src/worker/paramMapping.ts.
 */
const BUILTIN_PARTIALS: { id: string; name: string; description: string; settings: Partial<Settings> }[] = [
  {
    id: 'logo',
    name: 'Logo / flat graphic',
    description: 'Few flat colors, crisp edges, stacked shapes.',
    settings: {
      colorMode: 'palette',
      colors: 8,
      colorSensitivity: 25,
      speckle: 10,
      smoothness: 4,
      corners: 35,
      precision: 1,
      layering: 'stacked',
    },
  },
  {
    id: 'lineart',
    name: 'Line art / sketch',
    description: 'Ink lines on paper. Potrace, smooth strokes.',
    settings: {
      colorMode: 'bw',
      threshold: 150,
      speckle: 6,
      smoothness: 4,
      corners: 60,
      blur: 0.5,
      contrast: 20,
      precision: 1,
    },
  },
  {
    id: 'icon',
    name: 'Icon',
    description: 'Small images, very few colors, sharp geometry.',
    settings: {
      colorMode: 'palette',
      colors: 6,
      colorSensitivity: 30,
      speckle: 4,
      smoothness: 2.5,
      corners: 20,
      precision: 2,
      workingSize: 1024,
    },
  },
  {
    id: 'photo-detailed',
    name: 'Photo (detailed)',
    description: 'Many colors, fine detail. Larger files.',
    settings: {
      colorMode: 'color',
      colors: 64,
      colorSensitivity: 6,
      speckle: 6,
      smoothness: 3,
      corners: 75,
      blur: 1,
      precision: 1,
      layering: 'stacked',
      workingSize: 1000,
    },
  },
  {
    id: 'photo-poster',
    name: 'Photo (poster / simplified)',
    description: 'Bold flat areas, poster look.',
    settings: {
      colorMode: 'palette',
      colors: 10,
      colorSensitivity: 18,
      speckle: 40,
      smoothness: 6,
      corners: 80,
      blur: 2,
      contrast: 15,
      precision: 1,
      layering: 'stacked',
      workingSize: 900,
    },
  },
  {
    id: 'pixelart',
    name: 'Pixel art',
    description: 'Exact colors, square pixels, no smoothing.',
    settings: {
      colorMode: 'palette',
      colors: 64,
      colorSensitivity: 0,
      speckle: 0,
      smoothness: 0,
      corners: 0,
      blur: 0,
      precision: 0,
      layering: 'cutout',
      workingSize: 4096,
    },
  },
  {
    id: 'signature',
    name: 'Signature / scan',
    description: 'Clean dark ink from paper scans, transparent background.',
    settings: {
      colorMode: 'bw',
      threshold: 135,
      speckle: 25,
      smoothness: 5,
      corners: 70,
      blur: 1,
      contrast: 35,
      precision: 1,
    },
  },
  {
    id: 'silhouette',
    name: 'Silhouette (B/W)',
    description: 'One solid shape, smooth outline, details dropped.',
    settings: {
      colorMode: 'bw',
      threshold: 128,
      speckle: 80,
      smoothness: 7,
      corners: 65,
      blur: 2,
      precision: 1,
    },
  },
];

export const BUILTIN_PRESETS: Preset[] = BUILTIN_PARTIALS.map((p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  builtin: true,
  settings: { ...DEFAULT_SETTINGS, ...p.settings },
}));

export const DEFAULT_PRESET_ID = 'logo';
