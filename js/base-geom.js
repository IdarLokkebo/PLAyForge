/* Base maker geometry: a base for a figurine, model or print. z = 0 is the bottom, the top surface is at z = h, and x, y are centred.
   The body is a stack of tapered slabs (the profile). The textured top is a heightfield mesh, cut to the body with one intersection,
   so the sloped edge, the rounded edge and any texture meet cleanly. Colours are split in vertical columns, so every part prints on the bed. */
globalThis.BASE_DEFAULTS = () => ({
  kind: 'round', w: 50, d: 50, h: 8, soft: 6, sides: 6, turn: 0, shape: 'Heart', own: null, ownName: '',
  taper: 2, topEdge: 'chamfer', topR: 1, botCh: .4, skirt: false, skirtH: 2.5, skirtO: 2,
  detail: .7, layers: [], sel: 0,
  colors: [{name: 'Stone grey', hex: '#8f9298', finish: 'matte'}, {name: 'Dark grey', hex: '#4a4d54', finish: 'matte'}, {name: 'Green', hex: '#5f8f43', finish: 'matte'}, {name: 'Brown', hex: '#7b5a3c', finish: 'matte'}],
  socket: {type: 'none', w: 8, d: 8, depth: 6, x: 0, y: 0}, magnet: {on: false, d: 6, depth: 2.2, clr: .15, x: 0, y: 0},
  model: {show: true, up: 'z', yaw: 0, pitch: 0, roll: 0, lift: 0, scale: 100, x: 0, y: 0, color: '#9fb4d8'},
  bedX: 256, bedY: 256});

globalThis.BaseGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm, H = CG.h, TAU = Math.PI * 2;
let pool = [], keep = [];
const K = m => (pool.push(m), m), free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = []; H.free() };
const MAXPTS = 230000, FLOOR = .8;

/* the side profile as [z, inset] pairs from the bottom up; inset is how far in from the full outline */
function rings(P, a, b) {
  const h = P.h, lim = Math.min(a, b) - 1, bc = Math.min(P.botCh, h * .4), pts = [];
  pts.push([0, bc]); let z = 0, ins = 0; if (bc > 0) { pts.push([bc, 0]); z = bc }
  if (P.skirt) { const sh = Math.min(Math.max(P.skirtH, z + .2), h * .75); pts.push([sh, 0]); ins = Math.min(P.skirtO, lim * .5); pts.push([sh, ins]); z = sh }
  const tr = P.topEdge === 'none' ? 0 : Math.min(P.topR, Math.max(0, (h - z) * .9)), zt = h - tr, i1 = ins + P.taper;
  if (zt > z + .01) pts.push([zt, i1]); else if (P.taper) pts.push([h - tr, i1]);
  if (tr > 0) { if (P.topEdge === 'round') for (let k = 1; k <= 6; k++) { const t = k / 6 * Math.PI / 2; pts.push([zt + tr * Math.sin(t), i1 + tr * (1 - Math.cos(t))]) } else pts.push([h, i1 + tr]) }
  else pts.push([h, i1]);
  return pts.map(([zz, i]) => [zz, Math.min(lim, Math.max(-a * .5, i))]) }
function body(P, out) {
  const bb = out.bounds(), a = (bb.max[0] - bb.min[0]) / 2, b = (bb.max[1] - bb.min[1]) / 2, R = rings(P, a, b), segs = [];
  for (let k = 0; k + 1 < R.length; k++) { const [z0, i0] = R[k], [z1, i1] = R[k + 1], dz = z1 - z0; if (dz < 1e-4) continue;
    const s0 = [Math.max(.02, (a - i0) / a), Math.max(.02, (b - i0) / b)], s1 = [Math.max(.02, (a - i1) / a), Math.max(.02, (b - i1) / b)], c = K(out.scale(s0));
    segs.push(K(K(c.extrude(dz, 0, 0, [s1[0] / s0[0], s1[1] / s0[1]])).translate([0, 0, z0]))) }
  return {m: segs.length > 1 ? K(Manifold.union(segs)) : segs[0], R} }

/* which grid points lie inside the outline, and how far in from its edge (mm) */
function raster(polys, G) {
  const {nx, ny, x0, y0, c} = G, ins = new Uint8Array(nx * ny), xs = Array.from({length: ny}, () => []);
  for (const p of polys) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length]; if (ay === by) continue;
    for (let j = Math.max(0, Math.ceil((Math.min(ay, by) - y0) / c)); j <= Math.min(ny - 1, Math.floor((Math.max(ay, by) - y0) / c)); j++) { const yy = y0 + j * c; if ((ay <= yy) !== (by <= yy)) xs[j].push(ax + (yy - ay) / (by - ay) * (bx - ax)) } }
  for (let j = 0; j < ny; j++) { const r = xs[j].sort((u, v) => u - v); for (let t = 0; t + 1 < r.length; t += 2) for (let i = Math.max(0, Math.ceil((r[t] - x0) / c)); i <= Math.min(nx - 1, Math.floor((r[t + 1] - x0) / c)); i++) ins[j * nx + i] = 1 }
  const d = new Float32Array(nx * ny), BIG = 1e6, S2 = Math.SQRT2; for (let k = 0; k < d.length; k++) d[k] = ins[k] ? BIG : 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let v = d[k]; if (!v) continue; if (i) v = Math.min(v, d[k - 1] + 1); if (j) { v = Math.min(v, d[k - nx] + 1); if (i) v = Math.min(v, d[k - nx - 1] + S2); if (i < nx - 1) v = Math.min(v, d[k - nx + 1] + S2) } d[k] = v }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let v = d[k]; if (!v) continue; if (i < nx - 1) v = Math.min(v, d[k + 1] + 1); if (j < ny - 1) { v = Math.min(v, d[k + nx] + 1); if (i < nx - 1) v = Math.min(v, d[k + nx + 1] + S2); if (i) v = Math.min(v, d[k + nx - 1] + S2) } d[k] = v }
  for (let k = 0; k < d.length; k++) d[k] = ins[k] ? Math.max(0, (d[k] - .5) * c) : 0;
  return {ins, dist: d} }

