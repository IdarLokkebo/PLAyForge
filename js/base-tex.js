/* Base maker textures: surface patterns for the top of a base, and the masks that decide where each one shows.
   Plain functions with no page and no modeller, so the whole file also runs in Node (npm run test:base).
   A texture answers, for a point x, y in mm: r = relief (1 = the top, 0 = the deepest) and c = 1 where the second colour belongs (joints, cracks, crests). */
globalThis.BaseTex = (() => {
const TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / ((b - a) || 1e-9))); return t * t * (3 - 2 * t) }, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const hash = (i, j, s) => { let h = (Math.imul(Math.floor(i), 374761393) + Math.imul(Math.floor(j), 668265263) + Math.imul(Math.floor(s), 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296 };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b };
const fbm = (x, y, s, o = 4) => { let a = .5, f = 1, t = 0, n = 0; for (let k = 0; k < o; k++) { t += a * noise(x * f + k * 7.3, y * f - k * 3.1, s + k * 17); n += a; a *= .5; f *= 2.03 } return t / n };
const V = {d1: 0, d2: 0, id: 0};
function vor(x, y, s) { const i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ci = i + a, cj = j + b, d = Math.hypot(ci + .1 + .8 * hash(ci, cj, s) - x, cj + .1 + .8 * hash(cj, ci, s + 5) - y); if (d < d1) { d2 = d1; d1 = d; id = hash(ci, cj, s + 9) } else if (d < d2) d2 = d }
  V.d1 = d1; V.d2 = d2; V.id = id; return V }
const ridged = (x, y, s) => { let a = .5, f = 1, t = 0, n = 0; for (let k = 0; k < 5; k++) { t += a * (1 - Math.abs(2 * noise(x * f + k * 5.1, y * f - k * 2.7, s + k * 13) - 1)); n += a; a *= .5; f *= 2.1 } return t / n };

