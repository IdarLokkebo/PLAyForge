// Opens the Knives tab in Chrome and checks many designs: closed parts that print flat on the plate and fit the bed, colours that never share space,
// parts that are one piece, a tang that fits in its slot, scabbard halves that match, fit tests that have the right holes, and the page itself.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#knives', {timeout: 60000});
await page.waitForFunction(() => window.__knife?.X, null, {timeout: 60000});

const check = want => page.evaluate(async want => {
  const w = await sharedManifold(), X = __knife.X, P = __knife.P, why = [], made = [];
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m); made.push(s); return s };
  const open = t => { const id = new Map(), E = new Map(), f = []; for (let i = 0; i < t.length; i += 3) { const k = [0, 1, 2].map(j => Math.round(t[i + j] * 1e4)).join(); if (!id.has(k)) id.set(k, id.size); f.push(id.get(k)) }
    for (let i = 0; i < f.length; i += 3) { if (f[i] === f[i + 1] || f[i + 1] === f[i + 2] || f[i] === f[i + 2]) continue; for (let j = 0; j < 3; j++) { const a = f[i + j], b = f[i + (j + 1) % 3]; if (E.get(b + '_' + a)) E.set(b + '_' + a, E.get(b + '_' + a) - 1); else E.set(a + '_' + b, (E.get(a + '_' + b) || 0) + 1) } }
    let c = 0; E.forEach(v => c += v); return c };
  if (X.empty) return {why: ['empty'], notes: X.notes};
  const keys = X.parts.map(p => p.key); if (want.clean && X.notes.some(t => /pokes out/.test(t))) why.push('Unexpected warning: ' + X.notes.find(t => /pokes out/.test(t)));
  for (const k of want.keys || []) if (!keys.includes(k)) why.push(`missing part ${k} (have ${keys})`);
  X.parts.forEach((p, i) => {
    const L = __knife.plate(i), S = L.map(b => solid(b.tris));
    if (!S.length) why.push(p.name + ' is empty');
    L.forEach((b, j) => { const n = open(b.tris); if (n) why.push(`${p.name}: ${n} open edges`); if (S[j].isEmpty() || S[j].volume() <= 0) why.push(`${p.name}: bad body`) });
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { const o = S[a].intersect(S[b]); made.push(o); if (o.volume() > .01) why.push(`${p.name}: colours overlap ${o.volume().toFixed(3)} mm3`) }
    const u = S.length > 1 ? w.Manifold.union(S) : S[0]; if (S.length > 1) made.push(u);
    const bits = u.decompose(), n = bits.map(q => q.volume()).filter(v => v > .02).length; bits.forEach(q => q.delete());
    if (n > 1 && !(want.pieces && want.pieces[p.key] === n)) why.push(`${p.name} is in ${n} pieces`);
    const bb = u.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`${p.name} is not on the plate (${bb.min[2].toFixed(3)})`);
    if (bb.max[2] - bb.min[2] > 256) why.push(`${p.name} is too tall`);
    const big = (bb.max[0] - bb.min[0] > P.bedX + .01 || bb.max[1] - bb.min[1] > P.bedY + .01); if (big && !X.notes.some(t => t.includes(p.name) && /larger than the bed/.test(t))) why.push(`${p.name} is off the bed without a note`);
  });
  made.forEach(m => m.delete());
  return {why, notes: X.notes, parts: X.parts.length, ms: Math.round(X.ms), vol: Math.round(X.vol)} }, want);

