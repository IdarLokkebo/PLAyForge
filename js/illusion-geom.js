/* Illusions geometry: pictures that play tricks on the eye, as flat prints or as printed relief.
   Three kinds: depth layers (a picture becomes stepped relief), moire pairs (two gratings that shimmer or reveal a picture),
   and op-art (tunnel, cube, checker hole, wave lines). Everything is a grid of cells: each cell has a class, a colour and a height.
   3D parts are built straight from the grid (every part is a closed solid, on the plate at z = 0), split into pieces that fit the bed.
   Plain JavaScript, also runs in Node. */
{
/* ---------- colour maths (OKLab) ---------- */
const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4), gam = c => c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055;
const toLab = h => { const r = lin(parseInt(h.slice(1, 3), 16) / 255), g = lin(parseInt(h.slice(3, 5), 16) / 255), b = lin(parseInt(h.slice(5, 7), 16) / 255);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s] };
const fromLab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  const c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  return '#' + c.map(v => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0')).join('') };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/* Pick n colours from a palette that stay as far apart as possible. Returns the chosen indexes, darkest first,
   and for every palette colour the slot of the nearest chosen colour. */
const fit = (labs, n) => {
  n = Math.max(1, Math.min(n, labs.length)); let idx;
  if (n === 1) idx = [0];
  else if (n >= labs.length) idx = labs.map((_, i) => i);
  else { let bi = 0, bj = 1, bd = -1; for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) { const d = dist(labs[i], labs[j]); if (d > bd) { bd = d; bi = i; bj = j } }
    idx = [bi, bj]; while (idx.length < n) { let best = -1, bs = -1; labs.forEach((l, i) => { if (idx.includes(i)) return; const s = Math.min(...idx.map(j => dist(l, labs[j]))); if (s > bs) { bs = s; best = i } }); idx.push(best) } }
  idx = idx.slice().sort((a, b) => labs[a][0] - labs[b][0]);
  const near = labs.map(l => { let bs = 0, bd = 1e9; idx.forEach((j, s) => { const d = dist(l, labs[j]); if (d < bd) { bd = d; bs = s } }); return bs });
  return {idx, near} };

/* ---------- palettes ---------- */
const C = (name, hex) => ({name, hex});
globalThis.ILLU_PALETTES = {
  'Tunnel dark': [C('Black', '#101018'), C('Deep blue', '#1b2a6b'), C('Violet', '#6a2c91'), C('Magenta', '#d02a84'), C('Orange', '#f28a1f'), C('Cream', '#fbefd0')],
  'Rainbow cube': [C('Purple', '#7a3cc4'), C('Blue', '#2a86e0'), C('Green', '#3cb44a'), C('Yellow', '#f5d31f'), C('Orange', '#f28a1f'), C('Red', '#d8202a')],
  'Mono ink': [C('Ink', '#14141a'), C('Charcoal', '#3b3d45'), C('Grey', '#80838c'), C('Light grey', '#c0c2c8'), C('Paper', '#f4f1ea'), C('White', '#ffffff')],
  'Neon on black': [C('Black', '#0a0a10'), C('Cyan', '#19e6e6'), C('Magenta', '#ff2fb0'), C('Lime', '#b6ff2e'), C('Violet', '#8a4dff'), C('White', '#f6f6ff')],
  'Blue and orange pop': [C('Navy', '#0d2b66'), C('Blue', '#2563e0'), C('Sky', '#8cc4ff'), C('Orange', '#ff8a1e'), C('Sand', '#ffd9a0'), C('White', '#fffaf0')],
  'Warm to cool depth': [C('Deep teal', '#0e3b4a'), C('Teal', '#1f7a8c'), C('Sage', '#7fb9a6'), C('Sand', '#e8dcb0'), C('Apricot', '#f4a261'), C('Coral', '#e76f51')]};

