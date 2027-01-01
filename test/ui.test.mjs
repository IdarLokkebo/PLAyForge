// Opens the page in Chrome and checks what surrounds the tools: themes, icons, undo and redo, saved designs,
// settings, backup and shortcuts, and that nothing runs out of the window at several sizes.
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}, colorScheme: 'light'}); page.setDefaultTimeout(20000);
page.on('pageerror', e => bad.push('Page error: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|status of 429/.test(m.text())) bad.push('Console: ' + m.text()) });
const ready = () => page.waitForFunction(() => window.__coin?.X && window.__star?.R && window.__plaque?.X, null, {timeout: 60000});
const ok = (name, v) => { if (!v) bad.push(name); console.log(v ? 'ok  ' : 'FAIL', name) }, ev = (f, a) => page.evaluate(f, a), shown = s => page.isVisible(s);
// coins saved as presets before the shared shelf existed
await page.addInitScript(() => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); localStorage.setItem('coin-maker-mine', JSON.stringify([{id: 'a', name: 'Old preset', json: JSON.stringify({w: 25, h: 25, top: {items: []}, bot: {items: []}})}])) } });
await page.goto(url + '#coins', {timeout: 60000}); await ready();

ok('dark is the default, also on a light computer', await ev(() => { const c = getComputedStyle(document.querySelector('aside')).backgroundColor.match(/\d+/g); return document.documentElement.dataset.look === 'dark' && c[0] < 60 }));
await page.click('#sys'); await page.click('.menu [data-do=theme]'); ok('light mode', await ev(() => +getComputedStyle(document.querySelector('#tool-coins aside')).backgroundColor.match(/\d+/)[0] > 220));
await page.reload({timeout: 60000}); await ready(); ok('the theme is remembered', await ev(() => document.documentElement.dataset.look === 'light')); await page.click('#sys'); await page.click('.menu [data-do=theme]');
// Claude's viewer puts its own data-theme and color-scheme on the page; the app's choice has to win, and every accent must be readable
for (const look of ['dark', 'light']) {
  const r = await ev(look => {
    const root = document.documentElement, host = look === 'dark' ? 'light' : 'dark', low = []; Prefs.set({theme: look}); root.dataset.theme = host; root.style.colorScheme = host;
    const probe = document.body.appendChild(document.createElement('i')), lum = v => { probe.style.color = `var(${v})`; const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
    const ratio = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }, was = document.body.dataset.tool, right = (lum('--bg') < .1) === (look === 'dark');
    for (const t of ['stars', 'coins', 'plaques', 'frames', 'art', 'handles', 'knives', 'vessels', 'bases', 'cases', 'wands', 'align', 'beads', 'crafting', 'trace', 'svg3d', 'stamps', 'sewing', 'illusions', 'filaments']) { document.body.dataset.tool = t; if (Math.min(ratio('--acc', '--bg'), ratio('--on', '--acc')) < 4.5) low.push(t) }
    document.body.dataset.tool = was; probe.remove(); delete root.dataset.theme; root.style.colorScheme = ''; Prefs.set({theme: 'dark'}); return {right, low} }, look);
  ok(`${look} wins over the viewer's own theme`, r.right); ok(`accents are readable in ${look}${r.low.length ? ': not ' + r.low : ''}`, !r.low.length) }
ok('every header has an icon', await ev(() => [...document.querySelectorAll('summary,.top,.fh h1,.tools a')].every(s => s.querySelector('svg.ic'))));