/* a closed block with the texture as its top, wider than the body so one intersection trims it */
function heightfield(G, drop, top) {
  const {nx, ny, x0, y0, c} = G, nv = nx * ny, per = 2 * (nx + ny) - 4, V = new Float32Array((nv + per + 1) * 3), ring = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; V[k] = x0 + i * c; V[k + 1] = y0 + j * c; V[k + 2] = top - drop[j * nx + i] }
  for (let i = 0; i < nx; i++) ring.push(i); for (let j = 1; j < ny; j++) ring.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) ring.push((ny - 1) * nx + i); for (let j = ny - 2; j >= 1; j--) ring.push(j * nx);
  ring.forEach((t, r) => { const k = (nv + r) * 3; V[k] = V[t * 3]; V[k + 1] = V[t * 3 + 1]; V[k + 2] = -1 }); const ce = (nv + per) * 3; V[ce] = x0 + (nx - 1) * c / 2; V[ce + 1] = y0 + (ny - 1) * c / 2; V[ce + 2] = -1;
  const T = new Uint32Array(3 * (2 * (nx - 1) * (ny - 1) + 3 * per)); let n = 0;
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, e = a + nx + 1, d = a + nx;
    if ((i + j) & 1) { T[n++] = a; T[n++] = b; T[n++] = d; T[n++] = b; T[n++] = e; T[n++] = d } else { T[n++] = a; T[n++] = b; T[n++] = e; T[n++] = a; T[n++] = e; T[n++] = d } }
  for (let r = 0; r < per; r++) { const q = (r + 1) % per, a = ring[r], b = ring[q], a2 = nv + r, b2 = nv + q; T[n++] = a; T[n++] = a2; T[n++] = b2; T[n++] = a; T[n++] = b2; T[n++] = b; T[n++] = nv + per; T[n++] = b2; T[n++] = a2 }
  return K(new Manifold(new wasm.Mesh({numProp: 3, vertProperties: V, triVerts: T}))) }

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const cyl = (r, h, x, y, z) => K(K(Manifold.cylinder(h, r, r, Math.max(16, Math.min(64, Math.round(r * 8))), false)).translate([x, y, z]));

