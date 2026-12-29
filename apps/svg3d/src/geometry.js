// All 3D geometry: scaling the artwork, base plates, edge profiles,
// and building watertight solids with the Manifold library.
// Units are millimetres. Z points up; the print bed is at Z = 0.
import Module from 'manifold-3d';
import { resolveProfile, intervalsAt } from './profile.js';

let wasm = null;

/** Load the geometry engine once (it is a WebAssembly module). */
export async function initGeometry(wasmUrl) {
  if (wasm) return wasm;
  wasm = await Module(wasmUrl ? { locateFile: () => wasmUrl } : {});
  wasm.setup();
  return wasm;
}

/**
 * Turn parsed SVG colour groups into one 2D region per colour.
 * Done once per imported file, then reused for every rebuild.
 */
export function buildColourSections(groups) {
  const { CrossSection } = wasm;
  return groups.map((g) => {
    const parts = g.shapes.map((s) => new CrossSection(solidContours(s.contours), s.fillRule));
    const section = parts.length === 1 ? parts[0] : CrossSection.union(parts);
    if (parts.length > 1) parts.forEach((p) => p.delete());
    return section;
  });
}

export function deleteAll(list) {
  for (const obj of new Set(list)) obj?.delete?.();
}

/** Free everything returned by buildModel(). */
export function deleteModel(model) {
  if (model) deleteAll([model.plate, model.art, model.combined, model.thin]);
}

/**
 * Scale and centre that turn SVG units into millimetres.
 * Kept fixed while editing nodes, so the model doesn't jump around;
 * recalculated when the size setting changes or a file is imported.
 */
export function computeFit(sections, enabled, p) {
  const { CrossSection } = wasm;
  const active = sections.filter((_, i) => enabled[i]);
  if (!active.length) return null;
  const raw = active.length === 1 ? active[0] : CrossSection.union(active);
  const b = raw.bounds();
  if (active.length > 1) raw.delete();
  const w = b.max[0] - b.min[0];
  const h = b.max[1] - b.min[1];
  if (w <= 0 || h <= 0) return null;
  return {
    scale: p.sizeAxis === 'height' ? p.size / h : p.size / w,
    cx: (b.min[0] + b.max[0]) / 2,
    cy: (b.min[1] + b.max[1]) / 2,
  };
}

/**
 * Build the model from the current settings.
 * Returns Manifold solids; free them with deleteModel().
 */
