# Plaque maker

Design notes for the Plaques tab. Code: `js/plaque-geom.js` (geometry) and `js/plaque-app.js` (controls, views, export). Text, SVG import, built-in shapes and patterns come from the coin maker.

## Idea
Wall plaques, for example for football clubs, made of two prints:
- **Insert:** carries the main motif and can be swapped.
- **Frame:** holds the insert and has its own pattern, such as football panels.

Both have their own outline: round, square, diamond, hexagon, octagon, shield or an SVG.

## Light
- A **light** layer is see-through filament that runs from the back to the front, so light from behind shines through it.
- A **black backing** covers the rest of the back, so light only passes through the light layers.
- A **black edge** round each light layer stops light from spreading sideways into lighter colours. It can stop just under the front, or show on it.
- **Light filament thickness** below the insert thickness leaves an open pocket behind the light layer, which glows brighter.
- **Light channels** on the back of the insert carry light in from its edge, as open grooves or filled with light filament. They can continue through the frame, lined up.
- **Halo:** a gap right round the insert, with bridges that hold the frame together. The snap keys sit on the bridges.

## Frames
| Kind | Insert goes in | Prints |
|---|---|---|
| Ring with lip | From the back, against a lip at the front | Face down, nothing hangs in the air |
| Open ring | From either side, held by the keys | Face down |
| Tray with back | From the front, into a pocket. Windows in the back plate sit behind the light layers, or one big window | Back down |
| No frame | - | - |

- "Space behind the insert" adds depth for LED strips or to stand off the wall.
- Snap keys: a ridge on the frame clicks into a groove round the insert, as a line or as nubs. The bite is how far it sticks out minus the clearance.

## Checked in software only
- Every preset and the main options give closed parts, with no colours sharing space.
- Clearance (0.15 mm), key bite and the halo bridges have not been printed yet.

## Not done yet
- Hanging hooks or keyholes on the back.
- Printing the insert in several pieces when it is larger than the bed.