/* ---------- the textures ---------- */
const TEX = {
  smooth: (x, y, p, o) => { o.r = 1; o.c = 0 },
  brick: (x, y, p, o) => { const bw = p.s, bh = p.s * .42, row = Math.floor(y / bh), xx = x + (row & 1 ? bw / 2 : 0) + hash(row, 3, p.seed) * bw * .15, col = Math.floor(xx / bw), u = xx - col * bw, v = y - row * bh, d = Math.min(u, bw - u, v, bh - v), g = p.gap / 2, e = ss(g, g + Math.max(.3, p.gap * .4), d), h = hash(col, row, p.seed), n = fbm(x / (p.s * .3), y / (p.s * .3), p.seed + 3, 3);
    o.r = e * cl(1 - p.rough * (.5 * h * h + .6 * n * n)); o.c = e < .5 ? 1 : 0 },
  tiles: (x, y, p, o) => { const s = p.s, i = Math.floor(x / s), j = Math.floor(y / s), u = x - i * s, v = y - j * s, d = Math.min(u, s - u, v, s - v), g = p.gap / 2, e = ss(g, g + Math.max(.35, p.gap * .5), d), h = hash(i, j, p.seed), n = fbm(x / (s * .25), y / (s * .25), p.seed + 5, 3);
    let r = e * cl(1 - p.rough * (.55 * h + .45 * n) * .9), c = e < .5;
    if (hash(i, j, p.seed + 11) < .2) { const a = hash(i, j, p.seed + 12) * Math.PI, cx = u - s / 2, cy = v - s / 2, dd = Math.abs(-Math.sin(a) * cx + Math.cos(a) * cy + (fbm(x / (s * .3), y / (s * .3), p.seed + 13, 2) - .5) * s * .25); if (dd < Math.max(.45, s * .03) && Math.hypot(cx, cy) < s * .45) { r *= .25; c = true } }
    o.r = r; o.c = c ? 1 : 0 },
  flagstone: (x, y, p, o) => { const q = vor(x / p.s, y / p.s, p.seed), ed = (q.d2 - q.d1) * p.s / 2, g = p.gap / 2, e = ss(g, g + Math.max(.35, p.gap * .5), ed); o.r = e * cl(1 - p.rough * .7 * q.id); o.c = e < .5 ? 1 : 0 },
  cobble: (x, y, p, o) => { const q = vor(x / p.s, y / p.s, p.seed), ed = (q.d2 - q.d1) * p.s / 2, g = p.gap / 2, e = ss(g, g + Math.max(.35, p.gap * .5), ed); o.r = e * cl(1 - .55 * ss(.1, .7, q.d1) - p.rough * .3 * q.id); o.c = e < .5 ? 1 : 0 },
  wood: (x, y, p, o) => { const w = p.s, L = w * 5.5, row = Math.floor(y / w), xx = x + hash(row, 1, p.seed) * L, col = Math.floor(xx / L), u = xx - col * L, v = y - row * w, d = Math.min(u, L - u, v, w - v), g = p.gap / 2, e = ss(g, g + .3, d), gr = noise(x / (w * 3.5), y / (w * .12), p.seed + 2), h = hash(col, row, p.seed + 3);
    o.r = e * cl(1 - p.rough * (.35 * gr + .35 * h)); o.c = e < .5 ? 1 : 0 },
  sandstone: (x, y, p, o) => { const n = fbm(x / p.s, y / p.s, p.seed, 5), l = noise(x / (p.s * 2.5), y / (p.s * .22), p.seed + 4), a = .25 + .75 * p.rough; o.r = cl(1 - a * (.65 * (1 - n) + .45 * (1 - l))); o.c = l < .3 ? 1 : 0 },
  rough: (x, y, p, o) => { const n = fbm(x / p.s, y / p.s, p.seed, 5), a = .25 + .75 * p.rough; o.r = cl(1 - a * 1.5 * (1 - n)); o.c = n < .3 ? 1 : 0 },
  concrete: (x, y, p, o) => { const n = fbm(x / (p.s * .25), y / (p.s * .25), p.seed, 3), q = vor(x / (p.s * .7), y / (p.s * .7), p.seed + 1), pit = q.id > .82 ? 1 - ss(.05, .2, q.d1) : 0; o.r = cl(1 - (.15 + .5 * p.rough) * (1 - n) - .7 * pit); o.c = pit > .5 ? 1 : 0 },
  water: (x, y, p, o) => { const w = fbm(x / (p.s * 2), y / (p.s * 2), p.seed, 2) * TAU * 1.2, k = TAU / p.s, a = hash(p.seed, 1, 0) * TAU, f = (ax, l, ph) => Math.sin(k * l * (x * Math.cos(ax) + y * Math.sin(ax)) + ph + w * l);
    const t = .5 + .5 * (.5 * f(a, 1, 0) + .3 * f(a + 1.1, 1.7, 2) + .2 * f(a - 1.7, 2.6, 4)); o.r = cl(1 - (1 - t) * (.35 + .65 * p.rough)); o.c = t > .8 ? 1 : 0 },
  slime: (x, y, p, o) => { const m = fbm(x / p.s, y / p.s, p.seed, 3), q = vor(x / (p.s * .35), y / (p.s * .35), p.seed + 6), b = q.id > .7 ? Math.sqrt(Math.max(0, 1 - q.d1 / .45)) : 0; o.r = cl(.3 + .55 * ss(.3, .7, m) + .3 * b); o.c = b > .4 || m > .62 ? 1 : 0 },
  urban: (x, y, p, o) => { const w = p.s, h = w * .7, row = Math.floor(y / h), xx = x + (row & 1 ? w / 2 : 0), col = Math.floor(xx / w), u = xx - col * w, v = y - row * h, d = Math.min(u, w - u, v, h - v), g = p.gap / 2, e = ss(g, g + .3, d), hh = hash(col, row, p.seed), n = fbm(x / (w * .12), y / (w * .12), p.seed + 2, 2);
    let cr = 0; if (hash(col, row, p.seed + 4) < .45) { const q = vor(x / (w * .5), y / (w * .5), p.seed + 3); cr = 1 - ss(.15, .45, (q.d2 - q.d1) * w * .25) }
    o.r = cl(e * cl(1 - p.rough * (.35 * hh + .3 * n)) - .6 * cr); o.c = e < .5 || cr > .5 ? 1 : 0 },
  grass: (x, y, p, o) => { const g = Math.max(.9, p.s * .2), q = vor(x / g, y / g, p.seed), hh = 1 - p.rough * (1 - (.35 + .65 * q.id)), m = .75 + .25 * ss(.3, .7, fbm(x / (p.s * 1.5), y / (p.s * 1.5), p.seed + 2, 2)), b = 1 - ss(0, .75, q.d1); o.r = cl(.25 + .75 * b * hh * m); o.c = b * hh > .55 ? 1 : 0 },
  mud: (x, y, p, o) => { const wx = fbm(x / p.s + 3, y / p.s, p.seed + 1, 2) * .8, m = fbm(x / p.s + wx, y / p.s + wx, p.seed, 4), k = .4 + .6 * p.rough, rp = 1 - .8 * k;
    if (m > .62) { o.r = rp - .03; o.c = 1 } else { o.r = cl(1 - .8 * k * ss(.1, .6, m)); o.c = 0 } },
  rocky: (x, y, p, o) => { const R = ridged(x / p.s, y / p.s, p.seed); o.r = cl(1 - (.25 + .75 * p.rough) * 1.5 * (1 - R)); o.c = R < .3 ? 1 : 0 },
  moss: (x, y, p, o) => { const q = vor(x / (p.s * .35), y / (p.s * .35), p.seed), dome = Math.pow(Math.max(0, 1 - q.d1 / .85), .7), m = ss(.3, .7, fbm(x / (p.s * 1.5), y / (p.s * 1.5), p.seed + 2, 3)); o.r = cl(.3 + .7 * dome * (.45 + .55 * m)); o.c = dome > .7 ? 1 : 0 },
  cyber: (x, y, p, o) => { const s = p.s, q = (Math.sqrt(3) / 3 * x - y / 3) / s, r = 2 / 3 * y / s; let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r); const dx = Math.abs(rx - q), dy = Math.abs(ry + q + r), dz = Math.abs(rz - r);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    const cx = s * Math.sqrt(3) * (rx + rz / 2), cy = s * 1.5 * rz, lx = x - cx, ly = y - cy, inr = s * Math.sqrt(3) / 2, m = Math.max(Math.abs(lx), Math.abs(lx * .5 + ly * .866), Math.abs(lx * .5 - ly * .866)), d = inr - m, g = p.gap / 2, e = ss(g, g + .35, d), id = hash(rx, rz, p.seed);
    let r1 = e * (id < .15 ? .75 : 1), c = e < .5, tr = false;
    for (let k = 0; k < 6 && !tr; k++) if (hash(rx, rz, p.seed + 20 + k) < .3) { const a = k * Math.PI / 3, ex = Math.cos(a) * inr, ey = Math.sin(a) * inr, t = cl((lx * ex + ly * ey) / (inr * inr)); if (Math.hypot(lx - ex * t, ly - ey * t) < Math.max(.3, p.gap * .5)) tr = true }
    const rd = Math.hypot(lx, ly); if (tr && e > .5) { r1 = Math.min(r1, .45); c = true }
    if (id > .5) { if (rd < s * .28) { r1 = 1; c = false } else if (rd < s * .28 + Math.max(.35, p.gap * .5)) { r1 = Math.min(r1, .4); c = true } }
    o.r = r1; o.c = c ? 1 : 0 },
  scifi: (x, y, p, o) => { const w = p.s, h = w * .62, i = Math.floor(x / w), j = Math.floor(y / h), u = x - i * w, v = y - j * h, d = Math.min(u, w - u, v, h - v), g = p.gap / 2, e = ss(g, g + .3, d), id = hash(i, j, p.seed), lvl = id < .4 ? 1 : id < .7 ? .8 : .62;
    let r = e * lvl, c = e < .5; const rr = Math.max(.5, p.gap * .45); if (Math.hypot(Math.min(u, w - u) - g - 1.6, Math.min(v, h - v) - g - 1.6) < rr) { r = 1; c = false }
    if (id > .88 && e > .5 && d > g + 1.5) { const pitch = Math.max(1.8, p.gap * 1.6); if ((v - g - 1.5 + pitch * 10) % pitch < pitch * .45) { r = .25; c = true } }
    o.r = r; o.c = c ? 1 : 0 },
  dunes: (x, y, p, o) => { const a = hash(p.seed, 2, 0) * Math.PI, t = (x * Math.cos(a) + y * Math.sin(a)) / p.s + (fbm(x / (p.s * 2.5), y / (p.s * 2.5), p.seed, 3) - .5) * 1.6, w = Math.abs(Math.sin(t * Math.PI)); o.r = cl(1 - (.3 + .7 * p.rough) * (1 - Math.pow(w, .7))); o.c = 0 }};

