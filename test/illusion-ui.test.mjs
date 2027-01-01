// Opens the Illusions tab in Chrome: every example builds and shows in 3D, the sections follow the kind of illusion,
// the colour limit reaches the parts, big art splits, paper pages build, and a design survives a round trip.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#illusions', {timeout: 60000});
await page.waitForFunction(() => window.__illu?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f);
for (const k of await ev(() => __illu.PRE)) {
  await page.evaluate(k => __illu.pre(k), k); await ev(() => __illu.rebuild()); await page.waitForTimeout(150);
  const r = await ev(() => { const X = __illu.X; return {empty: X.empty, pieces: X.pieces?.length, tris: X.pieces?.[0].parts[0].tris.length} });
  ok(`${k} builds`, !r.empty && r.pieces >= 1 && r.tris > 300);
  ok(`${k} lists its pieces for export`, await ev(() => document.querySelectorAll('#il-which option').length === __illu.X.pieces.length));
  if (process.env.SHOTS) { await page.screenshot({path: `${process.env.SHOTS}/${k.replace(/[^a-z0-9]+/gi, '-')}-3d.png`}); await page.click('#tool-illusions [data-v="il-vpic"]'); await page.waitForTimeout(200); await page.screenshot({path: `${process.env.SHOTS}/${k.replace(/[^a-z0-9]+/gi, '-')}-picture.png`}); await page.click('#tool-illusions [data-v="il-v3d"]') } }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __illu.pre('Tunnel of squares'));
ok('op-art shows the pattern section and no picture section', await ev(() => !!document.querySelector('#tool-illusions details[data-t="pattern"]') && !document.querySelector('#tool-illusions details[data-t="picture"]')));
await ev(() => __illu.pre('Heart in depth layers'));
ok('depth layers show the picture section and no pattern section', await ev(() => !!document.querySelector('#tool-illusions details[data-t="picture"]') && !document.querySelector('#tool-illusions details[data-t="pattern"]')));
await ev(() => document.querySelector('#tool-illusions details[data-t="colours"]').open = true);
await page.click('#tool-illusions [data-seg="ncol"][data-val="2"]'); await page.waitForTimeout(500);
ok('the colour limit reaches the parts', await ev(() => __illu.P.ncol === 2 && new Set(__illu.X.pieces[0].parts.map(p => p.slot)).size <= 2));
await page.click('#tool-illusions [data-seg="ncol"][data-val="0"]'); await page.waitForTimeout(500);
ok('swap by hand gives one part and a list of swaps', await ev(() => __illu.X.pieces[0].parts.length === 1 && /Swap by hand:/.test(document.querySelector('#il-notes').textContent)));
await page.click('#tool-illusions [data-sw="0"]'); await page.waitForTimeout(200);
ok('a colour opens with suggestions', await ev(() => !!document.querySelector('#tool-illusions [data-sug="pop"]') && !!document.querySelector('#tool-illusions [data-swf="0"]')));
await page.click('#tool-illusions [data-sug="depth"]'); await page.waitForTimeout(500);
ok('a depth ramp replaces the palette', await ev(() => __illu.P.palname === 'custom' && __illu.P.pal[0].name === 'Depth 1'));
await ev(() => __illu.set({W: 600, H: 300, ncol: 4})); await page.waitForTimeout(800);
ok('big art splits and every piece fits the bed', await ev(() => __illu.X.pieces.length >= 6 && __illu.X.pieces.every(p => p.w <= __illu.P.bedX + .5 && p.d <= __illu.P.bedY + .5)));
ok('the pieces show in the export list', await ev(() => document.querySelectorAll('#il-which option').length === __illu.X.pieces.length));
const sizes = await ev(() => __illu.stl('p1'));
ok('STL export gives one file per colour', sizes.length >= 1 && sizes.every(s => s > 5000));
await page.click('#tool-illusions .seg [data-val="paper"]'); await page.waitForTimeout(1500);
ok('paper shows pages to print, not STL', await ev(() => !document.getElementById('il-pages').hidden && document.getElementById('il-stl').hidden && __illu.X.paper));
ok('paper opens the picture view', await ev(() => document.getElementById('il-vpic').classList.contains('on')));
ok('the picture is drawn', await ev(() => { const c = document.getElementById('il-pic-cv'); return c.width > 100 && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0 }));
const doc = await ev(() => __illu.paper(null));
ok('the paper pages hold true size svg pages with corner marks', /width="210mm"/.test(doc) && (doc.match(/class="pg"/g) || []).length >= 2 && /<rect x=/.test(doc) && /stroke-width="\.25"/.test(doc));
await page.selectOption('#il-which', 'i0');
ok('design round trip', await ev(() => { const a = JSON.stringify(__illu.P); __illu.set({rings: 5}); __illu.set(JSON.parse(a)); return JSON.stringify(__illu.P) === a }));
ok('Illusions has a rail link', await ev(() => !!document.querySelector('.tools a[href="#illusions"]')));
ok('Send to lists Illusions', await ev(() => ArtLib.targets.has('illusions')));
ok('no errors on the page', bad.length === 0); bad.forEach(b => console.log('  ' + b));
console.log(fails ? `${fails} of ${n} failed` : `All ${n} illusions page checks passed`);
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