export function buildModel(sections, enabled, p, fit) {
  const { CrossSection, Manifold } = wasm;
  const temp = []; // intermediate objects to free at the end
  const t = (obj) => (temp.push(obj), obj);
  const warnings = [];

  try {
    const active = sections.filter((_, i) => enabled[i]);
    if (!active.length || !fit) return null;

    // 1. Combine the chosen colours and convert to millimetres
    const raw = active.length === 1 ? active[0] : t(CrossSection.union(active));
    const art2d = t(t(t(raw.translate([-fit.cx, -fit.cy])).scale(fit.scale)).simplify(0.005));
    if (art2d.isEmpty()) return null;
    const ab = art2d.bounds();

    // 2. Base plate outline
    let plate2d = null;
    if (p.mode !== 'flat') {
      plate2d = t(makePlateOutline(art2d, ab, p));
    }

    // 3. Solids
    let art = null;
    let plate = null;
    let artBase = 0;
    let artTop = 0;
    if (p.mode === 'flat') {
      const r = profileSolid(art2d, p.artHeight, p.artProfile, p.layerHeight, p.surface !== 'layers');
      art = r.solid;
      artTop = r.info.top;
      if (r.info.clamped) warnings.push('Artwork profile is taller than the artwork height.');
    } else if (p.mode === 'raised') {
      const pr = profileSolid(plate2d, p.plateThickness, p.plateProfile, p.layerHeight, p.surface !== 'layers');
      plate = pr.solid;
      if (pr.info.clamped) warnings.push('Plate profile is taller than the plate thickness.');
      // Artwork stands on the plate's centre surface (lower if the plate has a recess)
      artBase = pr.info.centre;
      const overlap = 0.01; // fuse art into plate so it exports as one body
      const ar = profileSolid(art2d, p.artHeight + overlap, p.artProfile, p.layerHeight, p.surface !== 'layers');
      if (ar.info.clamped) warnings.push('Artwork profile is taller than the artwork height.');
      art = ar.solid.translate([0, 0, artBase - overlap]);
      ar.solid.delete();
      artTop = artBase + p.artHeight;
    } else if (p.mode === 'engraved') {
      const pr = profileSolid(plate2d, p.plateThickness, p.plateProfile, p.layerHeight, p.surface !== 'layers');
      if (pr.info.clamped) warnings.push('Plate profile is taller than the plate thickness.');
      t(pr.solid);
      const surface = pr.info.centre;
      const depth = Math.min(p.engraveDepth, surface - 0.2);
      const cutter = t(t(art2d.extrude(pr.info.top - surface + depth + 1)).translate([0, 0, surface - depth]));
      plate = pr.solid.subtract(cutter);
      artTop = surface;
    }

    const parts = [plate, art].filter(Boolean);
    const combined = parts.length === 1 ? parts[0] : Manifold.union(parts);

    // 4. Areas thinner than the nozzle (they may not print)
    let thin = null;
    if (p.showThin && p.nozzle > 0) {
      const r = p.nozzle / 2;
      // Shrink then grow back: whatever doesn't survive is narrower than the nozzle.
      // A small tolerance hides rounding slivers along curved edges.
      const opened = t(t(t(art2d.offset(-r, 'Round', 2, 24)).offset(r, 'Round', 2, 24))
        .offset(0.03, 'Round', 2, 24));
      const lost = t(art2d.subtract(opened));
      const minArea = p.nozzle * p.nozzle * 0.5;
      const pieces = lost.decompose();
      const keep = pieces.filter((s) => s.area() > minArea);
      const thin2d = t(CrossSection.compose(keep));
      deleteAll(pieces);
      if (!thin2d.isEmpty()) {
        thin = t(thin2d.extrude(0.3)).translate([0, 0, artTop + 0.02]);
      }
    }

    const bb = combined.boundingBox();
    return {
      // `combined` may be the same object as `plate` or `art`;
      // free results with deleteModel(), which handles that.
      plate,
      art,
      combined,
      thin,
      warnings,
      info: {
        x: bb.max[0] - bb.min[0],
        y: bb.max[1] - bb.min[1],
        z: bb.max[2] - bb.min[2],
        volume: combined.volume(), // mm³
        triangles: combined.numTri(),
      },
    };
  } finally {
    deleteAll(temp);
  }
}

/** Base plate outline around the artwork. */
function makePlateOutline(art2d, b, p) {
  const { CrossSection } = wasm;
  const m = p.plateMargin;
  const w = b.max[0] - b.min[0];
  const h = b.max[1] - b.min[1];
  const cx = (b.min[0] + b.max[0]) / 2;
  const cy = (b.min[1] + b.max[1]) / 2;
  const centred = (cs) => { const out = cs.translate([cx, cy]); cs.delete(); return out; };
  if (p.plateShape === 'circle') {
    const r = Math.hypot(w, h) / 2 + m;
    return centred(CrossSection.circle(r, 128));
  }
  if (p.plateShape === 'outline') {
    // Grow the artwork's outline and fill any holes inside it
    const grown = art2d.offset(m, 'Round', 2, 48);
    const outer = grown.toPolygons().filter((poly) => signedArea(poly) > 0);
    grown.delete();
    return new CrossSection(outer, 'NonZero');
  }
  const W = w + 2 * m;
  const H = h + 2 * m;
  if (p.plateShape === 'rounded') {
    const r = Math.max(0.01, Math.min(p.plateCorner, W / 2 - 0.01, H / 2 - 0.01));
    const inner = CrossSection.square([W - 2 * r, H - 2 * r], true);
    const out = inner.offset(r, 'Round', 2, 48);
    inner.delete();
    return centred(out);
  }
  return centred(CrossSection.square([W, H], true));
}

function signedArea(poly) {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    a += (poly[j][0] - poly[i][0]) * (poly[j][1] + poly[i][1]);
  }
  return a / 2;
}

/**
 * Build a solid from a 2D outline and an edge profile.
 *
 * Start with a full block, then carve away the "air" above the profile.
 * At each print layer we ask the profile which distances from the edge
 * have material at that height; everything else in that layer is air.
 * Air shapes reach past the outer wall, so no faces end up exactly on top
 * of each other (that would leave paper-thin seams in the mesh).
 * Layers with the same bands are merged, so flat areas stay cheap.
 */
