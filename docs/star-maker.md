# Star maker

Design notes for the Stars tab. Code: `js/geom.js` (geometry, plates, export) and `js/app.js` (controls and views).

## What it makes
- **Flat, then fold:** 1 mm panels with bevelled seams, thin hinges and optional glue strips.
- **Full 3D:** two halves or whole, hollow or solid.

## Geometry decisions
- One piece per arm is the default. The arm's four faces fan out around the tip, so all folds go the same way and the hinges sit on the outer surface.
- The bevel on each side is half the bend angle. Folds that bend inwards have the hinge on the inner surface.
- As single front and back sheets, the angles around the centre often add up to more than 360 degrees, so each sheet is split into sections when needed.
- Curved arms cannot fold along the ridge. Each arm becomes four strips.
- The 0.4 mm hinge and 0.15 mm clearance seem fine at the sizes printed so far.
- Joining strips can be oval (default), leaf, diamond, wavy or straight, so they do not look blocky through a lit star. Every shape stays inside the straight rectangle, so the fit is the same. Tips are 0.4 mm blunt, because sharp tips gave faulty STEP files. Not printed yet.
- "Light inside" in the 3D view shows the strips as shadows. It is a preview only.

## Not done yet
- Surface textures and cut-out patterns.
- Sending straight to OrcaSlicer.
- STEP files of curved stars can contain small surface faults. Their STL files are closed.
