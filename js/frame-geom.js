/* Frame maker geometry: a side profile swept round a picture, ornaments that follow the profile, and cuts into pieces.
   The frame lies with its back at z = 0 and its front facing +z.
   Across the moulding, x = 0 is the edge nearest the picture and x = P.pw is the outer edge. */
globalThis.FRAME_PROFILES = { // points from the inside to the outside, as parts of the width and height; c = the curve to the next point
  'Flat': [[0, .85, 'line'], [.04, 1, 'line'], [.96, 1, 'line'], [1, .85, 'line']],
  'Bevel': [[0, .55, 'line'], [.8, 1, 'line'], [1, 1, 'line']],
  'Scoop': [[0, .55, 'line'], [.1, .55, 'hollow'], [.8, 1, 'line'], [1, 1, 'line']],
  'Rounded': [[0, .5, 'round'], [.5, 1, 'round'], [1, .5, 'line']],
  'Ogee': [[0, .5, 'line'], [.12, .5, 's'], [.75, .92, 'line'], [.75, 1, 'line'], [1, 1, 'line']],
  'Classic': [[0, .5, 'bead'], [.14, .5, 'line'], [.18, .45, 'hollow'], [.58, .8, 'line'], [.62, .86, 'round'], [.82, 1, 'round'], [1, .72, 'line']],
  'Reverse': [[0, 1, 'line'], [.2, 1, 's'], [.85, .5, 'line'], [1, .5, 'line']],
  'Fluted': [[0, .7, 'line'], [.08, .85, 'line'], [.14, .85, 'flute'], [.34, .85, 'line'], [.4, .85, 'flute'], [.6, .85, 'line'], [.66, .85, 'flute'], [.86, .85, 'line'], [.92, .85, 'line'], [1, .7, 'line']]};
globalThis.FRAME_MOTIFS = ['Laurel leaf', 'Leaf pair', 'Oak leaf', 'Fern', 'Palmette', 'Rosette', 'Corner spray'];

// the front of a profile as [across, height] in mm, always going outwards
globalThis.frameCurve = (nodes, W, H) => {
  const o = [], add = (x, y) => { const l = o[o.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - y) > .004) o.push([x, y]) };
  nodes.forEach((n, i) => { const x0 = n.x * W, y0 = n.y * H; add(x0, y0); const m = nodes[i + 1]; if (!m) return;
    const dx = m.x * W - x0, dy = m.y * H - y0; if (n.c === 'line' || dx < .01) return;
    for (let k = 1; k < 14; k++) { const t = k / 14, a = t * Math.PI / 2, up = [dx * (1 - Math.cos(a)), dy * Math.sin(a)], flat = [dx * Math.sin(a), dy * (1 - Math.cos(a))];
      if (n.c === 'round' || n.c === 'hollow') { const q = (n.c === 'round') === (dy > 0) ? up : flat; add(x0 + q[0], y0 + q[1]) }
      else if (n.c === 's') add(x0 + dx * t, y0 + dy * t * t * (3 - 2 * t));
      else { const b = t * Math.PI; add(x0 + dx * (1 - Math.cos(b)) / 2, y0 + dy * (1 - Math.cos(b)) / 2 + (n.c === 'bead' ? 1 : -1) * Math.sin(b) * dx / 2) } } });
  return o };

globalThis.FrameGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS, Mesh} = wasm, TAU = Math.PI * 2, H = CG.h, Q = Math.SQRT1_2;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = []; H.free() };
const cs = p => K(new CS(p.filter(q => q.length > 2), 'NonZero'));
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 };
const ccw = p => area(p) < 0 ? [...p].reverse() : p;
const ext = (c, z0, z1) => !c || c.isEmpty() || z1 <= z0 ? null : K(K(c.extrude(z1 - z0)).translate([0, 0, z0]));
const grow = (c, d) => Math.abs(d) < 1e-6 ? c : K(c.offset(d, 'Round', 2, 32));
const circ = (r, x = 0, y = 0, n = 40) => [...Array(n)].map((_, i) => [x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU)]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/* ---------- leaf motifs, longest side 1 ---------- */
const at = (p, x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]) };
// a leaf that starts at the origin and points along +x
const blade = (L, W, lobes = 0) => { const up = [], n = lobes ? 28 : 16; for (let i = 0; i <= n; i++) { const t = i / n, w = W / 2 * Math.sin(Math.PI * Math.pow(t, .8)) * (lobes ? .78 + .22 * Math.cos(t * lobes * TAU + Math.PI) : 1); up.push([t * L, w]) }
  return ccw([...up, ...up.slice(1, -1).reverse().map(([x, y]) => [x, -y])]) };