for (const [t, get, set] of [['coins', '__coin.P.w', '__coin.set({w:44,h:44})'], ['plaques', '__plaque.P.t', '__plaque.set({t:6})'], ['frames', '__frame.P.w', '__frame.set({w:100})']]) {
  await page.click(`.tools a[href="#${t}"]`); if (t === 'frames') await page.waitForFunction(() => window.__frame?.X, null, {timeout: 60000});
  const a = await ev(get); await ev(set); const b = await ev(get); await page.keyboard.press('Control+z'); await page.waitForTimeout(250); const c = await ev(get); await page.keyboard.press('Control+y'); await page.waitForTimeout(250); const d = await ev(get); await page.click(`#tool-${t} [data-sh=undo]`); await page.waitForTimeout(250); const e = await ev(get);
  ok(`undo and redo in ${t}`, a !== b && c === a && d === b && e === a); if (!(a !== b && c === a && d === b && e === a)) bad.push(`  (${t}: before ${a}, changed ${b}, after undo ${c}, after redo ${d}, after the button ${e})`) }
await page.click('.tools a[href="#stars"]'); await page.fill('#n-n', '7'); await page.waitForTimeout(700); await page.click('#undo'); const n1 = await page.inputValue('#n-n'); await page.click('#redo'); ok('undo and redo in stars', n1 === '5' && await page.inputValue('#n-n') === '7');

await page.click('.tools a[href="#coins"]'); await page.click('#tool-coins [data-sh=file]'); await page.click('.menu [data-do=designs]');
ok('older coin presets are in My designs', await shown('#shelf >> text=Old preset'));
await ev(() => __coin.P.w); await page.fill('#sh-n', '<b>Test & coin'); await page.click('#shelf .go'); ok('a design is saved with its picture', await ev(() => document.querySelectorAll('#shelf li').length === 2 && document.querySelectorAll('#shelf li img').length === 1 && !document.querySelector('#shelf li b b')));
await page.keyboard.press('Escape'); const w0 = await ev(() => __coin.P.w); await ev(() => __coin.set({w: 60, h: 60})); await page.keyboard.press('Control+s'); await page.click('#shelf li:has(img) [data-load]'); ok('a saved design opens again', await ev(() => __coin.P.w) === w0);
await page.keyboard.press('Control+s'); await page.click('#shelf li:has(img) [data-drop]'); const left = await page.locator('#shelf li').count(); await page.click('#shelf [data-back]'); ok('delete and undo', left === 1 && await page.locator('#shelf li').count() === 2); await page.keyboard.press('Escape');

await page.click('#tool-coins [data-phase=print]'); ok('Design and Print', await shown('#c-ctl [data-t=printer]') && !await shown('#c-ctl [data-t=size]')); await page.keyboard.press('p'); ok('P goes back to Design', await shown('#c-ctl [data-t=size]'));
await page.keyboard.press('2'); ok('2 opens the second view', await ev(() => document.querySelector('#c-vtop').classList.contains('on'))); await page.keyboard.press('1');
await page.keyboard.press('h'); ok('H hides the panel', !await shown('#tool-coins aside')); await page.keyboard.press('h');

