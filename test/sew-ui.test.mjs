// Opens the Sewing tab in Chrome: every example builds and shows flat and in 3D, units switch between cm and inches,
// zones are drawn and notches placed on the flat picture, a drawing can be loaded, outlines and the piece set export, and a design survives a round trip.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#sewing', {timeout: 60000});
await page.waitForFunction(() => window.__sew?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f);
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M50 90C10 60 5 35 25 20c12-8 22-2 25 10 3-12 13-18 25-10 20 15 15 40-25 70z"/></svg>`;
for (const k of await ev(() => __sew.EX)) {
  await page.evaluate(k => __sew.pre(k), k); await ev(() => __sew.rebuild()); await page.waitForTimeout(150);
  const r = await ev(() => { const X = __sew.X; return {empty: X.empty, parts: X.parts?.length, flat: X.flat.length, path: document.querySelector('#sw-gflat .fl-cut')?.getAttribute('d').length} });
  ok(`${k} builds, with parts and a flat picture`, !r.empty && r.parts >= 2 && r.flat >= 1 && r.path > 20);
  ok(`${k} lists its parts for export`, await ev(() => document.querySelectorAll('#sw-which option').length === __sew.X.parts.length + (__sew.X.parts.length > 1 ? 1 : 0)));
  if (process.env.SHOTS) await page.screenshot({path: `${process.env.SHOTS}/sew-${k.replace(/[^a-z0-9]+/gi, '-')}.png`}) }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __sew.pre('Mini drawstring bag'));
ok('the example starts in centimetres: the width field says 10', await ev(() => document.querySelector('#sw-p-w').value === '10'));
await page.click('#tool-sewing [data-seg="unit"][data-val="in"]'); await page.waitForTimeout(150);
ok('switching to inches converts the field (100 mm is 3.937 in)', await ev(() => Math.abs(+document.querySelector('#sw-p-w').value - 3.937) < .001));
await ev(() => { const i = document.querySelector('#sw-p-w'); i.value = '5'; i.dispatchEvent(new Event('input', {bubbles: true})) }); await page.waitForTimeout(700);
ok('typing 5 in is stored as 127 mm and the piece is rebuilt', await ev(() => Math.abs(__sew.P.pieces[0].w - 127) < .01 && Math.abs(__sew.X.flat[0].sb.x1 - __sew.X.flat[0].sb.x0 - 127) < .1));
await page.click('#tool-sewing [data-seg="unit"][data-val="cm"]'); await page.waitForTimeout(150);
ok('and back to centimetres: 12.7', await ev(() => document.querySelector('#sw-p-w').value === '12.7'));
// draw a zone on the flat picture
await ev(() => __sew.pre('Mini drawstring bag'));
await page.click('#tool-sewing [data-fmode="zone"]'); await page.waitForTimeout(100);
ok('the flat view is showing while drawing', await ev(() => document.getElementById('sw-vflat').classList.contains('on') && !document.getElementById('sw-fh').hidden));
const box = await ev(() => { const r = document.getElementById('sw-gflat').getBoundingClientRect(), f = __sew.X.flat[0], vb = document.getElementById('sw-gflat').viewBox.baseVal, s = Math.min(r.width / vb.width, r.height / vb.height), ox = r.left + (r.width - vb.width * s) / 2, oy = r.top + (r.height - vb.height * s) / 2;
  const px = (x, y) => [ox + (x - vb.x) * s, oy + (-y - vb.y) * s]; return {a: px(f.sb.x0 + 5, f.sb.y1 - 10), b: px(f.sb.x1 - 5, f.sb.y1 - 50)} });
