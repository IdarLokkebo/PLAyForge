/* Thermo geometry: a mold (a dome, cone or box shape on a plate), a clamping frame and knobs, and the flat mesh or solid sheet that is heated
   and formed over the mold. The sheet is printed flat with a clamp flange round it, holes for the clamp posts, and optional joining features
   (lace holes, zip-tie slots, hinge and clasp lugs). A formed preview shows roughly how the sheet will look once it is on the mold.
   Everything is built the way it is printed: every part has its flat side on the plate (z = 0), the knobs stand upside down.
   The defaults, the advice and the tables are plain JavaScript and also run in Node. Nothing here is printed yet.
   Heat numbers are estimates from the printing community, not measurements. */
{
globalThis.THERMO_SHAPES = ['heart', 'oval', 'rect', 'svg', 'model'];
globalThis.THERMO_PATTERNS = ['honeycomb', 'triangles', 'gyroid', 'grid', 'solid'];
globalThis.THERMO_JOINS = ['none', 'weld', 'lace', 'tabs', 'hinge'];

globalThis.THERMO_DEFAULTS = () => ({
  item: 'kit',                                                           // kit (mold, frame, knobs, sheet), mold, frame or sheet
  // the shape of the mold
  shape: 'heart', W: 60, D: 58, cr: 8,                                   // outline from above, size, corner radius of a rectangle
  H: 14, ramp: 16, full: 2, draft: 3,                                    // height, how far in from the edge it rises, fullness (1 cone, 2 dome, 5 box), wall draft in degrees
  // plate, frame and clamp
  bt: 3, win: 4, flange: 10, ft: 3, clamp: 'knobs', posts: 4, pr: 2.5, pfit: .2, vent: 0, ventd: 1.2, bolt: 3,
  // the sheet
  pat: 'honeycomb', pitch: 3.6, line: .8, edge: 1.2, st: .8,
  join: 'hinge', lace: 8, hd: 2.4, lug: 9,                               // lace hole spacing and diameter, lug size
  // heat
  method: 'both', mat: 'pla', moldMat: 'petg',
  preview: true, nozzle: .4, layer: .2, bedX: 256, bedY: 256, svg: null,
  cols: {mold: {name: 'Yellow', hex: '#e8b923', finish: 'matte'}, frame: {name: 'Black', hex: '#2b2b2f', finish: 'matte'},
         knob: {name: 'Black', hex: '#2b2b2f', finish: 'matte'}, sheet: {name: 'Coral red', hex: '#e8432e', finish: 'matte'}}});

/* Heat advice. Glass transition: PLA about 60 C, PETG about 80 C, ABS and ASA about 100 C. The forming temperatures are my estimates. */
const TG = {pla: 60, petg: 80, abs: 100}, NAME = {pla: 'PLA', petg: 'PETG', abs: 'ABS or ASA'};
globalThis.THERMO_ADVICE = P => {
  const sheetT = P.mat === 'petg' ? 90 : 70, water = P.method !== 'gun', lines = []; let risk = 'ok';
  const need = water ? (P.mat === 'petg' ? 'abs' : 'petg') : 'pla';
  lines.push(P.method === 'gun'
    ? `Heat gun: low heat, about 15 to 20 cm away, keep it moving until the ${NAME[P.mat]} sheet turns soft and floppy (about ${sheetT - 10} to ${sheetT + 10} °C), then press it down.`
    : P.method === 'water'
      ? `Hot water: about ${sheetT} °C. Hold the sheet and mold in it for a short time until the sheet goes soft, then press and cool.`
      : `Both: soak in about ${sheetT - 5} °C water for an even soft sheet, then use the heat gun to fine tune the tight spots.`);
  if (water) {
    if (TG[P.moldMat] < sheetT) { risk = 'bad'; lines.push(`A ${NAME[P.moldMat]} mold softens at about ${TG[P.moldMat]} °C, which is below the ${sheetT} °C water. It will sag or stick. Print the mold in ${NAME[need]} instead.`) }
    else if (TG[P.moldMat] < sheetT + 10) { risk = 'check'; lines.push(`A ${NAME[P.moldMat]} mold is only just hard enough in ${sheetT} °C water. Keep the dips short and let the mold cool, or print it in ${NAME[need]}.`) }
    else lines.push(`A ${NAME[P.moldMat]} mold stays hard in the water.`);
    if (P.mat === 'pla') lines.push('PLA takes up water: dry the parts afterwards (a warm room or a filament dryer at 45 °C).') }
  else if (P.moldMat === 'pla') {
    if (P.st > 1.6) { risk = 'check'; lines.push('A thick sheet carries a lot of heat into a PLA mold. Heat the sheet away from the mold, then lay it on, or print the mold in PETG.') }
    else lines.push('A thin sheet or mesh has very little heat, so a dense PLA mold is fine (4 or more walls, 30% infill or more). Heat the sheet and let the gun sweep over the mold, not stay on it.') }
  else lines.push(`A ${NAME[P.moldMat]} mold is more than hard enough for the heat gun.`);
  lines.push('Soft PLA can stick to a PLA mold. Put baking paper, talcum powder, silicone spray or PTFE tape on the mold first. A different material for the mold and the sheet also helps.');
  lines.push('The clamped edge also heats up. If the sheet pops out of the clamp, make the flange wider or keep the gun off the flange.');
  return {risk, lines, need, sheetT} };

const TAU = Math.PI * 2, D2R = Math.PI / 180;

globalThis.ThermoGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const U = a => K(a.length === 1 ? a[0] : Manifold.union(a));
const cu = a => K(a.length === 1 ? a[0] : CS.union(a));
const polyCS = (p, rule = 'NonZero') => K(new CS(p.filter(q => q.length > 2), rule));
const rrect = (w, d, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, d / 2 - .01)); return K(K(CS.square([w - 2 * r, d - 2 * r], true)).offset(r, 'Round', 2, 24)) };
const circ = (r, x = 0, y = 0, n = 48) => K(K(CS.circle(r, n)).translate([x, y]));
const rect = (w, h, x, y, deg = 0) => K(K(K(CS.square([w, h], true)).rotate(deg)).translate([x, y]));
const ext = (c, h, z0 = 0) => K(K(c.extrude(h)).translate([0, 0, z0]));
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 };
const outers = c => c.toPolygons().filter(p => area(p) > 0);
const solidOf = c => polyCS(outers(c));
const bbox = c => { const b = c.bounds(); return {x0: b.min[0], x1: b.max[0], y0: b.min[1], y1: b.max[1]} };
const off = (c, r) => K(c.offset(r, 'Round', 2, 32));

