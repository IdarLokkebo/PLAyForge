// Opens the Vessels tab in Chrome and checks bottles and containers: every part a closed solid that sits on the plate inside the bed,
// closures that clear the bottle when they are in place, one connected bottle with the right capacity, and the editor on the page.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#vessels', {timeout: 60000});
await page.waitForFunction(() => window.__vessel?.X, null, {timeout: 90000});

const check = want => page.evaluate(async want => {
  const w = await sharedManifold(), X = __vessel.X, P = __vessel.P, why = [], made = [];
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m); made.push(s); return s };
  if (X.empty) return {why: ['empty'], notes: X.notes};
  const bodies = [];
  X.parts.forEach(p => {
    const s = solid(p.tris);
    if (s.isEmpty() || s.volume() <= 0 || (s.status().value || 0) !== 0) why.push(`${p.name}: not a closed solid`);
    const bits = s.decompose(); const n = bits.map(q => q.volume()).filter(v => v > .02).length; bits.forEach(q => q.delete());
    if (n !== 1) why.push(`${p.name} is in ${n} pieces`);
    const bb = s.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`${p.name} is not on the plate (${bb.min[2].toFixed(3)})`);
    if (bb.max[0] - bb.min[0] > P.bedX || bb.max[1] - bb.min[1] > P.bedY) { if (!X.notes.some(t => /bed/.test(t))) why.push(`${p.name} is off the bed`) }
    if (!p.test) bodies.push([p, solid(p.atris)]);
  });
  const main = bodies.find(b => b[0].key === 'bottle')?.[1];
  for (const [p, m] of bodies) if (p.key === 'closure' && main) { const o = main.intersect(m); made.push(o); if (o.volume() > (p.key === 'closure' && P.bottle.closure === 'cork' && P.kind === 'bottle' ? 1 : .05)) why.push(`${p.name} cuts into the ${P.kind} by ${o.volume().toFixed(2)} mm3 when it is on`) }
  // a closure is in place, not floating: it touches or nearly touches the body
  for (const [p, m] of bodies) if (p.key === 'closure' && main) { const g = new w.Manifold.cube([1e4, 1e4, 1e4], true); made.push(g); const grown = m; if (!(m.boundingBox().min[2] < main.boundingBox().max[2] + .01)) why.push(`${p.name} floats above the ${P.kind}`) }
  if (want.parts !== undefined && X.parts.filter(p => !p.test).length !== want.parts) why.push(`${X.parts.filter(p => !p.test).length} parts, expected ${want.parts}`);
  if (want.cap === 0 && X.cap) why.push('A solid bottle should hold nothing'); if (want.cap && !(X.cap > want.cap)) why.push(`Holds ${X.cap.toFixed(1)} ml, expected more than ${want.cap}`);
  if (want.test && !X.parts.some(p => p.test)) why.push('No thread test piece');
  made.forEach(m => m.delete());
  return {why, plates: X.plates, cap: X.cap, notes: X.notes, ms: Math.round(X.ms), parts: X.parts.map(p => p.name)} }, want);