await page.keyboard.press(','); await page.click('#prefs [data-page=printer]'); await page.selectOption('#prefs [data-set=printer]', 'mk4'); await page.fill('#pr-price', '250'); await page.press('#pr-price', 'Tab'); await page.fill('#pr-currency', 'kr'); await page.press('#pr-currency', 'Tab');
ok('the printer applies to every tool', await ev(() => [__coin.P, __plaque.P, __frame.P].every(p => p.bedX === 250 && p.bedY === 210)) && await page.inputValue('#n-bedY') === '210');
ok('the cost shows', /kr$/.test(await page.textContent('#tool-coins .cost')));
await page.click('#prefs [data-page=look]'); await page.click('#prefs [data-val=blue]'); await page.click('#prefs [data-set=cols][data-val="2"]'); ok('two columns', await ev(() => document.querySelectorAll('#c-ctl .colm').length === 2)); await page.click('#prefs [data-set=cols][data-val=auto]');
await page.click('#prefs [data-page=files]'); await page.click('#prefs [data-val=stl]'); ok('the main export button changes', await page.textContent('#c-stl') === 'Export STL');
const [file] = await Promise.all([page.waitForEvent('download'), page.click('#prefs [data-act=backup]')]), path = await file.path(), saved = JSON.parse(await readFile(path, 'utf8'));
ok('the backup holds designs and settings', saved.data['playforge-designs'] && saved.data['playforge-settings'] && saved.data['coin-maker-1']);
await page.setInputFiles('#backup-file', {name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"n":5}')}); ok('a wrong file is refused', await shown('#prefs >> text=not a PLAyForge backup'));
await page.click('#prefs [data-act=clear]'); ok('clearing asks first', await ev(() => !!localStorage.getItem('playforge-designs'))); await Promise.all([page.waitForNavigation({timeout: 60000}), page.click('#prefs [data-act=clear]')]); await ready();
ok('everything is cleared', await ev(() => __coin.P.bedX === 256 && !JSON.parse(localStorage.getItem('playforge-designs') || '[]').length));
await Promise.all([page.waitForNavigation({timeout: 60000}), page.setInputFiles('#backup-file', path)]); await ready(); ok('the backup comes back', await ev(() => __coin.P.bedX === 250 && JSON.parse(localStorage.getItem('playforge-designs')).length === 2 && document.documentElement.dataset.accent === 'blue'));
const [pic] = await Promise.all([page.waitForEvent('download'), page.click('#tool-coins [data-sh=camera]')]), png = await readFile(await pic.path()); ok('a picture is saved', /\.png$/.test(pic.suggestedFilename()) && png.length > 5000 && png[1] === 80);

for (const [w, h] of [[1920, 1000], [1360, 860], [1024, 768], [587, 889], [375, 812]]) { await page.setViewportSize({width: w, height: h});
  for (const t of ['stars', 'coins', 'plaques', 'frames', 'bases', 'cases', 'wands', 'align', 'beads', 'crafting', 'stamps', 'sewing', 'illusions', 'filaments']) { await page.click(`.tools a[href="#${t}"]`); await page.waitForTimeout(150);
    const out = await ev(t => { const r = document.getElementById('tool-' + t), o = []; if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1) o.push('page scrolls');
      for (const e of r.querySelectorAll('.ib,.exp button,.exp select,.tabs [data-v],.vbar>*,.phase button,summary')) { const b = e.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1)) o.push((e.id || e.textContent.trim().slice(0, 20)) + ' outside'); if (e.matches('.exp button,.phase button') && e.scrollWidth > e.clientWidth + 1) o.push(e.textContent + ' cut off') }
      const h = r.querySelector('h1'); if (h.scrollWidth > h.clientWidth + 1) o.push('title cut off'); const s = r.querySelector('.exp select'); if (s && s.clientWidth < 90) o.push('plate menu cut off'); const c = r.querySelector('.ctl'); if (c && c.clientHeight < 90) o.push(`panel only ${c.clientHeight} high`); return o }, t); if (out.length) bad.push(`${t} at ${w} × ${h}: ${out.join(', ')}`) }
  console.log('done', `${w} × ${h}`) }