/* ---------- outlines ---------- */
function heartPts(W, D, n = 128) {
  const p = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; p.push([16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]) }
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return p.map(([x, y]) => [(x - (x0 + x1) / 2) * W / (x1 - x0), (y - (y0 + y1) / 2) * D / (y1 - y0)]).reverse() }

function modelSolid(tr, W, notes) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < tr.length; i += 3) { x0 = Math.min(x0, tr[i]); x1 = Math.max(x1, tr[i]); y0 = Math.min(y0, tr[i + 1]); y1 = Math.max(y1, tr[i + 1]); z0 = Math.min(z0, tr[i + 2]); z1 = Math.max(z1, tr[i + 2]) }
  const s = W / Math.max(1e-6, x1 - x0), v = new Float32Array(tr.length);
  for (let i = 0; i < tr.length; i += 3) { v[i] = (tr[i] - (x0 + x1) / 2) * s; v[i + 1] = (tr[i + 1] - (y0 + y1) / 2) * s; v[i + 2] = (tr[i + 2] - z0) * s }
  let m = null;
  try { const mesh = new wasm.Mesh({numProp: 3, vertProperties: v, triVerts: new Uint32Array(v.length / 3).map((_, i) => i)}); mesh.merge(); m = K(new Manifold(mesh)) } catch (e) { m = null }
  if (!m || m.isEmpty()) {
    const pts = []; for (let i = 0; i < v.length; i += 3 * Math.max(1, Math.floor(v.length / 9e4))) pts.push([v[i], v[i + 1], v[i + 2]]);
    m = K(Manifold.hull(pts)); notes.push('The model is not a closed solid, so its convex outer shape is used as the mold.') }
  return {m, H: (z1 - z0) * s} }

