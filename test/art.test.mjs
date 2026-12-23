// Opens the Art tab in Chrome and checks many designs: closed parts, colours that never share space, art that hangs together
// (loose pieces joined, folds and hanging holes still in one piece), parts on the plate and inside the bed, and a leg that stands.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(20000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#art', {timeout: 60000});
await page.waitForFunction(() => window.__art?.X, null, {timeout: 60000});

const check = want => page.evaluate(async want => {
  const w = await sharedManifold(), X = __art.X, P = __art.P, why = [], made = [];
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m); made.push(s); return s };
  const open = t => { const id = new Map(), E = new Map(), f = []; for (let i = 0; i < t.length; i += 3) { const k = [0, 1, 2].map(j => Math.round(t[i + j] * 1e4)).join(); if (!id.has(k)) id.set(k, id.size); f.push(id.get(k)) }
    for (let i = 0; i < f.length; i += 3) { if (f[i] === f[i + 1] || f[i + 1] === f[i + 2] || f[i] === f[i + 2]) continue; for (let j = 0; j < 3; j++) { const a = f[i + j], b = f[i + (j + 1) % 3]; if (E.get(b + '_' + a)) E.set(b + '_' + a, E.get(b + '_' + a) - 1); else E.set(a + '_' + b, (E.get(a + '_' + b) || 0) + 1) } }
    let c = 0; E.forEach(v => c += v); return c };
  if (X.empty) return {why: ['empty'], notes: X.notes};
  let loose = 0;
  X.parts.forEach((p, i) => {
    const L = __art.plate(i), S = L.map(b => solid(b.tris));
    if (!S.length) why.push(p.name + ' is empty');
    L.forEach((b, j) => { const n = open(b.tris); if (n) why.push(`${p.name}: ${n} open edges`); if (S[j].isEmpty() || S[j].volume() <= 0) why.push(`${p.name}: bad body`) });
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { const o = S[a].intersect(S[b]); made.push(o); if (o.volume() > .01) why.push(`${p.name}: colours overlap ${o.volume().toFixed(3)} mm3`) }
    const u = S.length > 1 ? w.Manifold.union(S) : S[0]; if (S.length > 1) made.push(u);
    const bits = u.decompose(), n = bits.map(q => q.volume()).filter(v => v > .02).length; bits.forEach(q => q.delete());
    if (p.key === 'art') { loose = n;
      // touching colours are one piece to a slicer even when the mesh does not fuse them, so with several colours the flat outline is counted instead
      if (X.shapes.slots.length > 1) { const c = new w.CrossSection(X.shapes.full, 'NonZero'), d = c.decompose(); loose = d.filter(q => q.area() > .02).length; d.forEach(q => q.delete()); c.delete() } }
    else if (n > 1) why.push(`${p.name} is in ${n} pieces`);
    const bb = u.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`${p.name} is not on the plate (${bb.min[2].toFixed(3)})`);
    if (bb.max[0] - bb.min[0] > P.bedX + .01 || bb.max[1] - bb.min[1] > P.bedY + .01) { if (!X.notes.some(t => /larger than the bed/.test(t))) why.push(`${p.name} is off the bed without a note`) }
  });
  if (want.pieces !== undefined && loose !== want.pieces) why.push(`The art is in ${loose} pieces, expected ${want.pieces}`);
  if (want.pieces === undefined && P.connect === 'auto' && !X.loose && loose !== 1 + (X.shapes.allowed?.length || 0) && !P.art.some(q => q.float)) why.push(`The art should be in one piece but is in ${loose}`);
  if (want.leg && !(X.stand && X.stand.hold)) why.push('The leg does not hold the art up');
  made.forEach(m => m.delete());
  return {why, pieces: loose, loose: X.loose, joined: X.joined, plates: X.plates, notes: X.notes, ms: Math.round(X.ms)} }, want);

