/* Bead maker geometry: pegboards for ironing beads (Hama, Perler, Artkal), stencils that sit on a board, and bead patterns.
   Everything lies flat with z = 0 at the underside of the board or stencil, so it prints as shown.
   The pattern code (BEAD_PATTERNS, beadLayout) is plain JavaScript and also runs in Node. */
{
globalThis.BEAD_SIZES = {
  mini: {pitch: 2.6, bd: 2.5, bh: 2.5, pd: 1.2, ph: 2.2},   // mini beads, 2.6 mm between pegs
  midi: {pitch: 5, bd: 5, bh: 5, pd: 2.4, ph: 4}};          // midi beads, 5 mm between pegs

globalThis.BEAD_DEFAULTS = () => ({
  pattern: 'front', n: 30, mirror: false,                    // pattern, beads across, mirror it for fusing
  bead: 'mini', ...BEAD_SIZES.mini,                          // bead size preset, then pitch, bead diameter and height, peg diameter and height
  points: 6, taper: .15, plate: 1.6, edge: 1.2, cr: 3,                  // peg taper, board thickness, border outside the outer beads, corner rounding
  grid: 'square', outline: 'box', size: 'fit', margin: 2,    // peg layout, board outline, fit to the pattern or set by hand, beads of border
  bx: 29, by: 29, rings: 14,                                 // size set by hand: pegs across and down, or rings of pegs
  st: .6, play: .25, pclr: .2,                               // stencil thickness, play round a bead, play round a peg
  paper: 'a4', dots: true,                                   // printing on paper: page size, show the empty pegs as dots
  material: 'abs', layer: .2, bedX: 256, bedY: 256,
  plate_c: {name: 'Natural', hex: '#e6e0d2', finish: 'matte'},
  colors: BEAD_PALETTE.map(c => ({...c}))});

/* [name, softens at °C, how suitable] */
globalThis.BEAD_MATERIALS = {pla: ['PLA', 55, 'no'], petg: ['PETG', 75, 'no'], abs: ['ABS', 95, 'ok'], asa: ['ASA', 100, 'ok'], pc: ['Polycarbonate', 115, 'good'], nylon: ['Nylon (PA)', 130, 'good']};

const TAU = Math.PI * 2, fr = x => x - Math.floor(x);
globalThis.BEAD_PALETTE = [{name: 'Deep red', hex: '#6e0c1f'}, {name: 'Red', hex: '#c4152e'}, {name: 'Rose', hex: '#e8566e'}, {name: 'Pink', hex: '#f6a5b7'},
  {name: 'Dark green', hex: '#1f5c2b'}, {name: 'Green', hex: '#3c9b45'}, {name: 'Dark red', hex: '#98112a'}, {name: 'Light green', hex: '#8fd46a'}];

/* Patterns are drawn like a painting, front to back: a list of layers, and the first layer that covers a point wins.
   A layer has a test, a colour (number or function), and an edge colour that is drawn along the rim of the layer, so that
   petals that overlap get a dark line between them. Each bead looks at 16 points in its own square and takes the colour that
   most of them have, with dark edge lines counting extra: that is how pixel art keeps thin lines when it is made smaller. */
const ell = (x, y, cx, cy, a, b, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot), dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / a, v = (-dx * s + dy * c) / b; return u * u + v * v };
const lens = (x, y, ax, ay, bx, by, w, mw = 0) => { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), s = ((x - ax) * dx + (y - ay) * dy) / (L * L); if (s < 0 || s > 1) return null;
  const d = ((x - ax) * dy - (y - ay) * dx) / L; return Math.abs(d) < Math.max(w * Math.sin(Math.PI * s), s > .04 && s < .96 ? mw : 0) ? {s, d} : null };
