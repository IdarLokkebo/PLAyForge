# Stamp maker

New 29 Dec 2026 (version 0.10.0). Tab: Stamps (Artwork group). Files: `js/stamp-geom.js` (geometry), `js/stamp-app.js` (controls, 3D view, export), tests `npm run test:stamps` (geometry, in Node) and `npm run test:stamps-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every size, play and bump value is untested.**

## Idea
Stamps for putting figures on surfaces (clay, paint, model bases), not for envelopes. A stamp is three parts that click together, so one holder can be used with many pads:

1. **Holder:** the grip. Has a square **peg** at one end and a hole for a string.
2. **Base:** a hard plate with a square socket in the back for the peg, and a pocket in the front for the pad.
3. **Pad:** a flat plate with the raised pattern, printed in soft TPU. It snaps into the base pocket under a small lip.

Rollers are made in the same tab: a plain pattern roller, or a soft sleeve over a hard core, with an optional fork handle and axle pin.

## Whole stamp, holder, base, pad (pick at the top)
- **Standard pegs:** Small 25, Medium 35, Large 50 mm square, or your own size. Anything with the same peg size fits together. The socket is the peg plus a play of 0.15 mm, and four small bumps (0.3 mm) on the peg press on the socket walls so it holds.
- **Holder:** knob or slim bar grip, with an optional **rounded, larger ball end** (default 42 mm on a 26 mm shaft; the grip grows taller if the ball needs room), easy to hold and does not slip out of the hand. The ball stands on a small flat cut where it is 45° steep, so it prints without support. Idar's example is the preset "Ball grip, easy to hold". prints standing on the top of the grip with the peg pointing up. 0, 1 or 2 teardrop shaped string holes (they print without support). Two colours: the grip and, from the middle of the grip toward the peg, the neck. They are exported as separate parts in the same coordinates (one 3MF, "All parts together") or you change filament at the layer shown in the notes.
- **Base:** grows to fit the pad plus a wall (2.4 mm), and is never smaller than the peg plus walls. Face **flat** or **rocker** (convex, curved one way, radius 25 to 400 mm). A flat TPU pad bends to fit the rocker, so the same pads work on flat and curved bases. Pocket play 0.1 mm, lip over the pad 0.4 mm, and a 3 mm vent hole behind the pad to push it out. Prints on its back, pocket opening up.
- **Pad:** printed flat in TPU, pattern up. Outline: square (rounded corners), round, or **follows your picture** at an adjustable border. If the picture is in separate pieces, the outline follows the outer edge of all of them. Patterns: your own SVG, dots, lines, grid, diamonds, honeycomb, waves, rings, stars. The picture is **mirrored** by default so the print on paper reads the right way round. Options: raise the background instead, turn the picture, pick one colour layer of the SVG. Warns about details thinner than two nozzle lines.

## Pattern pictures
The pad and roller patterns are chosen from small thumbnails with the name under them. They are drawn by hand to tell the patterns apart, not from the 3D model. "My own picture" shows your picture once one is loaded.

## Roller
Patterns: straight ribs, spiral ribs, diamond knurl, dots, stars, diamonds, or your own SVG repeated round the roller. Repeats, motif size, gap, stagger and a plain end margin are adjustable. The motif is made smaller if it would touch its neighbours. Prints standing on one end. Bore 6.3 mm by default (a 6 mm axle, such as a mini paint roller frame). **Soft sleeve on a hard core:** the sleeve slides over the core with a play of 0.2 mm and stops at a flange. **Fork handle and axle pin:** flat parts, glued at the pin end. This is the base for pattern rollers for bases and backgrounds later.

## Pictures, saving and the art library
- **Choose a picture (SVG)** offers the shared art library first (the SVG tools update), with a button to pick a file instead. Stamps is also a **Send to** target, so a drawing from Trace or the library goes straight onto a pad (or a roller, when the roller is open).
- **Saving:** File > My designs keeps each design by name in this browser, with its own picture inside, and opens it again later. Make one design per pad (for example "Heart pad", "Honeycomb pad") and reopen it when you want to print another copy or change the size. File > Save to a file works the same way. The picture is stored in the design, so it stays even if the library entry is deleted.

## Not done yet
- Everything is unprinted: peg and bump fit, pad snap, TPU pad thickness on a rocker, roller bore.
- Compound curves (a domed stamp) are not possible with flat pads, so only one-way curves are made.
- A rolling stamp with a pad that wraps round a roller (a flat pattern bent on a roller) is not made. Rollers use repeated motifs or ribs.
- Seamless photo textures on rollers, and an assembled view of the parts.
