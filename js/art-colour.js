/* Colour helper for the art tools: suggests print colours from what the art sits on and what is around it.
   Works in OKLCH, so "lighter", "stronger" and "the opposite colour" mean what the eye sees. No page needed. */
globalThis.ArtColour = (() => {
  const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, gam = c => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), hex = v => '#' + v.map(c => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = rgb(h).map(lin); return .2126 * r + .7152 * g + .0722 * b };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
  function toLch(h) {
    const [r, g, b] = rgb(h).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return {L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360} }
  const raw = (L, C, H) => { const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s] };
  // the strongest colour of this lightness and hue that a printer's filament could plausibly show, up to C
  const fromLch = (L, C, H) => { let c = C; for (let i = 0; i < 40; i++) { const v = raw(L, c, H); if (v.every(x => x >= -.002 && x <= 1.002)) return hex(v.map(gam)); c *= .93 } return hex(raw(L, 0, H).map(gam)) };
  const wrap = h => ((h % 360) + 360) % 360;
  const NAMES = [[20, 'Red'], [45, 'Orange'], [75, 'Amber'], [105, 'Yellow'], [130, 'Lime'], [155, 'Green'], [185, 'Teal'], [215, 'Cyan'], [250, 'Blue'], [280, 'Indigo'], [310, 'Violet'], [340, 'Magenta'], [361, 'Rose']];
  const name = h => { const o = toLch(h); if (o.C < .025) return o.L > .9 ? 'White' : o.L < .25 ? 'Black' : o.L > .6 ? 'Light grey' : 'Grey';
    const base = NAMES.find(n => o.H < n[0])[1], tone = o.L > .84 ? 'Pale ' : o.L < .36 ? 'Deep ' : o.C < .06 ? 'Muted ' : ''; return tone + (tone ? base.toLowerCase() : base) };

  const MOODS = {calm: {C: .06, target: 2.2, label: 'Calm'}, balanced: {C: .12, target: 3.2, label: 'Balanced'}, bold: {C: .2, target: 4.8, label: 'Bold'}};
  const W = {on: .6, back: .25, fore: .15};
  // contrast against each surrounding; what the art sits on is what counts most, the others are shown
  const rate = (h, env) => { const r = {on: contrast(h, env.on), back: contrast(h, env.back), fore: contrast(h, env.fore)}; r.min = r.on; r.avg = r.on * W.on + r.back * W.back + r.fore * W.fore; return r };
  /* the lightness that gives at least `target` contrast against what the art sits on, and the most against the far wall after that,
     and as close as it can stay to `near` (so a set of colours has the same feel) */
  function tune(H, C, env, target, near = .6) {
    let best = null;
    for (let L = .12; L <= .96; L += .02) { const h = fromLch(L, C, H), r = rate(h, env), ok = r.on >= target, s = (ok ? 1000 : r.on * 100) + Math.min(r.back, 3) * 1.2 - Math.abs(L - near) * 10;
      if (!best || s > best.s) best = {s, h} }
    return best.h }
  // the hue the room is mostly "about": the most colourful of the surroundings, the thing it sits on first
  function room(env) { let best = null; for (const k of ['on', 'back', 'fore']) { const o = toLch(env[k]), s = o.C * W[k] * 4 + (o.C > .03 ? .01 : 0); if (!best || s > best.s) best = {s, o} }
    return best.o.C > .03 ? {H: best.o.H, C: best.o.C, tinted: true} : {H: 45, C: 0, tinted: false} }
  const darkBase = env => lum(env.on) < .18;

  function suggest(env, mood = 'balanced', n = 3) {
    const M = MOODS[mood] || MOODS.balanced, rm = room(env), dk = darkBase(env), out = [];
    const mk = (id, title, why, cols) => { cols = cols.slice(0, n); const r = cols.map(h => rate(h, env)); out.push({id, title, why, colors: cols.map((h, i) => ({hex: h, name: name(h)})), rating: r, min: Math.min(...r.map(x => x.min)), on: Math.min(...r.slice(0, 2).map(x => x.on))}) };
    const hOn = rm.H, C = M.C, t = M.target;
    const main = (H, c = C, tt = t) => tune(wrap(H), c, env, tt, dk ? .8 : .35);
    const shade = (h, dL, k = 1) => { const o = toLch(h); return fromLch(Math.min(.97, Math.max(.1, o.L + dL)), o.C * k, o.H) };
    const neutral = () => contrast('#ffffff', env.on) >= contrast('#16171a', env.on) ? '#f4f2ec' : '#1b1c20';
    {const a = main(hOn + 180); mk('comp', 'Opposite colour', rm.tinted ? 'The opposite of the main colour in the room, so the art stands out and the room still feels related.' : 'The room is neutral, so the art gets a warm accent colour.', [a, shade(a, dk ? -.18 : .2, .9), neutral(), shade(a, dk ? .2 : -.25, .8)])}
    {const a = main(hOn + 150), b = main(hOn - 150); mk('split', 'Two accents', 'Two colours either side of the opposite. Livelier than one opposite colour, and still pleasant.', [a, b, neutral(), shade(a, .2)])}
    {const a = main(hOn + 35), b = main(hOn - 35, C, t * .8); mk('near', 'Neighbours', 'Colours close to the room\'s own. Harmonious, with contrast taken from lightness alone.', [a, b, shade(a, dk ? -.2 : .2), neutral()])}
    {const a = main(hOn + 120), b = main(hOn + 240); mk('triad', 'Three-way mix', 'Colours spread evenly round the colour wheel. Cheerful and busy; use when the art has several parts.', [a, b, main(hOn), neutral()])}
    {const a = tune(hOn, Math.min(C, rm.C || C) * .8, env, 2, dk ? .62 : .5); mk('tone', 'Tone on tone', 'Same colour as the surroundings, a little lighter or darker. Quiet, like a shadow or a relief.', [a, shade(a, dk ? .09 : -.09), shade(a, dk ? -.1 : .1), neutral()])}
    {const a = neutral(), b = main(hOn + 180, .09, 1.6); mk('ink', 'Ink and paper', 'Plain black or white, whichever stands out most, with one muted accent for details.', [a, b, shade(a, a === '#f4f2ec' ? -.35 : .35, 0), shade(b, .15)])}
    {const a = main(hOn + 90, .21, Math.max(t, 3.6)), b = main(hOn - 90, .21, Math.max(t, 3.6)); mk('clash', 'Provocative clash', 'Strong colours that fight with each other and the room on purpose. Hard to ignore.', [a, b, neutral(), shade(a, .15)])}
    {const a = dk ? '#d9b45a' : '#7a4b1e', b = dk ? '#e8e6e0' : '#24262c'; mk('metal', dk ? 'Brass and pearl' : 'Bronze and ink', dk ? 'Warm metallic filament on a dark base, with a pale accent.' : 'Dark bronze with deep ink. Reads as old metal on light surroundings.', [a, b, shade(a, dk ? -.2 : .2), neutral()])}
    return out.sort((x, y) => y.on - x.on).map((s, i) => ({...s, best: i === 0})) }

  const fmt = r => r >= 7 ? 'strong' : r >= 4.5 ? 'clear' : r >= 3 ? 'readable' : r >= 1.8 ? 'subtle' : 'barely visible';
  return {contrast, lum, toLch, fromLch, name, suggest, rate, fmt, MOODS};
})();
if (typeof module !== 'undefined') module.exports = globalThis.ArtColour;
