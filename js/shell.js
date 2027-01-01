/* Everything around the tools: icons, settings, saved designs, the file menu and keyboard shortcuts.
   Each tool registers itself with Shell.add(), so nothing here knows how a tool works inside. */
/* a design or settings file is a few hundred kilobytes at most: refuse anything far bigger before reading it */
globalThis.smallText = f => { if (f.size > 5e6) throw new Error('That file is too big.'); return f.text() };
globalThis.Icon = (() => {
  const I = {
    stars: '<path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/><path d="M12 12V2.8M12 12l9.2-2.5M12 12l5.7 8.3M12 12l-5.7 8.3M12 12L2.8 9.5"/>',
    coins: '<ellipse cx="12" cy="7" rx="8.5" ry="4"/><path d="M3.5 7v5c0 2.2 3.8 4 8.5 4s8.5-1.8 8.5-4V7M3.5 12v5c0 2.2 3.8 4 8.5 4s8.5-1.8 8.5-4v-5"/>',
    plaques: '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><path d="M12 7l4.3 2.5v5L12 17l-4.3-2.5v-5z"/>',
    frames: '<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="7.5" y="7.5" width="9" height="9"/><path d="M3 3l4.5 4.5M21 3l-4.5 4.5M3 21l4.5-4.5M21 21l-4.5-4.5"/>',
    knives: '<path d="M3.500 20.500l9-9M12.500 11.500l6.500-8c1.500 1.500 2 3 2 4.500l-6.500 6.500zM8.500 15.500l2 2"/><path d="M3 21l2-2"/>',
    art: '<path d="M12 3c2.600 3 6 4 8.500 4-.500 5-2.500 10-8.500 14C6 17 4 12 3.500 7 6 7 9.400 6 12 3z"/><path d="M12 8v9M12 12l3-2M12 14.500l-3-2"/>',
    handles: '<path d="M3 9.500h12c3 0 5.500 1 6 2.500s-.500 2.500-3 2.800L3 14.500z"/><circle cx="6.500" cy="12" r="1.400"/>',
    mount: '<path d="M3.500 6h8v12h-8z"/><circle cx="7.500" cy="9.500" r="1.200"/><circle cx="7.500" cy="14.500" r="1.200"/><path d="M11.500 12h9"/>',
    vessels: '<path d="M9.500 3h5v4.500c0 1.500 4 2.500 4 7.500v4.500a1.500 1.500 0 0 1-1.500 1.500h-10a1.500 1.500 0 0 1-1.500-1.500V15c0-5 4-6 4-7.500zM9 3h6M7 14.500h10"/>',
    bases: '<path d="M4 20.500h16M6 20.500l1.500-4.500h9l1.500 4.500M9 16l-.500-3.500h7L15 16"/><circle cx="12" cy="7.500" r="3.500"/>',
    wands: '<path d="M4 20L15 9M14 3.500l1 2.200 2.200 1-2.200 1-1 2.200-1-2.200-2.200-1 2.200-1zM19 12l.7 1.300 1.300.7-1.300.7-.7 1.300-.7-1.300-1.300-.7 1.300-.7z"/>',
    beads: '<circle cx="6" cy="6" r="2.1"/><circle cx="12" cy="6" r="2.1"/><circle cx="18" cy="6" r="2.1"/><circle cx="6" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="18" cy="12" r="2.1"/><circle cx="6" cy="18" r="2.1"/><circle cx="12" cy="18" r="2.1"/><circle cx="18" cy="18" r="2.1"/>',
    trace: '<path d="M3.500 18c3.500-11 6.500-11 8.500-5.500s5 3.500 8.500-7"/><rect x="2" y="16.500" width="3.500" height="3.500"/><rect x="18.500" y="4.500" width="3.500" height="3.500"/>',
    svg3d: '<path d="M12 3.500L20 15H4z"/><path d="M4 15v3.500h16V15"/><path d="M12 3.500v8"/>',
    crafting: '<ellipse cx="7" cy="7" rx="3.500" ry="3" transform="rotate(-45 7 7)"/><path d="M9.500 9.500L19 19M12 6l4-2M20 4L9 15"/>',
    thermo: '<path d="M3 19.500h18M5 19.500c0-8.500 3.200-12.500 7-12.500s7 4 7 12.500M9 19.500c0-4.500 1.200-7 3-7s3 2.500 3 7M12 3.500v2"/>',
    stamps: '<path d="M9.500 3h5v5.500c0 1.800 3.500 2.200 3.500 5.500v1H6v-1c0-3.300 3.500-3.700 3.500-5.500zM4 18.500h16V21H4z"/>',
    illusions: '<path d="M4 4h16v16H4zM8 8h8v8H8zM11 11h2v2h-2z"/>',
    sewing: '<path d="M6 3h12l2 5-3 13H7L4 8z"/><path d="M8.500 10h7M8.500 14h7" stroke-dasharray="2 2"/>',
    align: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9M7.500 15.500l4.500 2.500 4.500-2.500"/>',
    orient: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500"/><circle cx="12" cy="12" r="2"/>',
    suggest: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    cases: '<path d="M5 21h14M6 21V9.500h12V21M7 9.500l1-5h8l1 5M9 12v6M15 12v6"/>',
    textures: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v6M15 9v6M9 15v6"/>',
    model: '<circle cx="12" cy="6" r="3"/><path d="M8 21l1.500-9h5l1.500 9zM6 21h12"/>',
    anchor: '<path d="M3.500 5h17v4h-17zM6 9v5M18 9v5"/><circle cx="6" cy="17" r="1.600"/><circle cx="18" cy="17" r="1.600"/>',
    hang: '<path d="M12 3.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 7.500v3M5 20.500l7-10 7 10z"/>',
    stand: '<path d="M6 3.500h12v11H6zM12 14.500l5 6M9 20.500h9"/>',
    loose: '<path d="M4 8h6M14 16h6M10 8l4 8"/><circle cx="4" cy="8" r="1.500"/><circle cx="20" cy="16" r="1.500"/>',
    match: '<circle cx="9" cy="10" r="6"/><circle cx="15" cy="14" r="6"/>',
    filaments: '<circle cx="11" cy="12" r="8.5"/><circle cx="11" cy="12" r="3"/><path d="M11 6.5a5.5 5.5 0 0 1 5.5 5.5M19.5 12v6.5a2 2 0 0 0 2 2"/>',
    settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
    star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800-5.200-2.800-5.200 2.800 1-5.800L3.500 9.700l5.900-.8z"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
    chev: '<path d="M6 9l6 6 6-6"/>', hints: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 1.9M12 17v.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M20.5 14.3A8.7 8.7 0 0 1 9.7 3.5a8.7 8.7 0 1 0 10.8 10.8z"/>',
    start: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M17 13.5v7M13.5 17h7"/>',
    size: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21z"/><path d="M7 12.5l2 2M10 9.5l1.5 1.5M13 6.5l2 2"/>',
    rim: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/>',
    layers: '<path d="M12 3l9 4.8-9 4.8-9-4.8z"/><path d="M3 12.2l9 4.8 9-4.8M3 16.4l9 4.8 9-4.8"/>',
    colours: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.6-1-2.7 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><path d="M7.5 12v.01M9.5 7.8v.01M14.3 7.3v.01"/>',
    print: '<path d="M4 3v18M20 3v18M4 6h16M9 6v3.5h6V6M12 9.5V12"/><path d="M8 18h8v-3H8zM4 21h16"/>',
    fit: '<path d="M4 7h5a2.2 2.2 0 1 1 4 0h5v4.2a2.2 2.2 0 1 0 0 4V20H4z"/>',
    printer: '<rect x="3.5" y="3" width="17" height="18" rx="2"/><path d="M7 7h10v8H7zM7 18h3M12 7v3M10.8 10h2.4L12 11.6z"/>',
    light: '<path d="M9 17.5h6M10 20.5h4M8.8 14.5a6 6 0 1 1 6.4 0c-.6.4-.7 1-.7 1.5h-5c0-.5-.1-1.1-.7-1.5z"/>',
    picture: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M3.5 18l5.5-5 3.5 3 3.5-4 4.5 5"/>',
    profile: '<path d="M3 20h18v-7c-3 0-3.2-2.2-5-4.6C14.500 6.300 13 5 10.500 5c-2.500 0-3 2-3 3.500S6 11 3 11z"/>',
    leaf: '<path d="M5 19C4 10 9 4.500 20 4c.5 10-4.500 16-13 14.500"/><path d="M4 21c2.500-6 6-9 10.500-11.500"/>',
    shape: '<path d="M12 3L21 20H3z"/><path d="M12 3v17"/>',
    tree: '<path d="M12 6.500L7.500 12H10l-4.500 5.500h13L14 12h2.500zM12 17.500V21M12 2.500v2M10.800 3.500h2.400"/>',
    fold: '<path d="M3.500 5.500L12 8.500v12l-8.500-3zM20.500 5.500L12 8.500v12l8.500-3z"/>',
    undo: '<path d="M8.500 5L4 9.500 8.500 14"/><path d="M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>', redo: '<path d="M15.500 5L20 9.500 15.500 14"/><path d="M20 9.500H10a5.500 5.500 0 0 0 0 11h3"/>',
    file: '<path d="M3.500 18.500v-13h6l2 2.500h9v10.500z"/>', save: '<path d="M12 3.500V15M7.500 11l4.500 4.500 4.500-4.500M4 20.500h16"/>', open: '<path d="M12 15.500V4M7.500 8L12 3.500 16.500 8M4 20.500h16"/>',
    reset: '<path d="M4 4.500v5h5"/><path d="M4.500 9.500A8.300 8.300 0 1 1 4 14"/>', home: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path d="M12 8.500l3 1.700v3.600l-3 1.700-3-1.700v-3.600z"/>',
    camera: '<path d="M3 8h4l1.500-2.500h7L17 8h4v11.500H3z"/><circle cx="12" cy="13.300" r="3.500"/>', strip: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 14.500h18M9 14.500V20M15 14.500V20"/>', panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9.500 4v16"/>',
    chat: '<path d="M4 5h16v11H11l-4.500 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', bin: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.500 11v5.500M13.500 11v5.500"/>', keys: '<rect x="2.500" y="6" width="19" height="12.500" rx="2"/><path d="M6.500 10v.01M10 10v.01M14 10v.01M17.500 10v.01M8 14.500h8"/>', look: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'};
  const same = {closure: 'fit', walls: 'rim', measure: 'size', joint: 'fold', build: 'fit', deco: 'leaf', scab: 'anchor', grip: 'size', curve: 'profile', comfort: 'leaf', strength: 'layers', style: 'shape', loose: 'loose', edges: 'anchor', fold: 'fold', match: 'match', hang: 'hang', stand: 'stand', artwork: 'layers', faces: 'layers', insert: 'plaques', ins: 'layers', frame: 'frames', frm: 'layers', orn: 'leaf', parts: 'fit', 'Start': 'start', 'Points': 'stars', 'Shape': 'shape', 'Treetop and openings': 'tree', 'Print': 'print', 'Fold and glue guide': 'fold', 'Colours': 'colours', 'Printer': 'printer'};
  return n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[same[n] || n] || I.start}</svg>` })();

/* ---------- settings ---------- */
globalThis.Prefs = (() => {
  const K = 'playforge-settings', DEF = {theme: 'dark', accent: 'tool', size: '1', backdrop: 'auto', strip: true, format: 'mf3', printer: 'centauri', bedX: 256, bedY: 256, bedZ: 256, price: 0, currency: ''}, subs = new Set(), root = document.documentElement;
  const OK = {theme: ['dark', 'light', 'auto'], accent: ['tool', 'orange', 'gold', 'teal', 'blue', 'red', 'pink'], size: ['1', '1.1', '1.2'], backdrop: ['auto', 'light', 'grey', 'dark'], format: ['stl', 'step', 'mf3']};
  const clean = o => { const p = {...DEF}; for (const k in DEF) if (o && typeof o[k] === typeof DEF[k] && (!OK[k] || OK[k].includes(o[k])) && (typeof o[k] !== 'number' || Number.isFinite(o[k]))) p[k] = o[k]; for (const [k, a, b] of [['bedX', 100, 500], ['bedY', 100, 500], ['bedZ', 100, 500], ['price', 0, 1e5]]) p[k] = Math.min(b, Math.max(a, p[k])); p.currency = p.currency.slice(0, 6); return p };
  let v = clean(); try { v = clean(JSON.parse(localStorage.getItem(K))) } catch (e) {}
  const dark = () => v.theme === 'dark' || v.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches;
  const apply = () => { root.dataset.look = v.theme; root.dataset.accent = v.accent; root.dataset.backdrop = v.backdrop; document.body.style.setProperty('--ui', v.size); document.body.classList.toggle('nostrip', !v.strip); subs.forEach(f => f()) };
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (v.theme === 'auto') apply() });
  return {get v() { return v }, get bed() { return {bedX: v.bedX, bedY: v.bedY, bedZ: v.bedZ} }, dark, apply, onChange: f => subs.add(f), set(o) { v = clean({...v, ...o}); try { localStorage.setItem(K, JSON.stringify(v)) } catch (e) {} apply() }} })();

/* ---------- the tools and what surrounds them ---------- */
globalThis.Shell = (() => {
  const $ = id => document.getElementById(id), T = {}, TOOLS = ['stars', 'coins', 'plaques', 'frames', 'art', 'handles', 'knives', 'vessels', 'bases', 'cases', 'wands', 'align', 'beads', 'crafting', 'trace', 'svg3d', 'stamps', 'thermo', 'sewing', 'illusions', 'filaments'], tool = () => document.body.dataset.tool, now = () => T[tool()];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), btn = (sh, icon, label, key) => `<button class="ib" data-sh="${sh}" aria-label="${label}" title="${label}${key ? ` (${key})` : ''}">${Icon(icon)}</button>`;
  const probe = document.createElement('i'); probe.hidden = true;
  // the colour a CSS variable has right now in the preview, for the 3D scenes
  const color = (n, el) => { (el || document.body).append(probe); probe.style.color = `var(${n})`; const c = getComputedStyle(probe).color; probe.remove(); return c };

  function add(name, h) {
    T[name] = h; const r = h.root = $('tool-' + name), tabs = r.querySelector('.tabs');
    if (h.embed) { draw(); return }       // a page shown whole, such as SVG 3D: it has its own controls
    r.querySelector('.top').insertAdjacentHTML('afterend', `<div class="phase" role="group" aria-label="Panel"><button data-phase="design">${Icon('shape')}Design</button><button data-phase="print">${Icon('print')}Print</button></div>`);
    tabs.insertAdjacentHTML('beforeend', `<span class="cost"></span><span class="sp1"></span>${btn('home', 'home', 'Reset the view', 'R')}${btn('camera', 'camera', 'Save a picture')}${btn('strip', 'strip', 'Small views')}`);
    draw(); tell(name) }
  // called by a tool after every rebuild
  function tell(name) { const h = T[name]; if (!h || h.embed) return; const g = h.vol() * .00124, p = Prefs.v.price, e = h.root.querySelector('.cost'), c = g * p / 1000; e.textContent = p && g ? `${c.toFixed(c < 10 ? 2 : 0)} ${Prefs.v.currency}`.trim() : ''; e.title = 'Filament cost at the weight shown, before purge and supports' }
  function phase(p) { document.body.dataset.phase = p; document.querySelectorAll('[data-phase]').forEach(b => { if (b !== document.body) b.setAttribute('aria-pressed', b.dataset.phase === p) }) }
  function draw() {
    phase(document.body.dataset.phase || 'design'); const d = Prefs.dark(); sys.querySelector('[data-do=theme]').innerHTML = `${Icon(d ? 'sun' : 'moon')}${d ? 'Light mode' : 'Dark mode'}<kbd>T</kbd>`;
    document.querySelectorAll('.exp .row button').forEach(b => { const f = b.id.split('-').pop(); if (!/^(stl|step|mf3)$/.test(f)) return; const  fav = f === (b.parentNode.querySelector('[id$=mf3]').hidden && Prefs.v.format === 'mf3' ? 'stl' : Prefs.v.format), l = {stl: 'STL', step: 'STEP', mf3: '3MF'}[f]; b.classList.toggle('fav', fav); b.textContent = fav ? 'Export ' + l : l; b.setAttribute('aria-label', 'Export ' + l) });
    document.querySelectorAll('[data-sh=strip]').forEach(b => b.setAttribute('aria-pressed', Prefs.v.strip)); document.querySelectorAll('[data-sh=panel]').forEach(b => b.setAttribute('aria-pressed', !document.body.classList.contains('nopanel')));
    for (const k in T) { tell(k); if (!T[k].root.hidden) T[k].draw() } }
  Prefs.onChange(draw);

  /* pictures of the 3D view */
  const picture = h => { if (!h.root.querySelector('.v3d').classList.contains('on')) h.root.querySelector('.tabs [data-v]').click(); return h.canvas() };
  const small = h => { try { const c = picture(h), o = document.createElement('canvas'), W = o.width = 320, H = o.height = 240, s = Math.min(W / c.width, H / c.height) * 1.12; o.getContext('2d').drawImage(c, (W - c.width * s) / 2, (H - c.height * s) / 2, c.width * s, c.height * s); return o.toDataURL('image/webp', .8) } catch (e) { return '' } };
  const shoot = h => { if (h.shoot) return h.shoot(); const c = picture(h); if (!c || !c.width) return h.say('There is no 3D view to save.'); c.toBlob(b => b.arrayBuffer().then(a => h.save(h.base() + '.png', new Uint8Array(a)))) };

  /* ---------- my designs: one shelf per tool, kept in this browser ---------- */
  const KD = 'playforge-designs'; let shelf = [], gone = null; try { shelf = (JSON.parse(localStorage.getItem(KD)) || []).filter(q => q && q.name && typeof q.json === 'string' && TOOLS.includes(q.tool)) } catch (e) {}
  const keep = () => { try { localStorage.setItem(KD, JSON.stringify(shelf)); return true } catch (e) { return false } }, id = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // presets saved with the coin maker before this shelf existed; the old list is left where it was
  try { if (!localStorage.getItem('playforge-coins-moved')) { for (const m of JSON.parse(localStorage.getItem('coin-maker-mine')) || []) if (m && m.name && typeof m.json === 'string') shelf.push({id: id(), tool: 'coins', name: String(m.name), json: m.json, img: '', at: +m.at || Date.now()}); if (keep()) localStorage.setItem('playforge-coins-moved', '1') } } catch (e) {}
  const sd = document.createElement('dialog'); sd.id = 'shelf'; sd.setAttribute('aria-labelledby', 'sh-t'); document.body.append(sd);
  function shelfDraw(msg) { const L = shelf.filter(q => q.tool === tool()).sort((a, b) => b.at - a.at), nm = $('sh-n')?.value || '';
    sd.innerHTML = `<div class="dh"><h2 id="sh-t">${Icon('file')}My designs</h2><button class="ib" data-x aria-label="Close">${Icon('close')}</button></div><form class="two"><input class="txt" id="sh-n" maxlength="40" placeholder="Name this design" aria-label="Design name"><button class="wide go">Save design</button></form><p class="none" role="status">${msg ? esc(msg) : L.length ? '' : 'Nothing saved for this tool yet. Name the design you have open to keep it here.'}${gone ? ' <button class="wide" data-back>Undo</button>' : ''}</p><ul>${L.map(q => `<li><button data-load="${q.id}" aria-label="Open ${esc(q.name)}">${/^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(q.img) ? `<img src="${q.img}" alt="">` : '<span class="noimg"></span>'}<b>${esc(q.name)}</b></button><div><span>${new Date(q.at).toLocaleDateString()}</span><button class="ib" data-drop="${q.id}" aria-label="Delete ${esc(q.name)}">${Icon('bin')}</button></div></li>`).join('')}</ul>`; $('sh-n').value = nm; $('sh-n').focus() }
  const designs = () => { if (!now()) return; gone = null; shelfDraw(); if (!sd.open) sd.showModal(); $('sh-n').focus() };
  sd.addEventListener('submit', e => { e.preventDefault(); const h = now(), name = $('sh-n').value.trim(); if (!name) return shelfDraw('Give the design a name first.'); const old = shelf.find(q => q.tool === tool() && q.name === name), was = shelf, q = {id: old ? old.id : id(), tool: tool(), name, json: h.json(), img: small(h), at: Date.now()};
    shelf = [...shelf.filter(x => x !== old), q]; gone = null; if (!keep()) { shelf = was; return shelfDraw('This browser is out of space. Use Save to a file instead, or delete some designs.') } $('sh-n').value = ''; shelfDraw(`${old ? 'Replaced' : 'Saved'} ${name}`) });
  sd.addEventListener('click', e => { if (e.target === sd) return sd.close(); const b = e.target.closest('button'); if (!b) return; if ('x' in b.dataset) return sd.close();
    if (b.dataset.load) { const q = shelf.find(q => q.id === b.dataset.load); sd.close(); try { now().load(JSON.parse(q.json)); now().say(`Opened ${q.name}`) } catch (x) { now().say('That design could not be opened.') } }
    if (b.dataset.drop) { gone = shelf.find(q => q.id === b.dataset.drop); shelf = shelf.filter(q => q !== gone); keep(); shelfDraw(`Deleted ${gone.name}`) }
    if ('back' in b.dataset) { const q = gone; shelf.push(q); gone = null; keep(); shelfDraw(`${q.name} is back`) } });

  /* ---------- file menu ---------- */
  const menu = document.createElement('div'); menu.className = 'menu'; menu.popover = 'auto'; document.body.append(menu);
  const item = (a, i, l, k) => `<button data-do="${a}">${Icon(i)}${l}${k ? `<kbd>${k}</kbd>` : ''}</button>`;
  menu.innerHTML = item('designs', 'start', 'My designs', 'Ctrl S') + '<hr>' + item('save', 'save', 'Save to a file') + item('open', 'open', 'Open a file', 'Ctrl O') + '<hr>' + item('artlib', 'picture', 'Art library') + item('reset', 'reset', 'Start over');
  const files = {artlib: () => ArtLib.open(), designs, save: () => { const h = now(); h.save(h.base() + '.json', h.json()) }, open: () => now().openFile(), reset: () => { now().reset(); now().say('Started over. Undo brings your design back.') }};
  menu.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { menu.hidePopover(); files[b.dataset.do]() } });

  /* ---------- settings window ---------- */
  const PR = {centauri: ['Elegoo Centauri Carbon', 256, 256, 256], bambu: ['Bambu Lab P1, X1 or A1', 256, 256, 256], a1m: ['Bambu Lab A1 mini', 180, 180, 180], mk4: ['Prusa MK4', 250, 210, 220], mini: ['Prusa MINI', 180, 180, 180], ender: ['Creality Ender 3', 220, 220, 250], own: ['Another printer']};
  const pd = document.createElement('dialog'); pd.id = 'prefs'; pd.setAttribute('aria-labelledby', 'pr-t'); document.body.append(pd); let page = 'look', sure = false, note = '';
  const seg = (k, label, o, v = Prefs.v[k]) => `<div class="seg"><span>${label}</span><div>${o.map(([a, l, off]) => `<button data-set="${k}" data-val="${a}" aria-pressed="${String(v) === a}" ${off ? 'disabled title="Needs a wider window"' : ''}>${l}</button>`).join('')}</div></div>`;
  const chk = (k, l, v) => `<label class="chk">${l}<input type="checkbox" data-set="${k}" ${v ? 'checked' : ''}></label>`, num = (k, l, a, b, u, s = 1) => `<div class="r"><label for="pr-${k}">${l}</label><span class="num"><input type="number" id="pr-${k}" data-set="${k}" min="${a}" max="${b}" step="${s}" value="${Prefs.v[k]}">${u}</span></div>`;
  const ACC = [['tool', 'conic-gradient(var(--stars) 0 20%,var(--frames) 0 40%,var(--coins) 0 60%,var(--filaments) 0 80%,var(--plaques) 0)', 'A colour for each tool'], ['orange', 'var(--stars)', 'Orange'], ['gold', 'var(--frames)', 'Gold'], ['teal', 'var(--coins)', 'Teal'], ['blue', 'light-dark(#1d5fae,#7db8f5)', 'Blue'], ['red', 'var(--plaques)', 'Red'], ['pink', 'var(--filaments)', 'Pink']];
  const PAGES = {
    look: ['look', 'Appearance', () => seg('theme', 'Theme', [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Same as computer']]) + `<div class="seg"><span>Accent colour</span></div><div class="sw">${ACC.map(([k, c, l]) => `<button data-set="accent" data-val="${k}" style="background:${c}" aria-pressed="${Prefs.v.accent === k}" aria-label="${l}" title="${l}"></button>`).join('')}</div>`
      + seg('size', 'Text size in the panels', [['1', 'Normal'], ['1.1', 'Large'], ['1.2', 'Larger']]) + seg('cols', 'Panel columns', [['auto', 'Automatic'], ['1', '1'], ['2', '2', Panels.most < 2], ['3', '3', Panels.most < 3]], Panels.want) + chk('hints', 'Show explanations under the settings', Panels.hints)],
    view: ['picture', 'Preview', () => seg('backdrop', 'Background', [['auto', 'Same as theme'], ['light', 'Light'], ['grey', 'Grey'], ['dark', 'Dark']]) + '<p>Pick light for dark filaments and dark for light ones.</p>' + chk('strip', 'Show the small views under the preview', Prefs.v.strip) + chk('shine', 'Show how shiny the filament is', document.querySelector('.shine:not(.lit) input').checked)],
    printer: ['printer', 'Printer and cost', () => `<label class="pick"><span>Printer</span><select data-set="printer">${Object.entries(PR).map(([k, p]) => `<option value="${k}" ${Prefs.v.printer === k ? 'selected' : ''}>${p[0]}</option>`).join('')}</select></label>` + num('bedX', 'Bed width', 100, 500, 'mm') + num('bedY', 'Bed depth', 100, 500, 'mm') + num('bedZ', 'Print height', 100, 500, 'mm')
      + '<p>Changing these updates all the tools at once. You can still set another bed for one design under Print.</p>' + num('price', 'Filament price per kg', 0, 1e5, '', .01) + `<div class="r"><label for="pr-currency">Currency</label><input class="txt" id="pr-currency" data-set="currency" maxlength="6" value="${esc(Prefs.v.currency)}" placeholder="kr, €, $"></div><p>With a price, the cost shows beside the weight. 0 turns it off.</p>`],
    files: ['file', 'Files and backup', () => seg('format', 'Main export button', [['mf3', '3MF'], ['stl', 'STL'], ['step', 'STEP']]) + '<p>3MF keeps the parts and their names together for OrcaSlicer. The other two stay beside it.</p><div class="seg"><span>Backup</span></div><p>One file with your designs, filaments, profiles and settings. They are stored only in this browser, so save a copy now and then.</p>'
      + `<div class="add"><button data-act="backup">Save a backup</button><button data-act="restore">Restore a backup</button></div><div class="seg"><span>Clear</span></div><p>Removes everything PLAyForge has stored in this browser. This cannot be undone.</p><div class="add"><button data-act="clear">${sure ? 'Yes, delete everything' : 'Delete everything'}</button></div><p role="status">${esc(note)}</p>`],
    tools: ['start', 'Tools', () => `<p>Favourites go first, in the side bar and on Home. Hidden tools leave the side bar and wait in a folded group at the bottom of Home, so you can still open them.</p><input class="txt" id="pr-find" type="search" placeholder="Search the tools" aria-label="Search the tools" value="${esc(tq)}"><div class="tl" id="pr-tools">${toolRows()}</div><div class="add"><button data-act="showall">Show all hidden tools</button></div>`],
    keys: ['keys', 'Shortcuts', () => `<table class="keys">${[['Undo', 'Ctrl', 'Z'], ['Redo', 'Ctrl', 'Y'], ['My designs', 'Ctrl', 'S'], ['Open a file', 'Ctrl', 'O'], ['Export', 'Ctrl', 'E'], ['Switch view', '1', '–', '5'], ['Switch tool', 'Shift', '1', '–', '9', '0'], ['Design or Print', 'P'], ['Reset the view', 'R'], ['Hide or show the panel', 'H'], ['Home screen', 'Home'], ['Dark or light', 'T'], ['Settings', ','], ['This list', '?']].map(([l, ...k]) => `<tr><td>${l}</td><td>${k.map(x => x === '–' ? ' to' : `<kbd>${x}</kbd>`).join('')}</td></tr>`).join('')}</table>`]};
  /* the Tools page: every tool in a searchable list, split into favourites, the rest and hidden */
  let tq = '';
  const toolRows = () => { const q = tq.trim().toLowerCase(), L = MyTools.all().filter(t => !q || `${t.name} ${t.desc} ${t.gname}`.toLowerCase().includes(q)), row = t => `<div class="tr" data-tc="${t.id}"><span class="ti">${t.icon}</span><span class="tn"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></span><button class="ib" data-tfav="${t.id}" aria-pressed="${t.state === 'fav'}" aria-label="${t.state === 'fav' ? 'Remove ' + t.name + ' from favourites' : 'Add ' + t.name + ' to favourites'}" title="Favourite">${Icon('star')}</button><button class="ib" data-thide="${t.id}" aria-pressed="${t.state === 'hide'}" aria-label="${t.state === 'hide' ? 'Show ' + t.name + ' again' : 'Hide ' + t.name}" title="${t.state === 'hide' ? 'Show again' : 'Hide'}">${Icon(t.state === 'hide' ? 'eye' : 'eyeoff')}</button></div>`,
    sec = (h, f, ord) => { const x = L.filter(f); if (ord) x.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)); return x.length ? `<h3>${h} (${x.length})</h3>${x.map(row).join('')}` : '' };
    return (sec('Favourites', t => t.state === 'fav', MyTools.favs) + sec('Tools', t => !t.state) + sec('Hidden', t => t.state === 'hide')) || `<p role="status">No tool matches “${esc(tq)}”.</p>` };
  const toolsDraw = f => { $('pr-tools').innerHTML = toolRows(); if (f) pd.querySelector(f)?.focus() };
  function prefsDraw() { const y = pd.querySelector('.pp')?.scrollTop || 0, f = document.activeElement?.id;
    pd.innerHTML = `<div class="dh"><h2 id="pr-t">${Icon('settings')}Settings</h2><button class="ib" data-x aria-label="Close">${Icon('close')}</button></div><div class="pb"><div class="pn">${Object.entries(PAGES).map(([k, p]) => `<button data-page="${k}" aria-pressed="${k === page}">${Icon(p[0])}${p[1]}</button>`).join('')}</div><div class="pp">${PAGES[page][2]()}</div></div>`; pd.querySelector('.pp').scrollTop = y; if (f && $(f)) $(f).focus() }
  const settings = p => { page = p || page; sure = false; note = ''; if (p !== 'tools') tq = ''; prefsDraw(); if (!pd.open) pd.showModal() };
  const beds = () => { for (const k in T) T[k].bed(Prefs.bed) };
  function change(k, v) {
    if (k === 'cols') Panels.setCols(v); else if (k === 'hints') Panels.setHints(v); else if (k === 'shine') document.querySelector('.shine:not(.lit) input').click();
    else if (k === 'printer') { const p = PR[v]; Prefs.set({printer: v, ...(p[1] ? {bedX: p[1], bedY: p[2], bedZ: p[3]} : {})}); if (p[1]) beds() }
    else if (/^bed/.test(k)) { Prefs.set({[k]: v, printer: 'own'}); beds() } else Prefs.set({[k]: v}); prefsDraw() }
  pd.addEventListener('click', e => { if (e.target === pd) return pd.close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('x' in d) return pd.close(); if (d.page) return settings(d.page); if (d.set) return change(d.set, d.val);
    if (d.tfav || d.thide) { MyTools.toggle(d.tfav || d.thide, d.tfav ? 'fav' : 'hide'); return toolsDraw(`[data-t${d.tfav ? 'fav' : 'hide'}="${d.tfav || d.thide}"]`) } if (d.act === 'showall') { MyTools.showAll(); return toolsDraw() }
    if (d.act === 'backup') { const data = {}; for (const k of mineKeys()) data[k] = localStorage.getItem(k); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({app: 'PLAyForge', version: 1, saved: new Date().toISOString(), data}, null, 1)])); a.download = `playforge-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); note = 'Backup saved.'; prefsDraw() }
    if (d.act === 'restore') bf.click();
    if (d.act === 'clear') { if (!sure) { sure = true; return prefsDraw() } mineKeys().forEach(k => localStorage.removeItem(k)); leave() } });
  pd.addEventListener('input', e => { if (e.target.id === 'pr-find') { tq = e.target.value; toolsDraw() } });
  pd.addEventListener('change', e => { const t = e.target, k = t.dataset.set; if (!k) return; if (t.type === 'checkbox') return change(k, t.checked); if (t.type === 'number') { const v = parseFloat(t.value); return Number.isFinite(v) ? change(k, v) : prefsDraw() } change(k, t.value) });
  const mineKeys = () => Object.keys(localStorage).filter(k => /^(playforge-|maker-|svg3d\.|(star|coin|plaque|frame|art|handle|knife|vessel|base|case|wand|align)-maker)/.test(k)), leave = () => { Shell.leaving = true; location.reload() };
  const bf = document.createElement('input'); bf.type = 'file'; bf.accept = '.json'; bf.hidden = true; bf.id = 'backup-file'; document.body.append(bf);
  bf.onchange = async () => { const f = bf.files[0]; bf.value = ''; if (!f) return; const was = {}; let o;
    try { o = JSON.parse(await smallText(f)); if (o.app !== 'PLAyForge' || !o.data || typeof o.data !== 'object') throw 0 } catch (e) { note = 'That file is not a PLAyForge backup.'; return prefsDraw() }
    for (const k of mineKeys()) was[k] = localStorage.getItem(k);
    try { mineKeys().forEach(k => localStorage.removeItem(k)); for (const k in o.data) if (/^(playforge-|maker-|svg3d\.|(star|coin|plaque|frame|art|handle|knife|vessel|base|case|wand|align)-maker)/.test(k) && typeof o.data[k] === 'string') localStorage.setItem(k, o.data[k]); leave() }
    catch (e) { mineKeys().forEach(k => localStorage.removeItem(k)); for (const k in was) localStorage.setItem(k, was[k]); note = 'The backup did not fit in this browser. Nothing was changed.'; prefsDraw() } };

  /* ---------- buttons and keys ---------- */
  const flip = () => Prefs.set({theme: Prefs.dark() ? 'light' : 'dark'}), panel = () => { document.body.classList.toggle('nopanel'); draw() };
  /* the PLAyForge menu on the logo: settings, light or dark, close */
  const sys = document.createElement('div'); sys.className = 'menu'; sys.popover = 'auto'; document.body.append(sys);
  const app = /Electron\//.test(navigator.userAgent); // Close only makes sense in the installed program, not in a browser tab
  sys.innerHTML = item('settings', 'settings', 'Settings', ',') + `<button data-do="theme"></button>` + item('keys', 'keys', 'Shortcuts', '?') + item('feedback', 'chat', 'Send feedback') + (app ? '<hr>' + item('close', 'close', 'Close PLAyForge') : '');
  sys.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sys.hidePopover(); ({settings: () => settings(), theme: flip, keys: () => settings('keys'), feedback: () => Feedback.open(), close: () => window.close()})[b.dataset.do]() });
  $('sys').onclick = () => { if (sys.matches(':popover-open')) return sys.hidePopover(); sys.showPopover(); const r = $('sys').getBoundingClientRect(), tall = innerWidth < 761; sys.style.left = Math.max(8, tall ? r.left : r.left) + 'px'; sys.style.top = tall ? Math.max(8, r.top - sys.offsetHeight - 6) + 'px' : r.bottom + 6 + 'px' };
  /* tool groups on the rail fold away; the choice is kept */
  const KR = 'playforge-rail'; let shut = []; try { shut = JSON.parse(localStorage.getItem(KR)) || [] } catch (e) {}
  const fold = () => document.querySelectorAll('.tools .grp').forEach(g => { const c = shut.includes(g.dataset.g); g.classList.toggle('shut', c); g.querySelector('.sep').setAttribute('aria-expanded', !c) }); fold();
  document.querySelector('.tools .list').addEventListener('click', e => { const b = e.target.closest('.sep'); if (!b) return; const g = b.parentNode.dataset.g; shut = shut.includes(g) ? shut.filter(x => x !== g) : [...shut, g]; try { localStorage.setItem(KR, JSON.stringify(shut)) } catch (x) {} fold() });
  document.addEventListener('click', e => { const b = e.target.closest('[data-sh],button[data-phase]'); if (!b) return; if (b.dataset.phase) return phase(b.dataset.phase); const h = now(), s = b.dataset.sh;
    if (s === 'home') h.home(); if (s === 'camera') shoot(h); if (s === 'strip') Prefs.set({strip: !Prefs.v.strip}); if (s === 'panel') panel(); if (s === 'undo') h.undo(); if (s === 'redo') h.redo();
    if (s === 'file') { menu.showPopover(); const r = b.getBoundingClientRect(); menu.style.left = Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.right - menu.offsetWidth)) + 'px'; menu.style.top = r.bottom + 6 + 'px' } });
  addEventListener('keydown', e => { if (document.querySelector('dialog[open]')) return; const t = e.target, typing = t.matches && t.matches('textarea,select,input:not([type=checkbox]):not([type=range]):not([type=color])'), c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), h = now(); let f = null;
    if (c && !e.altKey) { if (h) f = {s: designs, o: files.open, e: () => h.root.querySelector('.exp .fav')?.click(), ...(typing ? {} : {z: () => e.shiftKey ? h.redo() : h.undo(), y: h.redo})}[k] }
    else if (!typing && !e.altKey) { const n = /^Digit([0-9])$/.exec(e.code); if (n && e.shiftKey) f = () => location.hash = '#' + TOOLS[(n[1] - 1 + 10) % 10]; else if (n && h) f = () => h.root.querySelectorAll('.tabs [data-v]')[n[1] - 1]?.click();
      else f = {',': () => settings(), '?': () => settings('keys'), t: flip, ...(h ? {r: h.home, h: panel, p: () => phase(document.body.dataset.phase === 'print' ? 'design' : 'print')} : {})}[k] }
    if (f) { e.preventDefault(); f() } });
  document.querySelectorAll('[data-icon]').forEach(e => e.insertAdjacentHTML('afterbegin', Icon(e.dataset.icon)));
  Prefs.apply();
  return {add, tell, color, settings, designs, leaving: false} })();