/* name, what each slider means for it, and where it starts. gap: joint width in mm; the second colour is what c marks */
const LIST = [
  ['smooth', 'Smooth', {s: 10, gap: 1, depth: 0, rough: 0}, '', ''],
  ['brick', 'Bricks', {s: 9, gap: 1.2, depth: .9, rough: .35}, 'Brick length', 'Mortar'],
  ['tiles', 'Dungeon tiles', {s: 10, gap: 1, depth: .8, rough: .4}, 'Tile size', 'Joints and cracks'],
  ['flagstone', 'Flagstones', {s: 14, gap: 1.2, depth: 1, rough: .4}, 'Stone size', 'Joints'],
  ['cobble', 'Cobbles', {s: 7, gap: .9, depth: 1.2, rough: .4}, 'Stone size', 'Gaps'],
  ['wood', 'Wooden floor', {s: 6, gap: .6, depth: .6, rough: .4}, 'Plank width', 'Gaps'],
  ['sandstone', 'Sandstone', {s: 9, gap: 0, depth: 1.2, rough: .5}, 'Grain size', 'Strata'],
  ['rough', 'Rough stone', {s: 6, gap: 0, depth: 1.2, rough: .6}, 'Grain size', 'Crevices'],
  ['concrete', 'Concrete', {s: 8, gap: 0, depth: .6, rough: .4}, 'Grain size', 'Pits'],
  ['water', 'Water', {s: 9, gap: 0, depth: 1.2, rough: .6}, 'Wave length', 'Crests'],
  ['slime', 'Slime', {s: 16, gap: 0, depth: 1.3, rough: .5}, 'Blob size', 'Shine'],
  ['urban', 'Urban paving', {s: 14, gap: .9, depth: .8, rough: .4}, 'Slab size', 'Joints and cracks'],
  ['grass', 'Grass', {s: 7, gap: 0, depth: 2, rough: .5}, 'Tuft size', 'Tips'],
  ['mud', 'Mud', {s: 20, gap: 0, depth: 1.8, rough: .6}, 'Pool size', 'Puddles'],
  ['rocky', 'Rocky ground', {s: 16, gap: 0, depth: 2.5, rough: .6}, 'Rock size', 'Crevices'],
  ['moss', 'Moss', {s: 10, gap: 0, depth: 1.4, rough: .5}, 'Clump size', 'Tips'],
  ['cyber', 'Cybernetic', {s: 6, gap: .7, depth: .9, rough: .3}, 'Cell size', 'Circuits'],
  ['scifi', 'Sci-fi panels', {s: 12, gap: .8, depth: 1, rough: .3}, 'Panel size', 'Seams and vents'],
  ['dunes', 'Sand ripples', {s: 10, gap: 0, depth: 1, rough: .6}, 'Ripple spacing', '']];
