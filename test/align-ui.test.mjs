// Opens the Align tab in Chrome: loads a model (from a file and from code), checks the numbers and views, finds angles, undo, and exports.
import {chromium} from 'playwright-core';
import {writeFile, mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {serve} from '../tools/serve.mjs';

const bad = [], ok = (name, c) => { if (!c) bad.push(name) };
const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}, acceptDownloads: true}); page.setDefaultTimeout(60000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
const ev = (f, a) => page.evaluate(f, a);
await page.goto(url + '#align', {timeout: 60000});
await page.waitForFunction(() => window.__align && !/Loading/.test(document.getElementById('al-st').textContent), null, {timeout: 60000});
ok('starts with no model and says so', await ev(() => !document.getElementById('al-empty').hidden && document.getElementById('al-st').textContent === 'No model yet'));
ok('the rail has Align', await ev(() => document.querySelector('.tools a[href="#align"]')?.textContent.includes('Align')));
ok('the panel has its sections', await ev(() => [...document.querySelectorAll('#al-ctl summary span')].map(s => s.textContent).join() === 'Model,Angle,Detail zones,Strength,Best angles,Compare angles,Base and fins,Print settings,Settings advice,Printer,Coach'));

// a binary STL of a leaning ellipsoid, opened through the file picker
const dir = await mkdtemp(join(tmpdir(), 'align-')), tris = [];
{ const a = 24, b = 16, c = 30, N = 48, M = 24, tilt = 20 * Math.PI / 180, p = (i, j) => { const th = i / N * 2 * Math.PI, ph = j / M * Math.PI, x = a * Math.sin(ph) * Math.cos(th), y = b * Math.sin(ph) * Math.sin(th), z = c * Math.cos(ph); return [x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)] };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; if (j > 0) tris.push([q[0], q[2], q[1]]); if (j < M - 1) tris.push([q[0], q[3], q[2]]) } }
const buf = Buffer.alloc(84 + 50 * tris.length); buf.writeUInt32LE(tris.length, 80); tris.forEach((t, i) => { const o = 84 + 50 * i; t.flat().forEach((v, k) => buf.writeFloatLE(v, o + 12 + k * 4)) });
const file = join(dir, 'egg.stl'); await writeFile(file, buf);
await page.setInputFiles('#al-model', file);
await page.waitForFunction(() => window.__align.MD, null, {timeout: 30000});
ok('the model opens', await ev(() => __align.MD.M.n > 1000 && __align.MD.name === 'egg.stl' && document.getElementById('al-empty').hidden));
ok('notes give size, layers, steps, supports and the plate', await ev(() => { const t = [...document.querySelectorAll('#al-notes li')].map(l => l.textContent); return t.length === 3 && /layers at 0\.2 mm/.test(t[0]) && /Layer steps show on/.test(t[1]) && /lies on the plate/.test(t[2]) }));
ok('it says Fits the bed', await ev(() => /Fits the bed/.test(document.querySelector('#al-notes li').textContent)));

// one column with every section in it, so the model gets the room
ok('the settings are one column, with no Design or Print split', await ev(() => document.querySelectorAll('#al-ctl .colm').length === 1 && getComputedStyle(document.querySelector('#tool-align .phase')).display === 'none' && [...document.querySelectorAll('#al-ctl details')].every(d => getComputedStyle(d).display !== 'none')));
ok('the 3D view is wider than the settings', await ev(() => document.getElementById('al-v3d').clientWidth > 2 * document.querySelector('#tool-align aside').clientWidth));

