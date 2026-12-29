// Edge profiles: the cross-section shape from the outer edge inward.
//
// A profile is a list of segments, applied in order from the top of the
// side wall towards the centre of the shape:
//
//   { shape: 'straight' | 'convex' | 'concave', inset: mm inward, rise: mm up (negative = down) }
//
// Example "round · step · chamfer":
//   convex 0.6/0.6   → soft round-over along the outer edge
//   straight 1.5/0   → flat step 1.5 mm wide
//   straight 0.6/0.6 → chamfer going up to the centre surface
//
// The side wall fills the space below, so the highest point equals the
// chosen height. Later, side-wall shapes can join the same point list.

export const SHAPES = [
  { value: 'straight', label: 'Straight' },
  { value: 'convex', label: 'Convex' },
  { value: 'concave', label: 'Concave' },
];

export const BUILTIN_PRESETS = [
  { id: 'sharp', name: 'Sharp', segments: [] },
  { id: 'chamfer', name: 'Chamfer', segments: [{ shape: 'straight', inset: 0.8, rise: 0.8 }] },
  { id: 'chamfer-small', name: 'Chamfer (small)', segments: [{ shape: 'straight', inset: 0.6, rise: 0.6 }] },
  { id: 'round', name: 'Round', segments: [{ shape: 'convex', inset: 0.8, rise: 0.8 }] },
  { id: 'cove', name: 'Cove', segments: [{ shape: 'concave', inset: 1, rise: 1 }] },
  { id: 'pillow', name: 'Pillow', segments: [{ shape: 'convex', inset: 3, rise: 1.5 }] },
  {
    id: 'round-step-chamfer', name: 'Round · step · chamfer up',
    segments: [
      { shape: 'convex', inset: 0.6, rise: 0.6 },
      { shape: 'straight', inset: 1.5, rise: 0 },
      { shape: 'straight', inset: 0.6, rise: 0.6 },
    ],
  },
  {
    id: 'round-step-down', name: 'Round · step · bevel down',
    segments: [
      { shape: 'convex', inset: 0.6, rise: 0.6 },
      { shape: 'straight', inset: 1.2, rise: 0 },
      { shape: 'straight', inset: 0.6, rise: -0.6 },
    ],
  },
  {
    id: 'rim', name: 'Raised rim, sunken centre',
    segments: [
      { shape: 'convex', inset: 0.5, rise: 0.5 },
      { shape: 'straight', inset: 0.8, rise: 0 },
      { shape: 'concave', inset: 0.8, rise: -0.8 },
    ],
  },
];

export function cloneSegments(segments) {
  return segments.map((s) => ({ shape: s.shape, inset: +s.inset, rise: +s.rise }));
}

/**
 * Profile as a polyline of points relative to the top of the side wall.
 * d = distance inward from the outer edge, z = height change.
 * Points marked `node` are segment ends (the draggable points in the editor).
 */
export function profilePoints(segments, samples = 16) {
  const pts = [{ d: 0, z: 0, node: true }];
  let d = 0;
  let z = 0;
  for (const s of segments) {
    const inset = Math.max(0, +s.inset || 0);
    const rise = +s.rise || 0;
    if (s.shape === 'straight' || inset === 0 || rise === 0) {
      d += inset;
      z += rise;
      pts.push({ d, z, node: true });
      continue;
    }
    // Quarter ellipse. Convex going up (round-over) starts vertical;
    // convex going down (roll-off) starts horizontal. Concave is the opposite.
    const startVertical = (s.shape === 'convex') === (rise > 0);
    for (let i = 1; i <= samples; i++) {
      const th = (i / samples) * (Math.PI / 2);
      const fx = startVertical ? 1 - Math.cos(th) : Math.sin(th);
      const fz = startVertical ? Math.sin(th) : 1 - Math.cos(th);
      pts.push({ d: d + inset * fx, z: z + rise * fz, node: i === samples });
    }
    d += inset;
    z += rise;
  }
  return pts;
}

/**
 * Place a profile on a side wall so its highest point is at `height`.
 * Returns absolute points starting at the bed (0, 0).
 */
export function resolveProfile(segments, height, minZ = 0.2, samples = 16) {
  const rel = profilePoints(segments, samples);
  const maxRel = Math.max(...rel.map((p) => p.z));
  let wall = height - maxRel;
  const clamped = wall < minZ;
  if (clamped) wall = minZ;
  const pts = [{ d: 0, z: 0 }];
  for (const p of rel) pts.push({ d: p.d, z: Math.max(minZ, wall + p.z), node: p.node });
  return {
    pts,
    wall,
    top: Math.max(...pts.map((p) => p.z)),
    centre: pts[pts.length - 1].z, // height of the flat middle surface
    depth: rel[rel.length - 1].d, // how far the profile reaches inward
    clamped, // profile is taller than the height setting
  };
}

/**
 * At height Z, which distances from the edge are inside the material?
 * Returns [[from, to], ...] in mm; `to` may be Infinity (all the way in).
 */
export function intervalsAt(pts, Z) {
  const out = [];
  let inside = false;
  let start = 0;
  const ext = [...pts, { d: Infinity, z: pts[pts.length - 1].z }];
  for (let k = 0; k < ext.length - 1; k++) {
    const a = ext[k];
    const b = ext[k + 1];
    const ia = a.z >= Z;
    const ib = b.z >= Z;
    if (ia === ib) continue;
    const dc = Number.isFinite(b.d) ? a.d + ((b.d - a.d) * (Z - a.z)) / (b.z - a.z) : a.d;
    if (ib) start = dc;
    else out.push([start, dc]);
    inside = ib;
  }
  if (inside) out.push([start, Infinity]);
  return out;
}