const INFO = Object.fromEntries(LIST.map(([id, name, d, size, second]) => [id, {id, name, def: d, size, second, gap: d.gap > 0}]));

/* ---------- masks: where a layer shows (0 to 1) ---------- */
const NS = (() => { let a = 0, b = 0; const N = 6000; for (let i = 0; i < N; i++) { const v = fbm(i * .377, i * .619 % 97, 4242, 3); a += v; b += v * v } a /= N; return {mean: a, sd: Math.sqrt(b / N - a * a)} })();
const zq = p => { p = cl(p, .001, .999); const q = p < .5 ? p : 1 - p, t = Math.sqrt(-2 * Math.log(q)), z = t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t * t * t); return p < .5 ? z : -z }; // upper-tail quantile
function mask(L, x, y, dist) {
  let m = 1; const f = Math.max(.05, L.feather || 0), rag = L.rag ? (fbm(x / 7 + 11, y / 7, L.seed + 401, 3) - .5) * 2 * L.rag : 0;
  switch (L.mask) {
    case 'patches': { const n = fbm(x / L.msize, y / L.msize, L.seed + 101, 3), thr = NS.mean + NS.sd * zq(L.cover / 100), w = NS.sd * (.04 + 1.4 * (L.soft || 0)); m = ss(thr - w, thr + w, n); break }
    case 'circle': case 'rect': { const a = (L.rot || 0) * Math.PI / 180, dx = x - L.zx, dy = y - L.zy, lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a), hw = Math.max(.1, L.zw / 2), hd = Math.max(.1, L.zd / 2);
      const sd = L.mask === 'circle' ? (Math.hypot(lx / hw, ly / hd) - 1) * Math.min(hw, hd) : Math.max(Math.abs(lx) - hw, Math.abs(ly) - hd); m = 1 - ss(-f / 2, f / 2, sd + rag); break }
    case 'edge': m = 1 - ss(L.zw - f / 2, L.zw + f / 2, dist + rag); break;
    case 'path': { const a = (L.rot || 0) * Math.PI / 180, dx = x - L.zx, dy = y - L.zy, t = dx * Math.cos(a) + dy * Math.sin(a), n = -dx * Math.sin(a) + dy * Math.cos(a), w = (fbm(t / (L.msize || 20) + 3, 5, L.seed + 202, 2) - .5) * 2 * (L.wob || 0); m = 1 - ss(L.zw / 2 - f / 2, L.zw / 2 + f / 2, Math.abs(n + w) + rag); break }
  }
  return L.invert ? 1 - m : m }