const mk = (t, f, e) => ({t, f: typeof f === 'function' ? f : () => f, e});
const paint = (layers, x, y, w) => { for (const L of layers) if (L.t(x, y)) return L.e && !(L.t(x + w, y) && L.t(x - w, y) && L.t(x, y + w) && L.t(x, y - w)) ? L.e : L.f(x, y); return 0 };
const leaf = (ax, ay, bx, by, w, mw, tip = 8) => mk((x, y) => lens(x, y, ax, ay, bx, by, w, mw), (x, y) => { const r = lens(x, y, ax, ay, bx, by, w, mw); return Math.abs(r.d) < mw * .7 ? 5 : r.d > 0 ? tip : 6 }, 5);
const stem = (x0, y0, y1, px) => mk((x, y) => y >= y0 && y <= y1 && Math.abs(x - x0 - .025 * Math.sin(y * 6)) < Math.max(.032, px * .55), (x, y) => x - x0 - .025 * Math.sin(y * 6) < -px * .1 ? 6 : 5, 5);
const swirl = (cx, cy, a, b, rot, dark = 1) => (x, y) => { const e = ell(x, y, cx, cy, a, b, rot), th = Math.atan2(y - cy, x - cx), f = fr(Math.sqrt(e) * 2.2 - th / TAU); return f < .28 ? dark : e < .45 ? 7 : e < .8 ? 2 : 3 };
// one picture, built for a bead size px (in the picture's own units); space turns the pattern's 0 to 1 into the picture's units
const pat = (name, asp, k, space, build) => { let bp = -1, S; return {name, asp, f(u, v, b) { if (b !== bp) { bp = b; S = build(b * k) } const [x, y] = space(u, v); return paint(S.layers, x, y, S.w) }} };
const top = (u, v) => [(u - .5) * 2, (v - .5) * 2], sideSp = (u, v) => [u - .5, v * 1.5];

// the flower from above: rings of petals, the inner ring in front, each petal a little over the next one
const RAMP = [[1, 7, 2, 3], [7, 2, 3, 4], [2, 3, 4, 4]];
// a rose with few beads: one spiral of petals inside a scalloped edge, like the spiral in a pixel art rose
const spiral = (px, sepals, sepalR) => { const w = Math.max(.012, px * .5), Rf = th => .8 + .07 * Math.cos(5 * th + .6), L = [], lw = Math.min(.45, Math.max(.14, px * .85 * 2.6 / .8));
  L.push(mk((x, y) => Math.hypot(x, y) < Rf(Math.atan2(y, x)), (x, y) => { const r = Math.hypot(x, y), th = Math.atan2(y, x), t = r / Rf(th);
    if (t < Math.max(.08, px * .5)) return 1; const f = fr(t * 2.6 - (th / TAU + .5)); if (f < lw) return 1; return t < .3 ? 7 : t < .55 ? 2 : t < .8 ? 3 : 4 }, 1));
  for (let k = 0; k < sepals; k++) { const ph = (90 + 180 / sepals + k * 360 / sepals) * Math.PI / 180; L.push(leaf(sepalR * .72 * Math.cos(ph), sepalR * .72 * Math.sin(ph), sepalR * Math.cos(ph), sepalR * Math.sin(ph), .13, px * .5)) }
  return {layers: L, w} };
const flower = (rings, sepals, sepalR, few) => px => { if (few && px > .065) return spiral(px, sepals, sepalR); const L = [], w = Math.max(.012, px * .7), ramp = RAMP;
  rings.forEach(([n, rad, a, off], ri) => { const b = Math.max(a * 1.05, Math.PI * rad / n * 1.25);
    for (let k = 0; k < n; k++) { const ph = (off + 90 + k * 360 / n) * Math.PI / 180, cx = rad * Math.cos(ph), cy = rad * Math.sin(ph);
      L.push(rad === 0 ? mk((x, y) => ell(x, y, 0, 0, a, a) < 1, swirl(0, 0, a, a, 0), 1)
        : mk((x, y) => ell(x, y, cx, cy, a, b, ph + .5) < 1, (x, y) => { const t = (Math.hypot(x, y) - (rad - a)) / (2 * a), r = ramp[Math.min(ri - 1, 2)]; return t > .88 ? r[3] : t > .66 ? r[2] : t > .4 ? r[1] : r[0] }, 1)) } });
  for (let k = 0; k < sepals; k++) { const ph = (90 + 180 / sepals + k * 360 / sepals) * Math.PI / 180; L.push(leaf(sepalR * .72 * Math.cos(ph), sepalR * .72 * Math.sin(ph), sepalR * Math.cos(ph), sepalR * Math.sin(ph), .13, px * .5)) }
  return {layers: L, w} };

