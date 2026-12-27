/* The Home screen and the "New" labels. Home lists every tool on the rail, grouped like the rail.
   The tools are only hidden while Home is showing, never closed, so their work stays as it was.
   To mark a tool as new, give its rail link a data-new attribute; the label goes away once it has been opened. */
globalThis.Home = (() => {
  const KS = 'playforge-seen', rail = document.querySelector('.tools'), body = document.getElementById('home-body'), open = [];
  let seen = []; try { seen = JSON.parse(localStorage.getItem(KS)) || [] } catch (e) {}
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
  const links = () => [...rail.querySelectorAll('.list a[href^="#"]')], name = a => a.hash.slice(1), fresh = a => a.hasAttribute('data-new') && !seen.includes(name(a));
  const label = () => el('i', 'new', 'New');

  /* New labels on the rail */
  function badges() { for (const a of links()) { const b = a.querySelector('.new'); if (fresh(a) && !b) a.append(label()); else if (!fresh(a) && b) b.remove() } }

  /* all groups but the one holding this tool are folded, so similar tools stay close; this uses the rail's own fold buttons, so the choice is remembered like any other */
  function focus(group) { for (const g of rail.querySelectorAll('.grp')) if (g.classList.contains('shut') !== (g.dataset.g !== group)) g.querySelector('.sep').click() }

  function card(a, group) {
    const c = el('a', 'card'); c.href = a.hash; c.dataset.g = group; c.append(a.querySelector('svg').cloneNode(true));
    const t = el('span', 'ct'); t.append(el('b', '', [...a.childNodes].find(n => n.nodeType === 3).textContent.trim()), el('span', 'cd', a.dataset.desc || ''));
    c.append(t); if (fresh(a)) c.append(label()); if (open.includes(name(a))) c.append(el('em', 'live', 'Open'));
    return c }
  function render() {
    body.textContent = ''; const by = Object.fromEntries(links().map(a => [name(a), a]));
    if (open.length) { const s = el('section', 'hg'), g = el('div', 'cards'); s.append(el('h2', '', 'Continue'), g); s.style.setProperty('--g', 'var(--acc)');
      for (const n of [...open].reverse()) g.append(card(by[n], by[n].closest('.grp').dataset.g)); body.append(s) }
    for (const grp of rail.querySelectorAll('.list .grp')) { const as = [...grp.querySelectorAll('a[href^="#"]')]; if (!as.length) continue;
      const s = el('section', 'hg'), g = el('div', 'cards'); s.style.setProperty('--g', grp.style.getPropertyValue('--g')); s.append(el('h2', '', grp.querySelector('.sep span').textContent), g);
      for (const a of as) g.append(card(a, grp.dataset.g)); body.append(s) } }

  body.addEventListener('click', e => { const c = e.target.closest('a.card'); if (c) focus(c.dataset.g) });
  // the Home key goes Home from anywhere except while typing
  addEventListener('keydown', e => { if (e.key !== 'Home' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select')) return; e.preventDefault(); location.hash = '#home' });

  // called every time the view changes: a tool has been opened (or Home is showing)
  function sync(t) { if (t !== 'home') { if (!seen.includes(t)) { seen.push(t); try { localStorage.setItem(KS, JSON.stringify(seen)) } catch (e) {} } const i = open.indexOf(t); if (i >= 0) open.splice(i, 1); open.push(t) } badges(); if (t === 'home') render() }
  return {sync, focus, get open() { return [...open] }} })();
