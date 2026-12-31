# Sewing maker

New 31 Dec 2026 (version 0.13.0 planned; the tool is marked "added 0.12.0" in `js/whatsnew.js` until the release PR sets it). Tab: Sewing (Gear group, after Crafting). Files: `js/pattern-core.js` (shared outline maths), `js/sew-geom.js` (geometry, examples), `js/sew-app.js` (controls, flat picture, 3D view, export), tests `npm run test:sew` (geometry, in Node) and `npm run test:sew-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every thickness, clearance and hole size is untested.**

## Idea
Small cloth projects: dolls, bags, dice bags, ears, trinkets, pouches. Cloth is cut and marked with a **template**, and parts that must be stiff get an **insert**. Everything prints flat, thin, face up.

- **Template:** a thin plate (default 1.0 mm) in the shape of the cut line. Pin holes sit in the middle of the allowance (so a pin goes through where the cloth will be cut away), or a grip texture of tiny dots keeps felt and fleece in place. The sewing line is dashes cut through (draw through them with pencil or chalk) or a shallow groove. Fold lines are dashed grooves. Notches are small tabs on the cut line with the letter engraved beside them. A grain arrow, the name of the piece and "x2 (half mirrored)" are engraved. Optional raised edge to guide a marker or rotary cutter.
- **Insert:** the part of a piece inside a zone, printed a little smaller than the sewing line (clearance 0.4 mm), 0.8 mm thick, with a border (4 mm) with sewing holes (1.2 mm every 4 mm) so it is stitched into the seam or onto the cloth. Surface: solid, grid, honeycomb, round holes, or flexible slots. Thin hinge lines (1.6 mm wide, 0.4 mm left) at the fold lines. A zone can be marked Flexible (TPU colour slot).
- **Pieces:** a rectangle (own corner radii top and bottom), an oval, or your own SVG drawing (longest side given its real size). The outline can be the sewing line (add allowance) or the cut line (allowance included, the sewing line is worked out inside it). Per-side allowance for rectangles (hems and casings).
- **Flat picture:** shows the cut line, sewing line, zones, fold lines and notches of the selected piece. Drag on it to draw a zone, or click the outline to place a notch.
- **3D on the bed:** all parts laid out as they print. Pieces are packed in rows on the bed; the notes say when something does not fit.
- **Units:** centimetres or inches, switchable at any time. Everything is stored in millimetres. Print details (thicknesses, holes) stay in millimetres.
- **Examples:** Mini drawstring bag (the starting design: 10 × 12 cm panel, 3 cm top allowance for the casing, stiff bottom insert), Pouch with a stiff flap, Round ear with an insert (flexible TPU inserts).

## Exports
STL, STEP and 3MF of all parts or one part, like the other tools. Also **Outlines (SVG)**: cut line (solid), sewing line (dashes), fold lines and notches at full size in millimetres, to print on paper. And **Piece set (JSON)**: the pieces as plain data (`format: playforge-pieces`, outlines in mm, notches, folds, zones), for other tools.

## Shared module for other cloth tools
`js/pattern-core.js` (`PatternCore(wasm, K)`) holds what the thermo moulding tool can reuse: rectangle and oval outlines, SVG outlines, seam allowance (grow and shrink, per side for rectangles), points at an even spacing along an outline with their outward direction (`pointsAlong`, `resample`), round holes along an outline (`holesAlong`), dashes (`dashesAlong`, `dashLine`), a ring of 720 positions round the outer outline clockwise from the top (`ring`, `onOutline`), notch tabs, lattices of holes (`lattice`) and bed packing (`pack`). Works on manifold CrossSections in millimetres, y up.

## Not done yet
- Everything is unprinted: pin and sewing hole sizes, insert clearance, hinge thickness, grip dots.
- Pieces bigger than the bed are not split, only warned about. No tiling to A4 paper.
- Per-edge allowance only for rectangles; notches only by position round the outline (no matching check between edges yet, no edge length comparison).
- No ready-made pattern library (cap crown, ears, plush body); no flat prototype joints (tabs, hinge strips, heat gun welds); the piece set is not read back in.
- Fold lines and zones are straight and axis-aligned.
- The label text needs the fonts of the app, so the Node tests do not cover it.
