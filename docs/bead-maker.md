# Bead maker (ironing beads)

New 29 Dec 2026 (version 0.6.0). Tab: Beads (Artwork group). Files: `js/bead-geom.js` (patterns, layout, board and stencil geometry), `js/bead-app.js` (controls, views, export), tests `npm run test:beads` (geometry, in Node) and `npm run test:beads-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every size and play value is untested.**

## Idea
Pegboards and stencils for ironing beads (Hama, Perler, Artkal), made to match a bead pattern. The first patterns are a rose seen from above (the open flower) and a rose seen from the side. You choose how many beads wide the pattern is, and the board follows.

## What you set
- **Pattern:** four roses: from above with layered petals, from above in full bloom, from the side with the flower open (layered petals, sepals, stem and leaves), and a rose bud from the side. Beads across (8 to 90). Mirror, for when the side facing up while you iron ends up facing down.
- **Bead colours:** six colours, each with a name and colour. The panel counts the beads per colour.
- **Beads and pegs:** Mini (2.6 mm between pegs), Midi (5 mm) or your own measurements: distance between pegs, bead width and height, peg width and height, peg taper. Defaults: mini bead 2.5 mm, peg 1.2 × 2.2 mm; midi bead 5 mm, peg 2.4 × 4 mm. Measure your own boards.
- **Board:** peg layout (square, offset rows, round rings), board shape (rectangle, circle, hexagon, six pointed star (or five), which starts with offset rows like the star board in Idar's photo, or cut to the pattern), size (fit the pattern plus empty pegs round it, or set by hand: pegs across and down, or rings), thickness, border, corner rounding.
- **Stencils:** thickness (0.6 mm), play round a bead (0.25), play round a peg (0.2).
- **Material:** PLA, PETG, ABS, ASA, polycarbonate, nylon. PLA and PETG show a warning, and a note about heat is always visible.

## How the patterns are drawn
Each rose is a stack of layers painted front to back (petals, sepals, leaves, stem), with a dark edge line round every layer so overlapping petals show. Each bead looks at 16 points in its own square and takes the commonest colour, with edge lines counting extra, so thin lines survive at few beads (the pixel art way of making a picture small). The top rose switches to a simpler spiral when the beads are few (under about 33 across). Eight colours: deep red, red, rose, pink, dark red, dark green, green, light green. The shapes follow the rose photos Idar sent, but they are drawn by formulas, so they are a starting point to refine. The side rose looks best from 30 beads across; the top roses are weakest below 30.

## Small sizes: hand drawn maps
The formula roses do not read as roses below about 30 beads across. The rose from above and the rose from the side therefore have one hand drawn pixel art map each, 16 beads across (`BEAD_MAPS` in `js/bead-geom.js`: digits are palette colours, `.` is empty). Up to 20 across the map is used and the tool says so; from 21 across the pattern is drawn from its shape, and a hint under the slider says the roses look best from about 30 across. Scaled 24 and 32 maps were tried and looked worse than the formula, so they were dropped. Several generated and photo-quantised small roses were also tried and not kept. Better small maps are still wanted: draw them as pictures and open them with Own picture. Full bloom and Bud have no maps. Looked at on screen only, not yet built from beads.

## Own picture
Pattern 'Own picture' > Open a picture. One pixel becomes one bead for pictures up to 64 pixels; see-through pixels stay empty; colours are matched to the nearest of the 8 bead colours (your edited colours count). Bigger pictures, such as photos, are shrunk to the beads-across value and need 60 or more beads to be recognisable (limit 96 across). The map is saved in the design (`image`). Not done: removing a plain background colour, cropping, dithering.

## What comes out
- **Board:** a plate with a tapered peg for every bead position, flat on the bed, pegs up. In "cut to pattern" mode the board has pegs only under beads.
- **Stencils:** one per colour, and one for all colours. A stencil lies on the board with the pegs through snug holes. Where that colour goes the stencil is open (bead width plus play), so the beads drop in, and the stencil then lifts straight off over them. Openings next to each other merge.
- **Print on paper:** a page file (HTML) to print at 100%, true size (every bead as far from the next as the pegs are), not mirrored. When the pattern fits on one A4 or Letter page it is ONE page: the artwork sits in the lower right corner, the 50 mm test square, instructions and colour legend with counts fill the free space at the top (or in a left column when the pattern is tall and narrow). If the pattern fits a page but not together with the notes, the notes get a first page and the artwork a second, still in the lower right corner. Patterns bigger than a page are split into tiles with corner marks, and the first page has the overview. Tape it to the back of a see-through board with the printed side to the board and place beads looking through. Printing is checked by eye on screen only, not on a printer.
- **Colour map (SVG):** every bead drawn in its colour, with a legend and a count per colour. It is also the Colour map view.

## Layouts
- **Square:** straight rows and columns.
- **Offset rows:** every other row half a peg to the side, with rows 0.866 of the distance apart (honeycomb), so the pattern is squashed a little in height.
- **Round rings:** a middle peg and rings one peg step apart, `floor(2πk)` pegs on ring k.
Any layout can have any board shape.

## Heat
Ironing beads melt at roughly 130 to 160 °C (the iron is set higher than that on the paper). PLA softens at about 55 °C and PETG about 75 °C, so they are refused with a warning. ABS and ASA (about 95 to 100 °C) are listed as "ok for quick pressing on baking paper"; polycarbonate and nylon as better. The numbers are rough values, not tested.

## Not done yet
- Reading a photo of a board to find the layout and the distance between pegs (needs a known size, such as two clicked pegs and their distance). Idar has a test photo (square, hexagon, star and three round boards).
- More shapes from your own images, or from average shapes.
- Standard board sizes as one-click presets (measure yours first), board connectors.
- A stencil with the colours marked by hole shape was left out: beads cannot pass through holes smaller than the bead, so a marked stencil would have to stay under the beads while ironing.
- Printing: nothing has been printed. Warping, the peg fit and the stencil play need a test board.