/* colour helper: suggestions from one colour, as OKLCH moves */
globalThis.ILLU_SUGGEST = {
  // the colour across the wheel, with a clearly different lightness: the strongest pop for a pair
  pop: hex => { const [L, a, b] = toLab(hex), C = Math.max(.08, Math.hypot(a, b)), H = Math.atan2(b, a) + Math.PI, L2 = L > .6 ? .35 : .85; return fromLab([L2, Math.cos(H) * C, Math.sin(H) * C]) },
  // n steps from a dark, cool version to a light, warm one, which reads as distance
  depth: (hex, n) => { const [L, a, b] = toLab(hex), C = Math.max(.06, Math.hypot(a, b)), H = Math.atan2(b, a), o = []; for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, h = H - .5 + t * 1; o.push(fromLab([.28 + t * .62, Math.cos(h) * C * (.7 + .5 * t), Math.sin(h) * C * (.7 + .5 * t)])) } return o },
  // how far apart two colours look, 0 to about 1 (below .12 they blur together)
  apart: (a, b) => dist(toLab(a), toLab(b)),
  soften: (hex, k) => { const [L, a, b] = toLab(hex); return fromLab([L + (.62 - L) * k * .5, a * (1 - k * .5), b * (1 - k * .5)]) }};

globalThis.ILLU_DEFAULTS = () => ({
  mode: 'layers', target: '3d',                       // depth layers, moire or op-art; printed in 3D or on paper
  W: 200, H: 200, cell: 1,                            // size of the art in mm, size of one cell in mm
  src: 'tunnel', img: '', imgw: 0, imgh: 0, invert: false, levels: 5, contrast: 1,   // picture: a built in example or your own (small grey copy), steps in depth
  mtype: 'lines', pitch: 4, duty: .5, angle: 3, shift: 2, reveal: 0, frame: 4, gap: 3, plate: 1.2,   // moire: kind, bar spacing, bar share, turn, move, hidden picture strength, frame, spacer, plate thickness
  okind: 'tunnel', rings: 12, twist: 0, gamma: .7, ink: .8,    // op-art: kind, bands, twist, depth pull, outline width
  flat: false, base: 1.6, rel: 4,                     // relief: flat (colour only), plate under the art, total extra height
  ncol: 4, pal: ILLU_PALETTES['Tunnel dark'].map(c => ({...c})), palname: 'Tunnel dark', soft: 25,   // colours the printer can use (0 = swap by hand), the colours, softness
  sheet: 'a4', split: true, layer: .2, bedX: 256, bedY: 256});

/* ---------- the picture: a field of 0 to 1 over the whole art ---------- */
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const SAMPLES = {
  tunnel: (u, v) => Math.min(1, Math.max(Math.abs(u), Math.abs(v))),
  hole: (u, v) => Math.min(1, Math.hypot(u, v)),
  ripple: (u, v) => { const r = Math.hypot(u, v); return clamp01(.5 + .5 * Math.sin(r * 14) * (1 - r * .4)) },
  mountains: (u, v) => clamp01(.5 + .22 * Math.sin(u * 5 + 1) + .16 * Math.sin(u * 11 - v * 3) - .45 * v + .1 * Math.sin(v * 9 + u * 2)),
  heart: (u, v) => { const x = u * 1.25, y = -v * 1.25 + .15, f = (x * x + y * y - 1) ** 3 - x * x * y ** 3; return f < 0 ? .2 + .8 * Math.pow(clamp01(-f), .6) : 0 }};
globalThis.ILLU_SAMPLES = {tunnel: 'Tunnel', hole: 'Hole', ripple: 'Ripples', mountains: 'Hills', heart: 'Heart'};
const decode = s => { try { if (typeof atob === 'function') return Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Uint8Array(Buffer.from(s, 'base64')) } catch (e) { return null } };
function field(P, nx, ny) {
  const f = new Float32Array(nx * ny); let g = null;
  if (P.src === 'image' && P.img && P.imgw > 1 && P.imgh > 1) { g = decode(P.img); if (!g || g.length < P.imgw * P.imgh) g = null }
  const S = SAMPLES[P.src] || SAMPLES.tunnel, R = Math.min(P.W, P.H) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let v;
    if (g) { const x = (i + .5) / nx * (P.imgw - 1), y = (j + .5) / ny * (P.imgh - 1), x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(P.imgw - 1, x0 + 1), y1 = Math.min(P.imgh - 1, y0 + 1), a = x - x0, b = y - y0, w = P.imgw;
      v = (g[y0 * w + x0] * (1 - a) * (1 - b) + g[y0 * w + x1] * a * (1 - b) + g[y1 * w + x0] * (1 - a) * b + g[y1 * w + x1] * a * b) / 255 }
    else v = S(((i + .5) / nx - .5) * P.W / R, ((j + .5) / ny - .5) * P.H / R);
    if (P.invert) v = 1 - v; f[j * nx + i] = clamp01((v - .5) * P.contrast + .5) }
  return f }

