// Checks the Align maths in Node: how a model behaves at different angles, and that suggested angles make sense.
globalThis.window = globalThis; require('../js/align-geom.js');
const A = globalThis.AlignGeom, D = Math.PI / 180, bad = []; let n = 0;
const ok = (name, c, extra) => { n++; if (!c) bad.push(name + (extra !== undefined ? ' (' + extra + ')' : '')) };
const near = (a, b, e = 1e-3) => Math.abs(a - b) <= e;

// a box from min to max, outward triangles
function box(w, d, h) {
  const v = [[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0], [0, 0, h], [w, 0, h], [w, d, h], [0, d, h]], f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], o = [];
  for (const q of f) for (const t of [[0, 1, 2], [0, 2, 3]]) for (const i of t) o.push(...v[q[i]]); return Float32Array.from(o) }
// the same box turned about the x axis
const turnX = (tris, deg) => { const c = Math.cos(deg * D), s = Math.sin(deg * D), o = new Float32Array(tris.length); for (let i = 0; i < tris.length; i += 3) { o[i] = tris[i]; o[i + 1] = c * tris[i + 1] - s * tris[i + 2]; o[i + 2] = s * tris[i + 1] + c * tris[i + 2] } return o };
const sphere = (r, a = 40, b = 20) => { const o = [], p = (i, j) => { const th = i / a * 2 * Math.PI, ph = j / b * Math.PI; return [r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)] };
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; if (j > 0) o.push(...q[0], ...q[2], ...q[1]); if (j < b - 1) o.push(...q[0], ...q[3], ...q[2]) } return Float32Array.from(o) };
const SET = {h: .2, lw: .42, ovh: 45, bedZ: 250};

// orientation maths
for (const o of [{tilt: 0, azim: 0, spin: 0}, {tilt: 35, azim: 70, spin: 20}, {tilt: 120, azim: -150, spin: -80}, {tilt: 180, azim: 0, spin: 0}]) {
  const R = A.matrix(o), det = R[0] * (R[4] * R[8] - R[5] * R[7]) - R[1] * (R[3] * R[8] - R[5] * R[6]) + R[2] * (R[3] * R[7] - R[4] * R[6]);
  ok('a turn keeps its shape: ' + JSON.stringify(o), near(det, 1, 1e-9), det);
  const u = A.upOf(o), back = A.fromUp(u, o.spin), R2 = A.matrix(back), r = A.apply(R2, u[0], u[1], u[2]); ok('fromUp points the same way up: ' + JSON.stringify(o), near(r[2], 1, 1e-9) && near(Math.hypot(r[0], r[1]), 0, 1e-6), r.join()) }

// a box lying flat: flat on the plate, nothing to see or support
{ const M = A.prep(box(30, 20, 10)), r = A.report(M, {tilt: 0, azim: 0, spin: 0}, SET);
  ok('flat box: height', near(r.size[2], 10, 1e-4), r.size[2]); ok('flat box: no support', r.support === 0); ok('flat box: no steps', r.seen === 0, r.seen);
  ok('flat box: floor on the plate', near(r.bed, 600 / (2 * (600 + 300 + 200)), 1e-4), r.bed); ok('flat box: layers', r.layers === 50, r.layers);
  const o = A.oriented(M, {tilt: 0, azim: 0, spin: 0}); let lo = 1e9, cx = 0; for (let i = 0; i < o.tris.length; i += 3) { lo = Math.min(lo, o.tris[i + 2]); cx += o.tris[i] } ok('box sits on z = 0', near(lo, 0, 1e-5), lo); ok('box is centred', near(cx / (o.tris.length / 3), 0, 1e-3), cx) }

// a box tilted 30 degrees: its walls become slopes, the underside leans out
{ const M = A.prep(turnX(box(30, 20, 10), 30)), r = A.report(M, {tilt: 0, azim: 0, spin: 0}, SET);
  ok('tilted box needs support', r.support > .1, r.support); ok('tilted box shows steps', r.seen > .1, r.seen);
  const back = A.report(M, {tilt: 30, azim: 180, spin: 0}, SET); ok('tilting it back lays it flat', back.support === 0 && back.seen === 0, back.support + ' ' + back.seen) }