const vein = (L, W) => ccw([[L * .1, -W * .05], [L * .78, -W * .02], [L * .78, W * .02], [L * .1, W * .05]]);
const deg = a => a * Math.PI / 180;
function sprig(n, L, x, y, a) { const add = [], cut = [], leaf = (px, pa, l) => { add.push(at(at(blade(l, l * .42), px, 0, pa), x, y, a)); cut.push(at(at(vein(l, l * .42), px, 0, pa), x, y, a)) };
  add.push(at(rect(0, -L * .018, L * .8, L * .018), x, y, a));
  for (let i = 0; i < n; i++) { const t = i / n, l = L * (.42 - .16 * t); leaf(L * .72 * t + L * .04, deg(42), l); leaf(L * .72 * t + L * .04, deg(-42), l) }
  leaf(L * .7, 0, L * .3); return {add, cut} }
const DRAW = {
  'Laurel leaf': () => ({add: [blade(1, .44)], cut: [vein(1, .44)]}),
  'Leaf pair': () => { const o = {add: [circ(.09)], cut: []}; for (const s of [1, -1]) { o.add.push(at(blade(.9, .36), 0, 0, deg(28 * s))); o.cut.push(at(vein(.9, .36), 0, 0, deg(28 * s))) } return o },
  'Oak leaf': () => ({add: [blade(1, .72, 4), rect(-.14, -.025, .1, .025)], cut: [vein(1, .5)]}),
  'Fern': () => sprig(5, 1, 0, 0, 0),
  'Palmette': () => { const o = {add: [circ(.13)], cut: []}; for (const [a, l] of [[0, 1], [26, .92], [52, .76], [78, .58]]) for (const s of a ? [1, -1] : [1]) { o.add.push(at(blade(l, .23), 0, 0, deg(90 + a * s))); o.cut.push(at(vein(l, .2), 0, 0, deg(90 + a * s))) } return o },
  'Rosette': () => { const o = {add: [], cut: [], top: [circ(.17)]}; for (let i = 0; i < 8; i++) { o.add.push(at(blade(.5, .3), 0, 0, i / 8 * TAU)); o.cut.push(at(vein(.5, .25), 0, 0, i / 8 * TAU)) } return o },
  // grows from the corner along both sides; not centred, so it stays anchored to the corner
  'Corner spray': () => { const a = sprig(5, 1, 0, 0, deg(-45)), b = sprig(5, 1, 0, 0, deg(-135)), o = {add: [...a.add, ...b.add], cut: [...a.cut, ...b.cut], top: [circ(.12)], anchor: true};
    for (const s of [1, -1, 0]) o.top.push(at(blade(.26, .13), 0, 0, deg(90 + 55 * s))); return o }};
const lib = {};
function motif(n) { if (lib[n]) return lib[n]; if (!DRAW[n]) return H.builtin(n);
  const d = DRAW[n](); let c = K(cs(d.add).subtract(cs(d.cut))); if (d.top) c = K(c.add(cs(d.top)));
  const b = c.bounds(), w = b.max[0] - b.min[0], h = b.max[1] - b.min[1], s = 1 / Math.max(w, h);
  if (!d.anchor) c = K(c.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]));
  return lib[n] = {w: w * s, h: h * s, all: K(c.scale([s, s])).toPolygons(), layers: []} }

/* ---------- a closed section swept round a rectangle with mitred corners ---------- */
function ring(sec, A, B) {
  const p = ccw(sec), n = p.length, v = [], t = [];
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (const [x, y] of p) v.push(sx * (A + x), sy * (B + x), y);
  for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) { const a = k * n + j, b = k * n + (j + 1) % n, c = (k + 1) % 4 * n + j, d = (k + 1) % 4 * n + (j + 1) % n; t.push(a, c, b, b, c, d) }
  const make = tv => new Manifold(new Mesh({numProp: 3, vertProperties: new Float32Array(v), triVerts: new Uint32Array(tv)}));
  let m = make(t); if (m.volume() < 0) { m.delete(); for (let i = 0; i < t.length; i += 3) [t[i + 1], t[i + 2]] = [t[i + 2], t[i + 1]]; m = make(t) }
  return K(m) }

/* ---------- bodies per colour, painted in order ---------- */
function Part() { const B = new Map(); return {B,
  paint(m, slot) { if (!m || m.isEmpty()) return; for (const [s, b] of B) if (s !== slot) B.set(s, K(b.subtract(m))); B.set(slot, B.has(slot) ? K(B.get(slot).add(m)) : m) },
  cut(m) { if (!m || m.isEmpty()) return; for (const [s, b] of B) B.set(s, K(b.subtract(m))) }} }

const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) };
// distance to the edge of a polygon, negative outside
const depth = (p, x, y) => { let d = 1e9, o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; d = Math.min(d, segDist(x, y, a, b)); if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) o = !o } return o ? d : -d };