// a model in metres is made life size, and a huge one can be fitted to the bed
const sized = async (k, name) => { const b = Buffer.from(buf); for (let i = 0; i < tris.length; i++) for (let j = 0; j < 9; j++) b.writeFloatLE(tris[i].flat()[j] * k, 84 + 50 * i + 12 + j * 4); const f = join(dir, name); await writeFile(f, b); return f };
await page.setInputFiles('#al-model', await sized(.001, 'metres.stl')); await page.waitForFunction(() => window.__align.MD?.name === 'metres.stl');
ok('a tiny model is scaled up on its own and says so', await ev(() => __align.MD.scale === 1000 && __align.MD.rep.size[2] > 40 && __align.MD.rep.size[2] < 80 && /looks like metres/.test(document.getElementById('al-msg').textContent) && document.getElementById('al-size').value === '100000'));
await page.fill('#al-size', '100'); await page.dispatchEvent('#al-size', 'change'); ok('the size can be set by hand', await ev(() => __align.MD.scale === 1 && __align.MD.rep.size[2] < 1));
await page.click('[data-act=mm]'); ok('a button makes it ×1000', await ev(() => __align.MD.scale === 1000));
await page.setInputFiles('#al-model', await sized(10, 'huge.stl')); await page.waitForFunction(() => window.__align.MD?.name === 'huge.stl');
ok('a huge model is not scaled by guesswork, and says it does not fit', await ev(() => __align.MD.scale === 1 && /Does not fit the bed/.test(document.querySelector('#al-notes li').textContent)));
await page.click('[data-act=fit]'); ok('Fit to the bed scales it to fit', await ev(() => __align.MD.scale < 1 && __align.MD.rep.size[2] <= 256 && /Fits the bed/.test(document.querySelector('#al-notes li').textContent)));
await page.setInputFiles('#al-model', file); await page.waitForFunction(() => window.__align.MD?.name === 'egg.stl'); ok('a normal model keeps its size', await ev(() => __align.MD.scale === 1));

// views
await page.click('[data-mode=steps]'); ok('the steps view shows a legend and colours', await ev(() => !document.getElementById('al-lgd').hidden && __align.U.uMode.value === 1 && /Layer steps/.test(document.getElementById('al-lgd').textContent) && document.querySelector('[data-mode=steps]').getAttribute('aria-pressed') === 'true'));
await page.click('[data-mode=over]'); ok('the overhang view has its own legend', await ev(() => /Overhangs/.test(document.getElementById('al-lgd').textContent)));
await page.click('[data-mode=shaded]'); ok('the plain view has no legend', await ev(() => document.getElementById('al-lgd').hidden));
await page.click('#tool-align .shine.lit'); ok('layer lines turn on and are saved', await ev(() => __align.U.uLines.value === 1 && __align.P.lines));
ok('sharp lines are off by default', await ev(() => __align.U.uEdges.value === 0 && !__align.P.edges && !document.getElementById('al-edges').checked));
await page.click('#tool-align label:has(#al-edges)'); ok('sharp lines turn on and are saved', await ev(() => __align.U.uEdges.value === 1 && __align.P.edges && JSON.parse(localStorage.getItem('align-maker-1')).edges === true));
await page.click('#tool-align label:has(#al-edges)'); ok('and off again', await ev(() => __align.U.uEdges.value === 0));
ok('a layer slider appears', await ev(() => !document.getElementById('al-clipbar').hidden && +document.getElementById('al-clip').max > 100));
await page.fill('#al-clip', '40'); await page.dispatchEvent('#al-clip', 'input'); ok('the layer slider cuts the model', await ev(() => __align.U.uClip.value < 10 && /40 of/.test(document.getElementById('al-clipn').textContent)));
await ev(() => { const c = document.getElementById('al-clip'); c.value = c.max; c.dispatchEvent(new Event('input', {bubbles: true})) }); ok('the top layer shows everything again', await ev(() => __align.U.uClip.value > 1e8));
await page.click('[data-v=al-vslope]'); ok('the slopes view draws bars', await ev(() => document.querySelectorAll('#al-gslope rect').length >= 20 && /Overhangs/.test(document.getElementById('al-gslope').textContent)));
await page.click('[data-v=al-v3d]');