const sideFlower = px => { const w = Math.max(.009, px * .65), L = [], mw = px * .5, lip = x => .9 + .09 * (1 - Math.min(1, (x / .3) ** 2));
  L.push(leaf(-.03, .7, -.3, .5, .055, mw), leaf(.03, .7, .3, .53, .055, mw), leaf(0, .74, -.06, .48, .045, mw));
  L.push(mk((x, y) => ell(x, y, 0, .8, .3, .28) < 1 && y < lip(x), (x, y) => y > lip(x) - .05 ? 4 : y > lip(x) - .13 ? 3 : x > .12 ? (y > .66 ? 7 : 1) : y > .66 ? 2 : 7, 1));               // the front petal
  L.push(mk((x, y) => ell(x, y, -.31, 1.0, .1, .25, .25) < 1, (x, y) => y > 1.1 ? 3 : 2, 1), mk((x, y) => ell(x, y, .31, .98, .1, .25, -.25) < 1, (x, y) => x > .35 ? 7 : y > 1.1 ? 3 : 2, 1));   // petals that curl out
  L.push(mk((x, y) => ell(x, y, 0, 1.2, .27, .15) < 1, swirl(0, 1.2, .27, .15, 0), 1));                                                  // the opening, seen at an angle
  L.push(mk((x, y) => ell(x, y, 0, 1.07, .37, .33) < 1 || ell(x, y, 0, .9, .31, .34) < 1, (x, y) => y > 1.3 ? (x < 0 ? 4 : 3) : x > .24 ? 7 : x < -.26 ? 3 : y < .78 ? 7 : 2, 1));
  L.push(leaf(-.01, .3, -.38, .47, .09, mw, 8), leaf(.02, .2, .36, .27, .08, mw, 8), leaf(.02, .44, .32, .6, .075, mw, 8), stem(0, 0, .72, px));
  return {layers: L, w} };

const budShape = px => { const w = Math.max(.009, px * .65), L = [], mw = px * .5;
  L.push(leaf(-.05, .68, -.28, 1.0, .055, mw), leaf(.05, .68, .28, .96, .055, mw), leaf(0, .7, -.2, .5, .05, mw), leaf(.02, .7, .2, .52, .045, mw));
  L.push(mk((x, y) => ell(x, y, -.05, .98, .19, .31, .12) < 1, (x, y) => y > 1.22 ? 4 : x < -.15 || y > 1.12 ? 3 : y < .8 ? 7 : 2, 1));                               // the petal wrapped round the front
  L.push(mk((x, y) => ell(x, y, 0, 1.3, .14, .08) < 1, swirl(0, 1.3, .14, .08, 0), 1));
  L.push(mk((x, y) => ell(x, y, .05, 1.0, .24, .37, -.1) < 1, (x, y) => x > .22 || y < .75 ? 1 : x > .1 || y < .86 ? 7 : 2, 1));
  L.push(leaf(.04, .42, .36, .62, .09, mw), leaf(-.03, .3, -.27, .42, .06, mw), stem(0, 0, .72, px));
  return {layers: L, w} };

/* Hand drawn pixel art for small bead counts (digits are palette colours, '.' is empty). Each pattern has maps about 16, 24 and 32 beads across;
   the nearest one is used up to BEAD_MAP_MAX beads across, above that the pattern is drawn from its formula. */
