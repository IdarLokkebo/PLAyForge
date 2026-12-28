# Wand maker (wand boxes)

New 27 Dec 2026. Tab: Wands (Gear group). Files: `js/wand-geom.js` (geometry), `js/wand-app.js` (controls, views, export), tests `npm run test:wands` (geometry, in Node) and `npm run test:wands-ui` (the page, in Chrome). **Status: checked in software only. Nothing is printed, so every clearance and every hinge is untested.**

Kinds: **Box** (PR 17) and **Stand** (this branch, built on the box). Both use the same wand length and thickness, and the same plate layout, views and export.

## Idea
A box for one wand, like the long old-fashioned wand shop boxes. Look is "old wand shop" in general: plain wood colour, bands, a raised lid panel, a label recess. No film names or logos. Write your own name on the label with a marker or a sticker.

## What you set
- **The wand:** length (80 to 600 mm, 340), thickest part (6 to 80, 22), room all round (2 to 20, 5). The inside is thickest part + 2 × room, in both width and height, and wand length + 2 × room long.
- **Box shape:** rectangle, chamfered (size adjustable) or hexagon. Wall 2.4 mm, lid play 0.3 mm.
- **Lid:** lift-off (like a shoebox lid with a skirt, 14 mm), hinged, sliding or end cap.
  - *Hinged:* the lid prints open beside the box, joined by 2 to 5 straps 14 mm wide and 0.5 mm thick that bend round the back. One-piece mode only.
  - *Sliding:* grooves in the long walls, a plate with a thumb notch. Rectangle shape, one-piece mode only. Both the box and the plate must fit the bed whole.
  - *End cap:* a tube with a cap that slips over one end (40 mm deep). The cap prints standing on its closed end.
- **Decoration:** bands round the box (0 to 10), rings at both ends, a raised panel on the lid, ribs beside the label, a label recess in the lid (70 × 16 mm, 0.8 mm deep). The end cap has none of the lid decoration.
- **How it is printed:**
  - *One piece:* body and lid each in one piece (lid upside down, body open side up, no supports). A part longer than the bed lies on the diagonal of the plate, or is cut into sections (as few as needed, or set by hand) that slide together and are glued: the outer half of the wall of one section overlaps the inner half of the next (overlap 10 mm).
  - *Separate plates:* each wall is a flat plate with mitred edges, to glue into a box. Plates and end plates are inside the walls.
  - *Flat-packed, folds up:* the walls of the body and of the lid are one flat strip with 0.4 mm hinges, printed with the outside face down, like the stars. The V gaps on the inside close when folded. End plates are separate and glued in. Hinged and sliding lids are replaced by a lift-off lid in the two flat modes, and a note says so.
  - In the flat modes long plates are cut into lengths that lock with dovetails (glue them), never on the diagonal, so more fit on a plate.
  - Bands and end rings are only made in one-piece mode. In the flat modes the lid panel, ribs and label are a separate top plate to glue on.

## How it is built
- A convex outline (rectangle, chamfered or hexagon) is offset by the wall thickness (mitred corners) and extruded along the wand. The body is the part below the split height (half the inside height by default), the lid is the part above it, bigger by wall + play, with a skirt reaching down over the body.
- Wall plates for the flat modes are the faces of that outline. The mitre angle of each joint is half the turn between neighbouring faces. The test puts every wall plate back where it belongs and checks that they fill the wall with no overlap and no gap.
- The plate layout shelf-packs parts, turns a part 90 degrees, or lays it on the diagonal (one part per plate) when it is longer than the bed.

## Views
3D shows the box closed, open (lid lifted or slid off, with the wand drawn inside) or the print plates with the bed outlines. Plates is the top view of each plate. Section is the cut through the middle with the wand.

## Tests
`npm run test:wands` builds 44 combinations (4 lids × 3 modes × 3 shapes, short wands, thin walls, a small bed, forced sections) and checks closed solids, parts on the plate, inside the bed, lid and body not overlapping, parts adding up to the whole, and the wall plates fitting. `npm run test:wands-ui` opens the tab in Chrome, builds every example, draws the views and exports STL and STEP.

## Not done yet / untested
- Nothing is printed: lid play, hinge straps, the 0.4 mm folding hinges, the dovetails and the section overlaps are all guesses.
- The hinged lid straps are a fixed length, worked out from the outline. They have not been tried round a back.
- No lock, clasp, lining or inner tray. Bands are not yet continuous over the section joints.

# Stands

Switch "Make a" at the top of Start to **Wand stand**. Examples run from simple to stylish.

## What it makes
- **On the wall, cradles:** two identical brackets, each a plate with countersunk screw holes and one or more U shaped cradles that stick out. The wand lies across both. Several wands step along the bracket (each cradle a little further along and up) so every wand lifts straight out. The angle (0 to 45 degrees) is how steeply the wand leans on the wall: the brackets print the same, the page says how far along and up the second bracket sits. Above 45 degrees a wand can slide out.
- **Standing, cradles (desk or shelf):** two feet, each a plate with a post that has one slot per wand, side by side. The wands lie across them. The distance between the feet is automatic (60 percent of the wand length) or set by hand.
- **Standing, sockets:** one base with a flared boss and a hole for the end of the wand, one per wand in a row. The wand can lean back (0 to 45 degrees). The hole is the width where the wand enters plus 0.8 mm play, and 33 mm deep. The note warns when the base is narrow for a tall wand.
- **Look:** *Simple* is plain blocks. *Classic* rounds the corners and flares the mouth of every cradle and socket. *Stylish* has pill shaped plates with a raised border, a bigger flare, and for sockets a stepped base with rings on the bosses.

## Numbers
Play round the wand 0.8 mm (0.2 to 2), wall round the wand 4 mm, plate 5 mm, screw 4 mm (countersunk head 1.9 times the screw), arm width 14 mm, width of the wand where it enters a socket 18 mm. Everything is **untested in plastic**.

## Tests
`npm run test:wands` also builds 20 stands (every mounting, look and 1 or 3 wands, a long spacing, a thick wand in sockets) and checks that a cylinder the size of each wand, in its drawn place, never cuts into the stand. `npm run test:wands-ui` builds every stand example in Chrome.

## Not done yet
- Wall cradles are made of two brackets only. No single long backplate, no keyhole slots, no shelf or cabinet.
- No lining, felt or rubber pads (a note suggests felt under desk feet).
- Sockets are round holes only. No bowl or fan layout.
