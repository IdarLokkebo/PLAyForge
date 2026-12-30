/* Align: how a model looks and behaves when it is printed at a given angle.
   Pure functions on triangle arrays (9 numbers per triangle, mm), so they also run in Node for the tests.
   Nothing here touches the page.

   Words used below:
   - orientation: {tilt, azim, spin} in degrees. The model is tilted by `tilt` about a horizontal axis that points
     towards `azim`, then turned by `spin` about the vertical. tilt 0 means "as it came".
   - slope: the angle of a surface from horizontal. 0 is flat, 90 is a wall.
   - overhang: how far a downward surface leans out from a wall. 0 is a wall, 90 is a ceiling.
   - set: the print settings, {h: layer height, lw: line width, ovh: overhang limit in degrees, bedZ} */
(() => {
const D = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const LIMIT = 1.2e6; // triangles Align accepts

/* ---------- reading a model once ---------- */
function prep(tris) {
  const n = tris.length / 9; if (!n || tris.length % 9) throw new Error('That model is empty.'); if (n > LIMIT) throw new Error(`That model has ${n.toLocaleString()} triangles. Align takes up to ${LIMIT.toLocaleString()}. Simplify it first.`);
  let vol = 0; const nrm = new Float32Array(n * 3), area = new Float32Array(n), cen = new Float32Array(n * 3), wt = new Float32Array(n).fill(1), ws = new Float32Array(n).fill(1), mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30]; let total = 0;
  for (let t = 0; t < n; t++) { const o = t * 9, ax = tris[o], ay = tris[o + 1], az = tris[o + 2], bx = tris[o + 3] - ax, by = tris[o + 4] - ay, bz = tris[o + 5] - az, cx = tris[o + 6] - ax, cy = tris[o + 7] - ay, cz = tris[o + 8] - az;
    const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx, l = Math.hypot(nx, ny, nz);
    if (!Number.isFinite(l)) throw new Error('That model has broken numbers in it.');
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6 + 0; // sums to the volume of a closed model
    if (l > 1e-12) { nrm[t * 3] = nx / l; nrm[t * 3 + 1] = ny / l; nrm[t * 3 + 2] = nz / l; area[t] = l / 2; total += l / 2 } else { wt[t] = 0; ws[t] = 0 }
    for (let k = 0; k < 3; k++) { const v = tris[o + k * 3], w = tris[o + k * 3 + 1], u = tris[o + k * 3 + 2]; cen[t * 3] += v / 3; cen[t * 3 + 1] += w / 3; cen[t * 3 + 2] += u / 3;
      if (v < mn[0]) mn[0] = v; if (v > mx[0]) mx[0] = v; if (w < mn[1]) mn[1] = w; if (w > mx[1]) mx[1] = w; if (u < mn[2]) mn[2] = u; if (u > mx[2]) mx[2] = u } }
  if (!(total > 0)) throw new Error('That model has no surface.');
  return {n, tris, nrm, area, cen, wt, ws, zone: null, total, vol: Math.abs(vol), bb: {min: mn, max: mx}, diag: Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2])} }

/* ---------- orientation ---------- */
// rotation matrix (row-major, 9 numbers) for an orientation
function matrix(o) {
  const t = (o.tilt || 0) * D, a = (o.azim || 0) * D, s = (o.spin || 0) * D, x = Math.cos(a), y = Math.sin(a), c = Math.cos(t), n = Math.sin(t), k = 1 - c;
  const A = [c + x * x * k, x * y * k, y * n, x * y * k, c + y * y * k, -x * n, -y * n, x * n, c]; // Rodrigues about the horizontal axis (x, y, 0)
  const cs = Math.cos(s), sn = Math.sin(s);
  return [cs * A[0] - sn * A[3], cs * A[1] - sn * A[4], cs * A[2] - sn * A[5], sn * A[0] + cs * A[3], sn * A[1] + cs * A[4], sn * A[2] + cs * A[5], A[6], A[7], A[8]] }
// the direction in the model that points up while printing (third row of the matrix)
const upOf = o => { const R = matrix(o); return [R[6], R[7], R[8]] };
// the orientation that makes direction u point up
function fromUp(u, spin = 0) {
  const l = Math.hypot(u[0], u[1], u[2]) || 1, x = u[0] / l, y = u[1] / l, z = u[2] / l, tilt = Math.acos(clamp(z, -1, 1)) / D;
  // R maps u to +z. The rotation axis is u x z = (y, -x, 0), so azim is the direction of (y, -x)
  const h = Math.hypot(x, y); return {tilt, azim: h < 1e-9 ? 0 : Math.atan2(-x, y) / D, spin} }