const BEAD_MAPS = {
  front: [['....11111111....','..113344444411..','.13344433334431.','1334431111134431','1343312222213431','1431233333321341','1431231111132341','1331231221132331','1331237127732331','1331231111332331','1431223333322341','1431122222211341','1343311111113431','.13344333334431.','..113344444411..','....11111111....'],['......111111111111......','......111111111111......','...111333444444444111...','..133344444333333444311.','..133344444333333444311.','113334443111111113444331','113443331222222221334331','113443331222222221334331','114331223333333332113441','114331223111111113223441','114331223111111113223441','113331223112221113223331','113331223771227773223331','113331223771227773223331','113331223111111333223331','114331222333333332223441','114331222333333332223441','114331112222222221113441','113443331111111111334331','113443331111111111334331','..133344433333333444311.','...111333444444444111...','...111333444444444111...','......111111111111......'],['........1111111111111111........','........1111111111111111........','....111133334444444444441111....','....111133334444444444441111....','..1133334444443333333344443311..','..1133334444443333333344443311..','11333344443311111111113344443311','11333344443311111111113344443311','11334433331122222222221133443311','11334433331122222222221133443311','11443311223333333333332211334411','11443311223333333333332211334411','11443311223311111111113322334411','11443311223311111111113322334411','11333311223311222211113322333311','11333311223311222211113322333311','11333311223377112277773322333311','11333311223377112277773322333311','11333311223311111111333322333311','11333311223311111111333322333311','11443311222233333333332222334411','11443311222233333333332222334411','11443311112222222222221111334411','11443311112222222222221111334411','11334433331111111111111133443311','11334433331111111111111133443311','..1133334444333333333344443311..','..1133334444333333333344443311..','....111133334444444444441111....','....111133334444444444441111....','........1111111111111111........','........1111111111111111........']],
  side: [['....11111111....','..113444444311..','.13443311223431.','.13431222112231.','1343122322231331','1341233333221431','.13412333321331.','.13341222221341.','..1334122221331.','..1133412222131.','...113341222131.','....1133412211..','.....113341211..','......1133111...','.......5565.....','..55...556...55.','.55665.556.55665','.556665556556665','..5566665666665.','...55566656655..','.....5555655....'],['......111111111111......','......111111111111......','...111334444444443111...','..133444333111222344311.','..133444333111222344311.','..133433122222111222311.','113443112223222223113331','113443112223222223113331','113441223333333222114331','..133411233333322133311.','..133411233333322133311.','..133344122222222133411.','...11333411222222133311.','...11333411222222133311.','...11133344122222211311.','.....111333411222211311.','.....111333411222211311.','......111333441222111...','........1113334112111...','........1113334112111...','.........11133311111....','...........555655.......','...........555655.......','...555.....5556.....555.','..5556665..5556..5556665','..5556665..5556..5556665','..5556666555556555666665','...55566666655666666655.','...55566666655666666655.','.....5555666665666555...','........5555556555......','........5555556555......'],['........1111111111111111........','........1111111111111111........','....111133444444444444331111....','....111133444444444444331111....','..1133444433331111222233443311..','..1133444433331111222233443311..','..1133443311222222111122223311..','..1133443311222222111122223311..','11334433112222332222223311333311','11334433112222332222223311333311','11334411223333333333222211443311','11334411223333333333222211443311','..1133441122333333332211333311..','..1133441122333333332211333311..','..1133334411222222222211334411..','..1133334411222222222211334411..','....11333344112222222211333311..','....11333344112222222211333311..','....11113333441122222222113311..','....11113333441122222222113311..','......111133334411222222113311..','......111133334411222222113311..','........11113333441122221111....','........11113333441122221111....','..........111133334411221111....','..........111133334411221111....','............11113333111111......','............11113333111111......','..............55556655..........','..............55556655..........','....5555......555566......5555..','....5555......555566......5555..','..5555666655..555566..5555666655','..5555666655..555566..5555666655','..555566666655555566555566666655','..555566666655555566555566666655','....55556666666655666666666655..','....55556666666655666666666655..','......5555556666665566665555....','......5555556666665566665555....','..........55555555665555........','..........55555555665555........']]};
