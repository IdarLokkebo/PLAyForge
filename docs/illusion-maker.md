# Illusions

New 1 Jan 2027 (version 0.14.0). Tab: Illusions (Artwork group). Files: `js/illusion-geom.js` (grids, colours, solids, runs; also runs in Node), `js/illusion-app.js` (controls, 3D view, picture view, export), tests `npm run test:illusions` (geometry, in Node) and `npm run test:illusions-ui` (page, in Chrome). Software-checked only: nothing is printed yet.

## Idea
Pictures that trick the eye, as **3D prints** (the main use) or as **paper prints**. Everything is a grid of cells: every cell has a class, a colour and a height. 3D parts are built from the grid (always watertight, z = 0 on the plate), paper pages from the same grid. Make it as: **3D print** (fits the printer bed, splits into equal pieces when bigger) or **Paper print** (A4 or A3 pages at true size with corner marks, taped together when bigger).

## The three kinds (v1)
- **Depth layers:** a picture (built in example or your own, shrunk to a small grey copy) becomes stepped relief. Steps in depth 2 to 8; each step can have its own colour; relief height and the plate under it are adjustable, or Flat for colour only.
- **Moire:** plate A (front), plate B (back) and a spacer frame, printed separately and stacked a few mm apart. Lines, rings (with four thin spokes so no ring floats) or spokes. Plate B is turned (lines, spokes) or moved (rings). **Hidden picture** shifts plate B's bars where the picture is bright, so the picture shows when the plates line up. On paper, print plate B on a transparency.
- **Op-art:** tunnel (with twist for a spiral), cube, checker hole, wave lines (stripes thicker where a picture is bright). Bands, depth pull and outline width are adjustable.

## Colours
- **Colours your printer can use:** 1, 2, 3 or 4, or **Swap by hand**. With fewer colours than the palette, the colours that stay furthest apart (OKLab) are kept and every palette colour maps to the nearest kept one. Idar's printer does 4 colours and is the default.
- **Swap by hand** makes one part with colour by height and lists the filament-swap heights and layers in the notes (insert the filament change in the slicer). Needs relief.
- Each colour is its own part: STL gives one file per colour for the chosen piece, 3MF one file with all colours as named objects.
- Palettes: Tunnel dark, Rainbow cube, Mono ink, Neon on black, Blue and orange pop, Warm to cool depth, or your own (colour, name, "From my filaments").
- Helper: **pop partner** (colour across the wheel, clearly different lightness) and **depth ramp** (dark cool to light warm, reads as distance). Colours that look alike (OKLab distance under 0.12) give a warning.
- **Softness** (default 25 %) blends colours a little toward grey. Fine, high-contrast op-art with Softness under 15 % adds a comfort note: static op-art can give some people dizziness or headaches.

## Files and sizes
- Cell size is the detail (default 1 mm for 3D, 0.3 mm for paper). Under 0.8 mm warns that a 0.4 mm nozzle cannot print it. Above 1.6 million cells (paper 4 million) the grid is made coarser, with a note.
- Top and underside are cut per cell so every edge meets its neighbour exactly (watertight); that makes STL files large (about 13 MB for 250 x 250 mm at 1 mm). Cells that touch only at a corner make an edge shared by four faces; this is untested in slicers.
- Paper: **Pages to print** saves an HTML file of true-size SVG pages (print at 100 %, not fit to page) with corner marks and a page label. **Save the picture (PNG)** saves the picture view.
- Saved designs keep the small grey copy of your own picture inside the design file.
- Send to: Illusions is a Send to target for depth layers, wave lines and the hidden moire picture.

## Not done yet
- Pegs, holes or tabs to line pieces up when art is split (pieces are plain butt joints, glue flat).
- Lenticular slats, line-warp relief plates, perceptual sculptures (Ames room, slices in depth), anamorphic corner art (the Art tab has Corner), kinetic art. See `/mnt/project-files/illusions/illusion-tool-options.md` in the project files for the plan: v2 lenticular and line-warp, v3 anamorphic and sculptures.
- Moire spacer has no pegs; plates are stacked by hand.
- Nothing is printed: moire bar and gap minimum (0.8 mm), plate thickness (1.2 mm), spacer gap (3 mm) and relief heights are untested in plastic.
- Colour choices use maths (OKLab), not a test with real filaments or real eyes. Preview colours are the hex values, not how the filament looks.