function footprint(P, notes, model) {
  let c, mdl = null;
  if (P.shape === 'heart') c = polyCS([heartPts(P.W, P.D)]);
  else if (P.shape === 'oval') c = K(K(CS.circle(.5, 96)).scale([P.W, P.D]));
  else if (P.shape === 'rect') c = rrect(P.W, P.D, P.cr);
  else if (P.shape === 'svg' && P.svg) {
    const pl = P.svg.all.map(p => p.map(([x, y]) => [x * P.W, y * P.W])), a = polyCS(pl, 'EvenOdd'); let o = solidOf(a);
    if (outers(o).length > 1) { o = solidOf(K(CS.hull([o]))); notes.push('The picture is in separate pieces, so the mold follows the outer edge of all of them together.') }
    const b = bbox(o); c = K(o.translate([-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2])) }
  else if (P.shape === 'model' && model) {
    mdl = modelSolid(model, P.W, notes); const pr = mdl.m.project(); K(pr); c = solidOf(pr) }
  else { notes.push(P.shape === 'svg' ? 'No picture is loaded. Choose an SVG file for the outline. A heart is shown for now.' : 'No model is loaded. Choose an STL, OBJ or 3MF file. A heart is shown for now.'); c = polyCS([heartPts(P.W, P.D)]) }
  const o = outers(c); if (o.length > 1) { c = solidOf(K(CS.hull([c]))); notes.push('The outline came in several pieces, so one outline round all of them is used.') }
  else c = solidOf(c);
  return {c, mdl} }

/* distance from every point to the edge, inside the outline (positive inside) */
function distGrid(polys, gs) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; polys.forEach(p => p.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }));
  x0 -= 3 * gs; y0 -= 3 * gs; x1 += 3 * gs; y1 += 3 * gs;
  const nx = Math.ceil((x1 - x0) / gs) + 1, ny = Math.ceil((y1 - y0) / gs) + 1, E = [];
  polys.forEach(p => { const st = Math.max(1, Math.ceil(p.length / 260)), q = st > 1 ? p.filter((_, i) => i % st === 0) : p; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; E.push([a[0], a[1], b[0] - a[0], b[1] - a[1], (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-9]) } });
  const d = new Float32Array(nx * ny); let dmax = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * gs, y = y0 + j * gs; let m = 1e18, inside = false;
    for (const [ax, ay, ex, ey, l2] of E) {
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l2)), dx = x - ax - t * ex, dy = y - ay - t * ey, q = dx * dx + dy * dy; if (q < m) m = q;
      if ((ay > y) !== (ay + ey > y) && x < ax + ex * (y - ay) / ey) inside = !inside }
    d[j * nx + i] = inside ? Math.sqrt(m) : -Math.sqrt(m); if (inside && d[j * nx + i] > dmax) dmax = d[j * nx + i] }
  const at = (x, y) => { const fx = (x - x0) / gs, fy = (y - y0) / gs, i = Math.floor(fx), j = Math.floor(fy); if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return -1;
    const u = fx - i, v = fy - j; return (d[j * nx + i] * (1 - u) + d[j * nx + i + 1] * u) * (1 - v) + (d[(j + 1) * nx + i] * (1 - u) + d[(j + 1) * nx + i + 1] * u) * v };
  return {at, dmax, x0, x1, y0, y1, nx, ny, gs, d} }

/* the height of the mold at a distance d in from the edge: 1 is a cone, 2 a round dome, 5 or more a box with round edges */
const prof = (H, Rm, p) => d => { const u = Math.min(1, Math.max(0, d / Rm)); return H * Math.pow(1 - Math.pow(1 - u, p), 1 / p) };
function arcLen(H, Rm, p) { const h = prof(H, Rm, p); let s = 0, pd = 0, pz = 0; for (let i = 1; i <= 200; i++) { const d = Rm * i / 200, z = h(d); s += Math.hypot(d - pd, z - pz); pd = d; pz = z } return s }

/* the mold's dome, built as a level set so it is smooth */
function dome(P, G, Rm, H) {
  const h = prof(H, Rm, P.full), tn = Math.tan(P.draft * D2R);
  const f = ([x, y, z]) => { const d = G.at(x, y); return Math.min(h(Math.max(d, 0)) - z, d - z * tn, z + .001) };
  return K(Manifold.levelSet(f, {min: [G.x0, G.y0, -.3], max: [G.x1, G.y1, H + .3]}, Math.max(.45, Math.min(.9, Math.max(P.W, P.D) / 90)))) }