globalThis.BEAD_MAP_MAX = 35;
globalThis.beadMapFor = (pattern, n) => { const L = BEAD_MAPS[pattern]; if (!L || n > BEAD_MAP_MAX) return null; let b = L[0]; for (const m of L) if (Math.abs(m[0].length - n) < Math.abs(b[0].length - n)) b = m; return b };
globalThis.BEAD_PATTERNS = {
  front: {...pat('Rose from above, layered petals', 1, 2, top, flower([[1, 0, .1, 0], [3, .13, .16, 0], [5, .33, .2, 36], [5, .58, .26, 0]], 5, .98, true))},
  front2: {...pat('Rose from above, full bloom', 1, 2, top, flower([[1, 0, .08, 0], [3, .1, .12, 0], [5, .24, .16, 36], [6, .42, .2, 10], [8, .64, .24, 0]], 6, .98))},
  side: {...pat('Rose from the side, open', 1.5, 1, sideSp, sideFlower)},
  bud: {...pat('Rose bud from the side', 1.5, 1, sideSp, budShape)}};

/* A chubby star for board outlines: n points (5 or 6), one tip up, radius R to the tips. */
globalThis.beadStar = (R, n) => { const k = n === 6 ? .58 : .55; return [...Array(2 * n)].map((_, i) => { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * k : R; return [r * Math.cos(a), r * Math.sin(a)] }) };
const inPoly = (x, y, pl) => { let c = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) { const [xi, yi] = pl[i], [xj, yj] = pl[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c };
// the tip radius at which a circle of radius r just fits inside the star
const starFit = (n, r) => { const u = beadStar(1, n); let d = 1e9; for (let i = 0; i < u.length; i++) { const [ax, ay] = u[i], [bx, by] = u[(i + 1) % u.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(ax + t * dx, ay + t * dy)) } return r / d };

/* Where the pegs are, and which colour each bead has. Pure, so the tests and the page share it. */
globalThis.beadLayout = P => {
  const p = P.pitch, PT = BEAD_PATTERNS[P.pattern] || BEAD_PATTERNS.front, map = P.maps === false ? null : beadMapFor(P.pattern, P.n), n = map ? map[0].length : P.n, asp = map ? map.length / n : PT.asp, W = n * p, H = W * asp, rf = P.grid === 'offset' ? Math.sqrt(3) / 2 : 1;
  const rows = Math.ceil(H / (p * rf) - 1e-6), m = P.margin, fit = P.size === 'fit', notes = [], pegs = [];
  const box = (bx, by) => { for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) pegs.push({x: (i - (bx - 1) / 2) * p + (P.grid === 'offset' ? (j % 2 ? .25 : -.25) * p : 0), y: (j - (by - 1) / 2) * p * rf}) };
  const disc = n => { pegs.push({x: 0, y: 0}); for (let k = 1; k <= n; k++) { const c = Math.floor(TAU * k); for (let i = 0; i < c; i++) { const a = (i + (k % 2 ? .5 : 0)) * TAU / c; pegs.push({x: k * p * Math.cos(a), y: k * p * Math.sin(a)}) } } };
  const R0 = fit ? Math.max(W, H) / 2 + m * p : P.rings * p;
  const reg = {kind: P.outline, R: R0, HX: 0, HY: 0};
  let keep = () => true;
  if (P.outline === 'shape') { if (P.grid === 'circular') disc(Math.ceil(Math.hypot(W, H) / 2 / p) + 1); else box(n + 2, rows + 2); keep = q => q.c > 0 }
  else if (P.outline === 'box') {
    const bx = fit ? n + 2 * m : P.bx, by = fit ? rows + 2 * m : P.by; reg.HX = (bx - 1) * p / 2 + (P.grid === 'offset' ? p / 4 : 0); reg.HY = (by - 1) * p * rf / 2;
    if (P.grid === 'circular') { disc(Math.ceil(Math.hypot(reg.HX, reg.HY) / p)); keep = q => Math.abs(q.x) <= reg.HX + 1e-6 && Math.abs(q.y) <= reg.HY + 1e-6 } else box(bx, by) }
  else {
    let RR = R0, poly = null;
    if (P.outline === 'star') { RR = fit ? starFit(P.points, R0) : R0; poly = beadStar(RR, P.points); reg.R = RR }
    if (P.grid === 'circular') disc(Math.ceil(RR / p)); else box(2 * Math.ceil(RR / p) + 1, 2 * Math.ceil(RR / (p * rf)) + 1);
    keep = P.outline === 'round' ? q => Math.hypot(q.x, q.y) <= RR + 1e-6 : P.outline === 'star' ? q => inPoly(q.x, q.y, poly) : q => Math.abs(q.y) <= RR * Math.sqrt(3) / 2 + 1e-6 && Math.sqrt(3) * Math.abs(q.x) + Math.abs(q.y) <= Math.sqrt(3) * RR + 1e-6 }
  const S = 4, cw = p, ch = p * rf;
  for (const q of pegs) { const w = new Array(BEAD_PALETTE.length + 1).fill(0);
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) { const x = q.x + ((sx + .5) / S - .5) * cw, y = q.y + ((sy + .5) / S - .5) * ch, u = (P.mirror ? -x : x) / W + .5, v = y / H + .5;
      w[u < 0 || u > 1 || v < 0 || v > 1 ? 0 : map ? +(map[Math.min(map.length - 1, Math.floor((1 - v) * map.length))][Math.min(n - 1, Math.floor(u * n))].replace('.', '0')) : PT.f(u, v, 1 / n) | 0]++ }
    w[1] *= 1.3; let best = 0, bw = 0; for (let c = 1; c < w.length; c++) if (w[c] > bw) { bw = w[c]; best = c }
    q.c = w[0] > S * S * .55 || !best ? 0 : best }
  const all = pegs.filter(keep), counts = new Array(BEAD_PALETTE.length + 1).fill(0); all.forEach(q => counts[q.c]++);
  const x0 = Math.min(...all.map(q => q.x)), x1 = Math.max(...all.map(q => q.x)), y0 = Math.min(...all.map(q => q.y)), y1 = Math.max(...all.map(q => q.y));
  if (all.length && (x1 - x0 + p < W - p * .5 || y1 - y0 + p < H - p * .5)) notes.push('The board is smaller than the pattern, so the edges of the pattern are cut off. Make the board bigger, or use fewer beads across.');
  if (map && n !== P.n) notes.push('Small sizes use hand drawn pixel art: this one is ' + n + ' beads across (you asked for ' + P.n + '). From ' + (BEAD_MAP_MAX + 1) + ' across the rose is drawn from its shape.');
  return {pegs: all, counts, W, H, reg, notes, mapN: map ? n : 0, bbox: [x0, y0, x1, y1], beads: all.length - counts[0]} };