/* ---------- a whole design of layers over a grid ---------- */
// rotation of the pattern, in the layer's own frame
function point(layers, x, y, dist, o, maxDrop) {
  let drop = 0, slot = layers.length ? layers[0].c1 : 0; const t = {r: 1, c: 0};
  for (let k = 0; k < layers.length; k++) { const L = layers[k]; if (L.hide) continue; const m = k === 0 ? 1 : mask(L, x, y, dist); if (m <= 0) continue;
    const a = (L.ang || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), xr = x * ca + y * sa, yr = -x * sa + y * ca; (TEX[L.tex] || TEX.smooth)(xr, yr, L, t);
    if (L.relief !== 'off') drop += (L.depth * (1 - t.r) - drop) * m; if (m >= .5) slot = t.c > .5 ? L.c2 : L.c1 }
  o.drop = Math.min(maxDrop, Math.max(0, drop)); o.slot = slot }

// grid: {nx, ny, x0, y0, c, inside, dist}; points on the grid corners, a colour for each cell between four of them
function field(layers, G, maxDrop) {
  const {nx, ny, x0, y0, c} = G, drop = new Float32Array(nx * ny), slot = new Uint8Array((nx - 1) * (ny - 1)), o = {drop: 0, slot: 0};
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; point(layers, x0 + i * c, y0 + j * c, G.dist[k], o, maxDrop); drop[k] = o.drop }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, d = (G.dist[k] + G.dist[k + 1] + G.dist[k + nx] + G.dist[k + nx + 1]) / 4; point(layers, x0 + (i + .5) * c, y0 + (j + .5) * c, d, o, maxDrop); slot[j * (nx - 1) + i] = o.slot }
  return {drop, slot} }

// a small picture of a texture: relief shading with the second colour tinted, for the picker
function thumb(id, n = 40, mm = 36) {
  const p = {...INFO[id].def, seed: 7}, L = [{...p, tex: id, relief: 'on', c1: 0, c2: 1, mask: 'all'}], out = new Uint8ClampedArray(n * n * 4), o = {drop: 0, slot: 0}, h = new Float32Array((n + 1) * (n + 1)), md = Math.max(.1, p.depth || 1);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { point(L, i / n * mm, j / n * mm, 9, o, 99); h[j * (n + 1) + i] = o.drop }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i, dz = ((h[k] - h[k + 1]) + (h[k] - h[k + n + 1])) / md * 1.1; point(L, (i + .5) / n * mm, (j + .5) / n * mm, 9, o, 99);
    const lit = cl(.62 + dz * .35 - h[k] / md * .35, .12, 1) * 235, q = ((n - 1 - j) * n + i) * 4, s = o.slot === 1; out[q] = lit * (s ? .8 : .95); out[q + 1] = lit * (s ? .75 : .95); out[q + 2] = lit * (s ? 1 : .95); out[q + 3] = 255 }
  return {n, data: out} }

// a layer with every value a new one starts from
const layer = (tex = 'brick', o = {}) => ({name: INFO[tex].name, tex, ...INFO[tex].def, seed: 1 + Math.floor(Math.random() * 9000), ang: 0, relief: 'on', c1: 0, c2: 1, mask: 'all', invert: false, feather: 3, rag: 0, cover: 40, msize: 28, soft: .3, zx: 0, zy: 0, zw: 30, zd: 30, rot: 0, wob: 0, hide: false, ...o});
return {TEX, LIST, INFO, field, point, mask, layer, thumb, fbm, noise, hash, vor};
})();