/* ---------- ray casts and points along an outline ---------- */
function farHit(polys, ang) {
  const dx = Math.cos(ang * D2R), dy = Math.sin(ang * D2R); let best = 0;
  for (const p of polys) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = (a[0] * ey - a[1] * ex) / den, s = (dy * a[0] - dx * a[1]) / den; if (t > best && s >= 0 && s <= 1) best = t }
  return [best * dx, best * dy] }
function along(poly, pitch) {
  const out = []; let acc = 0, nxt = pitch / 2;
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], sx = b[0] - a[0], sy = b[1] - a[1], L = Math.hypot(sx, sy);
    while (nxt <= acc + L && L > 0) { const t = (nxt - acc) / L; out.push({x: a[0] + sx * t, y: a[1] + sy * t, ang: Math.atan2(sy, sx) / D2R}); nxt += pitch } acc += L }
  return out }

/* ---------- the pattern of the sheet ---------- */
function pattern(P, kind, B, notes) {
  let pitch = Math.max(1.6, P.pitch); const f = Math.max(.4, P.line), W = B.x1 - B.x0 + 2 * pitch, D = B.y1 - B.y0 + 2 * pitch, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, out = [];
  const cap = 4500; if (W * D / (pitch * pitch) > cap) { pitch = Math.sqrt(W * D / cap) * 1.05; notes.push(`The pattern had too many cells. The spacing was widened to ${pitch.toFixed(1)} mm.`) }
  const L = Math.hypot(W, D);
  if (kind === 'honeycomb') {
    const R = pitch / Math.sqrt(3), t = f / 2, ri = Math.max(.1, R - t / Math.cos(Math.PI / 6)), hx = r => [...Array(6)].map((_, i) => [r * Math.cos(i * TAU / 6 + Math.PI / 6), r * Math.sin(i * TAU / 6 + Math.PI / 6)]);
    const ring = K(K(polyCS([hx(R)])).subtract(polyCS([hx(ri)]))), dy = R * 1.5, nj = Math.ceil(D / dy) + 2, ni = Math.ceil(W / pitch) + 2;
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) out.push(K(ring.translate([cx - W / 2 + (i + (j % 2 ? .5 : 0)) * pitch, cy - D / 2 + j * dy]))) }
  else if (kind === 'triangles') { const h = pitch * Math.sqrt(3) / 2, n = Math.ceil(L / h) + 2; for (const a of [0, 60, 120]) for (let i = -n; i <= n; i++) { const o = i * h, r = a * D2R; out.push(rect(L * 1.3, f, cx - Math.sin(r) * o, cy + Math.cos(r) * o, a)) } }
  else if (kind === 'grid') { const n = Math.ceil(L / pitch) + 2; for (const a of [0, 90]) for (let i = -n; i <= n; i++) { const o = i * pitch, r = a * D2R; out.push(rect(L * 1.3, f, cx - Math.sin(r) * o, cy + Math.cos(r) * o, a)) } }
  else if (kind === 'gyroid') {
    const lam = pitch * 4.2, A = pitch * .5, nl = Math.ceil(Math.max(W, D) / pitch) + 2, ns = 60;
    for (let k = -nl; k <= nl; k++) for (const swap of [0, 1]) { const top = [], bot = [], c = k * pitch * (swap ? 1 : 1);
      for (let i = 0; i <= ns; i++) { const u = (i / ns - .5) * Math.max(W, D) * 1.15, v = c + A * Math.sin(u / lam * TAU + (swap ? Math.PI / 2 : 0)), x = swap ? v : u, y = swap ? u : v;
        const nxn = swap ? 1 : 0, nyn = swap ? 0 : 1; top.push([cx + x + nxn * f / 2, cy + y + nyn * f / 2]); bot.push([cx + x - nxn * f / 2, cy + y - nyn * f / 2]) }
      out.push(polyCS([[...bot, ...top.reverse()]])) } }
  return out.length ? cu(out) : null }

