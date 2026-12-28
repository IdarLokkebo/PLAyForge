// Builds many wand boxes without a browser: every printed part must be a closed solid, lie on the plate and fit the bed.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/wand-geom.js');
const only = process.argv[2];
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = WandGeom(THREE, w, SG.getTris);
  let fails = 0, n = 0;
  const closed = t => { try { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...WAND_DEFAULTS(), ...o}, t0 = Date.now(), X = G.build(P), why = [];
    if (X.empty) { why.push('empty: ' + X.notes.join(' ')) } else {
      if (X.kind === 'stand') { if (X.wands.length !== P.n) why.push('wands drawn: ' + X.wands.length);
        const sock = P.sm === 'stand' && P.ss === 'socket', rr = (sock ? Math.min(P.we, P.wd) : P.wd) / 2, sm = new w.Mesh({numProp: 3, vertProperties: X.tris.slice(), triVerts: new Uint32Array(X.tris.length / 3).map((_, i) => i)}); sm.merge(); const st = new w.Manifold(sm);
        for (const q of X.wands) { let c = w.Manifold.cylinder(q.len, rr, rr, 48, true); c = sock ? c.rotate([-Math.asin(q.d[1]) / Math.PI * 180, 0, 0]) : c.rotate([0, 90 - Math.asin(q.d[2]) / Math.PI * 180, 0]); c = c.translate(q.p);
          const o = st.intersect(c); if (o.volume() > 1) why.push('a wand cuts into the stand by ' + o.volume().toFixed(0) + ' mm3'); const bb = c.boundingBox(); if (P.sm === 'stand' && !sock && bb.min[2] < -.01) why.push('a wand goes through the floor'); o.delete(); c.delete() }
        st.delete() }
      for (const k of ['tris', 'trisOpen']) { const c = closed(X[k]); if (!c || !(c.v > 0)) why.push(k + ' not a closed solid') }
      if (!X.plates.length && !want.bigOk) why.push('no plates');
      for (const pl of X.plates) { const c = closed(pl.tris); if (!c || !(c.v > 0)) { why.push(pl.name + ' not a closed solid'); continue }
        if (Math.abs(c.bb.min[2]) > .01) why.push(pl.name + ' off the plate ' + c.bb.min[2].toFixed(3));
        if (c.bb.max[0] - c.bb.min[0] > P.bedX + .01 || c.bb.max[1] - c.bb.min[1] > P.bedY + .01) why.push(pl.name + ' bigger than the bed') }
      if (X.kind !== 'stand') {
      if (X.overlap > 1) why.push('lid and body overlap by ' + X.overlap.toFixed(0) + ' mm3');
      const pv = X.partVol, bodyV = pv.Body, lidV = pv.Lid + pv.Sliding + pv.Cap + pv.Box, expB = X.bodyVol, tol = P.mode === 'fold' ? .12 : .06;
      if (!(P.lid === 'hinged' && P.mode === 'one') && Math.abs(bodyV - expB) / expB > tol) why.push(`body parts ${bodyV.toFixed(0)} against ${expB.toFixed(0)}`);
      if (P.lid !== 'hinged' && Math.abs(lidV - X.lidVol + (X.lid && P.mode !== 'one' ? 0 : 0)) / X.lidVol > tol + (P.mode !== 'one' ? .2 : 0)) why.push(`lid parts ${lidV.toFixed(0)} against ${X.lidVol.toFixed(0)}`);
      }
      for (const m of X.mitre || []) { if (m.over > .01 * m.want) why.push(`wall plates overlap by ${m.over.toFixed(1)} mm2 of ${m.want.toFixed(0)}`); if (m.gap > .03 * m.want) why.push(`wall plates leave a gap of ${m.gap.toFixed(1)} mm2 of ${m.want.toFixed(0)}`) }
      if (!want.bigOk && X.notes.some(q => /Too long for/.test(q))) why.push(X.notes.find(q => /Too long for/.test(q)));
      if (want.plates && X.plates.length !== want.plates) why.push(`${X.plates.length} plates, expected ${want.plates}`) }
    if (why.length) fails++; console.log((why.length ? 'FAIL ' : 'ok   ') + name + ` (${Date.now() - t0} ms${X.plates ? ', ' + X.plates.length + ' plates' : ''})` + (why.length ? ': ' + why.join('; ') : '')); return X };
  for (const lid of ['lift', 'hinged', 'slide', 'cap']) for (const mode of ['one', 'sep', 'fold']) for (const shape of ['rect', 'chamfer', 'hex'])
    run(`${lid}/${mode}/${shape} 340`, {lid, mode, shape}, {bigOk: mode === 'one' && (lid === 'hinged' || (lid === 'slide' && shape === 'rect'))});
  for (const sm of ['wall', 'stand']) for (const ss of ['cradles', 'socket']) for (const look of ['simple', 'classic', 'stylish']) for (const n of [1, 3]) {
    if (sm === 'wall' && ss === 'socket') continue;
    run(`stand ${sm}/${ss}/${look}/${n}`, {kind: 'stand', sm, ss, look, n, ang: sm === 'wall' ? 20 : ss === 'socket' ? 12 : 0}) }
  run('stand long spacing', {kind: 'stand', sm: 'wall', sp: 500});
  run('stand wide wand', {kind: 'stand', sm: 'stand', ss: 'socket', wd: 40, we: 30, n: 4});
  run('short wand lift one', {wl: 200, lid: 'lift'}, {plates: 1});
  run('short hinged', {wl: 200, lid: 'hinged'});
  run('short slide', {wl: 200, lid: 'slide'});
  run('no decoration', {bands: 0, ends: false, panel: false, ribs: 0, label: false});
  run('thin walls 1.6', {t: 1.6});
  run('small bed', {bedX: 180, bedY: 180});
  run('forced 3 sections', {sections: 3, lid: 'lift'});
  run('no diagonal', {diag: false});
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} wand checks passed`); process.exit(fails ? 1 : 0);
})();