/* ---------- the three kinds: each returns grids of classes ---------- */
/* class: 0 and up are the designed steps; 253 background; 254 ink (outline, darkest colour); 255 nothing (no material, no ink) */
const BG = 253, INK = 254, NONE = 255;
const band = (s, n, wmm, ink) => { const t = s * n, k = Math.min(n - 1, Math.floor(t)), fr = t - k; return {k, edge: ink > 0 && Math.min(fr, 1 - fr) * wmm < ink / 2} };
function opart(P, nx, ny) {
  const cls = new Uint8Array(nx * ny).fill(BG), R = Math.min(P.W, P.H) / 2, npal = P.pal.length, K = P.rings, ink = P.ink, F = P.okind === 'waves' ? field(P, nx, ny) : null;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let x = (i + .5) / nx * P.W - P.W / 2, y = P.H / 2 - (j + .5) / ny * P.H, c = BG;
    if (P.okind === 'tunnel') {
      const rr = Math.hypot(x, y), th = P.twist * Math.PI / 180 * (rr / R), cs = Math.cos(th), sn = Math.sin(th), xr = x * cs - y * sn, yr = x * sn + y * cs, d = Math.max(Math.abs(xr), Math.abs(yr)) / R;
      if (d <= 1) { const s = Math.pow(d, P.gamma), dz = Math.max(.02, P.gamma * Math.pow(Math.max(d, .01), P.gamma - 1)), b = band(s, K, R / (K * dz), ink); c = b.edge ? INK : (K - 1 - b.k) % npal }
    } else if (P.okind === 'hole') {
      const r = Math.hypot(x, y) / R;
      if (r <= 1) { if (r < .12) c = INK; else { const s = Math.pow(r, P.gamma), ri = Math.min(K - 1, Math.floor(s * K)), ai = Math.floor((Math.atan2(y, x) + Math.PI) / (2 * Math.PI) * K * 2) % (K * 2), dz = Math.max(.02, P.gamma * Math.pow(r, P.gamma - 1)), b = band(s, K, R / (K * dz), ink); c = b.edge ? INK : ((K - 1 - ri) + ai) % 2 } }
    } else if (P.okind === 'cube') {
      // a hexagon of three rhombus faces (top, right, left); every face has bands that sink toward its middle
      const h = R * .96, V = a => [h * Math.cos(a * Math.PI / 180), h * Math.sin(a * Math.PI / 180)];
      for (const [e1, e2] of [[150, 30], [30, -90], [-90, 150]]) { const A = V(e1), B = V(e2), det = A[0] * B[1] - A[1] * B[0], s = (x * B[1] - y * B[0]) / det, t = (A[0] * y - A[1] * x) / det;
        if (s < 0 || s > 1 || t < 0 || t > 1) continue;
        const d = Math.max(Math.abs(s - .5), Math.abs(t - .5)) * 2, q = band(d, K, h * .5 / K, ink); c = Math.min(s, t, 1 - s, 1 - t) * h < Math.max(ink, .6) / 2 || q.edge ? INK : (K - 1 - q.k) % npal; break }
    } else { // waves: stripes that get thicker where the picture is bright
      const p = P.pitch, yy = (j + .5) / ny * P.H, k = Math.floor(yy / p), fr = yy / p - k, lum = F[j * nx + i], off = .08 * Math.sin(x / P.W * 9 + k * .6);
      c = Math.abs((fr + off + 2) % 1 - .5) < (.06 + lum * .4) ? 1 : 0 }
    cls[j * nx + i] = c }
  return cls }