// changing the angle changes the numbers
const before = await ev(() => ({...__align.MD.rep}));
await ev(() => { const r = document.querySelector('input[type=range][data-p=tilt]'); r.value = 60; r.dispatchEvent(new Event('input', {bubbles: true})); r.dispatchEvent(new Event('change', {bubbles: true})) });
await page.waitForTimeout(150);
ok('tilting changes the report', await ev(b => __align.P.tilt === 60 && __align.MD.rep.size[2] !== b.size[2], before));
await page.click('#al-undo'); await page.waitForTimeout(100); ok('undo brings the angle back', await ev(() => __align.P.tilt === 0));
await page.click('#al-redo'); ok('redo sets it again', await ev(() => __align.P.tilt === 60));
await page.click('[data-act=asis]'); ok('As loaded resets the angle', await ev(() => __align.P.tilt === 0 && __align.P.spin === 0));

// finer layers show less stepping
await ev(() => __align.set({h: .2})); const s2 = await ev(() => __align.MD.rep.seen); await ev(() => __align.set({h: .08})); const s08 = await ev(() => __align.MD.rep.seen);
ok('finer layers: layers go up', await ev(() => __align.MD.rep.layers > 300)); ok('finer layers: fewer visible steps', s08 <= s2);
await ev(() => { document.querySelector('#al-ctl details[data-t=print]').open = true }); await page.click('[data-h="0.2"]'); ok('layer presets', await ev(() => __align.P.h === .2));
ok('a too tall layer warns', await ev(() => { __align.set({h: .5}); const t = document.getElementById('al-ctl').textContent.includes('bonds badly'); __align.set({h: .2}); return t }));

// finding angles
await page.click('[data-act=find]'); await page.waitForSelector('.sug li');
ok('five suggestions with names and facts', await ev(() => { const L = [...document.querySelectorAll('.sug button')]; return L.length >= 3 && L.every(b => /layers/.test(b.textContent) && /Steps show on/.test(b.textContent)) && L[0].querySelector('b').textContent === 'Best balance' }));
await page.click('.sug li:nth-child(2) button'); ok('picking one sets the angle', await ev(() => { const c = __align.SUG[1].o; return Math.abs(__align.P.tilt - c.tilt) < 1e-6 && document.querySelectorAll('.sug button[aria-pressed=true]').length >= 1 }));
ok('the best angle beats the file as loaded', await ev(() => { const L = __align.SUG; return L[0].r.seen + L[0].r.support <= 1 && L.every(c => Number.isFinite(c.r.seen) && Number.isFinite(c.r.support)) }));

// the up axis, the printer and the saved design
await ev(() => __align.set({tilt: 0})); const h0 = await ev(() => __align.MD.rep.size.join());
await page.click('[data-seg=up][data-val=y]'); ok('changing the file up axis turns the model', await ev(h => __align.MD.rep.size.join() !== h, h0)); await page.click('[data-seg=up][data-val=z]');
ok('the design JSON has no model in it', await ev(() => { const j = JSON.parse(localStorage.getItem('align-maker-1')); return j && typeof j.h === 'number' && !('M' in j) && !('tris' in j) }));
await page.reload(); await page.waitForFunction(() => window.__align && !/Loading/.test(document.getElementById('al-st').textContent)); ok('the settings come back after a reload, the model does not', await ev(() => __align.P.h === .2 && __align.P.lines === true && !__align.MD));

