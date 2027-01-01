/* Pattern core: the flat-outline maths shared by the tools that work with cloth patterns (sewing templates now, thermo moulding later).
   Everything here is 2D, in millimetres, y up, and works on manifold CrossSections:
   - outlines: rectangles with their own corner radii, ellipses, your own SVG drawing
   - seam allowance: grow an outline by a distance (the same on every side, or a different one on each side of a rectangle) and shrink it back
   - points along an outline at an even spacing: sew holes, pin holes, dashes, notches, with their outward direction
   - lattices for open surfaces: grid, honeycomb, round holes, flexible slots
   - packing pieces on a bed
   The caller gives its own `K` so everything made here is freed with the caller's other shapes. Nothing here is printed or measured on cloth yet.
   Also runs in Node. */
{
const TAU = Math.PI * 2, D2R = Math.PI / 180;

globalThis.PatternCore = (wasm, K) => {
const {CrossSection: CS} = wasm;
const polyCS = (p, rule = 'NonZero') => { p = p.filter(q => q.length > 2); return p.length ? K(new CS(p, rule)) : empty() };
const empty = () => K(K(CS.square([1, 1], true)).subtract(K(CS.square([4, 4], true))));
const U = a => a.length === 0 ? empty() : K(a.length === 1 ? a[0] : CS.union(a));
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 };
const outers = c => c.toPolygons().filter(p => area(p) > 0);
const bbox = c => { const b = c.bounds(); return {x0: b.min[0], y0: b.min[1], x1: b.max[0], y1: b.max[1]} };
const grow = (c, d, join = 'Round') => d === 0 ? c : K(c.offset(d, join, 2, 32));

/* ---------- outlines ---------- */
/* rectangle x0..x1, y0..y1; r = one radius, or [top left, top right, bottom right, bottom left]; counter-clockwise */
function rectPoly(x0, y0, x1, y1, r = 0) {
  const w = x1 - x0, h = y1 - y0, R = Array.isArray(r) ? r.slice() : [r, r, r, r];
  // neighbouring radii may not be longer than the side between them
  const cl = (a, b, side) => { const s = a + b; return s > side ? side / s : 1 };
  let k = Math.min(cl(R[0], R[1], w), cl(R[3], R[2], w), cl(R[0], R[3], h), cl(R[1], R[2], h)); R.forEach((v, i) => R[i] = Math.max(0, v * k));
  const p = [], arc = (cx, cy, a0, rad) => { if (rad < .01) { p.push([cx, cy]); return } const n = Math.max(4, Math.ceil(rad * 1.2)); for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * D2R; p.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]) } };
  arc(x1 - R[2], y0 + R[2], -90, R[2]); arc(x1 - R[1], y1 - R[1], 0, R[1]); arc(x0 + R[0], y1 - R[0], 90, R[0]); arc(x0 + R[3], y0 + R[3], 180, R[3]);
  return p }
const ellipsePoly = (rx, ry, n = 96) => [...Array(n)].map((_, i) => [rx * Math.cos(i / n * TAU), ry * Math.sin(i / n * TAU)]);

/* the shape of a piece, centred on the middle of its box:
   {shape: 'rect' | 'ellipse' | 'svg', w, h, r: radius or four radii, svg: drawing, size: longest side of the drawing, mirror, rot} */
function shape(s) {
  if (s.shape === 'ellipse') return polyCS([ellipsePoly(s.w / 2, s.h / 2)]);
  if (s.shape === 'svg' && s.svg) {
    const sc = s.size || 100, co = Math.cos((s.rot || 0) * D2R), si = Math.sin((s.rot || 0) * D2R);
    const pl = (s.only >= 0 && s.svg.layers[s.only] ? s.svg.layers[s.only].polys : s.svg.all).map(p => { const q = p.map(([x, y]) => { x *= sc; y *= sc; if (s.mirror) x = -x; return [x * co - y * si, x * si + y * co] }); return s.mirror ? q.reverse() : q });
    const c = polyCS(pl, 'EvenOdd'), b = c.isEmpty() ? null : bbox(c);
    return b ? K(c.translate([-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2])) : c }
  return polyCS([rectPoly(-s.w / 2, -s.h / 2, s.w / 2, s.h / 2, s.r || 0)]) }

/* a rectangle grown (positive) or shrunk (negative) by its own amount on each side {t, r, b, l}; corner radii follow the sides next to them */
function rectSides(b, a, r = 0) {
  const R = Array.isArray(r) ? r : [r, r, r, r], avg = (p, q) => (p + q) / 2;
  const rr = [R[0] + avg(a.t, a.l), R[1] + avg(a.t, a.r), R[2] + avg(a.b, a.r), R[3] + avg(a.b, a.l)].map(v => Math.max(0, v));
  const x0 = b.x0 - a.l, x1 = b.x1 + a.r, y0 = b.y0 - a.b, y1 = b.y1 + a.t;
  if (x1 - x0 < .5 || y1 - y0 < .5) return empty();
  return polyCS([rectPoly(x0, y0, x1, y1, rr)]) }