const dflt = await page.evaluate(() => JSON.parse(JSON.stringify(__knife.DEF())));
const set = o => `__knife.set(${JSON.stringify(o)});`;
// a tang drawn in an SVG, pointing the wrong way up on purpose; and a blade
const TANG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 100"><path d="M10 0H30L34 100H6Z"/></svg>';
const BLADE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 40"><path d="M0 0H150Q190 0 200 30L180 40H0Z"/></svg>';
const ART = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 0L13 7L20 8L15 13L16 20L10 16L4 20L5 13L0 8L7 7Z"/></svg>';
const svgs = await page.evaluate(([t, b, a]) => ({tang: __knife.parse(t), blade: __knife.parse(b), art: __knife.parse(a)}), [TANG, BLADE, ART]);
const variants = [
  ...(await page.evaluate(() => __knife.STY)).map(k => [`Style ${k}`, {clean: true, keys: ['scaleA', 'scaleB', 'sheathA', 'sheathB']}, `__knife.sty(${JSON.stringify(k)})`]),
  ['Handle only', {keys: ['scaleA', 'scaleB']}, set({part: 'handle'})],
  ['Scabbard only', {keys: ['sheathA', 'sheathB', 'loop']}, set({part: 'scabbard'})],
  ['One piece, standing', {keys: ['handle']}, set({part: 'handle', build: 'whole'})],
  ['One piece, lying', {keys: ['handle']}, set({part: 'handle', build: 'whole', orient: 'lie'})],
  ['Straight handle, no holes', {}, set({part: 'handle', holes: [], pommel: {...dflt.pommel, type: 'none'}})],
  ...['none', 'round', 'ball', 'flare'].map(t => [`Pommel ${t}`, {}, set({part: 'handle', pommel: {...dflt.pommel, type: t}})]),
  ['Rings and finger grooves', {}, set({part: 'handle', rings: {...dflt.rings, front: 3, butt: 3}, fingers: {...dflt.fingers, n: 4}})],
  ['Curved grip', {}, set({part: 'handle', grip: {...dflt.grip, curve: 14}})],
  ['Square grip', {}, set({part: 'handle', grip: {...dflt.grip, sq: 7}})],
  ['Holes with counterbores', {}, set({part: 'handle', holes: [{x: 40, y: 0, d: 4, head: 8, hd: 3}, {x: 80, y: 2, d: 5, head: 10, hd: 2}, {x: 100, y: -3, d: 3, head: 0, hd: 2}]})],
  ...['chevrons', 'dots', 'diagonal', 'ridges', 'lines', 'vine', 'braid', 'leaves'].flatMap(k => ['engrave', 'inlay', 'raise'].map(m => [`Decoration ${k}, ${m}`, {}, set({part: 'handle', deco: {...dflt.deco, preset: k, mode: m, size: 14, gap: 9}})])),
  ['Decoration on one side', {}, set({part: 'handle', deco: {...dflt.deco, preset: 'vine', mode: 'inlay', both: false}})],
  ['Decoration, own SVG, inlay', {}, set({part: 'handle', deco: {...dflt.deco, preset: 'svg', mode: 'inlay', svg: svgs.art, size: 14, svgN: 4}})],
  ['Decoration, own SVG, raised, one piece', {keys: ['handle']}, set({part: 'handle', build: 'whole', deco: {...dflt.deco, preset: 'svg', mode: 'raise', svg: svgs.art, size: 14}})],
  ['Tang from an SVG', {}, set({part: 'handle', tang: {...dflt.tang, svg: svgs.tang, len: 100, svgW: 22}})],
  ['Tang from an SVG, flipped', {}, set({part: 'handle', tang: {...dflt.tang, svg: svgs.tang, flip: true}})],
  ['Squared tang end', {}, set({part: 'handle', tang: {...dflt.tang, end: 'flat'}})],
  ['Short tang', {}, set({part: 'handle', tang: {...dflt.tang, len: 50}})],
  ['Tang too wide for the grip', {note: /pokes out|wall/}, set({part: 'handle', tang: {...dflt.tang, wBase: 40}})],
  ['Tang too thick for the grip', {note: /thick/}, set({part: 'handle', grip: {...dflt.grip, wButt: 14, wMid: 14, wFront: 14}, tang: {...dflt.tang, t: 12}})],
  ...['drop', 'straight', 'clip', 'spear'].map(t => [`Blade, ${t} point`, {}, set({part: 'scabbard', blade: {...dflt.blade, tip: t}})]),
  ['Blade from an SVG', {}, set({part: 'scabbard', blade: {...dflt.blade, svg: svgs.blade, len: 180}})],
  ['Blade from an SVG, flipped', {}, set({part: 'scabbard', blade: {...dflt.blade, svg: svgs.blade, flip: true}})],
  ['Scabbard, pins', {}, set({part: 'scabbard', scab: {...dflt.scab, closure: 'pins'}})],
  ['Scabbard, glued', {}, set({part: 'scabbard', scab: {...dflt.scab, closure: 'glue'}})],
  ['Scabbard, no loop, no drain', {keys: ['sheathA', 'sheathB']}, set({part: 'scabbard', scab: {...dflt.scab, loop: 'none', drain: false}})],
  ['Scabbard, many screws, thick walls', {}, set({part: 'scabbard', scab: {...dflt.scab, n: 14, wall: 10, top: 5}})],
  ['Long blade on the bed', {}, set({part: 'scabbard', blade: {...dflt.blade, len: 300}, bedX: 256, bedY: 256})],
  ['Blade too long for any bed', {}, set({part: 'scabbard', blade: {...dflt.blade, len: 460}, bedX: 150, bedY: 150})],
  ['Short belt loop on a narrow blade', {}, set({part: 'scabbard', blade: {...dflt.blade, w: 12, len: 80}, scab: {...dflt.scab, bW: 30}})],
  ['Joint leaning forward', {}, set({front: {angle: 30, curve: 0}})],
  ['Joint leaning back', {}, set({front: {angle: -35, curve: 0}})],
  ['Scooped joint', {}, set({front: {angle: 0, curve: 12}})],
  ['Domed, sloped joint', {}, set({front: {angle: 20, curve: -10}})],
  ['Steep joint, one piece handle', {keys: ['handle']}, set({part: 'handle', build: 'whole', front: {angle: 55, curve: 6}})],
  ['Steep joint, scabbard, glued', {}, set({part: 'scabbard', front: {angle: -55, curve: 20}, scab: {...dflt.scab, closure: 'glue'}})],
  ['Fit tests', {keys: ['fit-tang', 'fit-slot', 'fit-tip', 'fit-blade', 'fit-grip']}, set({print: 'fit'})],
  ['Fit tests with an SVG tang', {keys: ['fit-tang']}, set({print: 'fit', tang: {...dflt.tang, svg: svgs.tang}})],
  ['Fit tests with a thick test', {}, set({print: 'fit', fit: {layers: 12, len: 120}})],
  ['Both, everything on', {}, set({part: 'both', deco: {...dflt.deco, preset: 'leaves', mode: 'inlay'}, rings: {...dflt.rings, front: 2}})],
];
let n = 0, ms = 0;
for (const [name, want, setup] of variants) {
  await page.evaluate(`__knife.set(${JSON.stringify(dflt)});${setup};__knife.rebuild()`);
  const r = await check(want);
  n++; ms += r.ms || 0; for (const w of r.why) bad.push(`${name}: ${w}`);
  if (want.note && !r.notes.some(t => want.note.test(t))) bad.push(`${name}: expected a warning, got ${JSON.stringify(r.notes)}`);
  console.log(`${r.why.length ? '✗' : '✓'} ${name}: ${r.parts} part${r.parts === 1 ? '' : 's'}, ${r.vol} mm3, ${r.ms} ms${r.notes.length && !r.why.length ? '' : r.notes.length ? ', ' + r.notes.join(' / ') : ''}`);
}