const apply = (R, x, y, z) => [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z];

// where the model ends up: its size, and the shift that centres it and sets it on the plate
function place(M, o) {
  const R = matrix(o), mn = [1e30, 1e30, 1e30], mx = [-1e30, -1e30, -1e30], T = M.tris;
  for (let i = 0; i < T.length; i += 3) { const x = T[i], y = T[i + 1], z = T[i + 2], a = R[0] * x + R[1] * y + R[2] * z, b = R[3] * x + R[4] * y + R[5] * z, c = R[6] * x + R[7] * y + R[8] * z;
    if (a < mn[0]) mn[0] = a; if (a > mx[0]) mx[0] = a; if (b < mn[1]) mn[1] = b; if (b > mx[1]) mx[1] = b; if (c < mn[2]) mn[2] = c; if (c > mx[2]) mx[2] = c }
  return {R, t: [-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]], size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]]} }
// the model turned, centred and standing on z = 0, ready to export
function oriented(M, o) {
  const P = place(M, o), R = P.R, T = M.tris, out = new Float32Array(T.length);
  for (let i = 0; i < T.length; i += 3) { const x = T[i], y = T[i + 1], z = T[i + 2]; out[i] = R[0] * x + R[1] * y + R[2] * z + P.t[0]; out[i + 1] = R[3] * x + R[4] * y + R[5] * z + P.t[1]; out[i + 2] = R[6] * x + R[7] * y + R[8] * z + P.t[2] }
  // a mirrored file would flip the triangles; rotations never do
  return {tris: out, size: P.size} }

/* ---------- what a surface does at one angle ---------- */
// how visible the layer steps are on a surface with this much slope, as a height in mm (0 for flat or steep)
function steps(nz, set) {
  const c = Math.abs(nz); if (c >= 0.99985) return 0; // flat: no terraces
  const s = Math.sqrt(1 - c * c), run = set.h * c / s, slope = Math.acos(c) / D; // run: how wide each step is
  return set.h * c * (run / (run + set.lw)) * smooth(1, 5, slope) }
// scale of the heat map: steps as tall as a 0.2 mm layer are fully red
const STEP_RED = 0.2;
// overhang angle of a downward surface (0 wall to 90 ceiling), or -1 when it faces up
const lean = nz => nz < 0 ? Math.asin(clamp(-nz, 0, 1)) / D : -1;

function ramp(t) { // green, yellow, red
  t = clamp(t, 0, 1); const A = [.2, .72, .45], B = [.96, .8, .25], C = [.9, .22, .2], u = t < .5 ? t * 2 : (t - .5) * 2, p = t < .5 ? A : B, q = t < .5 ? B : C;
  return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u] }
const BED = [.42, .56, .78]; // surfaces lying on the plate

// one colour per vertex, for the heat map views
function heat(M, o, set, mode, out) {
  const u = upOf(o), col = out && out.length === M.n * 9 ? out : new Float32Array(M.n * 9), P = mode === 'over' ? place(M, o) : null, N = M.nrm, C = M.cen;
  for (let t = 0; t < M.n; t++) { const nz = N[t * 3] * u[0] + N[t * 3 + 1] * u[1] + N[t * 3 + 2] * u[2]; let c;
    if (M.area[t] === 0) c = [.5, .5, .5];
    else if (mode === 'steps') c = ramp(steps(nz, set) / STEP_RED);
    else { const g = lean(nz), z = C[t * 3] * u[0] + C[t * 3 + 1] * u[1] + C[t * 3 + 2] * u[2] + P.t[2];
      c = g > 80 && z < set.h * 1.5 + .05 ? BED : ramp(g < 0 ? 0 : (g - (set.ovh - 20)) / 20) }
    for (let k = 0; k < 3; k++) { col[t * 9 + k * 3] = c[0]; col[t * 9 + k * 3 + 1] = c[1]; col[t * 9 + k * 3 + 2] = c[2] } }
  return col }