export function profileSolid(section, height, segments, layerHeight = 0.2, smooth = false) {
  if (smooth) {
    try {
      return smoothProfileSolid(section, height, segments);
    } catch (err) {
      // Very unusual outlines can trip the smooth builder; layers always work.
      console.warn('Smooth edge failed, using layered edge instead:', err);
    }
  }
  return layeredProfileSolid(section, height, segments, layerHeight);
}

/**
 * Smooth version: the top surface is a height field over the outline.
 * Every point's height depends only on its distance from the outer edge,
 * so we take inset copies of the outline at the profile's sample distances
 * and stitch neighbouring copies together with triangles. Where the profile
 * goes straight up or down, the two copies get a vertical wall between them.
 */
function smoothProfileSolid(section, height, segments) {
  const { Manifold, Mesh, triangulate } = wasm;
  const prof = resolveProfile(segments || [], height, 0.2, 32);
  const pts = prof.pts.slice(1); // skip the bed point; pts[0] is the top of the outer wall

  // 1. Group profile points into contours at distinct distances
  const MIN_GAP = 0.02; // mm between neighbouring contours
  const contours = [{ d: 0, zIn: 0, zOut: pts[0].z }];
  for (const p of pts.slice(1)) {
    const last = contours[contours.length - 1];
    if (p.d - last.d < MIN_GAP) last.zOut = p.z; // (nearly) vertical: same contour
    else contours.push({ d: p.d, zIn: p.z, zOut: p.z });
  }

  // 2. Inset outlines
  const temp = [];
  const rings = [];
  try {
    for (const c of contours) {
      let polys;
      if (c.d === 0) polys = section.toPolygons();
      else {
        const off = section.offset(-c.d, 'Round', 2, 64);
        temp.push(off);
        if (off.isEmpty()) break;
        polys = off.toPolygons();
      }
      if (!polys.length) break;
      rings.push({ ...c, polys });
    }
  } finally {
    deleteAll(temp);
  }

  // 3. Vertices: each contour gets an "in" layer and, if the height jumps there, an "out" layer
  const verts = [];
  const tris = [];
  const addLayer = (polys, z) => polys.map((poly) => poly.map(([x, y]) => (verts.push(x, y, z), verts.length / 3 - 1)));
  for (const r of rings) {
    r.inIds = addLayer(r.polys, r.zIn);
    r.outIds = Math.abs(r.zOut - r.zIn) > 1e-9 ? addLayer(r.polys, r.zOut) : r.inIds;
  }

  // Walls between the in and out layers (the outer wall is the one at contour 0)
  for (const r of rings) {
    if (r.outIds === r.inIds) continue;
    const up = r.zOut > r.zIn; // wall faces outward when the surface steps up going in
    r.polys.forEach((poly, pi) => {
      const lo = up ? r.inIds[pi] : r.outIds[pi];
      const hi = up ? r.outIds[pi] : r.inIds[pi];
      const n = poly.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (up) tris.push(lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]);
        else tris.push(lo[i], hi[j], lo[j], lo[i], hi[i], hi[j]);
      }
    });
  }

  // Top surface: the band between each contour and the next one in
  const reversed = (polys) => polys.map((p) => [...p].reverse());
  const reversedIds = (ids) => ids.map((p) => [...p].reverse());
  for (let k = 0; k < rings.length; k++) {
    const a = rings[k];
    const b = rings[k + 1];
    const polys = b ? [...a.polys, ...reversed(b.polys)] : a.polys;
    const ids = (b ? [...a.outIds, ...reversedIds(b.inIds)] : a.outIds).flat();
    for (const [i, j, l] of triangulate(polys, 1e-6)) tris.push(ids[i], ids[j], ids[l]);
  }

  // Bottom: the outline at z = 0, facing down
  const bed = rings[0].inIds.flat();
  for (const [i, j, l] of triangulate(rings[0].polys, 1e-6)) tris.push(bed[i], bed[l], bed[j]);

  const mesh = new Mesh({ numProp: 3, vertProperties: new Float32Array(verts), triVerts: new Uint32Array(tris) });
  const solid = new Manifold(mesh); // throws if the mesh isn't a closed solid
  const status = solid.status();
  if (status !== 'NoError' || solid.isEmpty()) {
    solid.delete();
    throw new Error(`mesh check failed (${status})`);
  }
  return { solid, info: prof };
}

