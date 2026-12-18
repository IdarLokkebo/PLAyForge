# Coin maker

Design notes for the Coins tab. Code: `js/coin-geom.js` (geometry) and `js/coin-app.js` (controls, views, export).

## How a coin is described
- Thickness is measured at the rim. Rim height is how far the field sits below the rim.
- Each side has its own rim and its own list of layers: shape, SVG file, text, pattern or bead ring. Layers lower in the list sit on top.
- Each layer is flush, raised, sunken (coloured floor in a pocket) or engraved (empty pocket), with a depth, a colour and an option to go right through.
- Where front and back layers meet inside the coin, the front wins and the page warns. A shape that goes right through does not remove what is drawn on the other side.
- The rim can be a ring of its own colour right through the coin, or reach a set depth. Its inner and outer edges have separate patterns.
- The body can be one colour, front and back, or front, centre and back.

## Printing
- Heights are rounded to whole layers, so colours never share half a layer. The Section view shows which layers mix colours and estimates filament changes.
- A rim or raised shapes on the side facing the plate print over air. Use two halves, or flush or engraved shapes there.
- **Separate parts:** "Separate the rim only" is on by default and makes the rim one ring and the coin one print. With it off, there is one plate per colour. The fit clearance (0.12 mm) is the gap on every side, and each part can add -0.3 to +0.3 mm. The pocket changes size, never the part that goes in.
- **Snap keys** along the walls (line, nubs or ribs) need walls of at least 3 layers, ribs at least 2.
- **Two halves** can have registration keys: holes for 1.75 mm filament, round pins, dimples, square keys, tracks, spokes or a ring track. The pocket plus 0.4 mm of skin must fit, so a 1.2 mm coin is too thin.

## Spinning rim
- **All in one print:** the coin has a 45 degree ridge that runs in a groove in the rim, so it needs no supports. The default gap is 0.3 mm. The side on the plate is flat.
- **Pause and drop in:** the coin sits between two sloping lips. The page gives the pause height and layer. The lips need a rim height of about 0.8 mm.
- Both are checked in software for a full turn without contact, and for the coin staying inside the rim.

Clearances for pockets, keys and spinning rims have not been confirmed in plastic yet.

## Files
- Each shape is cut out of what is around it, so colours do not share space and the part order in the slicer should not matter. As a safeguard, files are numbered with the body first. The numbers are load order, not filament slots.
- Cuts go slightly past walls that lie in the same plane. Exactly matching walls leave paper-thin skins that the slicer reports as an empty first layer or floating regions.

## Not done yet
- Text on the edge of the coin, textures, sending straight to OrcaSlicer.
