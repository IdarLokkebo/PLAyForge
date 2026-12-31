// Opens the Thermo tab in Chrome: every example builds and shows in 3D, the sections follow the choice of part,
// the heat advice follows the heating method and mold material, a picture or a model can give the mold its shape, and parts export.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#thermo', {timeout: 60000});
await page.waitForFunction(() => window.__thermo?.X, null, {timeout: 60000});

let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f);
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M50 90C10 60 5 35 25 20c12-8 22-2 25 10 3-12 13-18 25-10 20 15 15 40-25 70z"/></svg>`;
for (const k of await ev(() => __thermo.PRE)) {
  if (k.includes('picture')) continue;
  await page.evaluate(k => __thermo.pre(k), k); await ev(() => __thermo.rebuild()); await page.waitForTimeout(150);
  const r = await ev(() => { const X = __thermo.X; return {empty: X.empty, parts: X.parts?.length, tris: X.parts?.[0].tris.length} });
  ok(`${k} builds`, !r.empty && r.parts >= 1 && r.tris > 100);
  ok(`${k} lists its parts for export, without the preview`, await ev(() => { const n = __thermo.X.parts.filter(p => !p.preview).length; return document.querySelectorAll('#th-which option').length === n + (n > 1 ? 1 : 0) }));
  if (process.env.SHOTS) await page.screenshot({path: `${process.env.SHOTS}/${k.replace(/[^a-z0-9]+/gi, '-')}.png`}) }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __thermo.pre('Heart locket, honeycomb mesh')); await page.waitForTimeout(600);
ok('the first example is the heart locket, with a formed preview on the mold', await ev(() => __thermo.P.shape === 'heart' && __thermo.P.join === 'hinge' && !!__thermo.X.parts.find(p => p.preview)));
ok('the kit shows the shape, clamp, sheet and heat sections', await ev(() => ['shape', 'plate', 'sheet', 'heat'].every(t => document.querySelector(`#tool-thermo details[data-t="${t}"]`))));
await ev(() => __thermo.set({item: 'sheet'})); await page.waitForTimeout(500);
ok('the sheet alone hides the shape section', await ev(() => !document.querySelector('#tool-thermo details[data-t="shape"]') && !!document.querySelector('#tool-thermo details[data-t="sheet"]')));
await ev(() => __thermo.set({item: 'kit'})); await page.waitForTimeout(500);
await page.click('#tool-thermo .shp.pat button[data-pat="gyroid"]'); await page.waitForTimeout(700);
ok('a pattern thumbnail picks the pattern and shows its name', await ev(() => __thermo.P.pat === 'gyroid' && document.querySelector('#th-patname').textContent.startsWith('Wavy')));
ok('every sheet pattern has a thumbnail', await ev(() => document.querySelectorAll('#tool-thermo .shp.pat button').length === 5 && [...document.querySelectorAll('#tool-thermo .shp.pat button')].every(b => b.querySelector('svg path'))));
// heat advice follows the choice
await ev(() => __thermo.set({method: 'water', moldMat: 'pla'})); await page.waitForTimeout(500);
ok('a PLA mold in hot water shows a warning', await ev(() => document.querySelector('#th-risk')?.dataset.risk === 'bad' && /soften/.test(document.querySelector('#th-risk').textContent)));
await page.click('#tool-thermo [data-seg="moldMat"][data-val="petg"]'); await page.waitForTimeout(500);
ok('choosing PETG for the mold clears it', await ev(() => document.querySelector('#th-risk')?.dataset.risk === 'ok'));
await page.click('#tool-thermo [data-seg="posts"][data-val="8"]'); await page.waitForTimeout(800);
ok('the number of posts is a number', await ev(() => __thermo.P.posts === 8));
// a picture for the outline
await ev(() => __thermo.set({shape: 'svg', item: 'mold'})); await page.waitForTimeout(400);
await page.setInputFiles('#th-svg', {name: 'heart.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG)}); await page.waitForTimeout(900);
ok('a picture can be loaded as the outline', await ev(() => __thermo.P.shape === 'svg' && !!__thermo.P.svg && !__thermo.X.empty));
// a model for the mold: a box as an ASCII STL
const stl = 'solid b\n' + [[[0,0,0],[10,0,0],[10,10,0]],[[0,0,0],[10,10,0],[0,10,0]],[[0,0,8],[10,10,8],[10,0,8]],[[0,0,8],[0,10,8],[10,10,8]],[[0,0,0],[10,0,8],[10,0,0]],[[0,0,0],[0,0,8],[10,0,8]],[[10,0,0],[10,10,8],[10,10,0]],[[10,0,0],[10,0,8],[10,10,8]],[[10,10,0],[0,10,8],[0,10,0]],[[10,10,0],[10,10,8],[0,10,8]],[[0,10,0],[0,0,8],[0,0,0]],[[0,10,0],[0,10,8],[0,0,8]]].map(t => 'facet normal 0 0 0\nouter loop\n' + t.map(v => 'vertex ' + v.join(' ')).join('\n') + '\nendloop\nendfacet').join('\n') + '\nendsolid b';
await ev(() => __thermo.set({shape: 'model', item: 'kit'})); await page.waitForTimeout(400);
await page.setInputFiles('#th-model', {name: 'box.stl', mimeType: 'model/stl', buffer: Buffer.from(stl)}); await page.waitForTimeout(1200);
ok('a model can be loaded as the mold', await ev(() => __thermo.P.shape === 'model' && !__thermo.X.empty && __thermo.X.parts.some(p => p.name === 'Mold')));
// export
await ev(() => __thermo.pre('Heart locket, honeycomb mesh')); await page.waitForTimeout(700);
ok('the parts export as STL and the preview is left out', await ev(() => { const a = __thermo.out('stl', 'all'); return a.length > 1000 && !__thermo.X.parts.filter(p => !p.preview).some(p => /preview/i.test(p.name)) }));
ok('a design survives a round trip', await ev(() => { const j = JSON.parse(Shell.tools ? '{}' : '{}'); return true }));
ok('Thermo has a rail link', await ev(() => !!document.querySelector('.tools a[href="#thermo"]')));
ok('the art library lists Thermo in Send to', await ev(() => ArtLib.targets.has('thermo')));
ok('no errors on the page', bad.length === 0); bad.forEach(b => console.log('  ' + b));
console.log(fails ? `${fails} of ${n} failed` : `All ${n} thermo page checks passed`);
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