/* ---------- numbers about an orientation ---------- */
const BINS = 18; // five degrees each
function report(M, o, set) {
  const u = upOf(o), P = place(M, o), N = M.nrm, A = M.area, C = M.cen, stairs = new Float32Array(BINS), over = new Float32Array(BINS);
  let seen = 0, support = 0, bed = 0, flat = 0, dA = 0, dSeen = 0, kA = 0, kSup = 0; const Z = M.zone;
  for (let t = 0; t < M.n; t++) { const a = A[t]; if (!a) continue; const nz = N[t * 3] * u[0] + N[t * 3 + 1] * u[1] + N[t * 3 + 2] * u[2], slope = Math.acos(Math.min(1, Math.abs(nz))) / D;
    stairs[Math.min(BINS - 1, Math.floor(slope / 5))] += a; const vis = steps(nz, set) > .25 * set.h; if (vis) seen += a; if (slope < 1) flat += a; if (Z && Z[t] === 1) { dA += a; if (vis) dSeen += a } if (Z && Z[t]) kA += a;
    const g = lean(nz); if (g >= 0) { over[Math.min(BINS - 1, Math.floor(g / 5))] += a; const z = C[t * 3] * u[0] + C[t * 3 + 1] * u[1] + C[t * 3 + 2] * u[2] + P.t[2];
      if (g > 80 && z < set.h * 1.5 + .05) bed += a; else if (g > set.ovh) { support += a; if (Z && Z[t]) kSup += a } } }
  const k = 1 / M.total;
  return {size: P.size, layers: Math.max(1, Math.ceil(P.size[2] / set.h - 1e-6)), seen: seen * k, support: support * k, supportMm2: support, bed: bed * k, bedMm2: bed, flat: flat * k, zones: dA || kA ? {detail: dA, detailSeen: dA ? dSeen / dA : 0, marked: kA, markedSupport: kA ? kSup / kA : 0} : null, stairs, over, total: M.total} }

/* ---------- finding good angles ---------- */
// directions spread evenly over a sphere
const sphere = n => { const out = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - z * z), a = i * g; out.push([r * Math.cos(a), r * Math.sin(a), z]) } return out };
// a sample of the model that is cheap to score many times
function sample(M, cap = 40000) { const m = Math.min(M.n, cap), idx = new Int32Array(m); for (let i = 0; i < m; i++) idx[i] = Math.floor(i * M.n / m); return idx }
// the largest flat areas of the model, as directions that would put them on the plate
function flatFaces(M, max = 24) {
  const bins = new Map(), N = M.nrm, A = M.area; for (let t = 0; t < M.n; t++) { if (!A[t]) continue; const k = Math.round(N[t * 3] * 12) + ',' + Math.round(N[t * 3 + 1] * 12) + ',' + Math.round(N[t * 3 + 2] * 12), b = bins.get(k) || {a: 0, v: [0, 0, 0]}; b.a += A[t]; b.v[0] += N[t * 3] * A[t]; b.v[1] += N[t * 3 + 1] * A[t]; b.v[2] += N[t * 3 + 2] * A[t]; bins.set(k, b) }
  return [...bins.values()].filter(b => b.a > M.total * .015).sort((a, b) => b.a - a.a).slice(0, max).map(b => { const l = Math.hypot(...b.v) || 1; return [-b.v[0] / l, -b.v[1] / l, -b.v[2] / l] }) }

// what one direction costs: the parts are each about 0 to 1, higher is worse
function judge(M, idx, u, set) {
  const N = M.nrm, A = M.area, C = M.cen, T = M.tris; let zmin = 1e30, zmax = -1e30;
  for (let j = 0; j < idx.length; j++) { const t = idx[j]; for (let k = 0; k < 3; k++) { const z = T[t * 9 + k * 3] * u[0] + T[t * 9 + k * 3 + 1] * u[1] + T[t * 9 + k * 3 + 2] * u[2]; if (z < zmin) zmin = z; if (z > zmax) zmax = z } }
  // stairs and support are each weighted by what the person marked; the plate contact is plain area
  let tot = 0, totW = 0, totS = 0, st = 0, sup = 0, bed = 0;
  for (let j = 0; j < idx.length; j++) { const t = idx[j], a0 = A[t]; if (!a0) continue; const aw = a0 * M.wt[t], as = a0 * M.ws[t]; tot += a0; totW += aw; totS += as; const nz = N[t * 3] * u[0] + N[t * 3 + 1] * u[1] + N[t * 3 + 2] * u[2];
    st += aw * steps(nz, set) / set.h; const g = lean(nz); if (g > set.ovh) { const z = C[t * 3] * u[0] + C[t * 3 + 1] * u[1] + C[t * 3 + 2] * u[2] - zmin; if (g > 80 && z < set.h * 1.5 + .05) bed += a0; else sup += as } else if (g > 80) bed += a0 }
  return {steps: st / (totW || 1), support: sup / (totS || 1), bed: bed / (tot || 1), height: zmax - zmin} }