function layeredProfileSolid(section, height, segments, layerHeight = 0.2) {
  const { CrossSection, Manifold } = wasm;
  const prof = resolveProfile(segments || [], height);
  const { pts, top } = prof;
  const zFloor = Math.min(...pts.slice(1).map((q) => q.z));
  const step = Math.max(0.04, layerHeight);
  const OVERLAP = 0.002;

  const temp = [];
  const t = (obj) => (temp.push(obj), obj);
  const offsets = new Map(); // inset distance → shrunken outline
  const inset = (d) => {
    if (d <= 1e-6) return section;
    const key = Math.round(d * 1e4);
    if (!offsets.has(key)) offsets.set(key, t(section.offset(-d, 'Miter', 2, 24)));
    return offsets.get(key);
  };
  const grown = t(section.offset(1, 'Square', 2, 8)); // past the outer wall
  const outside = t(section.offset(2, 'Square', 2, 8)); // past that again

  const airRegion = (bands) => {
    const rings = [];
    for (const [a, b] of bands) {
      // Material that starts at the edge reaches past the wall, so the air
      // never shares the wall's faces.
      const outer = a <= 1e-6 ? grown : inset(a);
      if (outer.isEmpty()) continue;
      rings.push(Number.isFinite(b) ? t(outer.subtract(inset(b))) : outer);
    }
    if (!rings.length) return outside;
    const material = rings.length === 1 ? rings[0] : t(CrossSection.union(rings));
    return t(outside.subtract(material));
  };

  const airs = [];
  const addAir = (bands, z0, z1) => {
    if (z1 - z0 < 1e-6) return;
    if (bands.length === 1 && bands[0][0] <= 1e-6 && !Number.isFinite(bands[0][1])) return; // solid layer
    const air = airRegion(bands);
    if (air.isEmpty()) return;
    const zb = z0 - OVERLAP;
    const zt = z1 >= top - 1e-9 ? top + 1 : z1 + OVERLAP; // top layer: cut clean through the top
    airs.push(t(t(air.extrude(zt - zb)).translate([0, 0, zb])));
  };

  const n = Math.ceil((top - zFloor) / step - 1e-9);
  let prevKey = null;
  let prevBands = null;
  let slabStart = zFloor;
  for (let i = 0; i < n; i++) {
    const z0 = zFloor + i * step;
    const z1 = Math.min(top, z0 + step);
    const bands = intervalsAt(pts, (z0 + z1) / 2);
    const key = bands.map(([a, b]) => `${a.toFixed(4)}:${b}`).join('|');
    if (key !== prevKey) {
      if (prevBands) addAir(prevBands, slabStart, z0);
      prevKey = key;
      prevBands = bands;
      slabStart = z0;
    }
  }
  if (prevBands) addAir(prevBands, slabStart, top);

  let solid = section.extrude(Math.max(top, 0.2));
  if (airs.length) {
    const air = airs.length === 1 ? airs[0] : t(Manifold.union(airs));
    const carved = solid.subtract(air);
    solid.delete();
    solid = carved;
  }
  deleteAll(temp);
  return { solid, info: prof };
}

/** Flat arrays for drawing a solid in three.js. */
export function toMeshArrays(manifold) {
  const mesh = manifold.getMesh();
  const n = mesh.numProp;
  const vp = mesh.vertProperties;
  const positions = new Float32Array((vp.length / n) * 3);
  for (let i = 0, j = 0; i < vp.length; i += n, j += 3) {
    positions[j] = vp[i];
    positions[j + 1] = vp[i + 1];
    positions[j + 2] = vp[i + 2];
  }
  return { positions, indices: new Uint32Array(mesh.triVerts) };
}

// Drops loops that have no area (a traced picture can leave a few); the modeller fails on them.
function solidContours(contours) {
  return contours.filter((c) => {
    if (c.length < 3) return false;
    let a = 0;
    for (let i = 0; i < c.length; i++) {
      const p = c[i], q = c[(i + 1) % c.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) > 1e-9;
  });
}
