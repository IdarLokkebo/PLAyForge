/* The Home screen and the "New" labels. Home lists every tool on the rail, grouped like the rail.
   The tools are only hidden while Home is showing, never closed, so their work stays as it was.
   The "New" and "Update" labels come from js/whatsnew.js. Each tool remembers the version it was last opened in;
   a label shows while the tool's added/updated version is newer than that, or newer than the version the person came from. */
globalThis.Home = (() => {
  const KS = 'playforge-seen', rail = document.querySelector('.tools'), body = document.getElementById('home-body'), open = [];
  const KV = 'playforge-since', W = globalThis.WhatsNew, num = v => String(v).split('.').map(n => +n || 0), later = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false };
  const store = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  // seen: tool -> the version it was opened in (an older build stored a plain list)
  let seen = {}; try { const o = JSON.parse(localStorage.getItem(KS)); if (Array.isArray(o)) o.forEach(t => seen[t] = W.version); else if (o && typeof o === 'object') seen = o } catch (e) {}
  // since: the version the person came from. First run with nothing stored: a new install has no labels; anything the person stored in this browser (the empty shelf the shell writes on first start does not count) means an older build, so the fallback version is used
  let since = localStorage.getItem(KV);
  if (!/^\d+(\.\d+){0,2}$/.test(since || '')) { const old = Object.keys(localStorage).some(k => /^(playforge-|maker-|(star|coin|plaque|frame|art|handle|knife|vessel|base|case)-maker)/.test(k) && ![KS, KV, 'playforge-coins-moved'].includes(k) && !(k === 'playforge-designs' && localStorage.getItem(k) === '[]')); since = old ? W.fallback : W.version; store(KV, since) }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
  const links = () => [...rail.querySelectorAll('.list a[href^="#"]')], name = a => a.hash.slice(1), kind = a => { const w = W.tools[name(a)], from = seen[name(a)] || since; return !w ? '' : later(w.added, from) ? 'New' : w.updated && later(w.updated, from) ? 'Update' : '' };
  const label = k => el('i', k === 'New' ? 'new' : 'new upd', k);

  /* New labels on the rail */
  function badges() { for (const a of links()) { const b = a.querySelector('.new'); const k = kind(a); if (b && b.textContent !== k) b.remove(); if (k && !a.querySelector('.new')) a.append(label(k)) } }

  /* all groups but the one holding this tool are folded, so similar tools stay close; this uses the rail's own fold buttons, so the choice is remembered like any other */
  function focus(group) { for (const g of rail.querySelectorAll('.grp')) if (g.classList.contains('shut') !== (g.dataset.g !== group)) g.querySelector('.sep').click() }

  function card(a, group) {
    const c = el('a', 'card'); c.href = a.hash; c.dataset.g = group; c.append(a.querySelector('svg').cloneNode(true));
    const t = el('span', 'ct'); t.append(el('b', '', [...a.childNodes].find(n => n.nodeType === 3).textContent.trim()), el('span', 'cd', a.dataset.desc || ''));
    c.append(t); if (kind(a)) c.append(label(kind(a))); if (open.includes(name(a))) c.append(el('em', 'live', 'Open'));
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
  function sync(t) { if (t !== 'home') { seen[t] = W.version; store(KS, JSON.stringify(seen)); const i = open.indexOf(t); if (i >= 0) open.splice(i, 1); open.push(t) } badges(); if (t === 'home') render() }
  const refresh = () => { badges(); if (!document.getElementById('home').hidden) render() };
  return {sync, focus, refresh, get open() { return [...open] }} })();