function moire(P, nx, ny) {
  const F = P.reveal > 0 ? field(P, nx, ny) : null, cnt = Math.min(P.W, P.H) / 4, N = Math.max(8, Math.round(2 * Math.PI * cnt / P.pitch)), sp = 1.5;
  const plate = which => { const cls = new Uint8Array(nx * ny).fill(NONE), th = (which ? P.angle : 0) * Math.PI / 180;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = (i + .5) / nx * P.W - P.W / 2, y = P.H / 2 - (j + .5) / ny * P.H;
      let solid = Math.abs(x) > P.W / 2 - P.frame || Math.abs(y) > P.H / 2 - P.frame, ph;
      if (!solid) {
        if (P.mtype === 'lines') ph = (x * Math.cos(th) + y * Math.sin(th)) / P.pitch;
        else if (P.mtype === 'circles') { const cx = which ? P.shift : 0; ph = Math.hypot(x - cx, y) / P.pitch; if (Math.abs(x) < sp / 2 || Math.abs(y) < sp / 2) solid = true }
        else { const r = Math.hypot(x, y); ph = (Math.atan2(y, x) + th) / (2 * Math.PI) * N; if (r < 2 * P.pitch) solid = true }
        if (which && F) ph += P.reveal * F[j * nx + i];
        if (!solid) solid = ((ph % 1) + 1) % 1 < P.duty }
      if (solid) cls[j * nx + i] = 0 }
    return cls };
  const sp2 = new Uint8Array(nx * ny).fill(NONE); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) / nx * P.W - P.W / 2, y = P.H / 2 - (j + .5) / ny * P.H; if (Math.abs(x) > P.W / 2 - P.frame || Math.abs(y) > P.H / 2 - P.frame) sp2[j * nx + i] = 0 }
  return [plate(0), plate(1), sp2] }

/* ---------- colours and heights for every cell ---------- */
function paint(P, items) {
  const soften = P.soft / 100 * .6, pal = P.pal.map(c => ({name: c.name, hex: soften ? ILLU_SUGGEST.soften(c.hex, soften) : c.hex})), labs = pal.map(c => toLab(c.hex)), manual = P.ncol === 0, n = manual ? 4 : P.ncol;
  const F = fit(labs, n), cols = F.idx.map(i => ({name: pal[i].name, hex: pal[i].hex})), ns = cols.length, swaps = [], used = cols.map(() => 1e9), notes = [];
  const flat = P.flat && !manual;
  for (const it of items) {
    const N = it.nx * it.ny; it.slot = new Uint8Array(N).fill(255); it.ht = new Float32Array(N);
    for (let q = 0; q < N; q++) { const c = it.cls[q]; if (c === NONE) continue;
      let slot, rank = 0;
      if (it.role === 'fixed') { slot = Math.min(ns - 1, it.slot0); it.ht[q] = it.h }
      else { if (it.role === 'ramp') { rank = it.K > 1 ? c / (it.K - 1) : 0; slot = Math.min(ns - 1, Math.floor(c * ns / it.K)) }
        else if (c === BG) { slot = ns - 1; rank = 0 } else if (c === INK) { slot = 0; rank = 0 }
        else { const pi = it.pair ? (c ? P.pal.length - 1 : 0) : c % P.pal.length; slot = F.near[pi]; rank = P.pal.length > 1 ? pi / (P.pal.length - 1) : 0 }
        it.ht[q] = P.base + (flat ? 0 : P.rel * rank);
        if (manual) { slot = Math.min(3, Math.floor(rank * 4 - 1e-9)); if (slot < 0) slot = 0; used[Math.min(ns - 1, slot)] = Math.min(used[Math.min(ns - 1, slot)], it.ht[q]); slot = Math.min(ns - 1, slot) } }
      it.slot[q] = slot}
  }
  if (manual) { cols.forEach((c, s) => { if (used[s] < 1e8) swaps.push({name: c.name, hex: c.hex, z: +used[s].toFixed(2), layer: Math.round(used[s] / P.layer)}) }); swaps.sort((a, b) => a.z - b.z)
}
  // colours that blur together
  let close = null; for (let a = 0; a < ns; a++) for (let b = a + 1; b < ns; b++) if (dist(toLab(cols[a].hex), toLab(cols[b].hex)) < .12) close = [cols[a].name, cols[b].name];
  if (close && ns > 1) notes.push(`${close[0]} and ${close[1]} look alike, so the illusion may wash out. Pick colours that differ in lightness.`);
  return {cols, swaps, notes, manual} }

