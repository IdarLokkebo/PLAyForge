/* Which tools each person wants to see: favourites and hidden tools.
   Favourites get their own group at the top of the rail and of Home. Hidden tools leave the rail (the tool you are in
   stays visible while you are in it) and wait in a collapsed group at the bottom of Home, so they are still one click away.
   The tools themselves are never removed, only moved or hidden, so work in them is kept.
   Stored in this browser as `playforge-tools`; the Settings page "Tools" and the cards on Home change it. */
globalThis.MyTools = (() => {
  const K = 'playforge-tools', list = document.querySelector('.tools .list'), subs = new Set(), favs = list.querySelector('[data-g=favs]'), fi = favs.querySelector('.items');
  const info = {}; [...list.querySelectorAll('.grp a[href^="#"]')].forEach((a, order) => { const g = a.closest('.grp'); info[a.hash.slice(1)] = {a, order, group: g.dataset.g, gname: g.querySelector('.sep span').textContent, items: g.querySelector('.items'), colour: g.style.getPropertyValue('--g')} });
  const ids = Object.keys(info), name = id => [...info[id].a.childNodes].find(n => n.nodeType === 3).textContent.trim();
  let st = {fav: [], hide: []};
  try { const o = JSON.parse(localStorage.getItem(K)), ok = v => Array.isArray(v) ? [...new Set(v.filter(x => ids.includes(x)))] : []; if (o && typeof o === 'object') { st.hide = ok(o.hide); st.fav = ok(o.fav).filter(x => !st.hide.includes(x)) } } catch (e) {}
  const keep = () => { try { localStorage.setItem(K, JSON.stringify(st)) } catch (e) {} };

  // put every tool link where it belongs: favourites in the Favourites group, the rest back in their own group in the original order
  function layout() {
    for (const id of ids) { const {a, order, items} = info[id], fav = st.fav.includes(id); a.classList.toggle('hid', st.hide.includes(id));
      if (fav) continue;
      if (a.parentNode !== items) { const next = [...items.children].find(c => c.matches('a') && info[c.hash.slice(1)].order > order) || items.querySelector('button'); items.insertBefore(a, next) } }
    for (const id of st.fav) fi.append(info[id].a);
    // a group with nothing to show disappears; the tool you are in always counts as shown
    for (const g of list.querySelectorAll('.grp')) g.classList.toggle('empty', [...g.querySelector('.items').children].every(c => c.classList.contains('hid') && !c.hasAttribute('aria-current')) || !g.querySelector('.items').children.length) }
  function change() { keep(); layout(); subs.forEach(f => f()) }
  const state = id => st.fav.includes(id) ? 'fav' : st.hide.includes(id) ? 'hide' : '';
  return {
    layout, onChange: f => subs.add(f), info, name, state,
    // every tool in the original order
    all: () => ids.map(id => ({id, name: name(id), desc: info[id].a.dataset.desc || '', group: info[id].group, gname: info[id].gname, colour: info[id].colour, icon: info[id].a.querySelector('svg').outerHTML, state: state(id)})),
    get favs() { return [...st.fav] }, get hidden() { return [...st.hide] },
    // favourite a tool, or hide it; doing the same again undoes it. A tool is never both.
    toggle(id, what) { if (!info[id]) return; const on = state(id) === what; st.fav = st.fav.filter(x => x !== id); st.hide = st.hide.filter(x => x !== id); if (!on) st[what].push(id); change() },
    showAll() { st.hide = []; change() }, reset() { st = {fav: [], hide: []}; change() }} })();