// coming from 0.4.0: Align, Beads and Crafting are new. Favourites, hiding and the Tools page treat it like any other tool
await ev(() => { location.hash = '#home' }); await page.waitForTimeout(200);
await ev(() => { localStorage.clear(); localStorage.setItem('playforge-since', '0.4.0'); localStorage.setItem('playforge-seen', '{}') }); await page.reload(); await page.waitForFunction(() => window.__align && !/Loading/.test(document.getElementById('al-st').textContent));
ok('from 0.4.0 Align (with Beads and Crafting) shows New, on the rail and on Home', await ev(() => [...document.querySelectorAll('.tools .new')].map(n => n.closest('a').hash).sort().join() === '#align,#beads,#crafting,#illusions,#sewing,#stamps,#svg3d,#thermo,#trace' && document.querySelector('.tools a[href="#align"] .new')?.textContent === 'New' && !!document.querySelector('#home .card[href="#align"] .new')));
await page.click('#home .cw:has(a[href="#align"]) [data-do=fav]');
ok('Align can be a favourite', await ev(() => !!document.querySelector('[data-g=favs] a[href="#align"]') && !document.querySelector('[data-g=prepare] a[href="#align"]') && document.querySelectorAll('#home a.card[href="#align"]').length === 1));
await page.click('#home .cw:has(a[href="#align"]) [data-do=fav]'); await page.click('#home .cw:has(a[href="#align"]) [data-do=hide]');
ok('Align can be hidden, and the group stays for Trace and SVG 3D', await ev(() => document.querySelector('.tools a[href="#align"]').classList.contains('hid') && !document.querySelector('.tools [data-g=prepare]').classList.contains('empty') && !!document.querySelector('#home .hidg a.card[href="#align"]')));
await page.goto(url + '#align'); await page.waitForFunction(() => window.__align && !/Loading/.test(document.getElementById('al-st').textContent));
ok('a hidden Align still opens and shows on the rail while open', await ev(() => !document.getElementById('tool-align').hidden && getComputedStyle(document.querySelector('.tools a[href="#align"]')).display !== 'none'));
await ev(() => Shell.settings('tools')); ok('the Tools page lists Align', await ev(() => [...document.querySelectorAll('#pr-tools .tr b')].some(b => b.textContent === 'Align') && document.querySelectorAll('#pr-tools .tr').length === Object.keys(WhatsNew.tools).length));
await ev(() => document.querySelector('#prefs [data-x]').click());

// export
await page.setInputFiles('#al-model', file); await page.waitForFunction(() => window.__align.MD, null, {timeout: 30000});
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#al-stl')]); const stl = await readFile(await dl.path());
ok('STL is named for the model', /^egg-aligned\.stl$/.test(dl.suggestedFilename())); const n = stl.readUInt32LE(80); ok('STL is a whole file', n === tris.length && stl.length === 84 + 50 * n, `${n} ${stl.length}`);
{ let lo = 1e9, hi = -1e9, cx = 0; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o = 84 + 50 * i + 12 + k * 12; cx += stl.readFloatLE(o); const z = stl.readFloatLE(o + 8); lo = Math.min(lo, z); hi = Math.max(hi, z) } ok('the exported model stands on the plate', Math.abs(lo) < 1e-3 && hi > 20, `${lo} ${hi}`); ok('the exported model is centred', Math.abs(cx / (n * 3)) < .05, cx / (n * 3)) }
const [dm] = await Promise.all([page.waitForEvent('download'), page.click('#al-mf3')]); const mf = await readFile(await dm.path()); ok('3MF is a zip', mf.length > 1000 && mf[0] === 0x50 && mf[1] === 0x4b && /aligned\.3mf$/.test(dm.suggestedFilename()));