await page.mouse.move(...box.a); await page.mouse.down(); await page.mouse.move(...box.b, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(700);
ok('dragging on the flat picture adds a second zone', await ev(() => __sew.P.pieces[0].zones.length === 2));
ok('the new zone covers about the width and 40 mm of height', await ev(() => { const z = __sew.P.pieces[0].zones[1]; return Math.abs(z.fx0 - .05) < .02 && Math.abs(z.fx1 - .95) < .02 && Math.abs((z.fy1 - z.fy0) * 120 - 40) < 2 }));
ok('the build has an insert for each zone', await ev(() => __sew.X.parts.filter(p => /insert/.test(p.name)).length === 2));
// notches by clicking
await ev(() => document.querySelector('#tool-sewing details[data-t="marks"]').open = true);
await page.click('#tool-sewing [data-fmode="notch"]');
const pt = await ev(() => { const r = document.getElementById('sw-gflat').getBoundingClientRect(), f = __sew.X.flat[0], vb = document.getElementById('sw-gflat').viewBox.baseVal, s = Math.min(r.width / vb.width, r.height / vb.height), ox = r.left + (r.width - vb.width * s) / 2, oy = r.top + (r.height - vb.height * s) / 2;
  return [ox + (f.cb.x1 - vb.x) * s, oy + (-((f.cb.y0 + f.cb.y1) / 2) - vb.y) * s] });
await page.mouse.click(...pt); await page.waitForTimeout(600);
ok('clicking the outline adds a notch with the next free letter', await ev(() => { const n = __sew.P.pieces[0].notches; return n.length === 3 && n[2].label === 'B' && n[2].at > .3 && n[2].at < .45 }));
await page.keyboard.press('Escape');
// editing pieces
await page.click('#tool-sewing [data-act="add"]'); await page.waitForTimeout(500);
ok('adding a piece selects it and adds its part', await ev(() => __sew.P.pieces.length === 2 && __sew.P.sel === 1 && __sew.X.flat.length === 2 && __sew.X.parts.some(p => /^Piece 2 template/.test(p.name))));
await page.click('#tool-sewing [data-act="del"]'); await page.waitForTimeout(500);
ok('removing it leaves one', await ev(() => __sew.P.pieces.length === 1));
// own drawing
await ev(async svg => { __sew.set({pieces: [{...__sew.P.pieces[0], shape: 'svg', zones: []}]}) }, SVG);
ok('a piece that wants a drawing says so until one is loaded', await ev(() => __sew.X.notes.some(t => /no drawing/.test(t))));
await page.setInputFiles('#sw-pic-svg', {name: 'heart.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG)}); await page.waitForTimeout(800);
ok('loading an SVG makes it the outline', await ev(() => __sew.P.pieces[0].shape === 'svg' && !!__sew.P.pieces[0].svg && !__sew.X.notes.some(t => /no drawing/.test(t))));
// exports
await ev(() => __sew.pre('Pouch with a stiff flap'));
const svg = await ev(() => __sew.outlines());
ok('the outlines file has every piece at full size in millimetres', /<svg[^>]*width="[\d.]+mm"/.test(svg) && (svg.match(/stroke-dasharray="3 1.5"/g) || []).length === 2);
ok('the piece set lists the pieces with their outlines', await ev(() => { const s = __sew.X.pieceSet; return s.format === 'playforge-pieces' && s.pieces.length === 2 && s.pieces[0].cutLine.length >= 1 && s.pieces[0].sewLine.length >= 1 && s.unit === 'mm' }));
ok('STL export gives a binary with triangles', await ev(() => { const o = __sew.out('stl'); return o.length > 84 + 50 * 100 }));
ok('STEP export gives text', await ev(() => { const o = __sew.out('step'); return typeof o === 'string' ? /ISO-10303/.test(o.slice(0, 300)) : o.length > 1000 }));
// round trip
await ev(() => { localStorage.setItem('playforge-sewing', JSON.stringify(__sew.P)) });
await page.reload(); await page.waitForFunction(() => window.__sew?.X, null, {timeout: 60000});
ok('the design is still there after a reload', await ev(() => __sew.P.pieces.length === 2 && __sew.P.pieces[0].name === 'Pouch front' && __sew.P.pieces[0].zones.length === 1));
ok('Sewing has a rail link and no broken page', await ev(() => !!document.querySelector('.tools a[href="#sewing"]')));
ok('nothing went wrong in the console', !bad.length); bad.forEach(b => console.log(b));
console.log(fails ? `${fails} of ${n} failed` : `All ${n} sewing page checks passed`);
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
