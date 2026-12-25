# Handle maker

Design notes for the Handles tab (added 25 Dec 2026). Code: `js/handle-geom.js` (geometry) and `js/handle-app.js` (controls, views, export). Test: `npm run test:handles`.

**Status:** checked in software only: closed single-piece solids, on the plate, inside the bed, screw holes that cut through, STL and STEP export. Nothing has been printed yet, so every value below is **untested**.

## Idea
Replacement or new handles for kettles, pans, pots and other equipment. One swept grip plus a way to fix it. Model axes: the handle starts at the origin and runs along +x, width is y, thickness is z.

## Grip
- **Styles:** Modern (squared section, soft edges), Simple (plain oval bar), Comfort (rounded, swells under the hand), Art nouveau (slim stem, belly, waist, leaf-like end). A style sets the shape of the section and how its size changes along the grip.
- **Size:** length, width, thickness, slimmer towards the end, rounding of the end.
- **Stand-off:** a slim neck before the grip (length and size as % of the grip) to keep the hand away from the hot wall.
- **Curvature:** sideways curve and a curve up or down, each in degrees. Even arc, or an S curve for a whiplash line. The curve starts after the stand-off.
- **Comfort shaping** (any style): swell in the middle, 0 to 6 finger grooves on the underside with their depth.

## Mounting
- **Flat tab:** a plate behind the grip. Width, length, thickness, 1 to 3 holes, hole size, distance between the holes, clearance (0.2 mm), countersink on top, hex nut pocket underneath. Holes are pushed closer together, with a note, if they do not fit the tab.
- **Screw into the end:** a blind bore along the axis for a long screw or stud through the pot wall (size, depth, clearance).
- **None**, and an optional **hanging hole** through the end.

## Strength
A rough bending estimate from the section of every ring along the grip, with the load at three quarters of the length. Allowed stress is a cautious value per material across the layers (PLA 25, PETG 22, ASA 20, nylon 40 MPa), times 1.8 when the load runs along the layers. It reports the weakest point and kg pushing down and sideways, and the tab separately. It does not model the screws, heat or creep.

## Print
Flat (screw holes upright, sideways curves flat, a lift needs supports) or on its side (a lift needs none, a sideways curve needs supports, screw holes print horizontally). Notes say which applies. The part is centred on the bed with its lowest point at z = 0. A note on every design says printed plastic is not food safe or heat safe and gives the material's temperature limit (PLA 50, PETG 70, ASA 90, nylon 120 °C, all untested).

## Not done yet
- Loop and bail handles (kettle top arcs), two-sided brackets, lid knobs.
- Import of a profile or a measured tab from SVG.
- Decoration or textures on the grip (the knife handles use SVG art; handles could share it).
- Heat tests and a printed fit check of the tab and bore sizes.
