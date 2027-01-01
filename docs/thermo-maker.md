# Thermo maker

New 31 Dec 2026. Tab: Thermo (Gear group). Files: `js/thermo-geom.js` (geometry and heat advice), `js/thermo-app.js` (controls, 3D view, picture and model loading, export), tests `npm run test:thermo` (geometry, in Node) and `npm run test:thermo-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every size, play and heat value is untested.** The version number and the `added` label in `js/whatsnew.js` were left for the release that ships it (Thermo is listed as 0.12.0 there only so the labels and tests work meanwhile).

## Idea
Thermo forming here means: print a flat mesh (or a thin solid sheet), heat it until it is soft, and press it over a printed mold. The mesh stretches by opening its cells, so a flat sheet can take a domed shape. Two formed halves can be joined into a closed shape such as a locket. This is the printed PLA or PETG reading, not vacuum forming of bought plastic sheet.

Planning notes and sources: `/mnt/project-files/thermo/thermo-molding-options.md` in the App Workshop project.

## What it makes (pick at the top)
- **Mold:** a plate with the shape standing on it (a smooth rise from the edge) and clamp posts round it. Shapes: heart, oval, rectangle, the outer edge of your own SVG, or your own model (STL, OBJ, 3MF) as the mold itself. Fullness slider: 1 is a cone, 2 a round dome, 5 or more a box with round edges. A small draft keeps the sheet from catching on the walls. Optional vent holes (for solid sheets).
- **Frame:** a plate with a window a little wider than the shape. It pushes the flange of the sheet flat onto the mold plate while the middle is formed.
- **Clamp:** posts only (friction), posts and knobs (knobs press onto the post tops), or M3 bolts with nuts in hex pockets under the plate (plate 5 mm or more). 3, 4 or 8 posts.
- **Sheet:** printed flat. Solid, honeycomb, triangles, wavy (gyroid) or grid, with a solid edge round the mesh and a solid clamp flange with post holes. The notes say how much the free part must stretch (my estimate: a solid sheet thins out above about 15%, a mesh copes with about 60%).
- **Joining two halves** (built into the flange): weld flange, lace holes for sewing or lacing, zip-tie slots, or hinge and clasp lugs (two lugs with holes, top and bottom, for a locket). Print two sheets.
- **Formed preview:** the sheet draped over the mold in the 3D view, to show the idea. It is a picture, not a part, and is left out of every export.

## Heat advice
Follows the method (heat gun, hot water, both), the sheet material (PLA or PETG) and the mold material (PLA, PETG, ABS or ASA). The point: in hot water the mold is as hot as the sheet, so a PLA mold softens (bad), a PETG mold is fine for a PLA sheet, and a PETG sheet needs an ABS or ASA mold. With a heat gun a thin sheet or mesh carries so little heat that a dense PLA mold is fine. Soft PLA can stick to a PLA mold, so the advice always suggests baking paper, talcum powder, silicone spray or PTFE tape. Sources show only the thin-mesh heat-gun case (Hackaday, "Print flat, curve later") and PLA formed in about 70 °C water; the rest is an estimate.

## Example stored
The first example, "Heart locket, honeycomb mesh", is also the default design when the tab is first opened: a heart mold with four posts, a frame, four knobs, and a honeycomb sheet with hinge and clasp lugs. More examples: gyroid mesh, round dome with a solid sheet, soft cone, boxy lid with lace holes, and a picture outline.

## Not done yet
- Printed test of anything: plate and frame fit (post play 0.2 mm), knob fit, lug holes, mesh line width 0.8 mm, how much a mesh really stretches.
- Two-part press molds, slit and dart patterns for double curves, unfolding a sewing pattern into a mesh (shares outlines, seam allowance and edge holes with the sewing tool).
- A printed pin hinge (the lugs are tied with cord for now).
- Own pictures as the pattern, text, and sending a model from other tools into the mold.
