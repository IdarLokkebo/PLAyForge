// Opens the Beads tab in Chrome: both roses build with every grid and outline, the views draw, stencils show and export,
// the colour map saves, the heat warning shows for PLA, and a design survives a round trip.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#beads', {timeout: 60000});
await page.waitForFunction(() => window.__bead?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f), opn = id => page.evaluate(id => { const d = document.querySelector(`#tool-beads details[data-t="${id}"]`); if (d) d.open = true }, id);
for (const k of await ev(() => __bead.PRE)) {
  await page.evaluate(k => __bead.pre(k), k); await ev(() => __bead.rebuild());
  const r = await ev(() => { const X = __bead.X; return {empty: X.empty, beads: X.beads, tris: X.board?.length, pegs: X.pegs?.length} });
  ok(`${k} builds`, !r.empty && r.beads > 100 && r.tris > 1000);
  for (const v of ['bd-vpat', 'bd-v3d']) { await page.click(`#tool-beads [data-v="${v}"]`); await page.waitForTimeout(80) }
  ok(`${k} draws the colour map`, await ev(() => document.querySelectorAll('#bd-gpat circle').length >= __bead.X.pegs.length)) }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __bead.pre('Rose from above, mini beads'));
ok('the heat warning mentions PLA in the panel', await ev(() => /never print the board or stencils in PLA/.test(document.querySelector('#tool-beads .ctl').textContent)));
await opn('material'); await page.selectOption('#bd-p-material', 'pla'); await page.waitForTimeout(500);
ok('choosing PLA shows a warning in the panel and in the notes', await ev(() => /PLA will not work/.test(document.querySelector('#tool-beads .ctl').textContent) && /softens at about 55/.test(document.querySelector('#bd-notes').textContent)));
await page.selectOption('#bd-p-material', 'abs'); await page.waitForTimeout(500);
ok('the export list has a stencil per colour', await ev(() => document.querySelectorAll('#bd-which option').length === 2 + __bead.X.counts.slice(1).filter(Boolean).length));
await page.selectOption('#bd-which', 's2'); await page.waitForTimeout(800);
ok('picking a stencil shows it in 3D', await ev(() => document.querySelector('#tool-beads [data-show="stencil"]').getAttribute('aria-pressed') === 'true'));
const stl = await ev(() => __bead.out('stl', 's2').length), step = await ev(() => String(__bead.out('step', 'board').length));
ok('STL export of a stencil', stl > 1000); ok('STEP export of the board', +step > 1000);
ok('the colour map has a legend and counts', await ev(() => { const m = __bead.map(); return m.body.includes('Total:') && m.body.includes('Deep red') }));
await opn('board'); await page.click('#tool-beads [data-seg="grid"][data-val="offset"]'); await page.waitForTimeout(800);
ok('offset grid builds', await ev(() => __bead.P.grid === 'offset' && !__bead.X.empty));
await ev(() => { __bead.set({pattern: 'front', n: 30, outline: 'shape'}); __bead.rebuild() }); await page.waitForTimeout(2500);
ok('a rose of 30 across prints on one page with the artwork in the lower right corner', await ev(() => { const h = __bead.paper(), m = h.match(/<g transform="translate\(([\d.]+) ([\d.]+)\)">/); return (h.match(/class="pg"/g) || []).length === 1 && /must measure|50 × 50 mm/.test(h) && !!m && +m[1] > 100 && +m[2] > 150 }));
await ev(() => { __bead.set({pattern: 'side', n: 70, outline: 'shape'}); __bead.rebuild() }); await page.waitForTimeout(4000);
ok('a tall pattern that fits a page but not with the notes gets the notes on a page of their own', await ev(() => (__bead.paper().match(/class="pg"/g) || []).length === 2));
await ev(() => { __bead.set({pattern: "front"}) });
ok('paper pages are at true size with a test square', await ev(() => { __bead.set({n: 90, outline: 'shape'}); __bead.rebuild(); return true }) && (await page.waitForTimeout(6000), await ev(() => { const h = __bead.paper(); return /width="210mm"/.test(h) && /must measure|measure 50/.test(h) && (h.match(/class="pg"/g) || []).length >= 3 && /@page\{size:A4/.test(h) })));
await ev(() => { __bead.set({n: 30}); __bead.rebuild() }); await page.waitForTimeout(1200);
await page.click('#tool-beads [data-seg="outline"][data-val="star"]'); await page.waitForTimeout(1200);
ok('star board builds', await ev(() => __bead.P.outline === 'star' && !__bead.X.empty && __bead.X.pegs.length > 100));
await opn('beads'); await page.click('#tool-beads [data-seg="bead"][data-val="midi"]'); await page.waitForTimeout(800);
ok('midi size sets the distance between pegs to 5 mm', await ev(() => __bead.P.pitch === 5 && __bead.P.bead === 'midi'));
ok('design round trip', await ev(() => { const a = JSON.stringify(__bead.P); __bead.set({n: 40}); __bead.set(JSON.parse(a)); return JSON.stringify(__bead.P) === a }));
await page.click('#tool-beads [data-pre="Rose from the side, mini beads"]'); await page.waitForTimeout(500);
ok('a preset button works', await ev(() => __bead.P.pattern === 'side'));
await page.click('#tool-beads [data-pre="Rose from above, mini beads"]'); await page.waitForTimeout(300);
await page.selectOption('#bd-p-pattern', 'image'); await page.waitForTimeout(400);
ok('Own picture shows an open button', await ev(() => !!document.querySelector('#tool-beads [data-act="pic"]') && !!document.getElementById('bd-pic')));
await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 10; c.height = 8; const x = c.getContext('2d'); x.fillStyle = '#c4152e'; x.fillRect(1, 1, 8, 6); x.fillStyle = '#1f5c2b'; x.fillRect(4, 3, 2, 2);
  const b = await new Promise(r => c.toBlob(r)), dt = new DataTransfer(); dt.items.add(new File([b], 'p.png', {type: 'image/png'})); const i = document.getElementById('bd-pic'); i.files = dt.files; i.dispatchEvent(new Event('change', {bubbles: true})) });
await page.waitForFunction(() => __bead.P.image.length === 8, null, {timeout: 10000}); await page.waitForTimeout(1500);
ok('a small picture becomes one bead per pixel, see-through pixels stay empty', await ev(() => { const im = __bead.P.image; return im[0].length === 10 && im[0] === '..........' && im[1] === '.22222222.' && im[3][4] === '5' && __bead.X.beads === 8 * 6 }));
bad.forEach(b => { fails++; console.log('FAIL ' + b) });
await browser.close(); server.close();
console.log(fails ? `${fails} of ${n} failed` : `All ${n} bead page checks passed`);
process.exit(fails ? 1 : 0);