/* ---------- the shape of the moulding ---------- */
function moulding(P) {
  const W = P.pw, float = P.mount === 'float', notes = [], c0 = frameCurve(P.nodes, W, P.ph), rw = float ? 0 : Math.min(P.rabW, W - 3), rd = P.rabD;
  let c = c0;
  if (!float && !c.some(q => Math.abs(q[0] - rw) < .01)) { const i = c.findIndex(q => q[0] > rw); if (i > 0) { const a = c[i - 1], b = c[i], t = (rw - a[0]) / (b[0] - a[0]); c = [...c.slice(0, i), [rw, a[1] + (b[1] - a[1]) * t], ...c.slice(i)] } }
  // underside of the lip: flat, or rising at 45 degrees towards the picture so it prints without supports
  let rise = 0;
  if (!float) { const need = rd + 1.2, sight = Math.min(...c.filter(q => q[0] <= rw + .01).map((q) => q[1] + 0));
    if (sight < need - .001) notes.push('The profile is too low over the picture, so its inner edge was raised to leave a lip of 1.2 mm. Make the frame higher or the rebate shallower.');
    if (P.lip === 'slope') { rise = rw; for (const q of c) if (q[0] < rw - .01) rise = Math.min(rise, (Math.max(q[1], need) - 1.2 - rd) / (1 - q[0] / rw)); rise = Math.max(0, rise);
      if (rise < rw * .8) notes.push('The lip is too thin to slope at 45 degrees. Raise the inner edge of the profile, or use supports under the lip.') } }
  const under = x => float ? 0 : x < rw - 1e-6 ? rd + rise * (1 - x / rw) : 0, floor = (x, s) => Math.max(s, x < rw + .01 && !float ? rd + rise * (1 - Math.min(1, x / rw)) + s : 0);
  c = c.map(([x, y]) => [x, Math.max(y, floor(x, 1.2))]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .004);
  const lw = P.ledgeW, lt = P.ledgeT, top = [...c].reverse(), y0 = c[0][1];
  let back = float ? (y0 > lt + .05 ? [[0, lt], [-lw, lt], [-lw, 0], [W, 0]] : [[-lw, Math.min(lt, y0)], [-lw, 0], [W, 0]]) : [[0, rd + rise], [rw, rd], [rw, 0], [W, 0]];
  if (!float && rise < .005) back = [[0, rd], [rw, rd], [rw, 0], [W, 0]];
  const sec = [...top, ...back], height = x => { let y = 1e9; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i]; if (x < a[0] - 1e-6 || x > b[0] + 1e-6) continue; y = Math.min(y, b[0] - a[0] < 1e-6 ? Math.min(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])) } return y };
  // everything below the front, moved up or down
  const below = d => { const q = c.map(([x, y]) => [x, d < 0 ? Math.min(y, Math.max(y + d, floor(x, .8))) : y + d]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .001); return [...q.reverse(), [0, -5], [W, -5]] };
  const low = (a, b) => { let y = 1e9; for (let i = 0; i <= 30; i++) y = Math.min(y, height(a + (b - a) * i / 30)); return y };
  return {W, c, sec, rw, rd, rise, float, notes, below, low, xa: float ? 0 : rw, inset: float ? lw : 0, max: Math.max(...c.map(q => q[1]))} }

/* ---------- one ornament as a flat shape on the frame ---------- */
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
function ornament(q, M, A, B, wedge) {
  const all = [], x0 = M.W * q.at / 100, half = k => k % 2 ? [B, A] : [A, B];
  const place = (c, x, y) => K(c.translate([x, y])), side = (c, k) => K(c.rotate(-90 * k));
  if (q.kind === 'line') { const a = Math.max(0, x0 - q.line / 2), b = Math.min(M.W, x0 + q.line / 2); return K(cs([rect(-A - b, -B - b, A + b, B + b)]).subtract(cs([rect(-A - a, -B - a, A + a, B + a)]))) }
  if (q.kind === 'vine') {
    for (let k = 0; k < 4; k++) { const [a, b] = half(k), L = 2 * (a + x0), N = Math.max(2, Math.round(L / q.gap / 2) * 2), st = L / N, f = s => b + x0 + q.wave * Math.sin((s + L / 2) / st * Math.PI), up = [], dn = [], n = N * 14;
      for (let i = 0; i <= n; i++) { const s = -L / 2 + L * i / n, m = q.wave * Math.PI / st * Math.cos((s + L / 2) / st * Math.PI), l = Math.hypot(1, m), h = q.line / 2; up.push([s - m / l * h, f(s) + h / l]); dn.push([s + m / l * h, f(s) - h / l]) }
      const add = [ccw([...up, ...dn.reverse()])], cut = [];
      for (let i = 0; i < N; i++) { const s = -L / 2 + (i + .5) * st, g = i % 2 ? 1 : -1, l = q.size, r = g * deg(38 + q.rot), x = s - st * .3, y = f(x); add.push(at(blade(l, l * .46), x, y, r)); cut.push(at(vein(l, l * .42), x, y, r)) }
      const stem = cs([add[0]]), c = K(K(cs(add.slice(1)).subtract(cs(cut))).add(stem)); all.push(K(side(c, k).intersect(wedge(k)))) }
    return K(CS.union(all)) }
  const s = q.kind === 'svg' && q.svg ? q.svg : motif(q.shape); let c = K(cs(s.all).scale([q.size, q.size]));
  if (q.grow) c = grow(c, q.grow); if (q.rot) c = K(c.rotate(q.rot)); if (q.flip) c = K(c.mirror([1, 0]));
  const mir = K(c.mirror([1, 0]));
  if (q.where === 'corners') { for (let k = 0; k < 4; k++) { const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1; all.push(place(K(c.rotate([-45, 45, 135, -135][k])), sx * (A + x0), sy * (B + x0))) } }
  else for (let k = 0; k < 4; k++) { const [a, b] = half(k), put = (z, s) => all.push(side(place(z, s, b + x0), k));
    if (q.where === 'centres') { put(c, 0); continue }
    const h = Math.max(0, a + x0 - q.clear), n = Math.max(1, Math.floor(2 * h / q.gap + 1e-6) + 1); if (n < 2) { put(c, 0); continue }
    for (let i = 0; i < n; i++) { const s = -h + 2 * h * i / (n - 1); put(q.alt === 'every' && i % 2 || q.alt === 'middle' && s < -1e-6 ? mir : c, s) } }
  return K(CS.union(all)) }

