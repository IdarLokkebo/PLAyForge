// Builds the thermo molding parts without a browser: every printed part must be a closed solid sitting on the plate,
// the frame must fit over the mold posts, and the heat advice must say the right thing for each way of heating.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/thermo-geom.js');
const only = process.argv[2];
const blob = (cx, cy, r, n = 24) => [...Array(n)].map((_, i) => [cx + r * Math.cos(i / n * Math.PI * 2), cy + r * Math.sin(i / n * Math.PI * 2)]);
const SVG = {w: 1, h: 1, layers: [], all: [blob(-.2, .1, .2), blob(.2, .1, .2), blob(0, -.2, .28, 6)]}; SVG.layers = [{color: '#000000', polys: SVG.all}];
// a closed box 30 × 30 × 12 as triangles, for the "own model" shape
const box = (() => { const g = new THREE.BoxGeometry(30, 30, 12).toNonIndexed(), p = g.attributes.position.array; return Float32Array.from(p) })();
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = ThermoGeom(THREE, w, {}, SG.getTris);
  let fails = 0, n = 0;
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); return new w.Manifold(m) };
  const closed = t => { try { const s = solid(t), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}, model) => { if (only && !name.includes(only)) return; n++;
    const P = {...THERMO_DEFAULTS(), ...o}, t0 = Date.now(); let X, why = [];
    try { X = G.build(P, model) } catch (e) { console.log('FAIL ' + name + ': threw ' + e.message); fails++; return }
    if (X.empty) why.push('empty: ' + X.notes.join(' '));
    else {
      const real = X.parts.filter(p => !p.preview);
      if (want.parts && real.length !== want.parts) why.push(`parts ${real.length}, wanted ${want.parts}`);
      for (const p of X.parts) { const c = closed(p.tris); if (!c) why.push(p.name + ' is not a closed solid'); else { if (c.v <= 0) why.push(p.name + ' has no volume'); if (Math.abs(c.bb.min[2]) > 1e-3) why.push(p.name + ' is not on the plate') } }
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing note ' + want.warn);
      if (want.quiet && X.notes.some(q => want.quiet.test(q))) why.push('unexpected note ' + want.quiet);
      if (want.check) { const r = want.check(X, P); if (r) why.push(r) } }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.dims ? ', ' + X.dims : ''})`) };
  const part = (X, nm) => X.parts.find(p => p.name === nm);
  run('heart locket kit', {}, {parts: 4, check: X => part(X, 'Formed preview') ? '' : 'no formed preview'});
  run('heart locket, no preview', {preview: false}, {parts: 4, check: X => part(X, 'Formed preview') ? 'preview should be off' : ''});
  for (const shape of ['heart', 'oval', 'rect']) run(`mold shape ${shape}`, {shape, item: 'mold'}, {parts: 1});
  run('shape from my own picture', {shape: 'svg', svg: SVG, W: 50, item: 'kit'}, {parts: 4});
  run('a picture shape with no picture falls back and says so', {shape: 'svg', svg: null, item: 'mold'}, {parts: 1, warn: /No picture/});
  run('shape from my own model', {shape: 'model', W: 40, item: 'kit', preview: true}, {parts: 4}, box);
  run('a model shape with no model falls back and says so', {shape: 'model', item: 'mold'}, {parts: 1, warn: /No model/});
  for (const pat of THERMO_PATTERNS) run(`sheet pattern ${pat}`, {item: 'sheet', pat, join: 'none', preview: false}, {parts: 1});
  for (const join of THERMO_JOINS) run(`join ${join}`, {item: 'sheet', join, preview: false}, {parts: 1, warn: join === 'none' ? /^$|printed yet/ : /./});
  run('hinge makes lugs on the top and bottom', {item: 'sheet', join: 'hinge', preview: false}, {warn: /two lugs/, check: (X, P) => { const s = X.parts[0]; return s.D > P.D + 2 * (P.win + P.flange) + 12 ? '' : `sheet only ${s.D.toFixed(0)} deep` }});
  for (const clamp of ['pegs', 'knobs', 'bolts']) run(`clamp ${clamp}`, {clamp}, {parts: clamp === 'knobs' ? 4 : 3, preview: false});
  for (const posts of [3, 4, 8]) run(`${posts} posts`, {posts, item: 'mold'}, {parts: 1});
  run('vent holes take material out of the mold', {item: 'mold', vent: 2}, {parts: 1, check: X => { const A = G.build({...THERMO_DEFAULTS(), item: 'mold', vent: 0}); return X.vol < A.vol - 3 ? '' : `volume ${X.vol.toFixed(0)} vs ${A.vol.toFixed(0)} without vents` }});
  run('a solid sheet without a vent says so', {item: 'mold', pat: 'solid', vent: 0}, {warn: /trap air/});
  run('cone shape', {full: 1, H: 25, shape: 'oval', W: 40, D: 40, item: 'mold'}, {parts: 1});
  run('box shape', {full: 5, shape: 'rect', W: 60, D: 40, item: 'mold'}, {parts: 1});
  run('rise larger than the shape is cut down', {ramp: 100, item: 'mold'}, {warn: /was set to/});
  run('a very tall dome on a solid sheet warns about thinning', {pat: 'solid', H: 30, ramp: 10, item: 'sheet', preview: false}, {warn: /thins out/});
  run('thin lines warn', {item: 'sheet', line: .5, preview: false}, {warn: /thinner than two nozzle/});
  run('big mold warns about the bed', {W: 260, D: 100, shape: 'oval', item: 'mold', bedX: 256}, {warn: /bigger than the/});
  // fit: the frame goes over the posts and the knobs press on them
  const fit = (name, o, max) => { if (only && !name.includes(only)) return; n++; const P = {...THERMO_DEFAULTS(), preview: false, ...o}, X = G.build(P), why = [];
    const mold = solid(part(X, 'Mold').tris), frame = solid(part(X, 'Frame').tris).translate([0, 0, P.bt + P.st]), sheet = solid(part(X, 'Sheet').tris).translate([0, 0, P.bt]);
    const ov = (a, b) => { const i = a.intersect(b), v = i.volume(); i.delete(); return v }, f = ov(mold, frame), fs = ov(frame, sheet);
    if (f > max) why.push(`the frame overlaps the mold by ${f.toFixed(2)} mm³`); if (fs > .01) why.push(`the frame overlaps the sheet by ${fs.toFixed(2)} mm³`);
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (frame ${f.toFixed(2)} mm³)`) };
  fit('frame fits over the pegs', {clamp: 'pegs'}, .05);
  fit('frame fits over the pegs and knobs', {clamp: 'knobs'}, .05);
  fit('frame fits on a rectangle with 8 posts', {shape: 'rect', posts: 8}, .05);
  // heat advice
  const adv = (name, o, want) => { if (only && !name.includes(only)) return; n++; const A = THERMO_ADVICE({...THERMO_DEFAULTS(), ...o});
    if (A.risk !== want.risk || (want.re && !A.lines.some(l => want.re.test(l)))) { fails++; console.log(`FAIL ${name}: risk ${A.risk}, wanted ${want.risk}`) } else console.log(`ok   ${name}`) };
  adv('PLA mold in hot water is bad', {method: 'water', moldMat: 'pla', mat: 'pla'}, {risk: 'bad', re: /softens at about 60/});
  adv('PLA mold with both heat gun and water is bad', {method: 'both', moldMat: 'pla'}, {risk: 'bad'});
  adv('PETG mold in hot water for a PLA sheet is fine', {method: 'water', moldMat: 'petg', mat: 'pla'}, {risk: 'ok'});
  adv('PETG sheet in hot water needs ABS or ASA', {method: 'water', moldMat: 'petg', mat: 'petg'}, {risk: 'bad', re: /ABS or ASA/});
  adv('ABS mold is fine for a PETG sheet in water', {method: 'water', moldMat: 'abs', mat: 'petg'}, {risk: 'ok'});
  adv('PLA mold with a heat gun and a thin sheet is fine', {method: 'gun', moldMat: 'pla', st: .8}, {risk: 'ok', re: /little heat/});
  adv('PLA mold with a heat gun and a thick sheet asks for care', {method: 'gun', moldMat: 'pla', st: 2.4}, {risk: 'check'});
  adv('the advice always mentions a release layer', {method: 'gun'}, {risk: 'ok', re: /baking paper/});
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} thermo checks passed`); process.exit(fails ? 1 : 0)
})();
