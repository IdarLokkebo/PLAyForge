# Art maker

Design notes for the Art tab (added 23 Dec 2026). Code: `js/art-geom.js` (geometry), `js/art-app.js` (controls, views, export) and `js/art-colour.js` (colour suggestions, no page needed). Text, SVG import and the built-in shapes come from the coin maker.

**Status:** checked in software only (`npm run test:art`): closed parts, colours that never share space, art that stays in one piece, parts on the plate. Nothing has been printed yet, so every value below is **untested**.

## Idea
Stencil-like art used in several ways with a few tweaks. One tab, one design, and a switch at the top of the panel chooses the kind. Each kind shows only its own tools, so the panel stays short.

| Kind | For | Own tools |
|---|---|---|
| **Wall** | Walls, ceilings and along edges | Anchors (rails) |
| **Corner** | Wrapping round a corner, an edge or a beam | Folds and grooves |
| **Hanging** | Hanging from holes | Hanging holes, rings round them |
| **Standing** | Standing on a table | Stand: leg, L foot or U wings |

Shared by all of them: art layers, shape and size, loose pieces, anchors, folds and grooves, colours, match the room, printer.

## Art
- Layers: built-in shapes, text (three fonts, curved if wanted) and your own SVG files, in several colours. Later layers cover earlier ones. A layer can be **solid**, **raised** (stands out from the front, 0.2 mm steps) or **cut out** (a hole through the art).
- **Cut-out art:** the art is the plate. **Stencil plate:** a plate with the art cut out of it, fitting the art or round, square, diamond, hexagon or octagon. Stencils print in one colour.
- Drag a layer in the Front view to move it. "Scale of the art" resizes everything at once.

## Loose pieces
Art that hangs must not have floating bits, such as the rays of a sun, the dots of an "i" or the middle of an "O" in a stencil.
- Every piece is found, and each loose one gets a **bridge** to the nearest piece that is already joined, the closest one first. Bridge width, how many bridges per piece (1 to 3, spread round the piece), a thinner bridge on the back side only, and a longest bridge are adjustable.
- Pieces further away than the longest bridge stay loose and are shown in red with a note.
- **Override:** "Allowed to float" on a layer leaves its pieces alone. "Leave them" in Loose pieces turns joining off for everything.
- If there is a rail or a foot strip, the piece fixed to it counts as the main one.

## Anchors (rails)
A rail is a bar joined to one edge of the art: bottom, top, left or right, inside or outside the art. Length (0 = all the way), slide, width and **depth behind the art** are adjustable, with a square, chamfered or round profile for the lip. Screw holes along the rail make an easy fixing point. Several rails can be added, for example all four sides for a frame. Depth behind the art makes the print go front side down.

## Folds and grooves
Grooves are V cuts from one face that stop short of the other face by the **hinge thickness** (0.4 mm, two layers, as the star hinges).
- Each groove is as wide on the surface as it must be to close for its share of the bend: `2 × depth × tan(angle ÷ 2)`, plus 0.2 mm. The panel shows the result.
- **Grooves in each fold** share the bend, and the **bend radius** spreads them out for a soft corner. One groove gives a sharp edge.
- Corner: one fold for an edge or corner, two folds for a beam (the distance between them is the beam width). The fold line runs up and down or left to right and can be moved. Fold towards the back for an outside corner or the front for an inside corner.
- Wall and Hanging art can have one or two folds as well, for a curve in the art.
- The 3D view has a slider from flat to bent.
- Printing: grooves from the back print with the front down, so there are no overhangs. Grooves from the front print with the back down.

## Hanging
One to three holes, each with a ring of plastic that joins the art. The ring sits above the art or on it. Keyholes add a slot for a screw head. Hole size, ring width, spacing and position are adjustable.

## Standing
- **Leg:** a leg on a pin at the back, like a picture frame. Two ears on the back of the art hold the leg between them. The pin goes through the ears and the leg. The leg angle and the lean of the art are adjustable, the leg length and foot are worked out so the foot reaches the table, and the cut at the foot is flat on the table. The panel says if the art would tip over. The ears sit only where the art is solid, and a note tells you if the mount is over a gap. The leg and the pin print as separate plates (clearance 0.2 mm, pin 3 mm, 1.75 mm filament also works).
- **L foot:** a solid strip at the bottom is folded back to make a foot.
- **U wings:** solid strips at both sides fold back, like a screen.
- **Flat:** no stand.

## Match the room
Tell it what the art sits on (a beam or wall), the colours round it in front (ceiling, near walls) and far behind. It suggests colour schemes of 1 to 4 colours in a calm, balanced or bold mood: opposite colour, two accents, neighbours, three-way mix, tone on tone, ink and paper, a provocative clash, and brass or bronze. Schemes are sorted by contrast against what the art sits on, shown as a ratio (WCAG) with a word for it. "Use" puts the colours into the design. Tick "Show the room" to see the art in front of those colours in the Front view.
- Colours are worked out in OKLCH. Filaments differ from screens, so hold a sample against the real beam.
- Contrast is measured against what the art sits on only. The far wall and the foreground are shown, not required.

## Not done yet
- Splitting art larger than the bed into tiles.
- Raised layers that follow a fold.
- Stand leg with a folding hinge instead of a pin.
- Colours for a stencil (an inlay of colour behind the cut-outs).
- The room preview in the 3D view.