/* ---------- from cells to a printable solid ---------- */
function solid(it, slot, x0, y0, x1, y1, cell, tris) {
  const {nx, ny} = it, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, X = i => (i - cx) * cell, Y = j => (cy - j) * cell, ok = (i, j) => i >= x0 && i < x1 && j >= y0 && j < y1 && it.slot[j * nx + i] === slot, H = (i, j) => ok(i, j) ? it.ht[j * nx + i] : 0;
  const quad = (a, b, c, d) => tris.push(...a, ...b, ...c, ...a, ...c, ...d), cache = new Map();
  /* every height found round a corner of the grid: a wall's vertical edge gets a vertex at each of them, so it meets the next wall's edge exactly */
  const at = (ci, cj) => { const k = ci * 100003 + cj; let v = cache.get(k); if (!v) { const z = new Set([0]); for (const [a, b] of [[ci - 1, cj - 1], [ci, cj - 1], [ci - 1, cj], [ci, cj]]) if (ok(a, b)) z.add(it.ht[b * nx + a]); v = [...z].sort((p, q) => p - q); cache.set(k, v) } return v };
  const wall = (pc, qc, z0, z1) => { const L = at(...pc).filter(z => z >= z0 && z <= z1), Rr = at(...qc).filter(z => z >= z0 && z <= z1), P = z => [X(pc[0]), Y(pc[1]), z], Q = z => [X(qc[0]), Y(qc[1]), z]; let i = 0, j = 0;
    while (i < L.length - 1 || j < Rr.length - 1) { const nl = i < L.length - 1 ? L[i + 1] : 1e9, nr = j < Rr.length - 1 ? Rr[j + 1] : 1e9;
      if (nl <= nr) { tris.push(...P(L[i]), ...Q(Rr[j]), ...P(L[i + 1])); i++ } else { tris.push(...P(L[i]), ...Q(Rr[j]), ...Q(Rr[j + 1])); j++ } } };
  let vol = 0, zmax = 0;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { if (!ok(i, j)) continue;
    // top and underside are cut per cell on purpose: every edge then meets its neighbour's edge exactly, so the solid is watertight
    const h = it.ht[j * nx + i], xa = X(i), xb = X(i + 1), yt = Y(j), yb = yt - cell;
    quad([xa, yb, h], [xb, yb, h], [xb, yt, h], [xa, yt, h]); quad([xa, yt, 0], [xb, yt, 0], [xb, yb, 0], [xa, yb, 0]); vol += cell * cell * h; if (h > zmax) zmax = h;
    let z0 = H(i + 1, j); if (h > z0) wall([i + 1, j + 1], [i + 1, j], z0, h);
    z0 = H(i - 1, j); if (h > z0) wall([i, j], [i, j + 1], z0, h);
    z0 = H(i, j - 1); if (h > z0) wall([i + 1, j], [i, j], z0, h);
    z0 = H(i, j + 1); if (h > z0) wall([i, j + 1], [i + 1, j + 1], z0, h) }
  return {vol, zmax} }

