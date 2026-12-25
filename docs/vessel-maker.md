# Vessel maker (bottles and containers)

New 25 Dec 2026. Software-checked only: **nothing is printed yet**, so every clearance below is **untested**. Tab: Vessels. Files: `js/vessel-geom.js`, `js/vessel-app.js`, test `npm run test:vessels`.

## Two kinds
| Kind | What it is |
|---|---|
| Bottle | Drawn as a profile (radius r at height z, base up to the neck base) and turned round. Then a straight neck, then a closure. |
| Container | Round, square, rectangle or hexagon, with a lid. |

Parts print without supports: bottles and containers base down, closures **face down** (head or lid top on the plate). The 3D view puts the closure in place, can lift it off, and can cut the whole thing open.

## Bottles
- **Presets:** Apothecary flask (default), Wine bottle (small, 150 mm), Vial, Potion flask, Carafe, Wide-mouth bottle, Ornamental potion.
- **Your own:** click in the Profile view to add a point, drag to move, double-click to remove. Or type r and z for each point. "Trace from an SVG" takes the right-hand outline of the biggest shape in a drawing and fits it to the current height.
- **Smooth** draws radius as a smooth curve of height that never overshoots. **Straight lines** joins the points.
- **Fillable** (default) is hollow with a wall and floor you set (1.2 to 8 mm). **Ornamental** is solid, holds nothing and has no closure.
- The capacity in ml is the volume of the inside.

### Closures
| Closure | How it works |
|---|---|
| Cork | Tapered plug (taper 0.8 mm over its length), 0 to 4 sealing rings, a head wider than the neck. Plain, grip-ridge or hex head. |
| Screw cap | Thread on the neck, matching thread inside the cap. Pitch 3.5 mm, depth 1.4 mm, length 9 mm to start with. Right-handed. |
| Screw plug | The thread is inside the neck and on the plug's stem. |
| Snap cap | A cap over the neck that clicks onto a small bead (0.4 mm). |
| None | Open bottle. |

If the neck is too short for the thread or cap, it is lengthened and a note says so.

## Containers
- **Presets:** Round 40, 60, 80 and 100 mm, Square 70 mm, Box 120 × 80, Hex 70 mm. Width buttons for 40, 60, 80, 100 and 120 mm.
- **Lid types** (the choice between screwing and just fitting): Screw (round only), Press-fit (a ring on the lid presses into the opening), Slip-over (the top is stepped in and the lid slips over, so lid and container end up flush), None.
- **The lid adjusts itself.** A screw lid is as wide as the container, with the thread core worked out from lid wall + clearance + thread depth, and the opening narrows inside the thread. A slip-over lid steps the container in by lid wall + clearance. Where the opening narrows, it does so at 45° so it needs no supports, and a note gives the new opening. A screw lid on a non-round container falls back to press-fit and says so.

## Thread sizes (screw caps, screw plugs and screw lids)
- **Fine, Medium, Coarse** buttons set pitch and depth (bottles: 2 / 0.9, 3.5 / 1.4 and 6 / 2.2 mm; containers: 2.5 / 1, 4 / 1.5 and 8 / 2.5 mm). Medium is what the design started with. Coarse threads are stronger in a print and print reliably, but do not fit shop caps. Fine threads are neater but weaker and print less cleanly with a 0.4 mm nozzle. The sliders still adjust pitch and depth.
- **Standard size** (screw caps on bottles, and screw lids on round containers): 18-415, 20-410, 24-410, 28-400, 38-400, PCO 1881 (soda bottle), Mason jar regular mouth (70-450) and wide mouth (86-450). Choosing one sets the neck (or the container width, widened if the lid wall would not fit) and the pitch and depth to the chart values, so a shop cap or jar lid should fit the printed neck, and a printed cap should fit a shop bottle. Sizes: T / E / pitch in mm are 17.7 / 15.5 / 3.175, 19.7 / 17.5 / 3.175, 23.7 / 21.5 / 3.175, 27.4 / 25.0 / 4.23, 37.2 / 34.8 / 4.23, 27.4 / 24.9 / 2.7, 69.85 / 66.25 / 6.35 and 85.85 / 82.25 / 6.35. These come from published finish charts (nominal values, several give ranges). **Untested against real caps and jars**: print the thread test ring first.
- Standard threads are one continuous helix of the given length, not the exact 1 to 2 turn profile of a moulded finish.

## Fit
- **Fit clearance** 0.2 mm (range 0.05 to 0.6). Used between thread flanks, around plugs, inside caps and lids.
- **Thread test ring** (tick it under Fit and printer): a short ring with the real thread. Print it with the real cap or lid to check the fit in a few minutes, before printing a whole bottle.
- Closures are turned to the angle where their thread starts to meet the neck's thread, so the 3D view and the cut-open view show them screwed on.

## Checks in the test
47 designs (including every standard thread, fine and coarse threads, Mason jars): every part is a closed solid in one piece, sits on the plate inside the bed, closures clear the body when in place (cork sealing rings squeeze by design, under 1 mm³), the capacity is above zero (zero for ornamental), the thread is right-handed, the profile editor adds and drags points, undo works, files from outside are cleaned up, export gives triangles.

## Not done yet
- Nothing printed: thread clearance and shape, snap bead, cork taper and rings, watertightness (walls, first layers).
- Bottles that are not round (square or oval bottles), handles and lips, labels and embossed text.
- Screw threads on square or hexagon containers.
- Domed or ball heads on corks (they would need supports because heads print face down).
- Threads are one-start with a trapezoid profile; other thread shapes and tamper rings are not done.
