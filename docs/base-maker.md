# Base maker

Design notes for the Bases tab (added 25 Dec 2026). Code: `js/base-tex.js` (textures and masks, no page needed), `js/base-geom.js` (geometry), `js/base-model.js` (reading and placing a model to preview) and `js/base-app.js` (controls, views, export).

**Status:** checked in software only (`npm run test:base`): every example and every texture builds into closed solids, the colours never overlap and add up to the whole base, the height is right, and the model readers and placement agree. Nothing has been printed yet, so every value below is **untested**.

## Idea
Bases for figurines, models and other 3D art or prints. Choose a shape and a profile, then paint the top with layers of 3D texture. A layer can cover the whole base, or only random patches, a circle or box you place, a band along the edge, or a wobbly path. Textures are cut into the surface, and also carry colours, so one base prints in several filament colours.

## Shape and size
- Round or oval, rectangle (rounded corners), polygon (3 to 12 sides), one of the built-in shapes, or the outline of your own SVG file.
- Width, depth and height. The height is the top of the highest part of the texture.
- A list of tabletop sizes (25, 28.5, 32, 40, 50, 60, 80 and 100 mm round, three ovals, squares, rectangles, a hexagon).

## Profile
- Sides narrower at the top (a slope) or wider (flared, needs support), a chamfered or rounded top edge, a bottom chamfer, and an optional step at the bottom (a plinth).
- Presets: Straight, Sloped, Rounded, Stepped plinth, Flared, Bevelled.
- The Profile view shows the real cut through the finished base, with the texture, and a slider moves the cut across the width or the depth.

## Textures
19 textures: smooth, bricks, dungeon tiles, flagstones, cobbles, wooden floor, sandstone, rough stone, concrete, water, slime, urban paving, grass, mud, rocky ground, moss, cybernetic, sci-fi panels, sand ripples.
Each layer has: size, depth, roughness, joint width (where it has joints), pattern angle, a seed, and two colours (the surface and the joints, cracks, crests or tips).
- **3D relief or colour only.** Colour only leaves the surface below as it is and only follows the pattern with colour.
- **Where it shows:** everywhere (the bottom layer), random patches (cover, patch size, blend), a circle or box (place, size, turn, soft edge, ragged edge), along the edge (band width), or a path (width, direction, wobble). Any place can be inverted. Drag the dot in the Top view to move a circle, box or path.
- **Random layer blending:** the seed decides where patches fall and how bricks vary. Roll again gives another arrangement.
- Layers are drawn bottom to top. A smooth layer on top, in a placed circle, keeps a flat spot for a figure.

## Colours and export
- Up to 8 colours, as in the other tools. Each colour prints as its own part of the same base, cut in vertical columns from the colour map. STL (one file for each colour, zipped), STEP (only below 40,000 triangles) and 3MF.
- The texture grid is 0.7 mm by default. A finer grid gives sharper joints and takes longer. Above about 230,000 grid points the grid is made coarser, with a note.

## Hole and magnet
- A round or box hole in the top for a peg or tab under the model. A pocket for a magnet in the bottom, with clearance.

## Model preview
- Open an STL (binary or text), OBJ or 3MF file. It stands on the base in the 3D view, with its outline in the Top and Profile views.
- Adjust: which way is up in the file, turn, lean forward or back, lean sideways, height above the base, size in percent, and left-right and front-back position (or drag the outline in the Top view). Buttons: sit on the base, fit to the base, remove.
- The model is only a preview. It is not exported and is not saved with the design. Models that are far too big or small are scaled to fit when opened.

## Not done yet
- Nothing printed yet: grid size, joints narrower than 0.6 mm, magnet clearance 0.15 mm, flared sides, and colour columns on the sides.
- Textures on the sides of the base. Only the top is textured.
- Hollowing the underneath, and cutting the model's footprint out of the base.
- Editing the profile by dragging points.
- Bases larger than the bed, in several pieces.