// the look, in both themes and on a narrow screen
await page.click('[data-mode=shaded]');
await page.click('[data-mode=shaded]'); await page.click('[data-act=paint]'); ok('the Paint detail button turns the brush on and opens its section', await ev(() => __align.P.brush === 'detail' && document.querySelector('details[data-t=zones]').open && document.querySelector('[data-act=paint]').getAttribute('aria-pressed') === 'true')); await page.click('[data-act=paint]'); ok('and off again', await ev(() => __align.P.brush === 'off'));
await page.click('[data-seg=brush][data-val=detail]'); ok('the brush turns on and is saved', await ev(() => __align.P.brush === 'detail' && JSON.parse(localStorage.getItem('align-maker-1')).brush === 'detail'));
{ const b = await page.locator('#al-v3d').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 20, cy + 10, {steps: 4}); await page.mouse.up(); await page.waitForFunction(() => window.__align.MD.zone && window.__align.MD.zone.some(v => v === 1), null, {timeout: 15000}).catch(() => {}); await page.waitForTimeout(200) }
ok('dragging paints detail on the model', await ev(() => __align.MD.zone && __align.MD.zone.some(v => v === 1) && __align.mesh.geometry.attributes.zn.array.some(v => v === 1) && __align.MD.M.zone && __align.MD.rep.zones));
ok('the layer slider sits under the view buttons, upper right', await ev(() => { const a = document.getElementById('al-clipbar').getBoundingClientRect(), b = document.querySelector('#al-v3d .vbar button').getBoundingClientRect(), v = document.getElementById('al-v3d').getBoundingClientRect(); return a.top >= b.bottom - 1 && a.right > v.right - 30 && a.top < v.top + 120 }));
ok('the notes sit beside the Slopes strip', await ev(() => { const n = document.querySelector('.alnotes').getBoundingClientRect(), s = document.getElementById('al-vslope').getBoundingClientRect(); return n.left >= s.right - 1 && Math.abs(n.top - s.top) < 4 }));
ok('the notes report the painted area', await ev(() => [...document.querySelectorAll('#al-notes li')].some(l => /Painted detail areas/.test(l.textContent))));
await page.screenshot({path: '/tmp/align-zones.png'});
await page.click('[data-seg=brush][data-val=erase]');
{ const b = await page.locator('#al-v3d').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 20, cy + 10, {steps: 4}); await page.mouse.up(); await page.waitForFunction(() => !window.__align.MD.zone || window.__align.MD.zone.every(v => v === 0), null, {timeout: 15000}).catch(() => {}); await page.waitForTimeout(200) }
ok('erase takes the marks away', await ev(() => !__align.MD.zone || __align.MD.zone.every(v => v === 0)));
await page.click('[data-seg=brush][data-val=off]'); await page.click('[data-act=guess]'); ok('guess marks curved upward faces', await ev(() => __align.MD.zone && __align.MD.zone.some(v => v === 1)));
await page.click('[data-act=wipe]'); ok('clear all marks', await ev(() => !__align.MD.zone && !__align.MD.rep.zones));
ok('the coach shows a light tip by default', await ev(() => { const c = document.getElementById('al-coach'); return !c.hidden && c.textContent.length > 10 && !c.querySelector('small') }));
await ev(() => document.querySelector('#al-ctl details[data-t=coach]').open = true); await page.click('[data-seg=coach][data-val=full]'); ok('full coach adds the reason', await ev(() => !!document.querySelector('#al-coach small')));
await page.click('[data-seg=coach][data-val=off]'); ok('the coach turns off', await ev(() => document.getElementById('al-coach').hidden));
await page.click('[data-seg=coach][data-val=light]');
await ev(() => { document.querySelector('#al-ctl details[data-t=base]').open = true }); await page.click('[data-seg=base][data-val=fins]');
await page.waitForFunction(() => window.__align.MD.base, null, {timeout: 20000}); ok('a plate and fins are built under the model', await ev(() => __align.MD.base.plate.length > 0 && __align.MD.base.runs > 0 && __align.parts.length === 3 && __align.parts[1].name === 'base'));
ok('the notes describe the base', await ev(() => [...document.querySelectorAll('#al-notes li')].some(l => /Base: plate/.test(l.textContent))));
ok('the plate starts at z = 0 and the model stands on it', await ev(() => { const p = __align.parts; let a = 1e9, b = 1e9; for (let i = 2; i < p[1].tris.length; i += 3) a = Math.min(a, p[1].tris[i]); for (let i = 2; i < p[0].tris.length; i += 3) b = Math.min(b, p[0].tris[i]); return Math.abs(a) < 1e-4 && Math.abs(b - __align.P.bt) < 1e-4 }));
await page.screenshot({path: '/tmp/align-base.png'});
await page.click('[data-seg=base][data-val=pad]'); await page.waitForFunction(() => window.__align.MD.base && window.__align.MD.base.fins.length === 0); ok('plate only makes no fins', await ev(() => __align.parts.length === 2));
await page.click('[data-seg=base][data-val=off]'); ok('turning the base off removes it', await ev(() => !__align.MD.base && __align.parts.length === 1));
await ev(() => { location.hash = '#handles' }); await page.waitForFunction(() => document.getElementById('send-align-handles') && !document.querySelector('#tool-handles').hidden); await page.waitForTimeout(1500);
ok('every tool with an STL button has To Align', await ev(() => ['stars', 'coins', 'plaques', 'frames', 'art', 'handles', 'knives', 'vessels', 'bases', 'cases', 'wands', 'beads', 'crafting', 'stamps'].every(t => document.getElementById('send-align-' + t))));
await page.click('#send-align-handles'); await page.waitForFunction(() => location.hash === '#align' && window.__align.MD && /^Handles/.test(window.__align.MD.name), null, {timeout: 30000}); ok('a handle is sent to Align and opens there', await ev(() => __align.MD.M.n > 100 && __align.MD.rep.size[2] > 1));
await ev(() => { location.hash = '#align' }); await page.waitForTimeout(300);
await ev(() => document.querySelectorAll('#al-ctl details').forEach(d => d.open = true));
await page.click('[data-seg=smode][data-val=arrow]'); ok('the load arrow shows in the 3D view', await ev(() => !!__align.arrow && __align.P.smode === 'arrow'));
await page.click('[data-act=find]'); await page.waitForFunction(() => window.__align.SUG && window.__align.SUG.length, null, {timeout: 60000}); ok('with a load, the angles say how much of it crosses the layers', await ev(() => __align.SUG.every(c => typeof c.across === 'number') && /of the load across the layers/.test(document.querySelector('.sug').textContent)));
await page.click('[data-seg=smode][data-val=off]'); ok('turning strength off removes the arrow', await ev(() => !__align.arrow));
await page.click('[data-act=keepa]'); await page.click('[data-act=flip]'); ok('compare keeps A and shows both', await ev(() => !!__align.MD.cmp && document.querySelectorAll('.cmp tr').length >= 6));
await page.click('[data-act=backa]'); ok('Go back to A returns to it', await ev(() => Math.abs(__align.P.tilt - __align.MD.cmp.o.tilt) < 1e-6));
ok('settings advice lists settings with reasons and a time', await ev(() => document.querySelectorAll('.adv li').length >= 6 && /About .* at/.test(document.querySelector('#al-ctl').textContent)));
await page.fill('#al-quality', '100'); await page.dispatchEvent('#al-quality', 'change'); ok('fine quality advises thinner layers', await ev(() => /0\.08 mm layers/.test(document.querySelector('[data-act=usegh]').textContent) || document.querySelector('[data-act=usegh]').disabled));
await ev(() => document.querySelector('#al-ctl details[data-t=advice]').scrollIntoView()); await page.screenshot({path: '/tmp/align-advice.png'});
{ const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=sheet]')]); ok('the settings sheet downloads', /-settings\.txt$/.test(dl.suggestedFilename())); const t = await readFile(await dl.path(), 'utf8'); ok('the sheet holds the angle, layer height and advice', /Angle: tilt/.test(t) && /Layer height:/.test(t) && /Advice for quality/.test(t)) }
await page.click('[data-seg=tech][data-val=resin]'); ok('resin changes the layer height and the advice', await ev(() => __align.P.h === .05 && /Resin|tilt 30/.test(document.querySelector('.adv').textContent)));
await page.click('[data-seg=tech][data-val=fdm]'); ok('and back to FDM', await ev(() => __align.P.h === .2));
await page.screenshot({path: '/tmp/align-wide.png'});
await page.click('[data-mode=steps]'); await page.screenshot({path: '/tmp/align-steps.png'});
await page.setViewportSize({width: 375, height: 812}); await page.waitForTimeout(300); ok('narrow screen: nothing spills sideways', await ev(() => document.documentElement.scrollWidth <= innerWidth + 1)); await page.screenshot({path: '/tmp/align-phone.png'});
await page.setViewportSize({width: 1360, height: 860});
await browser.close(); server.close(); bad.forEach(b => console.log('FAIL', b)); console.log(bad.length ? `${bad.length} problems` : 'Align page passed'); process.exit(bad.length ? 1 : 0);