globalThis.BeadGeom = (THREE, wasm, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const circ = (r, x, y) => K(K(CS.circle(r, 20)).translate([x, y]));
const U = a => a.length ? K(a.length > 1 ? CS.union(a) : a[0]) : null;
const rrect = (w, d, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, d / 2 - .01)); return K(K(CS.square([w - 2 * r, d - 2 * r], true)).offset(r, 'Round', 2, 24)) };
const ngon = (R, n) => K(CS.ofPolygons([[...Array(n)].map((_, i) => [R * Math.cos(i * TAU / n), R * Math.sin(i * TAU / n)])]));

function build(P) { try { return build2(P) } finally { free() } }
/* the layout and the outline of the board, shared by the board and the stencils */
function prep(P) {
  const L = beadLayout(P), p = P.pitch, pegs = L.pegs, o = L.reg, e = P.edge, r0 = p / 2 + e, [x0, y0, x1, y1] = L.bbox; let out;
  if (!pegs.length) return {L};
  if (o.kind === 'shape') out = U(pegs.map(q => circ(Math.max(r0, p * .72), q.x, q.y)));
  else if (o.kind === 'round') out = K(CS.circle(o.R + r0, 96));
  else if (o.kind === 'star') out = K(K(CS.ofPolygons([beadStar(o.R, P.points)])).offset(r0, 'Round', 2, 16));
  else if (o.kind === 'hex') out = ngon(o.R + r0 / Math.cos(Math.PI / 6), 6);
  else out = K(K(rrect(x1 - x0 + p + 2 * e, y1 - y0 + p + 2 * e, P.cr)).translate([(x0 + x1) / 2, (y0 + y1) / 2]));
  return {L, out} }