// the tool rail: pinned buttons, system menu, folding groups
await page.setViewportSize({width: 1360, height: 560}); await page.click('.tools a[href="#coins"]');
ok('rail: menu and panel buttons are half size and stay put', await ev(() => { const a = document.querySelector('#sys').getBoundingClientRect(), b = document.querySelector('.pin [data-sh=panel]').getBoundingClientRect(), l = document.querySelector('.tools .list'); l.scrollTop = 9999; const a2 = document.querySelector('#sys').getBoundingClientRect(); return a.width <= 36 && a.top === a2.top && b.width <= 36 && b.left > a.left }));
ok('rail: Filaments and Hints are in their own group', await ev(() => { const g = document.querySelector('[data-g=options]'); return !!g.querySelector('a[href="#filaments"]') && !!g.querySelector('#hints') && document.querySelectorAll('.tools .grp:not([data-g=options]) a').length === 20 }));
await page.click('#sys'); ok('rail: the menu offers Settings, light or dark, and no Close in a browser', await ev(() => { const t = [...document.querySelectorAll('.menu')].map(m => m.textContent).join(); return /Settings/.test(t) && /(Light|Dark) mode/.test(t) && !/Close PLAyForge/.test(t) })); await page.click('#sys');
await page.click('.menu [data-do=settings]').catch(() => {}); if (await shown('#prefs')) { ok('rail: Settings opens from the menu', true); await page.keyboard.press('Escape') } else { await page.click('#sys'); await page.click('.menu [data-do=settings]'); ok('rail: Settings opens from the menu', await shown('#prefs')); await page.keyboard.press('Escape') }
await page.click('[data-g=trinkets] .sep'); ok('rail: a group folds', !await shown('.tools a[href="#stars"]') && await ev(() => document.querySelector('[data-g=trinkets] .sep').getAttribute('aria-expanded') === 'false'));
await page.reload({timeout: 60000}); await ready(); ok('rail: the fold is remembered', !await shown('.tools a[href="#stars"]')); await page.click('[data-g=trinkets] .sep'); ok('rail: and unfolds', await shown('.tools a[href="#stars"]'));
await page.click('.pin [data-sh=panel]'); ok('rail: the panel button hides the panel', !await shown('#tool-coins aside')); await page.click('.pin [data-sh=panel]');
// send feedback
await page.click('#sys'); await page.click('.menu [data-do=feedback]'); ok('feedback: opens from the menu', await shown('#feedback'));
await ev(() => Feedback.useRelay('')); await page.keyboard.press('Escape'); await ev(() => Feedback.open('bug')); ok('feedback: without a relay it warns that it is public', await ev(() => /public/.test(document.querySelector('.fb-warn').textContent)));
ok('feedback: Send waits for a title and text', await ev(() => document.querySelector('[data-act=send]').disabled));
await page.fill('#fb-title', 'Knob <b>is</b> off'); await page.fill('#fb-text', 'It slides @someone & more');
ok('feedback: preview shows exactly what goes, with the computer details', await ev(() => { const t = document.getElementById('fb-pre').textContent; return /^Bug: Knob/.test(t) && /Window:/.test(t) && /Tool open: /.test(t) && !/maker-/.test(t) }));
await page.uncheck('#fb-inc'); ok('feedback: details can be left out', await ev(() => !/Window:/.test(document.getElementById('fb-pre').textContent) && !/Window:/.test(Feedback.link())));
const pop = page.waitForEvent('popup', {timeout: 5000}).catch(() => null); await page.click('[data-act=send]'); const po = await pop;
ok('feedback: opens a prefilled GitHub issue', !!po && /^https:\/\/github\.com\/IdarLokkebo\/PLAyForge\/issues\/new\?title=Bug%3A%20Knob/.test(po.url()) || await ev(() => /issues\/new/.test(Feedback.link()))); if (po) await po.close().catch(() => {});
// with a relay: posts JSON, clears the form on success, keeps it on failure
await ev(() => Feedback.useRelay('https://playforge-feedback.dundelta.workers.dev/')); let sent = null, answer = {status: 200, body: {ok: true, message: 'Thank you. It reached Idar.'}};
await page.route('https://playforge-feedback.dundelta.workers.dev/', r => { if (r.request().method() === 'OPTIONS') return r.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type'}}); sent = JSON.parse(r.request().postData()); r.fulfill({status: answer.status, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(answer.body)}) });
await page.keyboard.press('Escape'); await ev(() => Feedback.open('idea')); ok('feedback: with a relay no GitHub account is mentioned', await ev(() => !/GitHub/.test(document.getElementById('feedback').textContent.replace(/See exactly[\s\S]*/, ''))));
await page.check('#fb-inc'); await page.fill('#fb-title', 'Add bolts'); await page.fill('#fb-text', 'Nuts too'); await page.fill('#fb-name', 'Tester'); await page.click('[data-act=send]'); await page.waitForFunction(() => /reached Idar/.test(document.querySelector('.fb-n').textContent));
ok('feedback: the message is posted as JSON', sent && sent.kind === 'idea' && sent.title === 'Add bolts' && sent.text === 'Nuts too' && sent.name === 'Tester' && /Window:/.test(sent.details) && sent.website === '' && /^(browser|[\d.]+)$/.test(sent.app));
ok('feedback: the form is empty after sending', await ev(() => document.getElementById('fb-title').value === '' && document.querySelector('[data-act=send]').disabled));
answer = {status: 429, body: {ok: false, message: 'Too many messages just now.'}}; await page.fill('#fb-title', 'Again'); await page.fill('#fb-text', 'More'); await page.click('[data-act=send]'); await page.waitForFunction(() => /Too many/.test(document.querySelector('.fb-n').textContent));
ok('feedback: a refusal is shown and the text is kept', await ev(() => document.getElementById('fb-text').value === 'More' && !document.querySelector('[data-act=send]').disabled));
await page.keyboard.press('Escape');
await page.setViewportSize({width: 1360, height: 860});
// Home screen, New labels and keeping work while on Home
await page.evaluate(() => { localStorage.removeItem('playforge-seen'); localStorage.removeItem('playforge-since') }); await page.goto(url + '?fresh#home', {timeout: 60000}); await ready();
ok('home: the address #home shows the Home screen and no tool', await shown('#home') && !(await shown('#tool-coins')) && await ev(() => document.querySelector('.tools a[href="#home"]').getAttribute('aria-current') === 'page'));
ok('home: a card for every tool on the rail', await ev(() => document.querySelectorAll('#home .hg:not(:first-of-type) .card, #home .hg .card').length >= 11 && [...document.querySelectorAll('.tools .list a[href^="#"]')].every(a => document.querySelector(`#home .card[href="${a.hash}"]`))));
ok('home: updating from an older build (no recorded version) shows New on Cases, Wands, Align, Beads, Crafting, Trace, SVG 3D, Stamps, Thermo, Sewing and Illusions and Update on Handles and Frames, nothing else', await ev(() => document.querySelector('.tools a[href="#cases"] .new')?.textContent === 'New' && document.querySelector('#home .card[href="#cases"] .new') && document.querySelector('.tools a[href="#handles"] .upd')?.textContent === 'Update' && document.querySelector('.tools a[href="#frames"] .upd') && document.querySelector('.tools a[href="#wands"] .new')?.textContent === 'New' && document.querySelector('.tools a[href="#align"] .new')?.textContent === 'New' && document.querySelectorAll('.tools .new').length === 12));
await page.evaluate(() => { for (const g of document.querySelectorAll('.tools .grp.shut .sep')) g.click() });
await page.click('#home .card[href="#cases"]'); await page.waitForTimeout(300);
ok('home: opening a tool shows it and folds the other groups', await shown('#tool-cases') && !await shown('#home') && await ev(() => [...document.querySelectorAll('.tools .grp')].filter(g => g.dataset.g !== 'favs' && g.dataset.g !== 'options').every(g => g.classList.contains('shut') === (g.dataset.g !== 'artwork'))));
ok('home: the New label goes once the tool has been opened', await ev(() => !document.querySelector('.tools a[href="#cases"] .new')) && await ev(() => !!JSON.parse(localStorage.getItem('playforge-seen')).cases));
await page.evaluate(() => { window.__mark = document.querySelector('#tool-cases'); window.__mark.dataset.mark = 'kept' });
await page.click('.tools .homebtn'); await page.waitForTimeout(300); ok('home: the Home button on the rail goes Home', await shown('#home') && !await shown('#tool-cases'));
ok('home: the tool is still there, and Continue lists it', await ev(() => window.__mark.isConnected && window.__mark.dataset.mark === 'kept' && !!document.querySelector('#home .hg:first-of-type .card[href="#cases"] .live')));
await page.click('#home .card[href="#cases"]'); await page.waitForTimeout(300); ok('home: going back to the tool', await shown('#tool-cases'));
await page.keyboard.press('Home'); await page.waitForTimeout(300); ok('home: the Home key goes Home', await shown('#home'));
await page.reload({timeout: 60000}); await ready(); ok('home: the New label stays gone after a reload', await ev(() => !document.querySelector('.tools a[href="#cases"] .new') && !!document.querySelector('.tools a[href="#handles"] .upd')));
// New and Update labels follow the versions in js/whatsnew.js
ok('versions: whatsnew.js matches package.json', await ev(() => WhatsNew.version) === JSON.parse(await readFile(new URL('../package.json', import.meta.url))).version);
await page.evaluate(() => { location.hash = '#handles' }); await page.waitForTimeout(200);
ok('versions: opening a tool clears its Update label, other labels stay', await ev(() => !document.querySelector('.tools a[href="#handles"] .upd') && !!document.querySelector('.tools a[href="#frames"] .upd')));
await ev(() => { WhatsNew.version = '0.99.0'; WhatsNew.tools.handles.updated = '0.99.0'; Home.refresh() });
ok('versions: a later substantial update shows Update again for a tool opened in an older version', await ev(() => document.querySelector('.tools a[href="#handles"] .upd')?.textContent === 'Update'));
await page.evaluate(() => { location.hash = '#home' }); await page.waitForTimeout(100); await page.evaluate(() => { location.hash = '#handles' }); await page.waitForTimeout(200);
ok('versions: and opening it clears that too', await ev(() => !document.querySelector('.tools a[href="#handles"] .upd')));
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('seeded', '1') }); await page.goto(url + '?clean#home', {timeout: 60000}); await ready();
ok('versions: a fresh install shows no labels', await ev(() => !document.querySelector('.new') && localStorage.getItem('playforge-since') === WhatsNew.version));
await page.goto(url, {timeout: 60000}); await ready(); ok('home: starting with no address shows Home', await shown('#home'));
await page.goto(url + '#coins', {timeout: 60000}); await ready();