// steps: nothing on a flat top, most on shallow slopes, little on near walls, and a finer layer shows less
{ const f = (deg, s = SET) => A.steps(Math.cos(deg * D), s);
  ok('flat top: no steps', f(0) === 0); ok('wall: no steps', f(90) < 1e-9); ok('shallow slope shows steps', f(10) > f(60) && f(10) > .1 * SET.h, f(10)); ok('smaller layers show fewer steps', f(10, {...SET, h: .08}) < f(10) * .5);
  ok('a wider line hides steps', f(40, {...SET, lw: 1}) < f(40)); for (let d = 0; d <= 90; d += 3) ok('steps are finite and not above one layer', Number.isFinite(f(d)) && f(d) <= SET.h + 1e-9, f(d)) }

// a thin slab leaning 12 degrees: the best angle lays it flat
{ const M = A.prep(turnX(box(40, 40, 2), 12)), best = A.suggest(M, SET, {detail: 70, support: 70, speed: 20, grip: 40});
  ok('five different suggestions', best.length === 5, best.length); const n = [0, -Math.sin(12 * D), Math.cos(12 * D)], b = best[0].u, ang = Math.acos(Math.abs(n[0] * b[0] + n[1] * b[1] + n[2] * b[2])) / D;
  ok('the slab is laid flat', ang < 6, ang); ok('suggestions are ordered', best.every((c, i) => !i || c.cost >= best[i - 1].cost - 1e-9)); ok('suggestions have names', best.every(c => c.name && c.layers > 0), best.map(c => c.name).join());
  for (let i = 0; i < best.length; i++) for (let j = i + 1; j < best.length; j++) ok('suggestions differ', Math.acos(Math.max(-1, Math.min(1, best[i].u[0] * best[j].u[0] + best[i].u[1] * best[j].u[1] + best[i].u[2] * best[j].u[2]))) > 10 * D);
  const spin = A.bestSpin(M, best[0].u); ok('a spin comes back', Number.isFinite(spin) && spin >= 0 && spin < 180, spin) }

// marked zones: a wedge with a gentle 20 degree face. Marking that face as detail makes the best angle hide its steps.
{ const t = Math.tan(20 * D), v = [[0, 0, 0], [40, 0, 0], [40, 30, 0], [0, 30, 0], [0, 0, 10], [40, 0, 10 + 40 * t], [40, 30, 10 + 40 * t], [0, 30, 10]], f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]], o = [], top = [];
  f.forEach((q, fi) => { for (const tr of [[0, 1, 2], [0, 2, 3]]) { for (const i of tr) o.push(...v[q[i]]); top.push(fi === 1 ? 1 : 0) } });
  const M = A.prep(Float32Array.from(o)), as = {tilt: 0, azim: 0, spin: 0}, before = A.report(M, as, SET);
  ok('without marks there are no zone numbers', before.zones === null);
  A.setZones(M, Uint8Array.from(top)); const r0 = A.report(M, as, SET);
  ok('the marked face shows steps as loaded', r0.zones && near(r0.zones.detailSeen, 1, 1e-6) && r0.zones.marked > 0, JSON.stringify(r0.zones));
  const best = A.suggest(M, SET, {detail: 100, support: 20, speed: 0, grip: 0}), rb = A.report(M, A.fromUp(best[0].u, 0), SET);
  ok('the best angle hides the steps on the marked face', rb.zones.detailSeen < .05, rb.zones.detailSeen);
  A.setZones(M, null); ok('clearing the marks clears the numbers', A.report(M, as, SET).zones === null && M.wt.every(w => w === 1 || w === 0));
  // keep-clear: a ceiling marked keep clear is counted when it needs support
  const k = new Uint8Array(M.n).fill(2); A.setZones(M, k); const rk = A.report(M, {tilt: 180, azim: 0, spin: 0}, SET); ok('keep-clear faces that need support are counted', rk.zones && rk.zones.markedSupport > 0, JSON.stringify(rk.zones)) }

{ const M = A.prep(sphere(20, 48, 24)), z = A.guessDetail(M); let up = 0, down = 0; for (let t = 0; t < M.n; t++) if (z[t]) { if (M.cen[t * 3 + 2] > 0) up++; else down++ }
  ok('guess: a ball gets marks on its top half only', up > M.n * .15 && down === 0, up + ' ' + down);
  const cube = A.prep(Float32Array.from([].concat(...[[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 0, 0], [10, 10, 0], [0, 10, 0], [0, 0, 10], [10, 10, 10], [10, 0, 10], [0, 0, 10], [0, 10, 10], [10, 10, 10]]))); ok('guess: a flat plate gets none', A.guessDetail(cube).every(v => v === 0)) }

