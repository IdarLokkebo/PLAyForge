# Knife maker

Design notes for the Knives tab (added 25 Dec 2026). Code: `js/knife-geom.js` (geometry) and `js/knife-app.js` (controls, views, export). Text and SVG import reuse the coin shapes code.

**Status:** checked in software only (`npm run test:knife`, 70 designs in Chrome): closed parts, colours that never share space, every part in one piece and flat on the plate, parts inside the bed or flagged, the tang inside the grip. Nothing has been printed yet, so every value below marked **untested** is a first guess.

## Idea
One tab for the handle, the scabbard and thin fit-test prints of the real tang and blade. Axes: x runs along the knife from the butt to the tip, y is the height of the grip (spine up), z is the thickness. The grip ends at x = length and the blade starts there.

## Handle
- **Grip shape:** length, height and thickness at the butt, the widest point and the blade end, where the widest point is, squareness of the section (2 = oval, 8 = nearly square), a curve (S-shape) of the centre line, a butt end (flat, rounded, ball, flared), rings by the blade or the butt, and finger grooves on the underside. The grip is built from many sections joined by hulls.
- **Tang:** measured (length, width at the blade, width at the end, thickness, rounded or squared end, up-down in the grip) or drawn in an SVG. The SVG is turned so its long side runs along x, scaled to the tang length (and to a width if given), and its right end sits at the blade. The slot is the tang plus the clearance (**untested**: 0.25 mm) and opens at the blade end. A note appears if the tang leaves less than 1.6 mm of wall at the side, or less than 1.6 mm of material on each face.
- **Build:** *Two scales* split at the middle plane, each with half the slot, printed flat face down (the slot is a bridge over the bed, so check the first layers). *One piece* has the slot closed at the butt and prints standing on the butt (slot open at the top, no supports), or lying on its side.
- **Holes:** any number of holes for screws, bolts and pins through both sides, placed by number or by dragging in the Side view. Each can have a counterbore for a head. They line up with holes in the tang.

## Styles
A style sets the grip, butt end, rings, finger grooves and decoration. It never touches the tang, blade, holes or colours.

| Style | Grip | Decoration |
|---|---|---|
| Simplistic | straight, slightly rounded | none |
| Comfort | big palm swell, oval | none |
| Tactical | squarish, three finger grooves | grip ridges, carved |
| Nordic | straight, rings at both ends | chevrons, carved |
| Viking | ball butt, rings | rope twist, carved |
| Art nouveau | flowing, slight curve | vine, inlay |
| Elvish | slim, slight curve | leaves on a vine, inlay |

## Decoration
Patterns are drawn flat and bent onto both sides of the grip: chevrons, dots, rope twist, grip ridges, lines, vine, braid, leaves, or your own SVG art repeated along the grip. *Carved in* cuts into the surface, *Inlay* cuts and fills with the decoration colour (printed in one piece, two colours that never overlap), *Raised* stands out from the surface. Depth, start and end along the grip, size, spacing and line width can be changed.

## Scabbard
- Two halves with a pocket for the blade, printed outer face down so the pocket is open at the top with no supports. The pocket is the blade outline plus the clearance (**untested**: 0.35 mm) and some room beyond the tip.
- The blade comes from measurements (length, width, thickness, tip: drop, straight back, clip, spear) or from an SVG with the ricasso at the left and the tip at the right.
- Closed with screws (clearance holes with countersinks in the front half, pilot holes in the back), with pins (pegs and sockets, **untested** clearance 0.35 mm) or just glued. Holes sit along the middle of the rim, away from the mouth. Optional drain hole at the tip.
- Belt loop: a printed tunnel for a belt of a given width and thickness, glued to the back. It prints standing with the tunnel vertical.
- Parts that are longer than the bed are turned to sit diagonally; ones that still do not fit get a note.

## Handle to scabbard joint
Some knives have a handle front that is angled, sloped or curved. **Handle to scabbard joint** sets an angle (-60 to 60°, positive leans the top of the face towards the blade) and a curve (positive scoops the face, negative domes it). The handle front and the scabbard mouth follow the same line, so they stay matched. Straight (0°, 0 mm) is the default. The mouth distance is measured along the middle of the blade. **Untested** in plastic.

## Fit tests
*Print: Quick fit tests* swaps the model for thin plates, by default 4 layers (0.8 mm):
1. **Tang outline:** a hole the shape of the tang, with clearance. Lay the real tang in it.
2. **Tang slots:** slots at the base, middle and end of the tang, with the width and thickness of the real slot.
3. **Blade tip:** the last few centimetres of the blade outline, open at the cut end.
4. **Blade slot:** a slot as wide and thick as the blade plus clearance.
5. **Grip slice:** the grip section at its widest, with the tang slot in it, to hold in your hand.

The notes list the slot sizes. Change the clearance or the measurements and reprint the tests before the whole model.

## Colours
Handle, decoration/inlay/raised art and scabbard each pick a filament from the design's colours, which can come from the filament library.

## Not done yet
- Nothing printed yet: clearances, bridge over the tang recess on the scales, pins, belt loop glue joint, rounded stepped edges of the scabbard.
- Scabbard decoration and a frog or dangler style belt fitting. Splitting a scabbard longer than the bed.
- Guards, bolsters and pommel caps as separate parts. A tang with several different thicknesses.
- A bevelled or curved blade for a tighter scabbard pocket (the pocket is a straight-walled outline).