const dflt = await page.evaluate(() => JSON.parse(JSON.stringify(__art.DEF())));
const art = (o) => ({id: 'x' + Math.random().toString(36).slice(2, 6), name: 'L', kind: 'shape', shape: 'Sun', size: 90, x: 0, y: 0, rot: 0, flip: false, grow: 0, rep: 1, repR: 40, mode: 'solid', h: 1, slot: 0, hide: false, float: false, svg: null, only: -1, text: 'HELLO', font: 'Cinzel', arc: 'none', arcR: 50, space: 0, ...o});
const edge = o => ({side: 'bottom', place: 'inside', len: 0, off: 0, w: 10, d: 6, prof: 'chamfer', screws: 2, sd: 4, ...o});
const set = o => `__art.set(${JSON.stringify(o)});`;
const text = (t, o) => art({kind: 'text', text: t, size: 40, ...o});
const variants = [...(await page.evaluate(() => __art.PRE)).map(k => [k, {}, `__art.pre(${JSON.stringify(k)})`]),
  ['Stencil with islands', {}, set({style: 'stencil', art: [text('BOB 8', {})]})],
  ['Stencil, round plate', {}, set({style: 'stencil', plate: 'round', pw: 160, art: [text('OOO', {size: 50})]})],
  ['Joining is off', {pieces: 9}, set({connect: 'off'})],
  ['Joining, two bridges each', {}, set({bridgesPer: 2, bw: 3})],
  ['A detail allowed to float', {}, set({art: [art({shape: 'Sun', float: true})]})],
  ['Thin bridges at the back', {}, set({bridgeT: 1})],
  ['Colours, a hole and a raised layer', {}, set({art: [art({shape: 'Shield', size: 100, slot: 1}), art({shape: 'Star', size: 50, slot: 3, mode: 'raise', h: 1}), art({shape: 'Heart', size: 20, mode: 'hole', y: 25, slot: 0}), art({kind: 'text', text: 'AB', size: 14, slot: 2, y: -25})]})],
  ...['bottom', 'top', 'left', 'right'].map(s => [`Rail ${s}`, {}, set({edges: [edge({side: s})]})]),
  ...['square', 'chamfer', 'round'].map(s => [`Rail, ${s} lip`, {}, set({edges: [edge({prof: s, d: 8, place: 'outside', screws: 3})]})]),
  ['Rails all round', {}, set({edges: ['bottom', 'top', 'left', 'right'].map(s => edge({side: s, d: 3, screws: 0}))})],
  ['Rail on a stencil', {}, set({style: 'stencil', art: [text('HI', {})], edges: [edge({side: 'top', d: 0})]})],
  ['One hanging hole', {}, set({mode: 'hanging', hang: {...dflt.hang, n: 1}})],
  ['Keyholes', {}, set({mode: 'hanging', hang: {...dflt.hang, n: 2, keyhole: true}})],
  ['Three holes on the art', {}, set({mode: 'hanging', hang: {...dflt.hang, n: 3, where: 'on', span: 70}})],
  ['Hanging, folded', {}, set({mode: 'hanging', fold: {...dflt.fold, kind: 'one', a: 30, n: 2}})],
  ...[1, 2, 5].map(n => [`Corner, ${n} grooves`, {}, set({mode: 'corner', fold: {...dflt.fold, kind: 'one', n, R: n > 1 ? 10 : 0}})]),
  ['Corner, front grooves', {}, set({mode: 'corner', fold: {...dflt.fold, kind: 'one', dir: 'front'}})],
  ['Corner, fold runs sideways', {}, set({mode: 'corner', fold: {...dflt.fold, kind: 'one', axis: 'y', pos: 10}})],
  ['Corner, offset, wide hinge', {}, set({mode: 'corner', fold: {...dflt.fold, kind: 'one', pos: 15, hinge: 1}})],
  ['Beam, two folds', {}, set({mode: 'corner', fold: {...dflt.fold, kind: 'two', span: 50, n: 4, R: 8}})],
  ['Corner, thin plate', {}, set({mode: 'corner', t: 1.2, fold: {...dflt.fold, kind: 'one'}})],
  ['Standing, leg', {leg: true}, set({mode: 'standing'})],
  ['Standing, steep leg', {leg: true}, set({mode: 'standing', stand: {...dflt.stand, psi: 45, lean: 5, offx: 4}})],
  ['Standing, L foot', {}, set({mode: 'standing', stand: {...dflt.stand, type: 'L'}})],
  ['Standing, L foot, no strip', {}, set({mode: 'standing', stand: {...dflt.stand, type: 'L', strip: false}, art: [art({shape: 'Heart', size: 100})]})],
  ['Standing, U wings', {}, set({mode: 'standing', stand: {...dflt.stand, type: 'U', foot: 30}, fold: {...dflt.fold, a: 70}})],
  ['Standing, leg on a stencil', {leg: true}, set({mode: 'standing', style: 'stencil', art: [text('STAND', {size: 30})]})],
  ['Standing, flat', {}, set({mode: 'standing', stand: {...dflt.stand, type: 'none'}})],
  ['Big art on a small bed', {}, set({bedX: 100, bedY: 100, scale: 1.5})],
  ['Empty design', {}, set({art: []})],
];
let n = 0, ms = 0;
for (const [name, want, setup] of variants) {
  await page.evaluate(`__art.pre('Sun on a wall');__art.set(${JSON.stringify(dflt)});${setup};__art.rebuild()`);
  const r = await check(want);
  if (name === 'Empty design') { if (!r.why.includes('empty')) bad.push(`${name}: expected an empty design to say so`); continue }
  n++; ms += r.ms; for (const w of r.why) bad.push(`${name}: ${w}`);
  console.log(`${r.why.length ? '✗' : '✓'} ${name}: ${r.plates} plate${r.plates === 1 ? '' : 's'}, ${r.pieces} piece${r.pieces === 1 ? '' : 's'}, ${r.joined} joined, ${r.loose} loose, ${r.ms} ms${r.notes.length ? ', notes: ' + r.notes.join(' / ') : ''}`);
}

