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
  function focus(group) { for (const g of rail.querySelectorAll('.grp')) if (g.dataset.g !== 'favs' && g.classList.contains('shut') !== (g.dataset.g !== group)) g.querySelector('.sep').click() }

  /* a card is the link plus two small buttons: favourite, and hide (or show again) */
  const MT = globalThis.MyTools, ic = n => globalThis.Icon(n);
  function card(a, own) {
    const id = name(a), t0 = MT.state(id), w = el('div', 'cw'), c = el('a', 'card'), g = MT.info[id].group; c.href = a.hash; c.dataset.g = g; if (own) c.style.setProperty('--g', MT.info[id].colour); c.append(a.querySelector('svg').cloneNode(true));
    const t = el('span', 'ct'); t.append(el('b', '', MT.name(id)), el('span', 'cd', a.dataset.desc || ''));
    c.append(t); if (kind(a)) c.append(label(kind(a))); if (open.includes(id)) c.append(el('em', 'live', 'Open'));
    const act = el('div', 'ca'), mk = (what, on, icon, text) => { const b = el('button'); b.type = 'button'; b.dataset.do = what; b.dataset.id = id; b.setAttribute('aria-label', text); b.title = text; if (what === 'fav') b.setAttribute('aria-pressed', on); if (on) b.className = 'on'; b.innerHTML = ic(icon); return b };
    act.append(mk('fav', t0 === 'fav', 'star', t0 === 'fav' ? `Remove ${MT.name(id)} from favourites` : `Add ${MT.name(id)} to favourites`), mk('hide', t0 === 'hide', t0 === 'hide' ? 'eye' : 'eyeoff', t0 === 'hide' ? `Show ${MT.name(id)} again` : `Hide ${MT.name(id)}`));
    w.append(c, act); return w }
  let hidOpen = false;
  function render() {
    body.textContent = ''; const by = Object.fromEntries(links().map(a => [name(a), a])), all = Object.keys(by), sect = (title, cls) => { const s = el('section', 'hg' + (cls ? ' ' + cls : '')), g = el('div', 'cards'); s.append(el('h2', '', title), g); body.append(s); return [s, g] };
    if (open.length) { const [s, g] = sect('Continue'); s.style.setProperty('--g', 'var(--acc)'); for (const n of [...open].reverse()) g.append(card(by[n])) }
    if (MT.favs.length) { const [s, g] = sect('Favourites'); s.style.setProperty('--g', 'var(--acc)'); s.dataset.g = 'favs'; for (const n of MT.favs) g.append(card(by[n], true)) }
    const seen = []; for (const n of all) { const gr = MT.info[n].group; if (!seen.includes(gr)) seen.push(gr) }
    for (const gr of seen) { const ns = all.filter(n => MT.info[n].group === gr && !MT.state(n)); if (!ns.length) continue;
      const [s, g] = sect(MT.info[ns[0]].gname); s.style.setProperty('--g', MT.info[ns[0]].colour); s.dataset.g = gr; for (const n of ns) g.append(card(by[n])) }
    if (MT.hidden.length) { const s = el('details', 'hg hidg'), g = el('div', 'cards'); s.open = hidOpen; s.style.setProperty('--g', 'var(--mut)'); s.dataset.g = 'hidden'; s.append(el('summary', '', `Hidden tools (${MT.hidden.length})`), g); for (const n of MT.hidden) g.append(card(by[n], true)); s.addEventListener('toggle', () => hidOpen = s.open); body.append(s) } }

  body.addEventListener('click', e => { const b = e.target.closest('button[data-do]'); if (!b) return; e.preventDefault(); MT.toggle(b.dataset.id, b.dataset.do); body.querySelector(`button[data-do="${b.dataset.do}"][data-id="${b.dataset.id}"]`)?.focus() });
  body.addEventListener('click', e => { const c = e.target.closest('a.card'); if (c) focus(c.dataset.g) });
  // the Home key goes Home from anywhere except while typing
  addEventListener('keydown', e => { if (e.key !== 'Home' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || document.querySelector('dialog[open]') || e.target.closest?.('input,textarea,select')) return; e.preventDefault(); location.hash = '#home' });

  // called every time the view changes: a tool has been opened (or Home is showing)
  function sync(t) { if (t !== 'home') { seen[t] = W.version; store(KS, JSON.stringify(seen)); const i = open.indexOf(t); if (i >= 0) open.splice(i, 1); open.push(t) } MT.layout(); badges(); if (t === 'home') render() }
  const refresh = () => { badges(); if (!document.getElementById('home').hidden) render() };
  MT.onChange(() => refresh());
  return {sync, focus, refresh, get open() { return [...open] }} })();
