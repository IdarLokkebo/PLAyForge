# SVG tools: Trace, SVG 3D, the art library and Send to

New in 0.9.0 (29 Dec 2026). Roadmap step 1. Software-checked only (`npm run test:trace`); not tried in the installed Windows app yet.

## Trace (`js/trace-app.js`)
Picture to SVG, using the engine of Idar's own converter, **SVGVectoria** (github.com/IdarLokkebo/SVGVectoria). PNG, JPG, WEBP, BMP or GIF; open, drop or paste.
- The converter's tracing code is copied to `apps/vectoria` (worker, `types.ts`, `settingsSchema.ts`, `presets.ts`, LICENSE). `tools/build.mjs` bundles it into `vendor/vectoria.worker.js` (the tracing, in a Web Worker) and `vendor/vectoria.settings.js` (settings, presets and slider ranges). The Trace tab builds its controls from that schema, so presets and sliders are the converter's own. To change a preset or a range, edit it in `apps/vectoria` and run `node tools/build.mjs`.
- What it does: k-means colour palette with colour sensitivity merging, speckle filter by area, one mask per colour (stacked or cut-out), ImageTracer for curves, Potrace (WASM) for black and white, an exact pixel-edge tracer for pixel art (smoothness 0), background removal by flood fill from the edges, outline style, working resolution.
- Presets: the converter's eight (Logo, Line art, Icon, Photo detailed, Photo poster, Pixel art, Signature, Silhouette), and own presets saved by name (`playforge-trace-presets`).
- Views: Traced, Picture, Outlines. Wheel to zoom, drag to pan, double-click to reset. A new setting starts a fresh trace; the old one is stopped.
- Output: Save SVG, Add to library, Send to. The camera button saves a PNG.
- **Not brought over from the converter:** the palette editor (lock and edit colours), batch conversion with ZIP, the before and after comparison slider, copy as SVG or PNG, installing as an app. The converter itself stays as it is.
- **Licence:** Potrace makes the converter GPL-2.0-or-later (`apps/vectoria/LICENSE`). PLAyForge now includes Potrace in its installer, so a copy of PLAyForge given to others must come with its source under the same licence (the repository is public, which does this). The old B/W engine choice "ImageTracer" avoids Potrace if that is ever a problem: remove `esm-potrace-wasm` and the Potrace branch in `apps/vectoria/worker`.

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
