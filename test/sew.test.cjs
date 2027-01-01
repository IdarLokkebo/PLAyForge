// Builds the sewing templates and inserts without a browser: every printed part must be a closed solid sitting on the plate,
// seam allowance must be exact, inserts must sit inside the sewing line, and the shared outline maths must behave.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/pattern-core.js'); require('../js/sew-geom.js');
const only = process.argv[2];
const blob = (cx, cy, r, n = 24) => [...Array(n)].map((_, i) => [cx + r * Math.cos(i / n * Math.PI * 2), cy + r * Math.sin(i / n * Math.PI * 2)]);
const SVG = {w: 1, h: .6, layers: [], all: [blob(0, 0, .3, 40).map(([x, y]) => [x * 1.6, y])]}; SVG.layers = [{color: '#000', polys: SVG.all}];
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = SewGeom(THREE, w, {}, SG.getTris);
  let fails = 0, n = 0;
  const closed = t => { try { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...SEW_DEFAULTS(), ...o}, t0 = Date.now(); let X, why = [];
    try { X = G.build(P) } catch (e) { console.log('FAIL ' + name + ': threw ' + e.message); fails++; return }
    if (X.empty) { if (!want.empty) why.push('empty: ' + X.notes.join(' ')) }
    else {
      if (want.parts && X.parts.length !== want.parts) why.push(`parts ${X.parts.length}, wanted ${want.parts}`);
      for (const p of X.parts) { const c = closed(p.tris); if (!c) why.push(p.name + ' is not a closed solid'); else { if (c.v <= 0) why.push(p.name + ' has no volume'); if (Math.abs(c.bb.min[2]) > 1e-3) why.push(p.name + ' is not on the plate');
        if (c.bb.min[0] < -P.bedX / 2 - .01 || c.bb.max[0] > P.bedX / 2 + .01 || c.bb.min[1] < -P.bedY / 2 - .01 || c.bb.max[1] > P.bedY / 2 + .01) if (!want.over) why.push(p.name + ' is off the bed') } }
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing note ' + want.warn);
      if (want.quiet && X.notes.some(q => want.quiet.test(q))) why.push('unexpected note ' + want.quiet);
      if (want.check) { const r = want.check(X, P); if (r) why.push(r) } }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.dims ? ', ' + X.dims : ''})`) };
  const pc = o => SEW_NEW_PIECE(o), zone = o => SEW_NEW_ZONE(o);
  const bbox = a => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; a.forEach(p => p.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) })); return {x0, x1, y0, y1} };
  for (const k of Object.keys(SEW_EXAMPLES)) run(`example: ${k}`, SEW_EXAMPLES[k](), {});
  run('default design (bag): template and insert', {}, {parts: 2, warn: /cut 2/, check: X => X.parts.some(p => p.key === 'insert') && X.parts.some(p => p.key === 'template') ? '' : 'wrong parts'});
  run('templates only', {make: 'templates'}, {parts: 1});
  run('inserts only', {make: 'inserts'}, {parts: 1, check: X => X.parts[0].key === 'insert' ? '' : 'not an insert'});
  run('seam allowance is exact on every side (rectangle)', {pieces: [pc({w: 100, h: 80, allow: 10, aT: 25, rb: 0, notches: [], zones: []})], make: 'templates'},
    {check: X => { const f = X.flat[0], c = bbox(f.cut), s = bbox(f.sew); const e = [c.x1 - s.x1 - 10, s.x0 - c.x0 - 10, c.y1 - s.y1 - 25, s.y0 - c.y0 - 10].map(Math.abs); return Math.max(...e) < .05 ? '' : 'allowance off by ' + e.map(v => v.toFixed(2)) }});
  run('the outline is the cut line (allowance included): sewing line is smaller', {pieces: [pc({w: 120, h: 100, line: 'cut', allow: 10, zones: []})], make: 'templates'},
    {check: X => { const f = X.flat[0], c = bbox(f.cut), s = bbox(f.sew); return Math.abs((c.x1 - c.x0) - 120) < .05 && Math.abs((s.x1 - s.x0) - 100) < .05 ? '' : `cut ${c.x1 - c.x0}, sew ${s.x1 - s.x0}` }});
  run('ellipse uses an even allowance', {pieces: [pc({shape: 'ellipse', w: 50, h: 70, allow: 8, zones: []})], make: 'templates'},
    {check: X => { const f = X.flat[0], c = bbox(f.cut); return Math.abs((c.x1 - c.x0) - 66) < .3 && Math.abs((c.y1 - c.y0) - 86) < .3 ? '' : `cut ${(c.x1 - c.x0).toFixed(1)} x ${(c.y1 - c.y0).toFixed(1)}` }});
  run('own SVG piece', {pieces: [pc({shape: 'svg', svg: SVG, size: 90, allow: 6, zones: [zone({surface: 'holes'})]})]}, {parts: 2});
  run('SVG piece without a drawing says so', {pieces: [pc({shape: 'svg', zones: []})], make: 'templates'}, {warn: /no drawing/});
  for (const surface of SEW_SURFACES) run(`insert surface: ${surface}`, {pieces: [pc({w: 90, h: 70, allow: 8, zones: [zone({surface})]})], make: 'inserts'}, {parts: 1});
  run('insert is smaller than the sewing line by the clearance', {pieces: [pc({w: 90, h: 70, allow: 8, zones: [zone({})]})], make: 'inserts', clr: .5},
    {check: X => { const p = X.parts[0]; return Math.abs(p.W - 89) < .1 && Math.abs(p.D - 69) < .1 ? '' : `insert ${p.W.toFixed(2)} x ${p.D.toFixed(2)}` }});
  run('zone covers only part of the piece', {pieces: [pc({w: 100, h: 100, allow: 8, zones: [zone({fy0: 0, fy1: .3})]})], make: 'inserts'}, {check: X => Math.abs(X.parts[0].D - (30 - .8)) < .15 ? '' : 'depth ' + X.parts[0].D});
  run('zone outside the piece gives no insert', {pieces: [pc({w: 100, h: 100, shape: 'ellipse', zones: [zone({fx0: 0, fx1: .02, fy0: 0, fy1: .02})]})], make: 'inserts'}, {empty: true});
  run('hinge line at a fold', {pieces: [pc({w: 100, h: 100, folds: [{axis: 'h', at: 40}], zones: [zone({surface: 'solid'})]})], make: 'inserts'}, {warn: /hinge/});
  run('inserts printed n times', {pieces: [pc({w: 60, h: 60, zones: [zone({n: 3})]})], make: 'inserts'}, {parts: 3});
  run('flexible zone uses the TPU colour', {pieces: [pc({w: 60, h: 60, zones: [zone({flex: true, surface: 'flex'})]})], make: 'inserts'}, {check: X => X.parts[0].key === 'flex' ? '' : 'not flex'});
  run('narrow allowance warns about pin holes', {pieces: [pc({w: 60, h: 60, allow: 2, zones: []})], make: 'templates'}, {warn: /too narrow for pin holes/});
  run('grip texture', {pieces: [pc({w: 60, h: 60, allow: 8, zones: []})], make: 'templates', hold: 'dots'}, {});
  run('pins and grip together', {pieces: [pc({w: 60, h: 60, allow: 8, zones: []})], make: 'templates', hold: 'both'}, {});
  run('no holding gives a note', {pieces: [pc({w: 60, h: 60, zones: []})], make: 'templates', hold: 'none'}, {warn: /No cloth holding/});
  run('raised rim', {pieces: [pc({w: 60, h: 60, zones: []})], make: 'templates', rimH: 1.5}, {check: X => X.parts[0].H > 2.4 ? '' : 'rim missing, height ' + X.parts[0].H});
  run('sewing line as a groove, not through', {pieces: [pc({w: 60, h: 60, zones: []})], make: 'templates', mark: 'groove'}, {});
  run('notches add tabs outside the cut line', {pieces: [pc({w: 60, h: 60, allow: 8, notches: [{at: .1, label: 'A'}, {at: .6, label: 'B'}], zones: []})], make: 'templates'}, {check: X => X.flat[0].notches.length === 2 ? '' : 'notches missing'});
  run('too big for the bed', {pieces: [pc({w: 400, h: 100, zones: []})], make: 'templates'}, {warn: /bigger than the/, over: true});
  run('several pieces share the bed', {pieces: [pc({name: 'A', w: 80, h: 60, zones: []}), pc({name: 'B', w: 80, h: 60, zones: []}), pc({name: 'C', w: 60, h: 60, zones: []})], make: 'templates'}, {parts: 3});
  run('only the selected piece', {pieces: [pc({name: 'A', zones: []}), pc({name: 'B', zones: []})], sel: 1, scope: 'sel', make: 'templates'}, {parts: 1, check: X => /^B/.test(X.parts[0].name) ? '' : 'wrong piece'});
  run('everything fits one bed: not too much to print', {}, {quiet: /Not everything fits/});
  run('piece set for other tools', {}, {check: X => X.pieceSet && X.pieceSet.pieces.length === 1 && X.pieceSet.pieces[0].cutLine.length ? '' : 'piece set missing'});
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} sewing checks passed`); process.exit(fails ? 1 : 0)
})();
