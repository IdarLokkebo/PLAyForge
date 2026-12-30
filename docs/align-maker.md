# Align (print angle tool)

Status: **stage 1**, new 28 Dec 2026, version 0.5.0. Software-checked only. Nothing here has been printed yet, so every number below is **untested** against real prints.

Plan and research: `alignment-tool/plan.md` in the App Workshop project files (4 stages). This file records what exists.

## What it does today (stage 1)
- Opens an STL, OBJ or 3MF (same reader as the Base maker, `js/base-model.js`), up to 1.2 million triangles. Drop a file on the 3D view or use Model > Open. The model is not saved with the design. A model that arrives under 5 mm across is scaled on its own by the unit that makes it 20 to 300 mm (metres ×1000, centimetres ×100, ×10, inches ×25.4) and Align says so. Under Model, **Size of the model** (percent), **Model is in metres: ×1000** and **Fit to the bed** (scales it to 95% of the bed, shown when it does not fit) cover the rest. Huge models are never rescaled by guesswork.
- **One column**: Align keeps its settings in one column, all sections together with no Design/Print split, so the model gets the room (Settings > Panel columns can still ask for 2 or 3).
- **Angle**: Tilt, Tilt towards and Turn sliders, plus As loaded, Upside down, Largest flat face down, Smallest footprint. The file's own up axis can be Z, Y, X or upside down.
- **Views**: Surface, Steps (heat map of where layer steps show), Overhangs (heat map of where support is needed, plate contact in blue). Layer lines can be switched on over any view (they fade out when the lines are smaller than a pixel, so zoom in). **Sharp lines** (off by default) draws a thin dark line at every layer boundary, a stronger one every ten layers, for close inspection; they stay crisp at any zoom and thin out instead of blurring when the layers get smaller than a few pixels. A Layer slider cuts the model at a layer, with an orange cut face. A Slopes tab charts how much surface sits at each slope and each overhang angle.
- **Best angles**: four sliders (smooth surfaces, fewer supports, low and quick, grip on the plate) and one button. Tries 480 even directions, the upright direction and the largest flat faces on a sample of up to 40 000 triangles, then lists up to five different ones with exact numbers (layers, height, share of surface with visible steps, share needing support).
- **Print settings**: nozzle 0.2, 0.4, 0.6 or 0.8 mm (line width is 1.05 times the nozzle), layer height 0.04 to 0.6 mm with Fine, Standard and Draft buttons, overhang limit 20 to 70 degrees (default 45). Bed size follows Settings > Printer.
- **Export**: STL, and 3MF up to 300 000 triangles. The model is turned, centred and set on the plate. A warning says when the chosen angle does not fit the bed.

## How the numbers work (all heuristics, tune after test prints)
- Slope = angle of a surface from horizontal. Flat (under 1 degree) and walls show no steps.
- A step shows as `h * cos(slope)` high, multiplied by how wide the step is compared with the line width (`run / (run + line width)`) and faded in between 1 and 5 degrees. Heat map red = steps as tall as a 0.2 mm layer, so finer layers visibly cool the map.
- "Steps show on x%" counts surface where steps are at least a quarter of the layer height.
- Overhang angle = how far a downward face leans from a wall (0 wall, 90 ceiling). Over the limit and not within 1.5 layers of the plate = needs support. Faces within 10 degrees of a ceiling at the plate are "on the plate".
- Best-angle cost = detail x steps + supports x supported area + speed x height + grip x plate contact (capped), each scaled to about 0 to 1, plus a penalty when taller than the printer. Different directions that print the same (a slab upside down) count once.
- Maths lives in `js/align-geom.js` and runs in Node (`npm run test:align`). The page is `js/align-app.js` (`npm run test:align-ui`, Chrome).

## Stage 2: detail zones and coach (30 Dec 2026, version 0.11.0, software-checked only)
- **Detail zones:** Detail zones section. Pick Detail, Keep clear or Erase, set the brush size (mm) and drag on the model. Brush Off or the right mouse button turns the model. Painted triangles show blue (detail) or purple (keep clear).
- **How it scores:** detail triangles count 5 times for layer steps, and detail and keep-clear triangles count 4 times for support contact, in the best-angle search, the numbers and the notes. Plate contact stays plain area. These factors are guesses (**untested**).
- **Guess detail areas:** marks curved cells facing up (normal up more than 0.15 and a cell whose normals differ). Walls and flat faces are left alone. It is only a starting point to correct by hand.
- **Marks** stay with the model in the window. They are not saved with the design and are not part of Undo (Clear all marks removes them).
- **Coach** (Off, Light, Full; Light by default): one tip under the 3D view for the current state. Full adds the reason and a reason under each best angle.
- Code: `AlignGeom.setZones`, `guessDetail`, per-triangle `M.wt` (steps) and `M.ws` (support), `M.zone`.