/* ---------- along an outline ---------- */
/* a closed outline starting at its topmost point (the leftmost of those), counter-clockwise */
function fromTop(p) {
  if (area(p) < 0) p = p.slice().reverse();
  let k = 0; p.forEach((q, i) => { if (q[1] > p[k][1] + 1e-6 || (Math.abs(q[1] - p[k][1]) <= 1e-6 && q[0] < p[k][0])) k = i });
  return p.slice(k).concat(p.slice(0, k)) }
const perimeter = p => { let L = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]) } return L };
/* n points at an even spacing round a closed outline: {p, t (direction), n (pointing out of the material), s (distance from the start)} */
function resample(poly, spacing, first = 0) {
  const L = perimeter(poly), n = Math.max(1, Math.round(L / Math.max(.05, spacing))), step = L / n, out = [], segs = [];
  let acc = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-9) { segs.push({a, b, l, s0: acc}); acc += l } }
  if (!segs.length) return out;
  let j = 0;
  for (let i = 0; i < n; i++) { const s = (first + i) * step % L; if (s < segs[j].s0) j = 0; while (j < segs.length - 1 && segs[j].s0 + segs[j].l <= s) j++;
    const g = segs[j], t = Math.min(1, (s - g.s0) / g.l), tx = (g.b[0] - g.a[0]) / g.l, ty = (g.b[1] - g.a[1]) / g.l;
    out.push({p: [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t], t: [tx, ty], n: [ty, -tx], s}) }
  return out }
/* points `inset` inside the outline of a shape (0 = on the outline), every `spacing`; holes of the shape are followed too */
function pointsAlong(c, inset, spacing) {
  const q = inset > 0 ? grow(c, -inset) : inset < 0 ? grow(c, -inset) : c, out = [];
  q.toPolygons().forEach(p => out.push(...resample(p, spacing).map(o => ({...o, n: o.n}))));
  return out }
const disc = (x, y, r, n = 20) => polyCS([[...Array(n)].map((_, i) => [x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU)])]);
/* round holes along an outline: sewing holes, pin holes. Returns the shape of all the holes. */
function holesAlong(c, inset, spacing, dia, cap = 3000) {
  let pts = pointsAlong(c, inset, spacing), cut = false; if (pts.length > cap) { pts = pts.slice(0, cap); cut = true }
  const r = U(pts.map(o => disc(o.p[0], o.p[1], dia / 2, 14))); r.cut = cut; r.count = pts.length; return r }

/* a stroke of width w along a list of points */
function stroke(pts, w) {
  if (pts.length < 2) return null;
  const L = [], R = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; L.push([p[0] - dy * w / 2, p[1] + dx * w / 2]); R.push([p[0] + dy * w / 2, p[1] - dx * w / 2]) });
  let poly = L.concat(R.reverse()); if (area(poly) < 0) poly.reverse(); return poly }
/* dashes along a closed outline: dash and gap lengths in mm, width in mm */
function dashesAlong(poly, dash, gap, w) {
  const pts = resample(poly, .6), per = dash + gap, out = []; let run = [];
  const flush = () => { if (run.length > 1) { const s = stroke(run, w); if (s) out.push(s) } run = [] };
  pts.forEach(o => { if (o.s % per < dash) run.push(o.p); else flush() }); flush();
  return out.length ? polyCS(out) : empty() }
/* dashes along a straight line a to b */
function dashLine(a, b, dash, gap, w, start = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / (L || 1), dy = (b[1] - a[1]) / (L || 1), out = [];
  for (let s = start; s < L; s += dash + gap) { const e = Math.min(L, s + dash); if (e - s > .2) out.push(stroke([[a[0] + dx * s, a[1] + dy * s], [a[0] + dx * e, a[1] + dy * e]], w)) }
  return out.length ? polyCS(out) : empty() }
const line = (a, b, w) => { const s = stroke([a, b], w); return s ? polyCS([s]) : empty() };
/* a line with an arrow head at both ends, for the grain line */
function arrow(a, b, w, head = 6) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, nx = -dy, ny = dx, tip = (p, s) => [[p[0], p[1]], [p[0] + s * dx * head + nx * head * .45, p[1] + s * dy * head + ny * head * .45], [p[0] + s * dx * head - nx * head * .45, p[1] + s * dy * head - ny * head * .45]];
  const h1 = tip(a, 1), h2 = tip(b, -1); [h1, h2].forEach(h => { if (area(h) < 0) h.reverse() });
  return U([line(a, b, w), polyCS([h1]), polyCS([h2])]) }

/* 720 points round the outer outline, clockwise from the top: ring[i] is the place i / 720 of the way round, {p, t, n (pointing out)} */
function ring(c) {
  const o = outers(c); if (!o.length) return [];
  let big = o[0]; o.forEach(p => { if (Math.abs(area(p)) > Math.abs(area(big))) big = p });
  const p = fromTop(big), pts = resample(p, perimeter(p) / 720); return pts.map((_, i) => pts[(pts.length - i) % pts.length]) }