function build2(P) {
  const {L, out} = prep(P), notes = [...L.notes], p = P.pitch, pegs = L.pegs, mat = BEAD_MATERIALS[P.material] || BEAD_MATERIALS.abs;
  if (mat[2] === 'no') notes.unshift(`${mat[0]} softens at about ${mat[1]} °C. Ironing beads melt at roughly 130 to 160 °C, so a ${mat[0]} board or stencil will bend or melt. Print it in ABS or ASA, or something that takes more heat.`);
  else notes.unshift(`Ironing beads melt at roughly 130 to 160 °C, so PLA and PETG will not do. ${mat[0]} softens at about ${mat[1]} °C: iron on baking paper, quickly, and let the board cool flat under a book so that it does not warp.`);
  if (!pegs.length) return {empty: true, notes: [...notes, 'There are no pegs. Make the board bigger.']};
  if (pegs.length > 6000) return {empty: true, notes: [...notes, `${pegs.length} pegs is too many for this page. Use fewer beads across, or a smaller board.`]};
  if (P.bd > p + .01) notes.push('The bead is wider than the distance between the pegs, so the beads will not all fit side by side.');
  if (P.pd >= P.bd * .8) notes.push('The peg is thick compared with the bead hole. Try a thinner peg.');
  if (P.st < P.layer * 2) notes.push('The stencil is thinner than two layers. Make it thicker, or use a thinner layer.');
  if (p - (P.pd + 2 * P.pclr) < .4) notes.push('The holes for the pegs in the stencil leave a wafer thin wall between them. Reduce the play round the peg.');
  /* the board: a plate with a cone shaped peg for every bead position */
  const peg = K(Manifold.cylinder(P.ph + .02, P.pd / 2, Math.max(.2, P.pd / 2 * (1 - P.taper)), 14)), plate = K(out.extrude(P.plate));
  const board = K(Manifold.union([plate, ...pegs.map(q => K(peg.translate([q.x, q.y, P.plate - .02])))]));
  if (board.isEmpty()) return {empty: true, notes: [...notes, 'Nothing is left of the board. Try other sizes.']};
  const bb = board.boundingBox(), W = bb.max[0] - bb.min[0], D = bb.max[1] - bb.min[1];
  if (W > P.bedX || D > P.bedY) notes.push(`The board is ${W.toFixed(0)} × ${D.toFixed(0)} mm, bigger than the ${P.bedX} × ${P.bedY} mm bed. Use fewer beads or a smaller bead size.`);
  if (P.plate < 1.2) notes.push('A board thinner than 1.2 mm bends easily and warps when ironed.');
  notes.push(`${L.beads} beads in ${L.counts.slice(1).filter(Boolean).length} colours on ${pegs.length} pegs. Pegs, stencil and play are untested in plastic: print a small board first.`);
  return {empty: false, notes, pegs, counts: L.counts, beads: L.beads, board: tris(board), vol: board.volume(), bb, dims: `${W.toFixed(0)} × ${D.toFixed(0)} mm`, W, D, patW: L.W, patH: L.H};
}
/* A stencil: openings for the beads of one colour (c from 1 to 6, or 0 for all colours), snug holes for every other peg.
   It lies on the board, the beads drop through the openings, and the stencil lifts off over them. */
function stencil(P, c) { try { const {L, out} = prep(P); if (!L.pegs.length) return null;
  const ro = P.bd / 2 + P.play, rh = P.pd / 2 + P.pclr, cut = U(L.pegs.map(q => circ(c ? (q.c === c ? ro : rh) : (q.c > 0 ? ro : rh), q.x, q.y)));
  return tris(K(K(out.subtract(cut)).extrude(P.st))) } finally { free() } }
return {build, stencil};
};
}