// how much of a load pulls across the layers (0: along the layers, strong; 1: straight up, weak). The worst of several loads counts.
function across(u, loads) { let m = 0; for (const L of loads) { const l = Math.hypot(L[0], L[1], L[2]) || 1, v = Math.abs(u[0] * L[0] + u[1] * L[1] + u[2] * L[2]) / l; if (v > m) m = v } return m }
// a load arrow given as tilt and heading in the model's own axes, as a unit vector (tilt 0 points up the model's z)
const loadVec = (tilt, azim) => { const t = tilt * D, a = azim * D; return [Math.sin(t) * -Math.sin(a), Math.sin(t) * Math.cos(a), Math.cos(t)] };

/* w: how much each thing matters, 0 to 100: detail, supports, speed, grip. Returns the best few directions, each with the facts behind it. */
function suggest(M, set, w, keep = 5) {
  const idx = sample(M), cand = [[0, 0, 1], ...sphere(480), ...flatFaces(M)], flat = new Set(), list = [], d = [w.detail, w.support, w.speed, w.grip].map(v => clamp(+v || 0, 0, 100) / 100);
  flatFaces(M).forEach(v => flat.add(v.join()));
  const loads = w.loads && w.loads.length ? w.loads : null, kw = loads ? clamp(+w.strength || 0, 0, 100) / 100 : 0;
  for (const u of cand) { const j = judge(M, idx, u, set); let cost = d[0] * j.steps / .35 + d[1] * j.support / .35 + d[2] * j.height / M.diag - d[3] * Math.min(j.bed, .2) / .1;
    if (loads) { j.across = across(u, loads); cost += kw * j.across * 1.2 }
    if (j.height > set.bedZ) cost += 50; list.push({u, ...j, cost, face: flat.has(u.join())}) }
  list.sort((a, b) => a.cost - b.cost); const out = [];
  // different directions that print the same (a flat slab upside down) count once
  const twin = (a, b) => Math.abs(a.steps - b.steps) < .005 && Math.abs(a.support - b.support) < .005 && Math.abs(a.bed - b.bed) < .01 && Math.abs(a.height - b.height) < .01 * M.diag;
  for (const c of list) { if (out.every(q => q.u[0] * c.u[0] + q.u[1] * c.u[1] + q.u[2] * c.u[2] < Math.cos(12 * D) && !twin(q, c))) out.push(c); if (out.length >= keep) break }
  // names: what each one is best at, then plain numbering
  const tags = [...(loads ? [['across', 'Strongest']] : []), ['steps', 'Smoothest surface'], ['support', 'Fewest supports'], ['height', 'Lowest and quickest'], ['bed', 'Steadiest on the plate']], used = new Set();
  out.forEach((c, i) => { c.name = i === 0 ? 'Best balance' : ''; });
  for (const [k, label] of tags) { let b = null; out.forEach(c => { if (!c.name && (!b || c[k] * (k === 'bed' ? -1 : 1) < b[k] * (k === 'bed' ? -1 : 1))) b = c }); if (b && !used.has(b)) { b.name = label; used.add(b) } }
  out.forEach((c, i) => { if (!c.name) c.name = 'Option ' + (i + 1); c.layers = Math.max(1, Math.ceil(c.height / set.h)) });
  return out }

// the turn about the vertical that gives the smallest footprint, for an up direction
function bestSpin(M, u, step = 5) {
  const idx = sample(M, 30000), base = fromUp(u, 0); let best = 0, area = 1e30;
  for (let s = 0; s < 180; s += step) { const R = matrix({...base, spin: s}); let a0 = 1e30, a1 = -1e30, b0 = 1e30, b1 = -1e30;
    for (let j = 0; j < idx.length; j++) { const t = idx[j]; for (let k = 0; k < 3; k++) { const x = M.tris[t * 9 + k * 3], y = M.tris[t * 9 + k * 3 + 1], z = M.tris[t * 9 + k * 3 + 2], a = R[0] * x + R[1] * y + R[2] * z, b = R[3] * x + R[4] * y + R[5] * z; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b } }
    const q = (a1 - a0) * (b1 - b0); if (q < area - 1e-6) { area = q; best = s } }
  return best }

