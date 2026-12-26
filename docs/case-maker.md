# Case maker (standing display case)

New 26 Dec 2026. Tab: Cases. Files: `js/case-geom.js` (geometry), `js/case-app.js` (controls, views, export), test `npm run test:cases`. **Status: checked in software only. Nothing is printed, so every clearance is untested.**

## Idea
A standing display case for figurines, minis and collectables: a plinth, a lid and four panes of glass or clear acrylic that you **buy**. The glass stands in a groove in the plinth and in the lid. The lid lifts off. Printed in one colour. Idar chose this as the first kind of case. Wall cabinet and a hood over a base are later kinds.

## How it is built
- The model stands with its base at z = 0. Width is x, depth is y.
- **Groove:** a rectangular ring, glass thickness + 2 × play wide (3.8 mm for 3 mm glass with 0.4 mm play), 8 mm deep, in the top of the plinth and the underside of the lid.
- **Panes:** front and back run the full width (inside width + 2 × glass thickness). Left and right fit between them (inside depth). All are the same height: height between plinth and lid + 2 × groove depth − 1 mm. The page lists the sizes to order.
- **Plinth and lid** have the same rounded outline: the glass footprint plus the wall outside the groove (9 mm), corner rounding 5 mm. Plinth 20 mm high, lid 14 mm. The lid rests on the glass.
- **Label recess:** a 1.6 mm deep recess in the front of the plinth (60 × 9 mm) for a plate or a paper label. On by default.
- **Cable hole** (off by default): a tunnel under the groove from the back of the plinth, then a hole up into the case, for an LED strip. Needs a plinth at least hole size + 2.4 mm + groove depth high.
- **Printing:** the plinth as it is and the lid turned over (groove up), side by side on the plate, or one behind the other on a narrow bed. No supports. A note says when they do not fit together, or one is larger than the bed.

## Settings
Inside width, depth and height (30 to 220, 300 mm), glass thickness (2 to 8 mm, 3), play (0.4), groove depth (4 to 16, 8), wall outside the groove, plinth and lid height, corner rounding, material (PLA, PETG, ASA: heat note for lights), colour, layer height, bed size. Examples: Figurine case, Small mini case, Tall collectable, Wide shelf case, Glass 5 mm.

## Views
3D shows the case with the lid lifted off its glass (glass drawn clear). Top and Side show the glass over the printed parts. Section is a cut through the middle.

## Tests
`npm run test:cases` checks every example and the harder combinations: closed solids, exactly two pieces on the plate, inside the bed, panes that never cut into the printed parts, STL and STEP export, saving and reopening a design.

## Not done yet
- Wall cabinet (shadow box with a hinged glass door) and a hood over a base. The Frames tab's shadow box covers the wall case without a door.
- A shelf inside, corner posts, a hinge, magnets, a lit plinth, a glass lid (the lid is printed).
- Hollow plinth to save plastic (the slicer's infill does that for now; the weight shown is for a solid part).
- Shift+number reaches only the first ten tools, so Cases is reached from the tool list.
