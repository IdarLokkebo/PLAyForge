/* The art library and "Send to".
   The library keeps SVG drawings in this browser (`playforge-art`), so every tool can pick from the same ones.
   Any tool that takes an SVG registers as a target with ArtLib.target(); Send to then opens that tool with the drawing.
   Every "Add SVG" or "Choose an SVG" button of the tools (a hidden file input with an id ending in -svg) offers the library first. */
globalThis.ArtLib = (() => {
  const K = 'playforge-art', MAX_ONE = 1.5e6, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const uid = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const isSvg = t => typeof t === 'string' && /<svg[\s>]/i.test(t) && t.length < MAX_ONE;
  let items = []; try { items = (JSON.parse(localStorage.getItem(K)) || []).filter(q => q && q.id && q.name && isSvg(q.svg)) } catch (e) {}
  const keep = () => { try { localStorage.setItem(K, JSON.stringify(items)); return true } catch (e) { return false } };
  const thumb = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const clean = n => String(n || 'Drawing').replace(/\.svg$/i, '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 50) || 'Drawing';
  const subs = new Set();

  /* ---------- the store ---------- */
  function add({name, svg, from}) {
    if (!isSvg(svg)) throw new Error('That is not an SVG drawing, or it is too big (over 1.5 MB).');
    name = clean(name); const was = items, same = items.find(q => q.svg === svg);
    if (same) return same;
    const q = {id: uid(), name, svg, from: String(from || '').slice(0, 20), at: Date.now()};
    items = [q, ...items];
    if (!keep()) { items = was; throw new Error('This browser is out of space. Delete some drawings from the library first.') }
    subs.forEach(f => f()); return q }
  const remove = id => { const q = items.find(x => x.id === id); if (!q) return null; items = items.filter(x => x !== q); keep(); subs.forEach(f => f()); return q };
  const restore = q => { if (q && !items.some(x => x.id === q.id)) { items = [q, ...items]; keep(); subs.forEach(f => f()) } };
  const rename = (id, name) => { const q = items.find(x => x.id === id); if (q) { q.name = clean(name); keep(); subs.forEach(f => f()) } };

  /* ---------- tools that take an SVG ---------- */
  const targets = new Map();
  // id: the tool; label and hint: shown in the Send to list; run(svg, name): what the tool does with it
  const target = (id, label, hint, run) => targets.set(id, {id, label, hint, run});
  const toolName = id => { try { return MyTools.name(id) } catch (e) { return id } };
  function go(id, svg, name) {
    const t = targets.get(id); if (!t) return; if (location.hash !== '#' + id) location.hash = '#' + id;
    // the tool needs a moment to show itself first
    setTimeout(() => { try { t.run(svg, clean(name)) } catch (e) { console.error(e) } }, 60) }

  /* ---------- feeding a file to a tool's own SVG input ---------- */
  const fileOf = (svg, name) => new File([svg], clean(name) + '.svg', {type: 'image/svg+xml'});
  function feed(input, svg, name) { const dt = new DataTransfer(); dt.items.add(fileOf(svg, name)); input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles: true})) }

  /* ---------- the window ---------- */
  const dlg = document.createElement('dialog'); dlg.id = 'artlib'; dlg.setAttribute('aria-labelledby', 'al-t'); document.body.append(dlg);
  let mode = null, gone = null, note = '', current = null;     // mode: null (browse), {pick}, {send: {svg, name, from}}
  const pickInput = document.createElement('input'); pickInput.type = 'file'; pickInput.accept = '.svg,image/svg+xml'; pickInput.multiple = true; pickInput.hidden = true; document.body.append(pickInput);
  const lists = () => items.slice(0, 120);
  function draw() {
    const m = mode || {}, title = m.send ? 'Send to' : m.pick ? 'Choose a drawing' : 'Art library';
    let body;
    if (m.send) {
      const T = [...targets.values()].filter(t => t.id !== m.send.from);
      body = `<p class="none">Send <b>${esc(m.send.name)}</b> to:</p><div class="sendto">${T.map(t => `<button data-go="${t.id}"><b>${esc(t.label)}</b><small>${esc(t.hint)}</small></button>`).join('')}</div>`
        + (m.send.save ? `<p class="none"><button class="wide" data-keep>Keep it in the art library</button></p>` : '') }
    else body = `<div class="two"><button class="wide go" data-add>Add SVG files</button><button class="wide" data-trace>Trace a picture</button></div><p class="none" role="status">${esc(note) || (items.length ? '' : 'Nothing here yet. Add SVG files, or trace a picture to make one. Every tool can then pick from this library.')}${gone ? ' <button class="wide" data-back>Undo</button>' : ''}</p>`
      + `<ul>${lists().map(q => `<li><button data-use="${q.id}" aria-label="${m.pick ? 'Use' : 'Send'} ${esc(q.name)}"><img src="${thumb(q.svg)}" alt=""><b>${esc(q.name)}</b></button><div><span>${q.from ? esc(q.from) : 'SVG'}</span>${m.pick ? '' : `<button class="ib" data-ren="${q.id}" aria-label="Rename ${esc(q.name)}" title="Rename">${Icon('file')}</button>`}<button class="ib" data-drop="${q.id}" aria-label="Delete ${esc(q.name)}" title="Delete">${Icon('bin')}</button></div></li>`).join('')}</ul>`;
    dlg.innerHTML = `<div class="dh"><h2 id="al-t">${Icon('picture')}${title}</h2><button class="ib" data-x aria-label="Close">${Icon('close')}</button></div>${body}${m.pick && m.pick.file ? `<p class="none"><button class="wide" data-file>Choose a file from the computer…</button></p>` : ''}`;
  }
  const show = m => { mode = m; gone = null; note = ''; draw(); if (!dlg.open) dlg.showModal() };
  async function addFiles(files) {
    let n = 0, bad = 0;
    for (const f of files) { try { if (f.size > MAX_ONE) throw 0; add({name: f.name, svg: await f.text(), from: 'File'}); n++ } catch (e) { bad++; note = e && e.message || note } }
    note = n ? `Added ${n} drawing${n > 1 ? 's' : ''}${bad ? `, ${bad} could not be read` : ''}.` : (note || 'Those files could not be read as SVG.'); draw() }
  pickInput.onchange = async () => { const f = [...pickInput.files]; pickInput.value = ''; if (f.length) await addFiles(f) };
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return dlg.close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset, m = mode || {};
    if ('x' in d) return dlg.close();
    if ('add' in d) return pickInput.click();
    if ('trace' in d) { dlg.close(); location.hash = '#trace'; return }
    if ('file' in d && m.pick) { dlg.close(); m.pick.file(); return }
    if ('back' in d) { restore(gone); gone = null; note = ''; return draw() }
    if (d.drop) { gone = remove(d.drop); note = gone ? `Deleted ${gone.name}.` : ''; return draw() }
    if (d.ren) { const q = items.find(x => x.id === d.ren), li = b.closest('li'); const t = li.querySelector('b'); const inp = document.createElement('input'); inp.className = 'txt'; inp.maxLength = 50; inp.value = q.name; inp.setAttribute('aria-label', 'Name'); t.replaceWith(inp); inp.focus(); inp.select();
      const done = ok => { if (ok) rename(q.id, inp.value); draw() }; inp.onkeydown = ev => { if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') { ev.stopPropagation(); done(false) } }; inp.onblur = () => done(true); return }
    if (d.use) { const q = items.find(x => x.id === d.use); if (!q) return; if (m.pick) { dlg.close(); m.pick.use(q); return } return show({send: {svg: q.svg, name: q.name, from: ''}}) }
    if (d.go) { const s = m.send; dlg.close(); go(d.go, s.svg, s.name); return }
    if ('keep' in d) { try { add({name: m.send.name, svg: m.send.svg, from: m.send.fromName}); m.send.save = false; note = ''; draw() } catch (x) { note = x.message; draw() } } });
  dlg.addEventListener('dragover', e => e.preventDefault());
  dlg.addEventListener('drop', e => { e.preventDefault(); if (!mode || mode.send) return; const f = [...e.dataTransfer.files].filter(x => /\.svg$/i.test(x.name) || x.type === 'image/svg+xml'); if (f.length) addFiles(f) });
  dlg.addEventListener('close', () => { mode = null; current = null });

  /* ---------- offering the library before a file is chosen ---------- */
  const click = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type === 'file' && /-svg$/.test(this.id) && this.accept.includes('svg') && items.length && !this._lib) {
      const input = this; return show({pick: {use: q => feed(input, q.svg, q.name), file: () => click.call(input)}}) }
    return click.call(this) };

  /* ---------- for tools and screens ---------- */
  // Send an SVG somewhere: the window lists the tools that take it. save: also offer to keep it in the library.
  const sendTo = (svg, name, o = {}) => show({send: {svg, name: clean(name), from: o.from || '', save: !!o.save, fromName: o.fromName || ''}});
  const open = () => show(null);
  // choose a drawing from the library: use(item) is called with it
  const pick = use => show({pick: {use}});
  return {pick, add, remove, rename, get items() { return items.slice() }, target, targets, sendTo, open, feed, onChange: f => subs.add(f), thumb, isSvg, clean, go} })();