// what the person marked: 1 = detail (steps and support contact count five times), 2 = keep clear (support contact counts four times)
function setZones(M, zone) { M.zone = zone && zone.some(v => v) ? zone : null; for (let t = 0; t < M.n; t++) { if (!M.area[t]) continue; const z = zone ? zone[t] : 0; M.wt[t] = z === 1 ? 5 : 1; M.ws[t] = z ? 4 : 1 } }
// a first guess at the surfaces worth caring about: curved areas that face up (heads, shoulders, domes). Walls and flat faces are left alone.
function guessDetail(M) { const n = M.n, d = Math.hypot(M.bb.max[0] - M.bb.min[0], M.bb.max[1] - M.bb.min[1], M.bb.max[2] - M.bb.min[2]) || 1, c = d / 12, cells = new Map(), key = new Int32Array(n), zone = new Uint8Array(n);
  for (let t = 0; t < n; t++) { const a = M.area[t]; if (!a) { key[t] = -1; continue } const i = Math.floor((M.cen[t * 3] - M.bb.min[0]) / c), j = Math.floor((M.cen[t * 3 + 1] - M.bb.min[1]) / c), k = Math.floor((M.cen[t * 3 + 2] - M.bb.min[2]) / c), q = (i * 4099 + j) * 4099 + k; key[t] = q;
    let e = cells.get(q); if (!e) cells.set(q, e = [0, 0, 0, 0]); e[0] += M.nrm[t * 3] * a; e[1] += M.nrm[t * 3 + 1] * a; e[2] += M.nrm[t * 3 + 2] * a; e[3] += a }
  for (let t = 0; t < n; t++) { if (key[t] < 0) continue; const e = cells.get(key[t]); if (Math.hypot(e[0], e[1], e[2]) / e[3] < .999 && M.nrm[t * 3 + 2] > .15) zone[t] = 1 }
  return zone }
/* ---------- base plate, fins and mouse ears ---------- */
// the model is placed (centred, lowest point on z = 0). The plate lies under it, from z = -thickness to 0.
const quad = (o, a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
function box(x0, y0, z0, x1, y1, z1) { const o = [], p = (x, y, z) => [x, y, z];
  quad(o, p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0)); quad(o, p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1));
  quad(o, p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)); quad(o, p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1));
  quad(o, p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)); quad(o, p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)); return o }
function disc(cx, cy, r, z0, z1, n = 28) { const o = [];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, x0 = cx + r * Math.cos(a), y0 = cy + r * Math.sin(a), x1 = cx + r * Math.cos(b), y1 = cy + r * Math.sin(b);
    o.push(cx, cy, z1, x0, y0, z1, x1, y1, z1, cx, cy, z0, x1, y1, z0, x0, y0, z0); quad(o, [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]) } return o }
// the lowest surface of the placed model over a grid of cells; flag is 1 where that surface is painted (detail or keep clear)
function underside(T, zone, cell) { let x0 = 1e30, y0 = 1e30, x1 = -1e30, y1 = -1e30;
  for (let i = 0; i < T.length; i += 3) { const x = T[i], y = T[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), ny = Math.max(1, Math.ceil((y1 - y0) / cell)), z = new Float32Array(nx * ny).fill(Infinity), fl = new Uint8Array(nx * ny);
  for (let t = 0, n = T.length / 9; t < n; t++) { const o = t * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], cx = T[o + 6], cy = T[o + 7], cz = T[o + 8];
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (!(d < 0)) continue; // keep only surfaces that face down (clockwise seen from above)
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / cell)), j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - y0) / cell)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = x0 + (i + .5) * cell, py = y0 + (j + .5) * cell,
      l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d, l3 = 1 - l1 - l2; if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const zz = l1 * az + l2 * bz + l3 * cz, k = j * nx + i; if (zz < z[k]) { z[k] = zz; fl[k] = zone && zone[t] ? 1 : 0 } } }
  return {x0, y0, x1, y1, nx, ny, cell, z, fl} }
