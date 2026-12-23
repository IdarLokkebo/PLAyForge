# Star maker (app, version 1, 16 Dec 2026)

Parametric Christmas star generator. Since 17 Dec 2026 it is the Stars tab of PLAyForge (formerly the artifact "Maker tools"), beside the coin maker (see coin-maker.md). Files: index.html (layout), js/app.js (controls, views, export), js/geom.js (geometry), vendor/manifold.bundle.js (solid modelling library manifold-3d 3.0.1).

## What it makes
- Flat, then fold: 1 mm panels with bevelled seams, thin hinges and optional glue strips.
- Full 3D: two halves or whole, hollow or solid.

## Geometry decisions
- One piece per arm is the default. The arm's four faces fan out around the tip, so all folds go the same way and the hinges sit on the outer surface.
- Bevel on each side = half the bend angle. Folds that bend inwards have the hinge on the inner surface.
- Front and back as single sheets: the angles around the centre often add up to more than 360 degrees, so each sheet is split into sections when needed.
- Curved arms cannot fold along the ridge. Each arm becomes four strips.
- The printed arms are bevelled to fit exactly. The 0.4 mm hinge and 0.15 mm clearance seem OK at the sizes printed so far (17 Dec 2026).

- Joining strips (18 Dec 2026): shapes oval (default), leaf, diamond, wavy, straight, plus roundness and length, so they do not look blocky through a lit star. All shapes stay inside the old rectangle, so fit is unchanged. Tips are 0.4 mm blunt, because sharp tips broke STEP files. Not printed yet.
- "Light inside" switch in the 3D view shows the strips as shadows. Preview only.

## Not done yet
- Surface textures and cut-out patterns.
- Sending straight to OrcaSlicer (needs a version that runs on the computer).
- 3MF is written by the code, but artifact downloads did not allow .3mf. It works when the page runs locally.
- STEP of curved stars can contain small surface faults. STL is clean.
