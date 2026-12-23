# Coin maker (version 1, 17 Dec 2026)

Second tool in PLAyForge (Coins tab). Files: js/coin-app.js (controls, views, export), js/coin-geom.js (geometry), vendor/shapes.bundle.js (SVG import and three fonts), plus js/geom.js and vendor/manifold.bundle.js shared with the star maker.

## How a coin is described
- Thickness is measured at the rim. Rim height is how far the field sits below the rim.
- Each side has its own rim and its own list of layers: shape, SVG file, text, pattern or bead ring. Layers lower in the list sit on top.
- Each layer is flush, raised, sunken (coloured floor in a pocket) or engraved (empty pocket), with a depth, a colour and an option to go right through.
- Where front and back layers meet inside the coin, the front wins and the page warns.
- Shapes stop at the rim.
- Raised rim has three settings: none, same on both sides, or each side on its own. "Same on both sides" uses one width and height, so the coin sits in the middle of the rim. Printed as its own ring (Separate parts), both the coin and the ring lie flat on the plate, so nothing prints over air.
- Wall keys always have the same number of layers above and below them, so they sit in the middle of the wall. The key height moves by one layer when needed to allow that.
- The rim can go right through as one ring in its own colour, or reach a set depth. Rim height 0 gives a flat ring.
- The coin body can be one colour, front and back, or front, centre and back. The front and back thicknesses are set with sliders, measured from the field; the centre takes the rest.
- Engraving deeper than the front colour shows the centre colour.

## Spinning rim (untested in plastic)
- Print as > Spinning rim. The track is always round, also on coins with another outline. Both methods use the front rim's settings.
- All in one print: the coin has a 45 degree ridge that runs in a matching groove in the rim, so it needs no supports. The side on the plate is flat, so the rim only stands up on the other side. The coin's first 0.25 mm is chamfered so the gap does not weld shut. Defaults: 0.3 mm gap, track depth up to 1 mm, less when the rim is narrow or the coin thin.
- Pause and drop in: the coin sits between two sloping lips, so the rim stands up on both sides. The page gives the pause height and layer. The lips need a rim height of about 0.8 mm. Nothing on the coin may stand above the pause height.
- Checked in software: full turn without contact, and the coin cannot pass the rim.

## Interface
- Rim and edge has separate patterns for the outer edge and the inner edge of the rim (scallops, round bumps, teeth, square blocks). The inner pattern stands into the coin or is cut into the rim. A spinning rim only allows cut patterns, and the drop-in rim none.
- Sections: Start, Size and outline, Rim and edge, Front and back, Colours, Print, Fit and keys, Printer. Each shows a short summary, and open sections are remembered in the browser.
- js/panels.js (shared by all tools) handles one to three panel columns, Hints and the open sections. Columns are chosen in Settings. Since 22 Dec 2026 own presets are under File, My designs (see interface.md). Auto gives two columns from 1500 px (was 1440) and three from 1900 px.

## Printing
- Heights are rounded to whole layers, so colours never share half a layer.
- The Section view shows which layers mix colours and estimates filament changes. Shallow shapes leave the middle in one colour.
- A rim or raised shapes on the side facing the plate print over air. Use two halves, or flush or engraved shapes there.
- Separate parts has "Separate the rim only", on by default: the rim is one ring and the coin with all its shapes is one print, each on its own plate. Wall keys and clearance only exist between those two. Shapes inside print in several colours (AMS or CANVAS). Designs saved before 17 Dec 2026 as separate parts keep it off. Edge colour blocks go with the ring, or with the coin where they reach inside it.
- With that switch off, Separate parts gives one plate per colour, pockets widened by the fit clearance (0.12 mm, untested).
- Separate parts can have keys along the walls: a snap line, snap nubs or upright ribs, on the part that goes in or on the pocket wall. They work on shapes, through rims and edge blocks. Default 0.25 mm out, 0.4 mm high (untested). The bite is how far they stick out minus the clearance.
- The fit clearance is the gap on every side. Each shape, through rim and set of edge blocks can add -0.3 to +0.3 mm to it. Below zero is a press fit. The pocket changes size, never the part that goes in, so only the pocket part needs reprinting after a change.
- Snap keys need walls of at least 3 layers, ribs at least 2. The page names shapes that are too shallow.
- A shape that goes right through no longer removes what is drawn on the other side. Open holes always stay open.
- Two halves can have registration keys: holes for 1.75 mm filament, round pins, dimples, square keys, straight tracks, spokes or a ring track. Key clearance is 0.1 mm per side (untested).
- Keys that stand on a half make that half print with its coin face on the plate, so pick the flatter side. Loose keys avoid this: both halves get pockets and the keys print beside them.
- Keys need room: the pocket plus 0.4 mm of skin must fit between the split and the deepest shape or rim field. A 1.2 mm coin is too thin for keys.
- A through rim mixes colours on every layer. A plain 1.2 mm gold/white/black coin needs about 6 filament changes with the silver ring and 2 without it (0.2 mm layers).

## Files
- Colours never share space in a one-print coin: each shape is cut out of what is around it (largest overlap measured 0.0005 mm³). The part order in the slicer should therefore not matter.
- As a safeguard, files are numbered with the body colour first and the shapes after it, because slicers let the later part win where parts overlap. The numbers are load order, not filament slots.
- STL: one file per colour, all in the same position. STEP: one file with named, coloured bodies; some can have small surface faults.
- 3MF was not allowed as a download from the artifact, so it only works when the page runs locally.
- Meshes were checked in software.
- Fixed 17 Dec 2026, found in the slicer: the core kept a paper-thin skin at rim height, so it did not sit on the plate ("empty first layer", "floating regions"). It happened when the gap to the rim was exactly 0, and in one-piece or two-halves coins whose raised rim had its own colour. Coins exported before the fix should be exported again.

## Not done yet
- Text on the edge of the coin, textures, direct sending to OrcaSlicer.