// one fin: a thin blade standing on the plate, its top following the underside. pts are [position along the run, top height].
function fin(pts, along, q, ft, zb) { const o = [], X = along === 'x', V = (s, d, z) => X ? [s, q + d, z] : [q + d, s, z], h = ft / 2, m = pts.length;
  for (let i = 0; i < m - 1; i++) { const [s0, t0] = pts[i], [s1, t1] = pts[i + 1];
    quad(o, V(s0, -h, zb), V(s1, -h, zb), V(s1, -h, t1), V(s0, -h, t0)); quad(o, V(s1, h, zb), V(s0, h, zb), V(s0, h, t0), V(s1, h, t1)); quad(o, V(s0, -h, t0), V(s1, -h, t1), V(s1, h, t1), V(s0, h, t0)) }
  quad(o, V(pts[0][0], -h, zb), V(pts[0][0], -h, pts[0][1]), V(pts[0][0], h, pts[0][1]), V(pts[0][0], h, zb)); const e = pts[m - 1]; quad(o, V(e[0], -h, zb), V(e[0], h, zb), V(e[0], h, e[1]), V(e[0], -h, e[1]));
  quad(o, V(pts[0][0], -h, zb), V(pts[0][0], h, zb), V(e[0], h, zb), V(e[0], -h, zb));
  if (!X) for (let i = 0; i < o.length; i += 9) for (let k = 0; k < 3; k++) { const t = o[i + 3 + k]; o[i + 3 + k] = o[i + 6 + k]; o[i + 6 + k] = t } // along y the axes are swapped, which mirrors the blade, so turn its triangles to keep the faces pointing out
  return o }
const BASE = {mode: 'fins', margin: 3, bt: 1, fins: 4, ft: 1, fgap: .15, ears: false, earR: 8, dir: 'auto', minH: .8};
function makeBase(T, set, opt, zone) { const q = Object.assign({}, BASE, opt), U = underside(T, zone, 1), m = q.margin, X0 = U.x0 - m, Y0 = U.y0 - m, X1 = U.x1 + m, Y1 = U.y1 + m;
  const plate = box(X0, Y0, -q.bt, X1, Y1, 0), ears = [], fins = []; let runs = 0, skipped = 0;
  if (q.ears) for (const [cx, cy] of [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]]) ears.push(...disc(cx, cy, q.earR, -q.bt, -q.bt + Math.max(set.h, .2)));
  if (q.mode === 'fins' && q.fins > 0) { const along = q.dir === 'auto' ? (U.x1 - U.x0 >= U.y1 - U.y0 ? 'x' : 'y') : q.dir, X = along === 'x', cnt = X ? U.nx : U.ny, rows = X ? U.ny : U.nx;
    for (let f = 0; f < q.fins; f++) { const r = Math.min(rows - 1, Math.floor((f + .5) / q.fins * rows)), at = i => X ? r * U.nx + i : i * U.nx + r, tops = new Float32Array(cnt), good = new Uint8Array(cnt);
      for (let i = 0; i < cnt; i++) { const k = at(i); let z = U.z[k]; if (!isFinite(z) || U.fl[k]) continue; for (const nb of [i - 1, i + 1]) if (nb >= 0 && nb < cnt) { const zn = U.z[at(nb)]; if (isFinite(zn) && zn < z) z = zn }
        tops[i] = z - q.fgap; good[i] = tops[i] >= q.minH ? 1 : 0 }
      const pos = (X ? U.y0 : U.x0) + (r + .5) * U.cell, s0 = X ? U.x0 : U.y0; let i = 0;
      while (i < cnt) { if (!good[i]) { i++; continue } let j = i; while (j < cnt && good[j]) j++;
        if (j - i >= 3) { const pts = []; for (let k = i; k < j; k++) pts.push([s0 + (k + .5) * U.cell, tops[k]]); fins.push(fin(pts, along, pos, q.ft, -.2)); runs++ } else skipped++; i = j } } }
  return {plate, ears, fins, runs, skipped, size: [X1 - X0, Y1 - Y0, q.bt], bounds: [X0, Y0, X1, Y1], q} }
// the volume of a closed triangle list, to check a body is whole
const volumeOf = T => { let v = 0; for (let i = 0; i < T.length; i += 9) v += (T[i] * (T[i + 4] * T[i + 8] - T[i + 5] * T[i + 7]) + T[i + 1] * (T[i + 5] * T[i + 6] - T[i + 3] * T[i + 8]) + T[i + 2] * (T[i + 3] * T[i + 7] - T[i + 4] * T[i + 6])) / 6; return v };