/* where a fraction (0 to 1) of the way round the outer outline is */
function onOutline(c, f) { const r = ring(c); return r.length ? r[Math.round((((f % 1) + 1) % 1) * r.length) % r.length] : null }
/* a small triangle standing on the outline, pointing out: a notch mark */
function tab(o, size, base = size * 1.1) { const [x, y] = o.p, [nx, ny] = o.n, [tx, ty] = o.t, e = .3;
  const p = [[x - tx * base / 2 - nx * e, y - ty * base / 2 - ny * e], [x + tx * base / 2 - nx * e, y + ty * base / 2 - ny * e], [x + nx * size, y + ny * size]]; if (area(p) < 0) p.reverse(); return polyCS([p]) }

/* ---------- open surfaces ---------- */
/* a lattice of holes over a box: 'grid' (square), 'honey' (hexagons), 'holes' (round) or 'flex' (staggered slots that let a plate bend).
   cell = distance between centres, strut = the wall left between holes. Returns {cs, cell, count}; the cell is widened when there would be too many holes. */
function lattice(kind, b, cell, strut, cap = 5000) {
  const W = b.x1 - b.x0, H = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const per = c => kind === 'flex' ? (Math.ceil(H / (c * .55)) + 2) * (Math.ceil(W / (c * 2)) + 2) : kind === 'honey' || kind === 'holes' ? (Math.ceil(H / (c * .866)) + 2) * (Math.ceil(W / c) + 2) : (Math.ceil(H / c) + 2) * (Math.ceil(W / c) + 2);
  cell = Math.max(strut + .8, cell); while (per(cell) > cap) cell *= 1.15;
  const out = [], hex = r => [...Array(6)].map((_, i) => [r * Math.cos(i * TAU / 6 + Math.PI / 6), r * Math.sin(i * TAU / 6 + Math.PI / 6)]);
  const rows = (dy) => { const n = Math.ceil(H / dy) + 2; return [...Array(n)].map((_, j) => cy - n * dy / 2 + (j + .5) * dy) };
  if (kind === 'grid') { const s = cell - strut, nx = Math.ceil(W / cell) + 2, ny = Math.ceil(H / cell) + 2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = cx + (i - nx / 2 + .5) * cell, y = cy + (j - ny / 2 + .5) * cell; out.push([[x - s / 2, y - s / 2], [x + s / 2, y - s / 2], [x + s / 2, y + s / 2], [x - s / 2, y + s / 2]]) } }
  else if (kind === 'honey') { const R = (cell / 2 - strut / 2) / Math.cos(Math.PI / 6), nx = Math.ceil(W / cell) + 2;
    rows(cell * .866).forEach((y, j) => { for (let i = 0; i < nx; i++) out.push(hex(R).map(([a, c]) => [a + cx + (i - nx / 2 + (j % 2 ? 1 : .5)) * cell, c + y])) }) }
  else if (kind === 'holes') { const r = Math.max(.4, (cell - strut) / 2), nx = Math.ceil(W / cell) + 2;
    rows(cell * .866).forEach((y, j) => { for (let i = 0; i < nx; i++) { const x = cx + (i - nx / 2 + (j % 2 ? 1 : .5)) * cell; out.push([...Array(12)].map((_, k) => [x + r * Math.cos(k / 12 * TAU), y + r * Math.sin(k / 12 * TAU)])) } }) }
  else { const len = cell * 1.8, w = Math.max(.8, strut), pitch = len + strut * 2, nx = Math.ceil(W / pitch) + 2;
    rows(cell * .55).forEach((y, j) => { for (let i = 0; i < nx; i++) { const x = cx + (i - nx / 2 + (j % 2 ? 1 : .5)) * pitch; out.push(rectPoly(x - len / 2, y - w / 2, x + len / 2, y + w / 2, w / 2 - .01)) } }) }
  return {cs: polyCS(out.filter(p => { if (area(p) < 0) p.reverse(); return true })), cell, count: out.length} }

/* ---------- on the bed ---------- */
/* rows of boxes {w, h} from the top left of a bed, tallest first. Returns the top-left corner of each box (y down from the top of the bed) and whether all fit. */
function pack(boxes, W, H, gap = 4) {
  const order = boxes.map((b, i) => i).sort((a, b) => boxes[b].h - boxes[a].h || boxes[b].w - boxes[a].w), pos = [];
  let x = gap, y = gap, row = 0, fits = true;
  for (const i of order) { const b = boxes[i]; if (x + b.w + gap > W && x > gap) { x = gap; y += row + gap; row = 0 }
    pos[i] = {x, y}; x += b.w + gap; row = Math.max(row, b.h); if (x > W || y + b.h + gap > H) fits = false }
  return {pos, fits} }

return {polyCS, empty, U, area, outers, bbox, grow, rectPoly, ellipsePoly, shape, rectSides, fromTop, perimeter, resample, pointsAlong, disc, holesAlong, stroke, dashesAlong, dashLine, line, arrow, ring, onOutline, tab, lattice, pack};
};
}