/* ---------- parts ---------- */
function build2(P, model) {
  const notes = [], out = [];
  const {c: FP, mdl} = footprint(P, notes, model);
  const pol = outers(FP), G = distGrid(pol, .5);
  let Hm = mdl ? mdl.H : P.H;
  const Rm = Math.max(2, Math.min(P.ramp, G.dmax * .98));
  if (!mdl && P.ramp > G.dmax * .98) notes.push(`The rise (${P.ramp} mm) is more than half the width of the shape, so it was set to ${Rm.toFixed(1)} mm.`);
  const bolts = P.clamp === 'bolts', bt = bolts ? Math.max(P.bt, 5) : P.bt;
  let flange = Math.max(P.flange, bolts ? 12 : 2 * P.pr + 3.5);
  if (flange > P.flange) notes.push(`The flange was made ${flange} mm wide so the ${bolts ? 'bolts' : 'posts'} fit in it.`);
  const win = P.win, winCS = off(FP, win), sheetOut = off(FP, win + flange), plateOut = off(FP, win + flange + 1.5);
  const ringMid = outers(off(FP, win + flange / 2)), ringLace = outers(off(FP, win + Math.min(3.2, flange * .3)));
  const ang0 = P.posts === 3 ? 0 : P.posts === 4 ? 45 : 22.5, postPts = [...Array(P.posts)].map((_, i) => farHit(ringMid, ang0 + i * 360 / P.posts));
  const hole = (x, y, r) => circ(r, x, y, 32);

  // ----- mold
  if (P.item === 'kit' || P.item === 'mold') {
    let body = ext(plateOut, bt);
    const dm = mdl ? K(mdl.m.translate([0, 0, bt - .3])) : K(K(dome(P, G, Rm, Hm)).translate([0, 0, bt - .3]));
    const parts = [body, dm];
    const hp = bt + P.st + P.ft + (P.clamp === 'knobs' ? 6 : 0) - (P.clamp === 'pegs' ? .2 : 0);
    if (!bolts) postPts.forEach(([x, y]) => parts.push(K(K(Manifold.cylinder(hp - bt + .3, P.pr, P.pr - .35, 40)).translate([x, y, bt - .3]))));
    let m = U(parts);
    const cuts = [];
    if (P.vent > 0 && !mdl) { const d0 = Math.min(G.dmax, Rm) * .85, cand = []; for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const d = G.d[j * G.nx + i]; if (d >= d0) cand.push([G.x0 + i * G.gs, G.y0 + j * G.gs, d]) }
      cand.sort((a, b) => b[2] - a[2]); const pick = []; for (const q of cand) { if (pick.length >= P.vent) break; if (pick.every(r => Math.hypot(r[0] - q[0], r[1] - q[1]) > 12)) pick.push(q) }
      pick.forEach(([x, y]) => cuts.push(ext(circ(P.ventd / 2, x, y, 20), bt + Hm + 2, -.5))); if (!pick.length) notes.push('No flat spot at the top was found for a vent hole.') }
    if (bolts) postPts.forEach(([x, y]) => { cuts.push(ext(circ(P.bolt * .87 / 2, x, y, 28), bt + 1, -.5)); cuts.push(K(K(K(CS.circle(P.bolt * 1.0 + .6, 6)).extrude(2.6 + .5)).translate([x, y, -.5]))) });
    if (cuts.length) m = K(m.subtract(U(cuts)));
    out.push({name: 'Mold', key: 'mold', m});
    notes.push(`Mold ${(bbox(plateOut).x1 - bbox(plateOut).x0).toFixed(0)} × ${(bbox(plateOut).y1 - bbox(plateOut).y0).toFixed(0)} mm, ${(bt + Hm).toFixed(1)} mm tall${mdl ? ` (your model, scaled to ${P.W} mm wide)` : ''}. It prints on its back with the shape on top. Print it dense: 4 or more walls and 30% infill or more.`);
    if (P.pitch && P.vent === 0 && P.pat === 'solid') notes.push('A solid sheet can trap air under it. Add a vent hole in the mold (Clamp and plate section).') }

  // ----- frame
  if (P.item === 'kit' || P.item === 'frame') {
    const holes = postPts.map(([x, y]) => hole(x, y, bolts ? P.bolt / 2 + .25 : P.pr + P.pfit));
    const f = K(ext(K(plateOut.subtract(winCS)), P.ft).subtract(ext(U0(holes), P.ft + 2, -1)));
    out.push({name: 'Frame', key: 'frame', m: f});
    notes.push(`Frame ${P.ft} mm thick with a window ${win} mm wider than the shape all round. It pushes the sheet flat onto the mold plate while the middle is formed.`) }
  function U0(a) { return cu(a) }

  // ----- knobs
  if ((P.item === 'kit' || P.item === 'frame') && P.clamp === 'knobs') {
    const R = P.pr + 3.2, row = []; postPts.forEach((_, i) => { const x = i * (2 * R + 3);
      const cap = K(K(Manifold.cylinder(6, R, R, 36)).translate([x, 0, 0])), hole2 = K(K(Manifold.cylinder(4.6, P.pr + .08, P.pr + .08, 32)).translate([x, 0, 1.4 - .01]));
      row.push(K(cap.subtract(hole2))) });
    out.push({name: 'Clamp knobs', key: 'knob', m: U(row), loose: true});
    notes.push(`${postPts.length} knobs press onto the tops of the posts to hold the frame down. They print upside down, with the hole facing up. If they are loose, make the play smaller.`) }

  // ----- sheet
  let sheetCS = null;
  if (P.item === 'kit' || P.item === 'sheet') {
    const B = bbox(sheetOut); let free;
    if (P.pat === 'solid') free = winCS;
    else { const pt = pattern(P, P.pat, B, notes), edgeRing = K(winCS.subtract(off(winCS, -Math.max(.4, P.edge)))); free = pt ? cu([K(pt.intersect(winCS)), edgeRing]) : winCS }
    let sh = cu([K(sheetOut.subtract(winCS)), free]);
    const adds = [], cuts = [];
    // clamp holes
    postPts.forEach(([x, y]) => cuts.push(hole(x, y, bolts ? P.bolt / 2 + .25 : P.pr + P.pfit + .1)));
    const J = P.join, outerP = outers(sheetOut);
    if (J === 'hinge') {
      const lw = Math.max(6, P.lug), ll = lw;
      for (const [ang, dir] of [[90, 1], [270, -1]]) { const [px, py] = farHit(outerP, ang), cy = py + dir * (ll - 1) / 2;
        adds.push(K(rrect(lw, ll + 1, lw / 2 - .01).translate([px, cy]))); cuts.push(hole(px, py + dir * (ll - lw / 2), P.hd / 2 + .3)) }
      notes.push(`Hinge and clasp: two lugs with holes, at the top and at the bottom of the shape. Print two sheets. Put them together with the formed sides facing each other, and tie a loop of cord, a zip tie or a small ring through the top holes (the hinge) and the bottom holes (the clasp).`) }
    if (J === 'lace' || J === 'tabs') {
      const pitch = J === 'lace' ? Math.max(4, P.lace) : Math.max(14, P.lace * 3), pts = [];
      (J === 'lace' ? ringLace : ringMid).forEach(r => pts.push(...along(r, pitch)));
      let n = 0; for (const q of pts) { if (postPts.some(([x, y]) => Math.hypot(x - q.x, y - q.y) < P.pr + P.hd / 2 + 2.2)) continue; n++;
        cuts.push(J === 'lace' ? hole(q.x, q.y, P.hd / 2) : rect(3.2, 1.4, q.x, q.y, q.ang)) }
      notes.push(J === 'lace' ? `${n} lace holes (${P.hd} mm) round the flange, for sewing or lacing the two halves together with thread or thin cord.` : `${n} slots for zip ties round the flange.`) }
    if (J === 'weld') notes.push(`Weld flange: the ${flange} mm flat rim round the formed part. Lay two sheets rim to rim and run a hot soldering iron or a 3D pen along the edge, or glue them with CA glue.`);
    if (adds.length) sh = cu([sh, ...adds]);
    if (cuts.length) sh = K(sh.subtract(cu(cuts)));
    sheetCS = sh;
    out.push({name: 'Sheet', key: 'sheet', m: ext(sh, P.st)});
    const arc = arcLen(Hm, Rm, mdl ? 2 : P.full), stretch = (win + arc) / (win + Rm);
    notes.push(`The sheet is ${(B.x1 - B.x0).toFixed(0)} × ${(B.y1 - B.y0).toFixed(0)} mm and ${P.st} mm thick. The free part must stretch about ${((stretch - 1) * 100).toFixed(0)}% to cover the shape. ${P.pat === 'solid' ? (stretch > 1.15 ? 'A solid sheet thins out above about 15%. Make the shape lower or use a mesh.' : '') : (stretch > 1.6 ? 'That is a lot even for a mesh. Make the shape lower or wider, or the window bigger.' : 'Meshes stretch by opening their cells, which suits this.')} (My estimate.)`.trim());
    if (P.st > 1.2 && P.pat !== 'solid') notes.push('A mesh thicker than 1.2 mm is stiff to form. Use 0.6 to 1 mm.');
    if (P.line < P.nozzle * 1.8 && P.pat !== 'solid') notes.push(`The lines are thinner than two nozzle lines (${(P.nozzle * 2).toFixed(1)} mm) and may print weakly.`);
    if (P.pat !== 'solid') notes.push('A mesh also prints well as a flat sheet with a tiny layer height; print it flat with no top or bottom layers if your slicer allows it.') }

  // ----- formed preview: the same sheet draped over the shape (a picture of the idea, not a part to print)
  if (P.preview && sheetCS && !mdl) {
    const flat = K(ext(sheetCS, P.st)), fine = K(flat.refineToLength(1.5)), h = prof(Hm, Rm, P.full), arc = arcLen(Hm, Rm, P.full), Lsurf = win + arc, Ffree = win + Rm;
    // the arc length at each step of the profile, to place a point at a given length along the surface
    const N = 200, cum = [0], ds = [0]; { let pd = 0, pz = 0; for (let i = 1; i <= N; i++) { const d = Rm * i / N, z = h(d); cum.push(cum[i - 1] + Math.hypot(d - pd, z - pz)); ds.push(d); pd = d; pz = z } }
    const surf = sa => { if (sa <= win) return [sa - win, 0]; sa -= win; if (sa >= arc) return [Rm + (sa - arc), Hm]; let i = 1; while (cum[i] < sa) i++; const t = (sa - cum[i - 1]) / (cum[i] - cum[i - 1]), d = ds[i - 1] + (ds[i] - ds[i - 1]) * t; return [d, h(d)] };
    const g = (x, y) => { const e = .6, gx = (G.at(x + e, y) - G.at(x - e, y)) / (2 * e), gy = (G.at(x, y + e) - G.at(x, y - e)) / (2 * e); return [gx, gy] };
    const warped = K(fine.warp(v => { const d0 = G.at(v[0], v[1]), e = d0 + win; if (e <= 0) return; let sa = e <= Ffree ? e * Lsurf / Ffree : Lsurf + (e - Ffree);
      const [dd, zz] = surf(sa), [gx, gy] = g(v[0], v[1]), gl = Math.hypot(gx, gy); if (gl > .3) { v[0] += gx / gl * (dd - d0); v[1] += gy / gl * (dd - d0) } v[2] += zz }));
    out.push({name: 'Formed preview', key: 'sheet', m: warped, preview: true}) }

  const parts = out.map(q => { const bb = q.m.boundingBox(), Wd = bb.max[0] - bb.min[0], Dp = bb.max[1] - bb.min[1];
    if (!q.preview && (Wd > P.bedX || Dp > P.bedY)) notes.push(`${q.name} is ${Wd.toFixed(0)} × ${Dp.toFixed(0)} mm, bigger than the ${P.bedX} × ${P.bedY} mm bed.`);
    if (q.m.isEmpty()) return null;
    return {name: q.name, key: q.key, loose: q.loose, preview: q.preview, tris: tris(q.m), vol: q.m.volume(), bb, W: Wd, D: Dp, H: bb.max[2]} }).filter(Boolean);
  const A = THERMO_ADVICE(P);
  if (P.item !== 'frame') notes.push(A.lines[0], ...A.lines.slice(1, 3).filter(l => l));
  notes.push('Nothing here is printed yet, so every size, play and heat value is untested. Try a small test first.');
  if (!parts.length) return {empty: true, notes: [...notes, 'Nothing is left. Try other sizes.'], advice: A};
  const real = parts.filter(p => !p.preview), dims = real.map(p => `${p.name} ${p.W.toFixed(0)} × ${p.D.toFixed(0)} × ${p.H.toFixed(0)} mm`).join(', ');
  return {empty: false, parts, notes, dims, vol: real.reduce((a, p) => a + p.vol, 0), advice: A, stretch: null, dmax: G.dmax} }

const build = (P, model) => { try { return build2(P, model) } finally { free() } };
return {build, parseSvg: CG.parseSvg};
};
}