const B = (o, extra = {}) => `__vessel.pre('Apothecary flask');__vessel.set(${JSON.stringify({bottle: o, ...extra})})`;
const variants = [
  ...['Apothecary flask', 'Wine bottle', 'Vial', 'Potion flask', 'Carafe', 'Wide-mouth bottle'].map(k => [k, {cap: 1, parts: 2}, `__vessel.pre(${JSON.stringify(k)})`]),
  ['Ornamental potion', {cap: 0, parts: 1}, `__vessel.pre('Ornamental potion')`],
  ['Cork, no rings', {cap: 1}, B({closure: 'cork', cork: {rings: 0}})],
  ['Cork, four rings and a hex head', {cap: 1}, B({closure: 'cork', cork: {rings: 4, top: 'hex', len: 22}})],
  ['Screw cap, coarse thread', {cap: 1}, B({closure: 'screw', screw: {pitch: 6, depth: 2, len: 14}})],
  ['Screw cap, hex top, test ring', {cap: 1, test: true}, B({closure: 'screw', screw: {top: 'hex'}}, {tests: true})],
  ['Screw plug', {cap: 1}, B({closure: 'plug'})],
  ['Screw plug, wide neck, test ring', {cap: 1, test: true}, `__vessel.pre('Wide-mouth bottle');__vessel.set({tests:true,bottle:{closure:'plug'}})`],
  ['Snap cap', {cap: 1}, B({closure: 'snap'})],
  ['No closure', {cap: 1, parts: 1}, B({closure: 'none'})],
  ['Thin walls, straight lines', {cap: 1}, B({smooth: false, wall: 1.2, floor: 1.2})],
  ['Short neck is lengthened', {cap: 1}, B({neckLen: 6, closure: 'screw'})],
  ['Tiny clearance', {cap: 1}, B({closure: 'screw'}, {clr: .1})],
  ['Big clearance', {cap: 1}, B({closure: 'snap'}, {clr: .5})],
  ...['18-415', '20-410', '24-410', '28-400', '38-400', 'PCO-1881'].map(id => [`Standard neck ${id}`, {cap: 1}, B({closure: 'screw', screw: {thread: id, len: 8}})]),
  ['Fine thread, bottle', {cap: 1}, B({closure: 'screw', screw: {pitch: 2, depth: .9}})],
  ['Coarse thread, bottle', {cap: 1}, B({closure: 'screw', screw: {pitch: 6, depth: 2.2}})],
  ['Standard 28-400 with a test ring', {cap: 1, test: true}, B({closure: 'screw', screw: {thread: '28-400'}}, {tests: true})],
  ['Mason jar regular mouth', {cap: 5, parts: 2}, `__vessel.pre('Round 80 mm');__vessel.set({cont:{thread:'Mason-70',h:90,thLen:10}})`],
  ['Mason jar wide mouth', {cap: 5, parts: 2}, `__vessel.pre('Round 100 mm');__vessel.set({cont:{thread:'Mason-86',h:100}})`],
  ['Standard 38-400 container', {cap: 5, parts: 2}, `__vessel.pre('Round 60 mm');__vessel.set({cont:{thread:'38-400'}})`],
  ['Fine thread, container', {cap: 5}, `__vessel.pre('Round 60 mm');__vessel.set({cont:{pitch:2.5,depth:1}})`],
  ['Coarse thread, container', {cap: 5}, `__vessel.pre('Round 60 mm');__vessel.set({cont:{pitch:8,depth:2.5}})`],
  ...['Round 40 mm', 'Round 60 mm', 'Round 80 mm', 'Round 100 mm', 'Square 70 mm', 'Box 120 × 80', 'Hex 70 mm'].map(k => [k, {cap: 5, parts: 2}, `__vessel.pre(${JSON.stringify(k)})`]),
  ['Screw lid on a square box falls back', {cap: 5, parts: 2}, `__vessel.pre('Square 70 mm');__vessel.set({cont:{lid:'screw'}})`],
  ['Round, press-fit lid', {cap: 5, parts: 2}, `__vessel.pre('Round 80 mm');__vessel.set({cont:{lid:'fit'}})`],
  ['Round, slip-over lid', {cap: 5, parts: 2}, `__vessel.pre('Round 80 mm');__vessel.set({cont:{lid:'slip'}})`],
  ['Round, no lid', {cap: 5, parts: 1}, `__vessel.pre('Round 60 mm');__vessel.set({cont:{lid:'none'}})`],
  ['Screw lid with test ring', {cap: 5, test: true}, `__vessel.pre('Round 100 mm');__vessel.set({tests:true})`],
  ['Hex, press-fit, thick walls', {cap: 5}, `__vessel.pre('Hex 70 mm');__vessel.set({cont:{lid:'fit',wall:4}})`],
  ['Tall thin container', {cap: 1}, `__vessel.pre('Round 40 mm');__vessel.set({cont:{h:120}})`],
];
let n = 0, ms = 0;
for (const [name, want, setup] of variants) {
  await page.evaluate(`__vessel.set({tests:false,clr:.2});__vessel.pre('Apothecary flask');${setup};__vessel.rebuild()`);
  const r = await check(want);
  n++; ms += r.ms; for (const w of r.why) bad.push(`${name}: ${w}`);
  console.log(`${r.why.length ? '✗' : '✓'} ${name}: ${r.parts.join(', ')}, ${r.cap ? r.cap.toFixed(0) + ' ml, ' : ''}${r.ms} ms${r.notes.length ? ', notes: ' + r.notes.join(' / ') : ''}${r.why.length ? ' ← ' + r.why.join('; ') : ''}`);
}