function build(P) {
  free(); keep.forEach(m => { try { m.delete() } catch (e) {} }); keep = [];
  const notes = [], h = Math.max(1.5, P.h);
  const o = H.outline({w: P.w, h: P.d, sides: P.sides, wave: 0, turn: P.turn, soft: P.kind === 'rect' ? P.soft : P.kind === 'poly' ? Math.min(P.soft, 4) : P.kind === 'shape' ? Math.min(P.soft, 3) : 0,
    shape: {round: 'circle', rect: 'rect', poly: 'poly', shape: 'own', svg: 'own'}[P.kind] || 'circle', own: P.kind === 'svg' ? P.own : P.kind === 'shape' ? H.builtin(P.shape) : null});
  if (!o || o.isEmpty()) return {empty: true, notes: ['The outline is empty.'], W0: P.w, D0: P.d, h, vol: 0};
  const bb = o.bounds(), W0 = bb.max[0] - bb.min[0], D0 = bb.max[1] - bb.min[1], {m: bd, R} = body(P, o);
  // the grid
  let c = Math.max(.25, P.detail); const mk = c => { const nx = Math.ceil(W0 / c) + 5, ny = Math.ceil(D0 / c) + 5; return {nx, ny, c, x0: (bb.min[0] + bb.max[0]) / 2 - (nx - 1) * c / 2, y0: (bb.min[1] + bb.max[1]) / 2 - (ny - 1) * c / 2} };
  let G = mk(c); while (G.nx * G.ny > MAXPTS) { c *= 1.08; G = mk(c) } if (c > P.detail + .01) notes.push(`The texture detail was set to ${c.toFixed(2)} mm so the base stays quick to build. Make the base smaller for finer detail.`);
  const r = raster(o.toPolygons(), G); G.inside = r.ins; G.dist = r.dist;
  const layers = P.layers.length ? P.layers : [BaseTex.layer('smooth', {c1: 0})], maxDrop = Math.max(0, h - Math.max(FLOOR, Math.min(h * .5, 1.5)));
  const F = BaseTex.field(layers, G, maxDrop), topIn = R[R.length - 1][1] + c; let lo = 1e9, lo2 = 1e9;
  for (let k = 0; k < F.drop.length; k++) if (G.inside[k]) { if (F.drop[k] < lo2) lo2 = F.drop[k]; if (G.dist[k] > topIn && F.drop[k] < lo) lo = F.drop[k] }
  lo = lo < 1e8 ? lo : lo2; if (lo > 0 && lo < 1e8) for (let k = 0; k < F.drop.length; k++) F.drop[k] = Math.max(0, F.drop[k] - lo); // the highest part of the texture is the base height
  const top = h + .02, hf = heightfield(G, F.drop, top);
  let m = K(bd.intersect(hf));
  // a socket for the model and a pocket for a magnet
  const s = P.socket; if (s.type !== 'none') { const z0 = h - Math.min(s.depth, h - 1), hh = s.depth + 3; m = K(m.subtract(s.type === 'round' ? cyl(s.w / 2, hh, s.x, s.y, z0) : K(K(Manifold.cube([s.w, s.d, hh], false)).translate([s.x - s.w / 2, s.y - s.d / 2, z0])))) }
  const g = P.magnet; if (g.on) { const rr = (g.d + g.clr * 2) / 2; m = K(m.subtract(cyl(rr, Math.min(g.depth + g.clr, h - 1), g.x, g.y, -.01))) }
  if (m.isEmpty() || m.volume() <= 0) return {empty: true, notes: ['Nothing is left of the base. Check the profile, the socket and the texture depth.'], W0, D0, h, vol: 0};
  pool = pool.filter(z => z !== m); keep.push(m); const mb = m.boundingBox(), vol = m.volume();
  // warnings
  if (W0 > P.bedX || D0 > P.bedY) notes.push(`The base is ${W0.toFixed(0)} × ${D0.toFixed(0)} mm and the bed is ${P.bedX} × ${P.bedY} mm.`);
  for (const L of layers) if (!L.hide && L.gap > 0 && L.gap < .4 && BaseTex.INFO[L.tex].gap && L.depth > 0 && L.relief !== 'off') notes.push(`${L.name}: joints narrower than 0.4 mm will not print as lines.`);
  const dp = Math.max(0, ...layers.filter(L => !L.hide && L.relief !== 'off').map(L => L.depth)); if (dp > h - 1.2) notes.push(`The texture is ${dp} mm deep on a ${h} mm base. The deepest parts stop ${FLOOR} mm or more above the bottom.`);
  if (mb.max[2] - mb.min[2] > 0 && R.some(q => q[1] < -.5)) notes.push('The profile flares out, so the top of the base is wider than the bottom and needs support.');
  const mesh = m.getMesh(), vp = new Float32Array(mesh.vertProperties), np = mesh.numProp, tv = new Uint32Array(mesh.triVerts);
  const X = {W0, D0, h, vol, notes, G, drop: F.drop, slot: F.slot, bb: mb, R, vp, np, tv, tris: tv.length / 3, empty: false, outline: o.toPolygons(), pts: G.nx * G.ny,
    slots: [...new Set(F.slot)].sort((a, b) => a - b),
    // the base cut by a vertical plane, as polygons of [x, z] (axis 'y': across the width; 'x': across the depth, as [y, z])
    section(axis, at) { const q = keep.length ? keep[0] : null; if (!q) return []; const t = axis === 'y' ? q.rotate([90, 0, 0]) : q.rotate([0, -90, 0]); const cs = t.slice(axis === 'y' ? at : at); const ps = cs.toPolygons(); t.delete(); cs.delete();
      return ps.map(p => p.map(v => axis === 'y' ? [v[0], -v[1]] : [v[1], -v[0]])) },
    // one mesh per colour, cut in vertical columns from the colour map
    parts() { const q = keep[0], used = X.slots, out = []; if (used.length <= 1) return [{slot: used[0] || 0, tris: tris(q)}];
      const {nx, ny, x0, y0, c} = G, own = []; try { for (const sl of used) { const R = []; for (let j = 0; j < ny - 1; j++) { let i = 0; while (i < nx - 1) { if (F.slot[j * (nx - 1) + i] !== sl) { i++; continue } let e = i; while (e + 1 < nx - 1 && F.slot[j * (nx - 1) + e + 1] === sl) e++; R.push(rect(x0 + i * c, y0 + j * c, x0 + (e + 1) * c, y0 + (j + 1) * c)); i = e + 1 } }
          const reg = new CS(R, 'NonZero'), col = reg.extrude(h + 6).translate([0, 0, -3]), part = q.intersect(col); own.push(reg, col, part); if (!part.isEmpty() && part.volume() > .01) out.push({slot: sl, tris: tris(part)}) } } finally { own.forEach(z => { try { z.delete() } catch (e) {} }) }
      return out }};
  free(); return X }

const parse = t => { try { return CG.parseSvg ? CG.parseSvg(t) : null } finally { free() } };
return {build, free, parseSvg: parse, builtin: H.builtin} };