// base plate and fins: a wedge standing on its low edge, so there is a gap under it for fins
{ const t = Math.tan(30 * D), v = [[0, 0, 0], [40, 0, 0], [40, 30, 0], [0, 30, 0], [0, 0, 0.01], [40, 0, 0.01], [40, 30, 0.01], [0, 30, 0.01]]; void v;
  // a plate 40 x 30 whose far end is lifted: z = y * tan 30 along the underside
  const o = [], q = (a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d), L = (y) => y * t;
  q([0, 0, 0], [0, 30, L(30)], [40, 30, L(30)], [40, 0, 0]); // underside, faces down
  q([0, 0, 1], [40, 0, 1], [40, 30, L(30) + 1], [0, 30, L(30) + 1]); // top
  q([0, 0, 0], [40, 0, 0], [40, 0, 1], [0, 0, 1]); q([0, 30, L(30)], [0, 30, L(30) + 1], [40, 30, L(30) + 1], [40, 30, L(30)]); q([0, 0, 0], [0, 0, 1], [0, 30, L(30) + 1], [0, 30, L(30)]); q([40, 0, 0], [40, 30, L(30)], [40, 30, L(30) + 1], [40, 0, 1]);
  const T = Float32Array.from(o), B = A.makeBase(T, SET, {fins: 3, ears: true, dir: 'y'});
  ok('the plate is a closed box of the right size', near(A.volumeOf(B.plate), (40 + 6) * (30 + 6) * 1, 1e-6) && near(B.size[0], 46, 1e-6) && near(B.size[1], 36, 1e-6), A.volumeOf(B.plate));
  ok('mouse ears are closed discs', B.ears.length > 0 && A.volumeOf(B.ears) > 0 && A.volumeOf(B.ears) < 4 * Math.PI * 64 * 0.21);
  ok('three fins are made, and each is a closed body', B.runs === 3 && B.fins.length === 3 && B.fins.every(f => A.volumeOf(f) > 0), B.runs);
  const f = B.fins[0], zs = []; for (let i = 2; i < f.length; i += 3) zs.push(f[i]); ok('a fin stays under the model, with the tip gap', Math.max(...zs) < L(30) - .15 + 1e-3 && Math.min(...zs) < 0, Math.max(...zs));
  const Z = new Uint8Array(T.length / 9); Z[0] = Z[1] = 1; const BZ = A.makeBase(T, SET, {fins: 3, dir: 'y'}, Z); ok('painted undersides get no fins', BZ.runs === 0 && BZ.fins.length === 0, BZ.runs);
  ok('a flat-topped fin has the volume of its blade', near(A.volumeOf(Float32Array.from(A.fin([[0, 5], [10, 5]], 'x', 0, 1, -.2))), 10 * 1 * 5.2, 1e-4) && near(A.volumeOf(Float32Array.from(A.fin([[0, 2], [10, 6]], 'y', 3, 1.2, 0))), 10 * 1.2 * 4, 1e-4));
  ok('pad mode makes no fins', A.makeBase(T, SET, {mode: 'pad'}).fins.length === 0) }

