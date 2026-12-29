/* SVG 3D: the SVG to 3D Print app (source in apps/svg3d, built into svg3d/) shown inside PLAyForge.
   The page is loaded the first time the tab opens. PLAyForge sends it SVGs and its colours, and it asks for the art library. */
{
const $ = id => document.getElementById(id), root = $('tool-svg3d'), fr = $('s3-frame');
let ready = false, queue = null;
const post = m => { try { fr.contentWindow.postMessage(m, location.origin) } catch (e) {} };
// the colours of the page, as plain values the frame can use
const probe = document.createElement('i'); probe.hidden = true;
const col = n => { document.body.append(probe); probe.style.color = `var(${n})`; const c = getComputedStyle(probe).color; probe.remove(); return c };
function look() { if (!ready) return;
  post({type: 'playforge:look', vars: {'--bg': col('--app'), '--panel': col('--bg'), '--panel-2': col('--raise'), '--line': col('--line'), '--line-strong': col('--hover'), '--text': col('--ink'), '--muted': col('--mut'), '--faint': col('--mut'), '--accent': col('--acc'), '--accent-ink': col('--on')}}) }
function show() { if (root.hidden) return; if (!fr.getAttribute('src')) fr.src = fr.dataset.src; look() }
addEventListener('hashchange', () => setTimeout(show, 0)); Prefs.onChange(() => setTimeout(look, 0)); show();
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== fr.contentWindow) return; const m = e.data; if (!m || typeof m !== 'object') return;
  if (m.type === 'playforge:svg3d-ready') { ready = true; look(); if (queue) { post(queue); queue = null } }
  if (m.type === 'playforge:pick') ArtLib.pick(q => post({type: 'playforge:svg', svg: q.svg, name: q.name})) });
ArtLib.target('svg3d', 'SVG 3D', 'Turns it into a 3D model, with height, edges and a base plate', (svg, name) => { const m = {type: 'playforge:svg', svg, name}; if (!fr.getAttribute('src')) fr.src = fr.dataset.src; if (ready) post(m); else queue = m });
Shell.add('svg3d', {embed: true, base: () => 'svg3d', json: () => '{}', load() {}, undo() {}, redo() {}, reset() {}, openFile() {}, say() {}, save() {}, vol: () => 0, bed() {}, home() {}, canvas: () => null, draw() { look() }});
globalThis.__svg3d = {get ready() { return ready }, frame: fr};
}
