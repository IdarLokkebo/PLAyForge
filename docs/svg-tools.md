# SVG tools: Trace, SVG 3D, the art library and Send to

New in 0.9.0 (29 Dec 2026). Roadmap step 1. Software-checked only (`npm run test:trace`); not tried in the installed Windows app yet.

## Trace (`js/trace-app.js`, `js/trace-worker.js`)
Picture to SVG. PNG, JPG, WEBP, BMP or GIF; open, drop or paste.
- Engine: imagetracerjs 1.2.6 (public domain), minified into `vendor/imagetracer.min.js` by `tools/build.mjs`. It runs in a Web Worker so the page stays responsive. Pictures are scaled down to 1400 px on the long side before tracing.
- Settings: colour, grey or black and white; number of colours; black and white threshold; contrast; swap light and dark; remove the background (the corner colour); smoothness; remove specks; blur and edge sensitivity; stacked or cut-out shapes; decimals.
- Presets: Logo or flat graphic, Line art or sketch, Icon, Photo detailed, Photo poster look, Pixel art, Signature or scan, Silhouette. Own presets are saved by name (`playforge-trace-presets`).
- The result is filled shapes only (no strokes), with slivers and specks removed, because a zero-area shape breaks the 3D tools.
- Views: Traced, Picture, Outlines. Wheel to zoom, drag to pan, double-click to reset.
- Output: Save SVG, Add to library, Send to. The camera button saves a PNG of the traced drawing.
- **This is a new tracer, not Idar's own image-to-SVG app.** That app's source was not in the project or in the approved folders. The feature list in the original chat was followed (presets, sensitivity, saved presets), but nothing was copied over. If the app turns up, its presets can be added to `BUILT` in `trace-app.js`.
- Not done: compare slider, copy as SVG or PNG to the clipboard, drag out, PDF, EPS, DXF, a palette editor, batch conversion.

## SVG 3D (`apps/svg3d`, built into `svg3d/`, shown by `js/svg3d-app.js`)
The SVG to 3D Print app (0.5.0) in its own tab, in a frame. It keeps its own controls, so it looks a little different from the other tools; PLAyForge sends it its colours.
- Source and its own `package.json` are in `apps/svg3d`. After changing it run `npm run build:svg3d` (needs `npm ci` inside `apps/svg3d`). The built result in `svg3d/` is committed, like `vendor/`, so the installer needs no build step.
- PLAyForge and the frame talk by `postMessage` between pages with the same address: `playforge:svg` (open this drawing), `playforge:look` (colours), `playforge:pick` (open the art library), `playforge:svg3d-ready`.
- Changed from the original: no "send to program" helper (it needs a dev server; Download and open the file instead), a Library button, and it takes drawings from PLAyForge.
- Its settings and profile presets are kept in the browser under `svg3d.` keys; backups include them.

## Art library and Send to (`js/artlib.js`)
- The library keeps SVG drawings in this browser (`playforge-art`, up to 1.5 MB each). File menu > Art library, or the Trace panel.
- Every tool that takes an SVG registers with `ArtLib.target(id, label, hint, run)`: Coins, Plaques, Frames, Art, Knives (as the handle decoration), Vessels (as a bottle outline), Bases (as the outline), SVG 3D.
- Every "Add SVG" or "Choose an SVG" button (a file input with an id ending in `-svg`) now offers the library first, with a "Choose a file" button when the library has drawings. With an empty library nothing changes.
- Send to is in Trace and in the library window. Not yet on the SVG files that other tools make (for example Beads).