// favourites and hidden tools: cards on Home, the rail, the Tools page in Settings
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('seeded', '1') }); await page.goto(url + '#home', {timeout: 60000}); await ready();
ok('tools: no Favourites group and no Hidden group by default', await ev(() => document.querySelector('[data-g=favs]').classList.contains('empty') && !document.querySelector('#home .hidg') && !document.querySelector('#home [data-g=favs]')));
await page.click('#home .cw:has(a[href="#stars"]) [data-do=fav]');
ok('tools: a favourite moves to its own group on the rail', await ev(() => !!document.querySelector('[data-g=favs] a[href="#stars"]') && !document.querySelector('[data-g=favs]').classList.contains('empty') && !document.querySelector('[data-g=trinkets] a[href="#stars"]')) && await shown('[data-g=favs] a[href="#stars"]'));
ok('tools: and to a Favourites section at the top of Home, not twice', await ev(() => !!document.querySelector('#home [data-g=favs] a[href="#stars"]') && document.querySelectorAll('#home a.card[href="#stars"]').length === 1 && document.querySelector('#home .hg[data-g=favs]').compareDocumentPosition(document.querySelector('#home .hg[data-g=trinkets]')) & 4));
await page.click('#home .cw:has(a[href="#coins"]) [data-do=hide]');
ok('tools: a hidden tool leaves the rail, and its group stays while other tools are left in it', !await shown('.tools a[href="#coins"]') && await ev(() => !document.querySelector('.tools [data-g=trinkets]').classList.contains('empty') && !!document.querySelector('.tools [data-g=trinkets] a[href="#plaques"]')) );
ok('tools: hidden tools wait in a collapsed group at the bottom of Home', await ev(() => { const d = document.querySelector('#home details.hidg'); return !!d && !d.open && d.matches('#home-body > :last-child') && /Hidden tools \(1\)/.test(d.querySelector('summary').textContent) && !!d.querySelector('a.card[href="#coins"]') }) && !await shown('#home .hidg a.card[href="#coins"]'));
await page.click('#home .hidg summary'); ok('tools: the group opens', await shown('#home .hidg a.card[href="#coins"]'));
await page.click('#home .hidg a.card[href="#coins"]'); await page.waitForTimeout(300);
ok('tools: a hidden tool still opens, and shows on the rail while it is open', await shown('#tool-coins') && await shown('.tools a[href="#coins"]'));
await page.click('.tools a[href="#stars"]'); await page.waitForTimeout(200); ok('tools: it leaves the rail again when you go elsewhere', !await shown('.tools a[href="#coins"]'));
await page.reload({timeout: 60000}); await ready();
ok('tools: the choices are remembered', await ev(() => JSON.stringify(JSON.parse(localStorage.getItem('playforge-tools'))) === '{"fav":["stars"],"hide":["coins"]}' && !!document.querySelector('[data-g=favs] a[href="#stars"]') && document.querySelector('.tools a[href="#coins"]').classList.contains('hid')));
await ev(() => Shell.settings('tools')); ok('tools: Settings has a Tools page listing every tool', await shown('#prefs #pr-tools') && await ev(() => document.querySelectorAll('#pr-tools .tr').length === 21 && /Favourites \(1\)/.test(document.querySelector('#pr-tools').textContent) && /Hidden \(1\)/.test(document.querySelector('#pr-tools').textContent)));
await page.fill('#pr-find', 'fra'); ok('tools: the list can be searched', await ev(() => { const r = [...document.querySelectorAll('#pr-tools .tr b')].map(b => b.textContent); return r.length === 1 && r[0] === 'Frames' }));
await page.click('#pr-tools [data-tfav="frames"]'); ok('tools: a tool is favourited from the list', await ev(() => JSON.parse(localStorage.getItem('playforge-tools')).fav.includes('frames') && !!document.querySelector('[data-g=favs] a[href="#frames"]') && /Favourites \(1\)/.test(document.querySelector('#pr-tools').textContent)) && await shown('#pr-find'));
await page.fill('#pr-find', ''); await page.click('#pr-tools [data-thide="frames"]'); ok('tools: hiding a favourite removes it from the favourites', await ev(() => { const o = JSON.parse(localStorage.getItem('playforge-tools')); return o.hide.includes('frames') && !o.fav.includes('frames') }));
await page.click('[data-act=showall]'); ok('tools: Show all hidden tools', await ev(() => JSON.parse(localStorage.getItem('playforge-tools')).hide.length === 0 && !document.querySelector('.tools a.hid')));
await page.keyboard.press('Escape'); await page.evaluate(() => { location.hash = '#home' }); await page.waitForTimeout(200);
ok('tools: with nothing hidden the hidden group is gone', await ev(() => !document.querySelector('#home .hidg')));
// labels sit on a solid fill
for (const look of ['dark', 'light']) ok(`labels: New and Update have a solid fill in ${look}`, await ev(look => { Prefs.set({theme: look}); const a = document.querySelector('.tools a[href="#cases"]'), r = [];
  for (const c of ['new', 'new upd']) { const i = document.createElement('i'); i.className = c; i.textContent = 'X'; a.append(i); const bg = getComputedStyle(i).backgroundColor; r.push(!/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && !/\/ 0\./.test(bg)); i.remove() } return r.every(Boolean) }, look));
await ev(() => Prefs.set({theme: 'dark'}));
await browser.close(); server.close(); bad.forEach(b => console.log('FAIL', b)); console.log(bad.length ? `${bad.length} problems` : 'The interface passed'); process.exit(bad.length ? 1 : 0);