/* ---------- pieces on print plates ---------- */
function pack(items, bx, by) {
  const plates = [], gap = 5, D = Math.min(bx, by) * Math.SQRT2;
  const tryRow = (p, it) => { for (const r of p.rows) if (r.x + it.l <= p.L + .01 && it.d <= r.d + .01) { it.x = r.x; it.y = r.y; r.x += it.l + gap; return true } if (it.l <= p.L + .01 && p.y + it.d <= p.D + .01) { p.rows.push({x: it.l + gap, y: p.y, d: it.d}); it.x = 0; it.y = p.y; p.y += it.d + gap; return true } return false };
  let big = false;
  [...items].sort((a, b) => b.l - a.l || b.d - a.d).forEach(it => {
    let i = plates.findIndex(p => tryRow(p, it));
    if (i < 0) { const diag = it.l > bx + .01 && it.l + it.d <= D + .01, p = {rows: [], y: 0, diag, L: diag ? it.l : bx, D: diag ? D - it.l : by}; if (!tryRow(p, it)) { big = true; p.L = Math.max(p.L, it.l); p.D = Math.max(p.D, it.d); tryRow(p, it) } i = plates.push(p) - 1 }
    it.plate = i });
  plates.forEach((p, i) => { const L = items.filter(q => q.plate === i), w = Math.max(...L.map(q => q.x + q.l)), h = Math.max(...L.map(q => q.y + q.d)); L.forEach(q => { q.x -= w / 2; q.y -= h / 2; q.diag = p.diag }) });
  return {n: plates.length, big} }

// the flat area of one side, between its two mitre lines: 0 is the top, then clockwise
const wedgesOf = (A, B, W) => { const w = []; return k => w[k] || (w[k] = (() => { const [a, b] = k % 2 ? [B, A] : [A, B], e = Math.min(a, b) - .5, o = W + 40; return K(cs([ccw([[-a - o, b + o], [a + o, b + o], [a - e, b - e], [-a + e, b - e]])]).rotate(-90 * k)) })()) };

