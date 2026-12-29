# Crafting tools

New 29 Dec 2026 (version 0.7.0). Tab: Crafting (Gear group). Files: `js/craft-geom.js` (geometry), `js/craft-app.js` (controls, 3D view, export), tests `npm run test:craft` (geometry, in Node) and `npm run test:craft-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every size and play value is untested.**

## Idea
Small helpers for fuse (ironing) bead work, made to the size of your beads. Idar's examples were a ridged picking tray with an open pouring side, a plain tray with a pouring corner, a small organizer with rows of bead-sized notches and a separate lid, and a spoon and needle handle. The designs here are our own, not copies. More simple tools can be added to this tab later.

## Make (pick one at the top)
- **Picking tray, ridged:** grooves with a round bottom, each `bead width + room` wide (2.8 mm for a mini bead that is 2.5 mm wide), with a ridge between them (0.9 mm). You set the number of grooves, so the tray width follows (14 grooves of mini beads is 54 mm). The front is open: tip the tray and the beads roll out. Walls on three sides.
- **Picking tray, plain:** a shallow tray with one corner cut down to the floor, for pouring.
- **Organizer:** a box with rows (one colour each) of pockets, one pocket per bead (default 10 rows of 14 for mini beads, 6 of 8 for midi), and a lid that plugs into the box with 0.25 mm play and a thumb notch. Two parts to export, the lid prints flat, plug up.
- **Needle tool:** a flat handle with, at each end, a **spoon**, a **needle holder** or a plain round end. Typical: spoon at end A, needle at end B. You enter the width of your own needle, and the hole is that width plus a play (0.05 mm: needle held with a drop of glue). Hold with **glue** or a **set screw** (M2, M2.5 or M3): a nut pocket in the top face and a hole down onto the needle. The handle is made thicker or wider by itself when the needle or the nut needs room, and a note says so. Defaults: 150 mm long, 12 mm wide in the middle, 6 mm thick, spoon 24 × 17 × 5 mm.

## Bead size
Mini 2.6 mm (the peg distance on the Beads tab; the bead is 2.5 mm wide and high) and Midi 5 mm, or your own numbers. Choosing a size also resets the tray and organizer counts to a sensible number. The grooves, pockets and ribs all follow the bead width and height plus the room round a bead (0.3 mm).

## Not done yet
- Everything is unprinted: groove room, the lid plug play, the needle hole play, the nut pocket and the spoon depth.
- The tweezer-like squeeze handle from the second example picture is not made (the needle handle is a plain bar). A spring handle that moves the needle would need a test print first.
- A tilted tray floor, a stacking organizer, a needle cap, and a tray with a lid.
- A tray or organizer sized to a given width instead of from the groove count.