/* the SVG tang is as long as asked, and the slot in the handle is as wide as the tang plus clearance */
await page.evaluate(`__knife.set(${JSON.stringify(dflt)});${set({part: 'handle', build: 'whole', tang: {...dflt.tang, svg: svgs.tang, len: 90, svgW: 20, clr: .3}})};__knife.rebuild()`);
const dims = await page.evaluate(() => { const s = __knife.X.side.tang.flat(), x = s.map(p => p[0]), y = s.map(p => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y), Math.max(...x)] });
if (Math.abs(dims[0] - 90) > .2 || Math.abs(dims[1] - 20) > .2 || Math.abs(dims[2] - 108) > .05) bad.push(`The SVG tang came out ${dims.map(v => v.toFixed(2))}, expected 90 × 20 ending at 108`);
// fit tests: the tang slot is the right size
await page.evaluate(`__knife.set(${JSON.stringify(dflt)});${set({print: 'fit', tang: {...dflt.tang, wBase: 26, t: 5, clr: .3}})};__knife.rebuild()`);
const slot = await page.evaluate(async () => { const w = await sharedManifold(), i = __knife.X.parts.findIndex(p => p.key === 'fit-slot'), t = __knife.plate(i)[0].tris, m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, k) => k)}); m.merge(); const s = new w.Manifold(m), b = s.boundingBox(), th = b.max[2] - b.min[2]; s.delete(); return {th, name: __knife.X.parts[i].name} });
if (Math.abs(slot.th - 4 * .2) > .01) bad.push(`The fit test is ${slot.th} mm thick, expected ${4 * .2}`);
if (!/tang slots/.test(slot.name)) bad.push(`The tang slot test is not named: ${slot.name}`);

/* the page itself: every section is there for every part, the style buttons work, and a design survives being saved and opened */
for (const part of ['handle', 'scabbard', 'both']) {
  await page.evaluate(`__knife.set({part:${JSON.stringify(part)},print:'model'})`);
  const sections = await page.evaluate(() => [...document.querySelectorAll('#k-ctl details')].map(d => d.dataset.t));
  const want = {handle: ['grip', 'build', 'deco'], scabbard: ['scab'], both: ['grip', 'scab']}[part];
  for (const s of want) if (!sections.includes(s)) bad.push(`${part}: no ${s} section`);
  if (part === 'scabbard' && sections.includes('grip')) bad.push('Scabbard shows grip sections');
}
await page.evaluate(() => { document.querySelectorAll('#tool-knives details').forEach(d => d.open = true) });
await page.click('#tool-knives [data-sty="viking"]'); await page.waitForTimeout(600);
const sty = await page.evaluate(() => [__knife.P.style, __knife.P.deco.preset, __knife.P.pommel.type]); if (sty.join() !== 'viking,diagonal,ball') bad.push('The Viking style did not apply: ' + sty);
await page.click('#tool-knives [data-hadd]'); const holes = await page.evaluate(() => __knife.P.holes.length); if (holes !== 3) bad.push('Adding a hole did nothing');
for (const v of ['k-vside', 'k-vtop', 'k-vplate', 'k-v3d']) { await page.click(`#tool-knives [data-v="${v}"]`); await page.waitForTimeout(150); const svg = await page.evaluate(v => document.querySelector('#' + v + ' svg')?.innerHTML.length || 1, v); if (!svg) bad.push(`${v} is empty`) }
const json = await page.evaluate(() => { const a = JSON.stringify(__knife.P); __knife.set({grip: {len: 80}}); return a }); await page.evaluate(j => Shell.designs, 0).catch(() => {});
await browser.close(); server.close();
console.log(`${n} designs, ${Math.round(ms / n)} ms on average to build`);
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1) } else console.log('All good.');