function build(P) {
  const notes = [], cell = P.cell, paper = P.target === 'paper';
  let nx = Math.max(1, Math.round(P.W / cell)), ny = Math.max(1, Math.round(P.H / cell)), c2 = cell;
  const cap = paper ? 4e6 : 1.6e6; if (nx * ny > cap) { const f = Math.sqrt(nx * ny / cap); c2 = cell * f; nx = Math.round(P.W / c2); ny = Math.round(P.H / c2); notes.push(`The grid was made coarser (${c2.toFixed(2)} mm cells) to stay fast.`) }
  const Pm = P, items = [];
  if (P.mode === 'layers') { const f = field(P, nx, ny), K = Math.max(2, P.levels), cls = new Uint8Array(nx * ny); for (let q = 0; q < cls.length; q++) cls[q] = Math.min(K - 1, Math.floor(f[q] * K)); items.push({name: 'Relief', nx, ny, cls, role: 'ramp', K}) }
  else if (P.mode === 'moire') { const [a, b, s] = moire(P, nx, ny); items.push({name: 'Plate A (front)', nx, ny, cls: a, role: 'fixed', slot0: 0, h: P.plate}, {name: 'Plate B (back)', nx, ny, cls: b, role: 'fixed', slot0: 1, h: P.plate});
    if (!paper) items.push({name: 'Spacer frame', nx, ny, cls: s, role: 'fixed', slot0: 0, h: P.gap}) }
  else items.push({name: 'Op-art', nx, ny, cls: opart(P, nx, ny), role: 'cyc', K: P.rings, pair: P.okind === 'hole' || P.okind === 'waves'});
  const pt = paint(Pm, items); notes.push(...pt.notes);
  const X = {items, cell: c2, nx, ny, cols: pt.cols, swaps: pt.swaps, manual: pt.manual, notes, pieces: [], paper, empty: false};
  // advice
  if (!paper && c2 < .8) notes.push('Cells under 0.8 mm hold more detail than a 0.4 mm nozzle can print.');
  if (P.mode === 'moire') { if (P.pitch * P.duty < .8) notes.push('The bars are under 0.8 mm wide. Raise the spacing or the bar share.'); if (P.pitch * (1 - P.duty) < .8) notes.push('The gaps are under 0.8 mm wide. Lower the bar share.') }
  if (!paper && P.ncol === 1 && P.flat) notes.push('One colour and Flat makes a picture nobody can see. Switch Flat off so the art shows as relief.');
  if (pt.manual) { notes.push('Swap by hand: ' + (pt.swaps.length ? pt.swaps.map(s => `${s.name} from ${s.z} mm (layer ${s.layer})`).join(', ') : 'nothing to swap') + '. Insert the filament change in the slicer at each height.'); if (P.flat) notes.push('Manual swaps need relief, so Flat is ignored.') }
  if (P.mode !== 'layers' && P.soft < 15 && (P.okind === 'tunnel' || P.okind === 'hole' || P.mode === 'moire')) notes.push('High contrast and fine repeats can make some people dizzy, or give them headaches. Raise Softness, or hang this one where people can look away.');
  if (!paper) {
    const bx = P.bedX, by = P.bedY; let tx = 1, ty = 1;
    if (P.split) { tx = Math.max(1, Math.ceil(P.W / bx - 1e-6)); ty = Math.max(1, Math.ceil(P.H / by - 1e-6)) }
    let vol = 0, hmax = 0;
    for (const it of items) { const cw = Math.ceil(nx / tx), ch = Math.ceil(ny / ty), nT = tx * ty;
      for (let b = 0; b < ty; b++) for (let a = 0; a < tx; a++) { const x0 = a * cw, x1 = Math.min(nx, x0 + cw), y0 = b * ch, y1 = Math.min(ny, y0 + ch); if (x0 >= nx || y0 >= ny) continue;
        const parts = [], nm = items.length > 1 ? it.name : 'Art', name = nT > 1 ? `${nm} ${b * tx + a + 1} of ${nT}` : nm;
        const slots = P.ncol === 0 ? [0] : pt.cols.map((_, s) => s);
        for (const s of slots) { const tris = []; const src = P.ncol === 0 ? {...it, slot: it.slot.map(q => q === 255 ? 255 : 0)} : it; const r = solid(src, s, x0, y0, x1, y1, c2, tris); if (!tris.length) continue;
          parts.push({slot: s, name: P.ncol === 0 ? 'All colours' : pt.cols[s].name, hex: P.ncol === 0 ? pt.cols[0].hex : pt.cols[s].hex, tris: Float32Array.from(tris), vol: r.vol, zmax: r.zmax}); vol += r.vol; hmax = Math.max(hmax, r.zmax) }
        if (parts.length) X.pieces.push({name, item: it.name, w: (x1 - x0) * c2, d: (y1 - y0) * c2, h: Math.max(...parts.map(p => p.zmax)), parts}) } }
    X.vol = vol; X.tiles = [tx, ty];
    if (tx * ty > 1) notes.push(`Split into ${tx} × ${ty} pieces of up to ${(Math.ceil(nx / tx) * c2).toFixed(0)} × ${(Math.ceil(ny / ty) * c2).toFixed(0)} mm. Glue the edges flat on a table. Pegs are not made yet.`);
    X.dims = `${P.W} × ${P.H} mm${tx * ty > 1 ? ', ' + tx * ty + ' pieces' : ''}, up to ${hmax.toFixed(1)} mm high`;
    if (!X.pieces.length) { X.empty = true; notes.push('Nothing to print. Check the sizes.') } }
  else { const uw = (P.sheet === 'a3' ? 297 : 210) - 20, uh = (P.sheet === 'a3' ? 420 : 297) - 20; X.pages = [Math.ceil(P.W / uw - 1e-6), Math.ceil(P.H / uh - 1e-6)]; X.vol = 0;
    X.dims = `${P.W} × ${P.H} mm, ${X.pages[0] * X.pages[1]} ${P.sheet.toUpperCase()} page${X.pages[0] * X.pages[1] > 1 ? 's' : ''} per sheet of art` }
  return X }

/* runs of equal colour in every row: for the picture and for paper */
function runs(it) { const o = []; for (let j = 0; j < it.ny; j++) for (let i = 0; i < it.nx;) { const s = it.slot[j * it.nx + i]; let e = i + 1; while (e < it.nx && it.slot[j * it.nx + e] === s) e++; if (s !== 255) o.push([j, i, e, s]); i = e } return o }

globalThis.IlluGeom = {build, runs, fit, toLab, fromLab, dist};
}