## Layout (30 Dec 2026)
- The Layer slider sits at the upper right of the 3D view, under the Surface, Steps and Overhangs buttons, so it leaves the lower part of the model free.
- The notes and coach tip sit to the right of the Slopes strip (full width on phones). 
- A **Paint detail** button in the 3D view turns the brush on and opens the Detail zones section.

## Stage 3a: base plate, fins, mouse ears (30 Dec 2026, software-checked only)
- Section **Base and fins**: Off, Plate and fins, or Plate only. Everything below is **untested** in plastic.
- **Plate:** a rectangle under the footprint, thickness 1 mm and margin 3 mm by default. The model rests on it at its lowest point.
- **Fins:** thin blades (1 mm, 4 of them by default) standing on the plate. The underside of the turned model is measured on a 1 mm grid; each fin top follows it, minus a gap of 0.15 mm so it breaks away. A fin piece needs at least 3 cells in a row and at least 0.8 mm height. Fins are left out where the underside is painted (detail or keep clear). Fins run along the long side, X or Y.
- **Mouse ears:** a disc of one layer at each plate corner, radius 8 mm.
- **Export:** the model, `base` (plate and ears) and `fins` are separate bodies in the 3MF, lifted so the plate sits on z = 0. The STL holds them all. Fins sink 0.2 mm into the plate so a slicer that merges them gets one solid.
- The preview builds the base about a quarter of a second after the angle stops changing. The notes give the plate size and the height with the plate. Not made by Align: the fin tip notch, fins that curve sideways.
- Code: `AlignGeom.makeBase`, `underside`, `fin`, `volumeOf`.

## Stage 3b: To Align from other tools (30 Dec 2026)
- Every tool with an STL button (Stars, Coins, Plaques, Frames, Art, Handles, Knives, Vessels, Bases, Cases, Wands, Beads, Crafting, Stamps) has a **To Align** button next to it. It presses that tool's own STL button, catches the file instead of saving it, and opens it in Align. Nothing needs saving first.
- The model arrives as one body, laid out as on the tool's plate. A tool with several plates (or "all plates, one file each") sends plate 1 and says so. Separate orienting of each part, and a shared plate layout for several parts, are **not done**.

## Stage 4 (30 Dec 2026, software-checked only)
- **Strength:** section Strength. *Strong axis* picks one of the model's own axes (X, Y or Z of the file, after the up setting) as the direction the load runs. *Load arrow* sets tilt and heading in the model's axes and draws a yellow arrow in the 3D view. Best angles then add a cost for how much of the load pulls across the layers (`AlignGeom.across`, 0 to 1), weighted by *Strength counts* (default 60), and name one angle "Strongest". Both are estimates, not a strength test. Not done: a strength heat map.
- **Settings advice:** section Settings advice. The *Quick ↔ fine* slider (0 to 100, 50 by default) gives layer height (never over 80% of the nozzle, 0.12 mm at most when painted detail still shows steps), walls, outer and inner speeds, cooling, seam, supports, ironing and adaptive layer height, each with a reason. *Use X mm layers* applies the layer height. All of this is a starting point and **untested**.
- **Time estimate:** plastic volume (walls plus 15% infill) over a flow that falls with quality (14 to 6 mm³/s at 0.4 mm), plus 5 s a layer. Leaves out supports, brim and warm-up. A rough guide, not a slicer time.
- **Settings sheet:** *Save settings sheet* writes a text file with the angle, layer height, numbers, base, estimate and the advice.
- **Compare angles:** keep an angle as A, try others and see layers, height, steps, support, plate contact, time and load side by side. *Go back to A* returns to it.
- **Resin (advice only):** Printer type Resin sets 0.05 mm layers and a 30° overhang limit and shows resin advice (tilt 30 to 45°, supports, drain holes, exposure from the resin maker). Heat maps still use the FDM maths.
- Code: `AlignGeom.across`, `loadVec`, `timeEstimate`, `advise`, `hms`.

## Not done yet
- Orca and Elegoo process presets (to be checked against the real slicers first), a strength heat map, resin-specific heat maps, several parts oriented and laid out together.
- Several parts on one plate; notch on the fin tip; fins that follow the part's curve sideways.
- 3MF for very large models.