function build(P) { try { return run(P) } finally { free() } }
function run(P) {
  const M = moulding(P), notes = M.notes, W = M.W, gap = M.float ? P.gap : P.clr, lh = P.layer, sn = v => Math.max(lh, Math.round(v / lh) * lh);
  const A = P.w / 2 + gap - (M.float ? 0 : M.rw), B = P.h / 2 + gap - (M.float ? 0 : M.rw), OW = 2 * (A + W), OH = 2 * (B + W);
  if (Math.min(A, B) - M.inset < 3) throw Error('The picture is too small for this rebate.');
  const wedge = wedgesOf(A, B, W);

  /* ===== frame with its ornaments ===== */
  const F = Part(), base = ring(M.sec, A, B), face = K(cs([rect(-A - W, -B - W, A + W, B + W)]).subtract(cs([rect(-A, -B, A, B)]))), R = new Map(), vis = [];
  const under = d => { const k = d.toFixed(3); if (!R.has(k)) R.set(k, ring(M.below(d), A, B)); return R.get(k) };
  let hi = M.max; F.paint(base, P.slot);
  for (const q of P.orn) {
    if (q.hide) continue; const c = K(K(ornament(q, M, A, B, wedge).intersect(face)).simplify(.012)); if (c.isEmpty()) continue;
    const col = (z, i = 0) => K(ext(z, -1 + i * .3, M.max + 30)); // levels start at different depths, so their undersides never coincide
    // one motif at a time: many small cuts are far quicker than one large one
    const each = f => { const m = c.decompose().map(K).filter(z => z.area() > .02).map(f).filter(z => z && !z.isEmpty()); return m.length ? K(Manifold.compose(m)) : null };
    if (q.mode === 'raise') { const n = q.dome > 0 ? Math.min(3, Math.max(2, Math.round(q.h / .4))) : 1, sunk = under(-.4);
      F.paint(each(o => { let m = null;
        for (let i = 0; i < n; i++) { const z = i ? K(K(o.offset(-q.dome * i / (n - 1), 'Miter', 2)).simplify(.03)) : o; if (z.isEmpty()) break; const l = K(col(z, i).intersect(under(q.h * (i + 1) / n))); m = m ? K(m.add(l)) : l }
        return K(m.subtract(sunk)) }), q.slot); hi = Math.max(hi, M.max + q.h) }
    else { const deep = under(-q.d), skin = under(0), m = each(o => { const z = K(col(o).subtract(deep)); return q.mode === 'engrave' ? z : K(z.intersect(skin)) }); if (q.mode === 'engrave') F.cut(m); else F.paint(m, q.slot) }
    vis.push({slot: q.slot, mode: q.mode, id: q.id, polys: c.toPolygons()}) }

  /* ===== how it is cut up ===== */
  const bx = P.bedX - 6, by = P.bedY - 6, whole = P.make === 'whole' || P.make === 'auto' && OW <= bx && OH <= by;
  let edge = !whole && P.lay === 'edge'; if (edge && M.c[M.c.length - 1][1] < 4) { edge = false; notes.push('The outer edge is too low to stand on, so the pieces print on their back.') }
  const dp = edge ? hi : W + M.inset, longest = P.diag ? Math.max(bx, Math.min(bx, by) * Math.SQRT2 - dp) : bx;
  const segs = whole ? [1, 1, 1, 1] : [0, 1, 2, 3].map(k => Math.max(1, Math.ceil((k % 2 ? OH : OW) / longest - 1e-6)));

  /* ===== joints ===== */
  const joints = []; // [point for a position across the moulding, direction through the joint in degrees, mitre]
  if (!whole) for (let k = 0; k < 4; k++) { const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1; joints.push({p: x => [sx * (A + x), sy * (B + x)], a: sx * sy > 0 ? -45 : 45, mitre: true});
    const L = k % 2 ? OH : OW, b = k % 2 ? A : B; for (let i = 1; i < segs[k]; i++) { const s = -L / 2 + L * i / segs[k], r = -deg(90 * k); joints.push({p: x => at([[s, b + x]], 0, 0, r)[0], a: -90 * k, mitre: false}) } }
  const extra = [], cuts = [], keyAt = [], clips = []; let fix = null;
  const S = W - M.xa - 3;
  if (joints.length && P.joint === 'keys') {
    const kd = Math.floor(Math.min(P.keyD, M.low(M.xa, W) - 1.2) / lh + 1e-6) * lh, bow = (f, d) => { const l = P.keyL / 2 * f, h = P.keyW / 2 * f; return grow(cs([ccw([[-l, -h], [0, -h * .45], [l, -h], [l, h], [0, h * .45], [-l, h]])]), d) };
    let none = false;
    for (const mitre of [true, false]) { const J = joints.filter(j => j.mitre === mitre); if (!J.length) continue; const l = P.keyL / 2, h = P.keyW / 2, need = mitre ? (l + 2 * h) * Q : 2 * h, f = Math.min(1, S / need);
      if (f < .5 || kd < .8) { none = true; continue }
      const x = M.xa + 1.5 + (S - need * f) / 2 + (mitre ? h * f * Q : h * f), hole = ext(bow(f, 0), -1, kd);
      for (const j of J) cuts.push(K(K(hole.rotate([0, 0, j.a])).translate([...j.p(x), 0])));
      const key = ext(bow(f, -P.jclr), 0, kd - .2); if (key) for (let i = 0; i < J.length; i++) extra.push({name: 'Key', m: key}) }
    if (none) notes.push('The back is too narrow or too thin for butterfly keys at some joints. Make the frame wider, or use pins or glue.') }
  if (joints.length && P.joint === 'pins') {
    const r = P.pinD / 2; let none = false;
    for (const mitre of [true, false]) { const J = joints.filter(j => j.mitre === mitre); if (!J.length) continue; const cand = [], reach = mitre ? (P.pinL / 2 + .5) * Q : 0;
      for (let x = r + 1; x < W; x += .5) for (let y = r + 1; y < M.max; y += .5) { let d = 1e9; for (let i = 0; i <= 6 && d > r + 1; i++) d = Math.min(d, depth(M.sec, x + reach * i / 6, y)); if (d >= r + P.jclr + 1) cand.push([x, y, d]) }
      if (!cand.length) { none = true; continue }
      // the pair that sits furthest apart, or a single pin in the middle of the thickest part
      let a = cand[0], b = cand[0]; for (const q of cand) { if (q[0] - q[1] * .01 < a[0] - a[1] * .01) a = q; if (q[0] + q[1] * .01 > b[0] + b[1] * .01) b = q }
      const pins = Math.hypot(a[0] - b[0], a[1] - b[1]) > P.pinD + 2.5 ? [a, b] : [cand.reduce((m, q) => q[2] > m[2] ? q : m)];
      const hole = K(K(Manifold.cylinder(P.pinL + 1, r + P.jclr, r + P.jclr, 32, true)).rotate([0, 90, 0]));
      const lie = K(K(Manifold.cylinder(P.pinL, r, r, 32, true)).rotate([0, 90, 0])), box = K(Manifold.cube([P.pinL + 2, P.pinD + 2, P.pinD * .85], true)), pin = K(K(lie.intersect(box)).translate([0, 0, P.pinD * .425]));
      for (const j of J) for (const [x, y] of pins) { cuts.push(K(K(hole.rotate([0, 0, j.a])).translate([...j.p(x), y]))); extra.push({name: 'Pin', m: pin}) } }
    if (none) notes.push('The moulding is too thin for pins at some joints. Use a thinner or shorter pin, a larger profile, or glue only.') }

  /* ===== keyholes in the back of the top side ===== */
  if (P.hang === 'key') { const n = segs[0], two = n === 1 ? OW > 300 ? OW / 4 : 0 : n % 2 ? 0 : OW / n / 2, at0 = two ? [-two, two] : [0]; // never on a joint
    if (S < 13 || M.low(M.xa + 1.5, M.xa + 14.5) < 5.6) notes.push('There is no room for keyholes. They need about 16 mm of flat back and 5.6 mm of height.');
    else for (const s of at0) { keyAt.push(s); const y = B + M.xa + 1.5 + 4, slot = w => K(CS.hull([cs([circ(w, s, y)]), cs([circ(w, s, y + 5)])])); cuts.push(ext(cs([circ(4, s, y)]), -1, 4.4)); cuts.push(ext(slot(2.2), -1, 4.4)); cuts.push(ext(slot(4), 1.6, 4.4)) } }

  /* ===== turn-clips behind the picture, or screw holes in the ledge under a canvas ===== */
  if (M.float ? P.screws : P.clips) {
    const D = P.screwD, jm = P.joint === 'keys' ? Math.hypot(P.keyL, P.keyW) / 2 : P.joint === 'pins' ? P.pinL / 2 + .5 : 0; let missed = 0, made = 0;
    // evenly spread along each side, moved a little where a joint or a keyhole is in the way
    const spread = (x, r, jr, reach, f) => { for (let k = 0; k < 4; k++) { const [a, b] = k % 2 ? [B, A] : [A, B], L = k % 2 ? P.h : P.w, OL = k % 2 ? OH : OW, n = Math.max(1, Math.ceil(L / P.fixGap - 1e-6)), lim = Math.min(a + Math.min(x, 0) - (whole ? 0 : jr) - r * 1.5, L / 2 - reach);
      const no = whole ? [] : [...Array(segs[k] - 1)].map((_, i) => [-OL / 2 + OL * (i + 1) / segs[k], jr + 1.5]); if (!k && !M.float) no.push(...keyAt.map(s => [s, r + 5]));
      const ok = s => Math.abs(s) <= lim + 1e-6 && no.every(([c, d]) => Math.abs(s - c) >= d);
      for (let i = 0; i < n; i++) { const s0 = -L / 2 + L * (i + .5) / n, d = s0 < 0 ? -1 : 1; let s = null; for (let e = 0; e <= L / n / 2 - r - .5 && s === null; e += .5) s = ok(s0 + d * e) ? s0 + d * e : ok(s0 - d * e) ? s0 - d * e : null;
        if (s === null) { missed++; continue } made++; f(at([[s, b + x]], 0, 0, -deg(90 * k))[0], k) } } };
    if (M.float) { const x = -(P.gap + P.ledgeW) / 2, h = D / 2 + .25, lt = Math.min(P.ledgeT, M.c[0][1]), sunk = lt >= D - h + .8, r = sunk ? D : h;
      if (P.ledgeW - P.gap < 2 * D + 2) notes.push(`The ledge is too narrow for ${D} mm screws. Make it at least ${Math.ceil(P.gap + 2 * D + 2)} mm wide.`);
      else { spread(x, r, r + .5, 0, ([px, py]) => { cuts.push(ext(cs([circ(h, px, py)]), -1, lt + 1)); if (sunk) cuts.push(K(K(Manifold.cylinder(D + 1 - h, D + 1, h, 40)).translate([px, py, -1]))) });
        fix = {x, r: h, d: lt}; if (made) notes.push(`For the canvas: ${made} ${sunk ? 'countersunk' : 'pan-head'} screws of ${D} mm. They pass through ${+lt.toFixed(1)} mm of ledge into the stretcher.`) } }
    else { const cw = Math.max(P.clipW, D + 3.5), x = M.rw + cw / 2 + .5, r = D * .4, reach = Math.min(P.clipL - cw - .5 - gap, Math.min(P.w, P.h) / 2 - cw / 2 - 1), eng = Math.max(0, ...P.orn.filter(q => !q.hide && q.mode === 'engrave').map(q => q.d));
      const d = Math.floor(Math.min(P.screwL, M.low(x - r, x + r) - eng - 1.2) / lh + 1e-6) * lh;
      if (x + cw / 2 > W) notes.push(`The back is too narrow for the turn-clips. Make the moulding at least ${Math.ceil(2 * (M.rw + cw + .5)) / 2} mm wide, or the clips narrower.`);
      else if (d < 4) notes.push('The moulding is too thin over the back for the screws of the turn-clips. Make the frame higher.');
      else if (reach < 3) notes.push('The turn-clips are too short to reach over the picture. Make them longer.');
      else { const tip = reach + gap + .5, flat = K(cs([circ(cw / 2)]).add(cs([circ(cw / 2, tip, 0)]))), clip = ext(K(K(CS.hull([flat])).subtract(cs([circ(D / 2 + .25)]))), 0, P.clipT), hole = ext(cs([circ(r)]), -1, d);
        spread(x, cw / 2, jm + r + 1.5, reach + cw / 2 + 1, ([px, py], k) => { cuts.push(K(hole.translate([px, py, 0]))); extra.push({name: 'Turn-clip', m: clip}); clips.push(tris(K(K(clip.rotate([0, 0, -90 - 90 * k])).translate([px, py, -P.clipT])))) });
        fix = {x, r, d}; if (made) notes.push(`For the turn-clips: ${made} pan-head screws of ${D} mm, at most ${Math.floor(d + P.clipT)} mm long.`) } }
    if (missed) notes.push(`${missed} ${M.float ? 'screw holes' : 'turn-clips'} left out, because a joint, a corner or a keyhole is in the way.`) }

  /* ===== loose back panel for a shadow box: sits in the pocket behind the contents, held by the turn-clips ===== */
  if (P.back && !M.float) { const bw = A + M.rw - .2, bh = B + M.rw - .2, r = Math.min(4, bw, bh) , panel = ext(K(CS.square([2 * (bw - r), 2 * (bh - r)], true)).offset(r, 'Round', 2, 24), 0, P.backT);
    extra.push({name: 'Back panel', m: panel});
    if (!P.clips) notes.push('The back panel needs the turn-clips to stay in place. Switch them on.');
    if (P.backT > M.rd - .5) notes.push('The back panel is as thick as the whole depth, so nothing fits in front of it. Make the depth bigger.');
    else notes.push(`The back panel takes ${+P.backT.toFixed(1)} mm of the depth. Glass, picture and contents must fit in ${+(M.rd - P.backT).toFixed(1)} mm in front of it.`) }
  if (cuts.length) F.cut(K(Manifold.union(cuts.filter(m => m && !m.isEmpty())))); // all at once, much quicker than one by one

  /* ===== collect the pieces ===== */
  const pieces = [], collect = m => { const o = []; for (const [slot, b] of F.B) { const c = m ? K(b.intersect(m)) : b; if (c.isEmpty() || c.volume() < 1e-4) continue; const t = tris(c); if (t.length) o.push({slot, tris: t, vol: c.volume()}) } return o };
  if (whole) pieces.push({name: 'Frame', k: 0, bodies: collect(null), off: [0, 0], turn: 0});
  else for (let k = 0; k < 4; k++) { const L = k % 2 ? OH : OW, n = segs[k];
    for (let i = 0; i < n; i++) { const band = n > 1 ? K(K(wedge(k)).intersect(K(cs([rect(-L / 2 + L * i / n - (i ? 0 : 50), -5, -L / 2 + L * (i + 1) / n + (i < n - 1 ? 0 : 50), 5000)]).rotate(-90 * k)))) : wedge(k);
      const o = at([[(i - (n - 1) / 2) * 24, 26]], 0, 0, -deg(90 * k))[0]; pieces.push({name: SIDES[k] + (n > 1 ? ` ${i + 1} of ${n}` : ''), k, bodies: collect(ext(band, -5, hi + 40)), off: o, turn: deg(90 * k), edge}) } }
  const count = {}; extra.forEach(e => { count[e.name] = (count[e.name] || 0) + 1; pieces.push({name: `${e.name} ${count[e.name]}`, loose: true, k: 0, bodies: [{slot: P.slot, tris: tris(e.m), vol: e.m.volume()}], off: [0, 0], turn: 0}) });
  // turn every piece the way it prints: long side along the bed, on its back or on its outer edge
  for (const p of pieces) { const c = Math.cos(p.turn), s = Math.sin(p.turn), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    p.print = p.bodies.map(q => { const t = q.tris, o = new Float32Array(t.length); for (let i = 0; i < t.length; i += 3) { const x = t[i] * c - t[i + 1] * s, y = t[i] * s + t[i + 1] * c, z = t[i + 2], v = p.edge ? [x, z, -y] : [x, y, z]; for (let j = 0; j < 3; j++) { o[i + j] = v[j]; a[j] = Math.min(a[j], v[j]); b[j] = Math.max(b[j], v[j]) } } return {slot: q.slot, tris: o} });
    p.min = a; p.l = b[0] - a[0]; p.d = b[1] - a[1]; p.tall = b[2] - a[2] }
  // small parts of a frame in one piece lie in its opening when there is room
  const bits = pieces.filter(p => p.loose), cl = Math.max(0, ...bits.map(p => p.l)) + 5, cd = Math.max(0, ...bits.map(p => p.d)) + 5, nx = Math.floor((2 * (A - M.inset) - 5) / cl), ny = Math.floor((2 * (B - M.inset) - 5) / cd), inside = whole && bits.length > 0 && nx * ny >= bits.length;
  const pk = pack(inside ? pieces.filter(p => !p.loose) : pieces, bx, by);
  if (inside) { const c = Math.min(nx, Math.ceil(Math.sqrt(bits.length * cd / cl))), m = Math.ceil(bits.length / c) <= ny ? c : nx, rows = Math.ceil(bits.length / m); bits.forEach((p, i) => { p.plate = 0; p.inside = true; p.x = (i % m - m / 2) * cl + 2.5; p.y = (Math.floor(i / m) - rows / 2) * cd + 2.5 }) }
  for (const p of pieces) { const c = p.diag ? Q : 1, s = p.diag ? Q : 0, put = (x, y) => { const u = x - p.min[0] + p.x, v = y - p.min[1] + p.y; return [u * c - v * s, u * s + v * c] };
    p.print.forEach(q => { const t = q.tris; for (let i = 0; i < t.length; i += 3) { const [x, y] = put(t[i], t[i + 1]); t[i] = x; t[i + 1] = y; t[i + 2] -= p.min[2] } });
    p.box = rect(p.x, p.y, p.x + p.l, p.y + p.d).map(([x, y]) => [x * c - y * s, x * s + y * c]) }
  if (pk.big) notes.push(whole ? `The whole frame is ${Math.ceil(OW)} × ${Math.ceil(OH)} mm, larger than the bed. Choose "Fit the bed" or "Four sides".` : 'A piece is larger than the bed.');
  if (Math.max(...pieces.map(p => p.tall)) > P.bedZ) notes.push('A piece is taller than the printer.');
  if (!M.float && P.lip === 'flat' && !edge) notes.push('The lip over the picture hangs in the air when the back is on the plate. Use supports, or choose the sloped lip.');
  if (P.orn.some(q => !q.hide && q.kind !== 'line' && q.size > W * 1.02 && q.where !== 'corners')) notes.push('An ornament is larger than the width of the frame, so it is cut off at the edges.');
  return {pieces, plates: pk.n, notes, W: OW, H: OH, A, B, hi, sec: M.sec, curve: M.c, M: {rw: M.rw, rd: M.rd, float: M.float}, vis, whole, segs, clips, fix, loose: extra.length, count,
    cuts: joints.map(j => [j.p(0), j.p(W)]), vol: pieces.reduce((s, p) => s + p.bodies.reduce((a, b) => a + b.vol, 0), 0)} }
// only what the front view needs, for the small preset pictures
function sketch(P) { try { const M = moulding(P), W = M.W, k = M.float ? P.gap : P.clr - M.rw, A = P.w / 2 + k, B = P.h / 2 + k;
  const face = K(cs([rect(-A - W, -B - W, A + W, B + W)]).subtract(cs([rect(-A, -B, A, B)]))), wedge = wedgesOf(A, B, W);
  return {W: 2 * (A + W), H: 2 * (B + W), A, B, curve: M.c, cuts: [], vis: P.orn.filter(q => !q.hide).map(q => ({slot: q.slot, mode: q.mode, polys: K(ornament(q, M, A, B, wedge).intersect(face)).toPolygons()}))} } finally { free() } }
const run1 = f => (...a) => { try { return f(...a) } finally { free() } };
return {build, sketch, parseSvg: run1(CG.parseSvg), motif: run1(motif)};
};