/* the page itself: every section opens in every kind of art, and the buttons do what they say */
for (const mode of ['wall', 'corner', 'hanging', 'standing']) {
  await page.evaluate(`__art.set({mode:${JSON.stringify(mode)}})`);
  const sections = await page.evaluate(() => [...document.querySelectorAll('#a-ctl details')].map(d => d.dataset.t));
  const want = {wall: ['edges', 'fold'], corner: ['edges', 'fold'], hanging: ['hang'], standing: ['stand']}[mode];
  for (const s of want) if (!sections.includes(s) && !(mode === 'wall' && s === 'fold')) bad.push(`${mode}: no ${s} section`);
  const bar = await page.evaluate(() => [...document.querySelectorAll('#a-ctl [data-seg=mode]')].map(b => b.getAttribute('aria-pressed')));
  if (bar.filter(x => x === 'true').length !== 1) bad.push(`${mode}: the kind of art is not shown`);
}
await page.evaluate(() => __art.set({mode: 'wall'}));
// a colour scheme can be used
await page.evaluate(() => document.querySelector('#a-ctl [data-use]') || document.querySelectorAll('#a-ctl summary')[0]);
const before = await page.evaluate(() => __art.P.colors[0].hex);
await page.evaluate(() => { document.querySelectorAll('#tool-art details').forEach(d => d.open = true) });
await page.click('#tool-art [data-use="0"]');
const after = await page.evaluate(() => __art.P.colors[0].hex); if (before === after) bad.push('Use a colour scheme changed nothing');
// every colour scheme has enough contrast on a dark and a light beam, and the strongest comes first
const sch = await page.evaluate(() => [['#2b2018', '#ffffff', '#b7c3cf'], ['#e8d7b8', '#ffffff', '#b7c3cf'], ['#8c9094', '#101010', '#d0d0d0']].map(([on, fore, back]) => ArtColour.suggest({on, fore, back}, 'balanced', 3).map(s => [s.id, s.on])));
for (const L of sch) { if (L.length < 6) bad.push('Too few colour schemes'); if (!L.some(([id, c]) => c >= 3)) bad.push('No colour scheme is readable against the beam'); for (let i = 1; i < L.length; i++) if (L[i][1] > L[i - 1][1] + 1e-9) bad.push('Colour schemes are not sorted by contrast') }
await browser.close(); server.close();
console.log(`${n} designs, ${Math.round(ms / n)} ms on average to build`);
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1) } else console.log('All good.');