// strength, time and advice
{ ok('a load straight up goes right across the layers', near(A.across([0, 0, 1], [[0, 0, 5]]), 1, 1e-9) && near(A.across([0, 0, 1], [[1, 0, 0]]), 0, 1e-9) && near(A.across([0, 0, 1], [[1, 0, 0], [0, 0, 1]]), 1, 1e-9));
  const L = A.loadVec(90, 0); ok('a load arrow tilted 90 degrees lies flat', near(L[2], 0, 1e-9) && near(Math.hypot(...L), 1, 1e-9));
  const M = A.prep(sphere(20)), slab = (() => { const o = [], q = (a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d), X = 60, Y = 10, Z = 4; q([0, 0, 0], [0, Y, 0], [X, Y, 0], [X, 0, 0]); q([0, 0, Z], [X, 0, Z], [X, Y, Z], [0, Y, Z]); q([0, 0, 0], [X, 0, 0], [X, 0, Z], [0, 0, Z]); q([0, Y, 0], [0, Y, Z], [X, Y, Z], [X, Y, 0]); q([0, 0, 0], [0, 0, Z], [0, Y, Z], [0, Y, 0]); q([X, 0, 0], [X, Y, 0], [X, Y, Z], [X, 0, Z]); return A.prep(Float32Array.from(o)) })();
  const g = {detail: 0, support: 0, speed: 0, grip: 0}, weak = A.suggest(slab, SET, {...g, strength: 100, loads: [[1, 0, 0]]}), top = weak[0];
  ok('with a load along the long side, the best angle puts it along the layers', top.across < .1 && top.name === 'Best balance', JSON.stringify([top.across, top.name]));
  ok('a Strongest angle is named when loads are given', weak.some(c => c.name === 'Strongest' || c.name === 'Best balance'));
  const noLoad = A.suggest(slab, SET, {...g, strength: 100}); ok('without loads strength changes nothing', noLoad[0].across === undefined);
  const r = A.report(M, {tilt: 0, azim: 0, spin: 0}, SET), q0 = A.timeEstimate(M, r, SET, {quality: 0}), q1 = A.timeEstimate(M, r, SET, {quality: 100});
  ok('finer quality takes longer', q1.seconds > q0.seconds && q0.seconds > 60 && Number.isFinite(q1.seconds), q0.seconds + ' ' + q1.seconds);
  ok('time reads in hours and minutes', A.hms(3600 + 120) === '1 h 02 min' && A.hms(600) === '10 min');
  const ad0 = A.advise(r, {...SET, lw: .42}, {quality: 0, nozzle: .4}), ad1 = A.advise(r, {...SET, lw: .42}, {quality: 100, nozzle: .4});
  ok('quick quality gives thick layers and fine gives thin, never over 80% of the nozzle', ad0.h > ad1.h && ad0.h <= .32 + 1e-9 && ad1.h >= .08, ad0.h + ' ' + ad1.h);
  ok('a 0.2 mm nozzle caps the layer height', A.advise(r, SET, {quality: 0, nozzle: .2}).h <= .16 + 1e-9);
  ok('advice has reasons', ad1.rows.length >= 6 && ad1.rows.every(x => x.length === 3 && x[2].length > 10));
  const rz = A.advise(r, SET, {quality: 50, tech: 'resin'}); ok('resin advice mentions tilt, supports and drain holes', rz.rows.some(x => /tilt/.test(x[1])) && rz.rows.some(x => x[0] === 'Supports') && rz.rows.some(x => /Hollow/.test(x[0]))) }

// a ball has steps at every angle but the better angles still beat the worst
{ const M = A.prep(sphere(20)), r0 = A.report(M, {tilt: 0, azim: 0, spin: 0}, SET); ok('ball: finite numbers', [r0.seen, r0.support, r0.bed].every(Number.isFinite)); ok('ball: surface is about 4 pi r2', near(M.total / (4 * Math.PI * 400), 1, .03), M.total);
  ok('ball: a layer height finer by half shows fewer steps', A.report(M, {tilt: 0, azim: 0, spin: 0}, {...SET, h: .1}).seen <= r0.seen);
  const col = A.heat(M, {tilt: 0, azim: 0, spin: 0}, SET, 'steps'); ok('heat map colours are in range', col.length === M.n * 9 && col.every(v => v >= 0 && v <= 1));
  const c2 = A.heat(M, {tilt: 0, azim: 0, spin: 0}, SET, 'over'); ok('overhang colours are in range', c2.every(v => v >= 0 && v <= 1)) }

// bad input
for (const [name, t] of [['empty', new Float32Array(0)], ['not a multiple of nine', new Float32Array(10)], ['not a number', Float32Array.from([0, 0, 0, 1, 0, NaN, 0, 1, 0])], ['no area', new Float32Array(9)]]) { let e = null; try { A.prep(t) } catch (x) { e = x } ok('refuses ' + name, e && /model|surface/.test(e.message), e && e.message) }

console.log(bad.length ? bad.map(b => 'FAIL ' + b).join('\n') + `\n${bad.length} of ${n} checks failed` : `Align maths passed (${n} checks)`); process.exit(bad.length ? 1 : 0);