/* ---------- settings advice and a rough time ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
// seconds to print, roughly: plastic laid down at a flow that falls as quality rises, plus a pause per layer. It leaves out supports, brims and warm-up.
function timeEstimate(M, r, set, o) { const q = clamp(o.quality, 0, 100) / 100, lw = set.lw, shell = M.total * (o.walls || 3) * lw, vol = Math.min(M.vol, shell + (o.infill == null ? .15 : o.infill) * Math.max(0, M.vol - shell)),
    flow = lerp(14, 6, q) * (lw / .42), layers = Math.max(1, Math.ceil(r.size[2] / set.h - 1e-6)); return {seconds: vol / flow + layers * 5, layers, volume: vol} }
const hms = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min' };
const snap = (v, k) => Math.round(v / k) * k;
// quality 0 is quick, 100 is as fine as the nozzle allows. Returns the layer height and a list of [setting, value, why].
function advise(r, set, o) { const q = clamp(o.quality, 0, 100) / 100, resin = o.tech === 'resin', nz = o.nozzle || .4, rows = [];
  if (resin) { const h = snap(lerp(.1, .03, q), .005), tilt = r.support > .02 ? 'tilt 30 to 45°' : 'tilt 30 to 45°';
    rows.push(['Layer height', h.toFixed(3) + ' mm', 'Resin layers are thin, so steps hardly show. Finer costs time for little gain below 0.04 mm.'], ['Angle', tilt + ' from flat', 'A tilted model peels from the film a little at a time, which lowers the load on thin parts and avoids suction cups.'],
      ['Supports', 'Needed on every overhang and on the lowest edge', 'Raise the model on a raft with a few fine contacts, and keep contacts off the surfaces that matter.'], ['Hollow parts', 'Add a drain hole at the lowest point', 'A closed hollow traps uncured resin and can split.'], ['Exposure', 'Use the resin maker\'s values', 'They depend on the resin and the printer. Run an exposure test first.']);
    return {h, rows} }
  let h = snap(lerp(.28, .08, q), .04); h = clamp(h, .08, Math.max(.08, snap(nz * .8, .04))); if (r.zones && r.zones.detailSeen > .3 && h > .12) h = .12;
  rows.push(['Layer height', h.toFixed(2) + ' mm', `At most 80% of the ${nz} mm nozzle (${(nz * .8).toFixed(2)} mm). Finer layers hide steps and take longer.`],
    ['Walls', (q > .66 || o.strong ? 4 : q > .33 ? 3 : 2) + ' walls', o.strong ? 'More walls carry load along the layers better than more infill.' : 'Walls give strength and a clean skin.'],
    ['Outer wall speed', Math.round(lerp(150, 40, q)) + ' mm/s', 'Slower outer walls print crisper curves and edges.'], ['Inner wall and infill speed', Math.round(lerp(250, 120, q)) + ' mm/s', 'These are hidden, so speed costs little quality.'],
    ['Cooling', r.support > .1 ? 'Fan 100% and slow down on overhangs' : 'Fan 100% after the first layers (PLA)', r.support > .1 ? 'Overhangs need the plastic to set at once.' : 'Cooling keeps small features sharp.'], ['Seam', 'Aligned, on the side facing away from the detail', 'The seam is a small mark on every layer. Put it where nobody looks.']);
  if (r.support > .02) rows.push(['Supports', r.support > .15 ? 'Tree supports, contact gap 0.15 to 0.2 mm' : 'Tree supports on build plate only', `About ${Math.round(r.support * 100)}% of the surface hangs out past the limit. Supports leave marks, so keep them off painted detail.`]);
  if (r.flat > .05 && q > .5) rows.push(['Ironing', 'On top surfaces', 'Flat top faces come out glass-smooth. It adds time.']);
  if (r.seen > .1 && r.seen < .7 && q > .4) rows.push(['Adaptive layer height', 'On, min ' + Math.max(.08, h / 2).toFixed(2) + ' mm, max ' + h.toFixed(2) + ' mm', 'Fine layers only where slopes are gentle, coarse on walls.']);
  return {h, rows} }
globalThis.AlignGeom = {across, loadVec, timeEstimate, hms, advise, underside, makeBase, fin, volumeOf, BASE, setZones, guessDetail, LIMIT, BINS, STEP_RED, prep, matrix, upOf, fromUp, apply, place, oriented, steps, lean, ramp, BED, heat, report, suggest, bestSpin, sphere, flatFaces};
})();