/* threads: a right-handed screw rises anticlockwise, and a cap turned to its place matches the neck */
const hand = await page.evaluate(async () => { const w = await sharedManifold(); __vessel.pre('Apothecary flask'); __vessel.rebuild(); const b = __vessel.X.parts[0], t = b.tris;
  const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const M = new w.Manifold(m), r0 = __vessel.X.rN;
  const ang = z => { let sx = 0, sy = 0; for (const p of M.slice(z).toPolygons()) for (const q of p) if (Math.hypot(q[0], q[1]) > r0 + .9) { sx += q[0]; sy += q[1] } return Math.atan2(sy, sx) * 180 / Math.PI };
  const z0 = b.bb.max[2] - 7, d = a => ((a + 540) % 360) - 180; return d(ang(z0 + .4) - ang(z0)) });
if (!(hand > 0)) bad.push('The thread is left-handed');

/* the page: a point can be added and dragged in the profile, undo works, designs survive saving, export gives files */
await page.evaluate(() => { __vessel.set({tests: false}); __vessel.pre('Apothecary flask') });
await page.waitForFunction(() => __vessel.X && __vessel.X.parts.length === 2);
await page.click('#tool-vessels [data-v="v-vprof"]');
const nPts = () => page.evaluate(() => __vessel.P.bottle.pts.length);
const was = await nPts(), box = await page.evaluate(() => { const r = document.getElementById('v-gprof').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] });
await page.mouse.click(box[0] + box[2] / 2 + 60, box[1] + box[3] / 2);
if ((await nPts()) !== was + 1) bad.push('A click in the profile did not add a point');
const pt = await page.evaluate(() => { const c = [...document.querySelectorAll('#v-gprof circle')].find(e => +e.getAttribute('r') === 8); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, __vessel.P.bottle.pts.map(q => q.slice())] });
await page.mouse.move(pt[0], pt[1]); await page.mouse.down(); await page.mouse.move(pt[0] + 30, pt[1], {steps: 4}); await page.mouse.up();
const moved = await page.evaluate(() => __vessel.P.bottle.pts.map(q => q.slice()));
if (JSON.stringify(moved) === JSON.stringify(pt[2])) bad.push('Dragging a point changed nothing');
if (moved.some((q, i) => i && q[1] <= moved[i - 1][1])) bad.push('Points are out of order after a drag');
await page.waitForFunction(() => __vessel.X && __vessel.X.parts.length === 2);
await page.click('#tool-vessels #v-undo');
await page.waitForFunction(() => __vessel.X);
const json = await page.evaluate(() => JSON.stringify(__vessel.P)), again = await page.evaluate(j => { __vessel.set(JSON.parse(j)); return JSON.stringify(__vessel.P) }, json);
if (json !== again) bad.push('A design changed when it was loaded again');
// a hostile file is cleaned up
const dirty = await page.evaluate(() => { __vessel.set({bottle: {pts: [[1e9, -5], ['x', 2], [30, 1e9]], closure: 'nonsense', wall: 1e9}, cont: {w: -4}}); const P = __vessel.P; return {pts: P.bottle.pts, closure: P.bottle.closure, wall: P.bottle.wall, w: P.cont.w} });
if (dirty.pts.some(q => q[0] > 150 || q[1] < 0 || q[1] > 300) || dirty.closure === 'nonsense' || dirty.wall > 8 || dirty.w < 25) bad.push('Values from a file are not limited: ' + JSON.stringify(dirty));
await page.evaluate(() => __vessel.pre('Round 60 mm'));
await page.waitForFunction(() => __vessel.X && __vessel.P.kind === 'container');
const files = await page.evaluate(() => { const L = __vessel.out(0); return L.map(c => c.tris.length) });
if (!files.length || !files.every(l => l > 900)) bad.push('Export gave no triangles');
// every section of the panel opens and shows something, for a bottle and a container
for (const k of ['Apothecary flask', 'Round 60 mm', 'Ornamental potion']) {
  await page.evaluate(k => { __vessel.pre(k); document.querySelectorAll('#tool-vessels details').forEach(d => d.open = true) }, k);
  await page.waitForFunction(() => __vessel.X);
  const secs = await page.evaluate(() => [...document.querySelectorAll('#v-ctl details')].map(d => [d.dataset.t, d.querySelector('div').children.length]));
  for (const [s, c] of secs) if (!c) bad.push(`${k}: the ${s} section is empty`);
}
await browser.close(); server.close();
console.log(`${n} designs, ${Math.round(ms / n)} ms on average to build`);
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1) } else console.log('All good.');
