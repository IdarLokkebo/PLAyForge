# PLAyForge – Maker Magic

Moved from the claude.ai Project "Maker Magic" on 21 Dec 2026. This file is the context Claude had there.

## What this is
The owner is a maker who designs, models and 3D prints objects (also carves and casts). The main project is **PLAyForge**: a browser app with a set of handy 3D-print generator tools in one place. Repo: https://github.com/IdarLokkebo/PLAyForge

Tabs in the app today:
| Tab | Status | Notes |
|---|---|---|
| Stars | v1, printed and tested | `docs/star-maker.md` |
| Coins | v1, partly tested | `docs/coin-maker.md` |
| Plaques | New (20 Dec 2026), software-checked only | `docs/plaque-maker.md` |
| Frames | New (21 Dec 2026), software-checked only; shadow box added 26 Dec | `docs/frame-maker.md` |
| Art | New (23 Dec 2026), software-checked only | `docs/art-maker.md` |
| Handles | New (25 Dec 2026), software-checked only; lid knobs added 26 Dec | `docs/handle-maker.md` |
| Knives | New (25 Dec 2026), software-checked only | `docs/knife-maker.md` |
| Vessels | New (25 Dec 2026), software-checked only | `docs/vessel-maker.md` |
| Bases | New (25 Dec 2026), software-checked only | `docs/base-maker.md` |
| Cases | New (26 Dec 2026), software-checked only | `docs/case-maker.md` |
| Wands | New (27 Dec 2026, version 0.3.0), software-checked only; wand boxes and stands | `docs/wand-maker.md` |
| Align | New (28 Dec 2026, version 0.5.0), stages 2 to 4 added 30 Dec (0.11.0 and after: detail zones, coach, base and fins, To Align, strength, settings advice, compare), software-checked only; print angle, layer lines, heat maps | `docs/align-maker.md` |
| Beads | New (29 Dec 2026, version 0.6.0), software-checked only; ironing bead boards, stencils, rose patterns | `docs/bead-maker.md` |
| Crafting | New (29 Dec 2026, version 0.7.0), software-checked only; bead picking trays, organizer with lid, spoon and needle handle | `docs/craft-maker.md` |
| Trace | New (29 Dec 2026, version 0.9.0), software-checked only; picture to SVG with presets | `docs/svg-tools.md` |
| SVG 3D | New (29 Dec 2026, version 0.9.0); SVG to 3D Print in a frame, source in `apps/svg3d` | `docs/svg-tools.md` |
| Stamps | New (29 Dec 2026, version 0.10.0), software-checked only; holders, bases, flat TPU pads and pattern rollers | `docs/stamp-maker.md` |
| Thermo | New (31 Dec 2026), software-checked only; molds, clamp frame, knobs and flat mesh sheets for thermo forming, with joining options | `docs/thermo-maker.md` |
| Sewing | New (31 Dec 2026, version 0.13.0 planned), software-checked only; thin templates for cutting and marking cloth, stiffener inserts, seam allowance, cm and inches | `docs/sewing-maker.md` |
| Illusions | New (1 Jan 2027, version 0.14.0), software-checked only; depth layers, moire pairs, op-art, colour helper, 3D or paper | `docs/illusion-maker.md` |
| Filaments | v1 | `docs/filament-library.md` |

Side projects in `scripts/`: a Blender measuring script for the adjustable tailor's mannequin (`docs/mannequin.md`), and a Fusion 360 script that draws a football panel pattern.

## How to work with the owner
- Collaborative partner. Practical, usable results over vague brainstorming.
- **Never silently change established names, mechanics, quantities or defaults.** Say what changed. Keep apart: what exists (canon), optional ideas, and new suggestions.
- Clear headings, short sections, bullets and tables.
- Metric units (mm). Short, simple steps when explaining Fusion 360 or other tools.
- Ask only necessary questions; give a useful first version when there is enough to go on.
- Write in English unless the owner writes in another language.
- After a change, update the matching file in `docs/` (status, untested values, "Not done yet").
- **New and Update labels:** when a tool is added, or gets a substantial update, edit `js/whatsnew.js` (`added` or `updated`, see `docs/home-screen.md`). When bumping `version` in `package.json`, bump it there too.
- Mark values that have not been printed yet as **untested**.

## Printer and tools
- Elegoo Centauri Carbon 1, bed 256 × 256 × 256 mm. Nozzles 0.4 mm (main), 0.2 and 0.8 mm.
- Elegoo CANVAS 4-colour unit (since Dec 2026). Prints PLA, some PETG. Has a holographic build plate and likes using textured plates for effects.
- Slicer: OrcaSlicer. 2D: Figma, Illustrator, Photoshop, GIMP, imgtoSVG. 3D: Fusion 360, Blender, Tinkercad.
- Prefers own designs over others' print files.

## App structure (repo root, same layout as GitHub)
Plain HTML + classic `<script>` tags, no build step, no modules.
```
index.html              layout for all tabs, script load order at the bottom
css/app.css             all styles; colours as variables, dark (default) and light
js/shell.js             icons, settings (`Prefs`), saved designs, file menu, shortcuts, backup (`Shell`)
js/panels.js            shared panel columns, Hints, Design/Print grouping, open sections (localStorage)
js/mytools.js           favourite and hidden tools (rail group, Home sections, Settings > Tools page); stored as `playforge-tools`
js/home.js              Home screen, rail folding, New and Update labels
js/whatsnew.js          versions: when each tool was added or substantially updated
js/geom.js              star geometry, shared helpers
js/app.js               star UI, views, export
js/coin-geom.js         coin geometry
js/coin-app.js          coin UI, views, export
js/plaque-geom.js       plaque geometry (reuses coin shapes, text, SVG)
js/plaque-app.js        plaque UI, views, export
js/frame-geom.js        frame geometry: profile sweep, ornaments, pieces, joints
js/frame-app.js         frame UI, profile editor, views, export
js/art-geom.js          art geometry: stencils, bridges, rails, grooves, hanging holes, stand
js/art-app.js           art UI, views, export
js/art-colour.js        colour suggestions from the surroundings (OKLCH)
js/handle-geom.js       handle geometry: swept grip, mounting tab, screw bore, hanging hole, strength estimate
js/handle-app.js        handle UI, views, export
js/knife-geom.js        knife geometry: grip, tang slot, decoration, scabbard, belt loop, fit tests
js/knife-app.js         knife UI, styles, views, export
js/vessel-geom.js       vessel geometry: bottle profiles, threads, corks, caps, container lids
js/vessel-app.js        vessel UI, profile editor, views, export
js/base-tex.js          base textures and masks (pure functions, also run in Node)
js/base-geom.js         base geometry: outline, profile, textured top, hole, magnet, colour parts
js/base-model.js        reading STL, OBJ and 3MF to preview, and placing the model
js/base-app.js          base UI, views, export
js/case-geom.js         case geometry: plinth, lid, glass grooves, label recess, cable hole
js/case-app.js          case UI, views, export
js/wand-geom.js         wand box geometry: outlines, lids, bands, panel, sections, flat plates and folding strips, plate layout
js/wand-app.js          wand UI, views, export
js/align-geom.js        align maths: slopes, steps, overhangs, best angles, turned export (pure, also run in Node)
js/align-app.js         align UI, 3D view with layer lines and heat maps, slopes chart, export
js/bead-geom.js         bead patterns and layout (also run in Node), board and stencil geometry
js/bead-app.js          bead UI, colour map, views, export
js/craft-geom.js        crafting tools geometry: picking trays, bead organizer with lid, spoon and needle handle (also run in Node)
js/craft-app.js         crafting tools UI, 3D view, export
js/artlib.js            art library of SVG drawings and Send to; every tool that takes an SVG registers as a target (`ArtLib`)
js/trace-app.js         Trace UI; the tracing is SVGVectoria's engine (apps/vectoria, built into vendor/vectoria.worker.js and vendor/vectoria.settings.js by tools/build.mjs)
js/svg3d-app.js         shows svg3d/ (built from apps/svg3d with `npm run build:svg3d`) in a frame
js/stamp-geom.js        stamp geometry: holder with peg, base with pad pocket (flat or rocker), pad patterns, rollers, fork handle (also run in Node)
js/stamp-app.js         stamp UI, 3D view, picture loading, export
js/thermo-geom.js       thermo geometry: mold (level-set dome, cone or box on a plate with posts), clamp frame, knobs, flat mesh sheet with joins, formed preview, heat advice (also run in Node)
js/thermo-app.js        thermo UI, 3D view, picture and model loading, export
js/pattern-core.js      flat outline maths shared by the cloth tools: outlines, seam allowance, points and holes along an outline, lattices, bed packing (also run in Node)
js/sew-geom.js          sewing geometry: template per piece, insert per zone, pieces on the bed, piece set (also run in Node)
js/sew-app.js           sewing UI: pieces, flat picture with zone and notch drawing, 3D view, export
js/illusion-geom.js     illusion grids, colour limit and palette fit (OKLab), watertight solids from cells, pieces that fit the bed (also run in Node)
js/illusion-app.js      illusion UI, 3D view, picture view, paper pages, export
js/filaments.js         filament library + shared `Finish` (preview material)
js/feedback.js          Send feedback form (posts to the relay in `feedback-relay/`, see `docs/feedback.md`)
vendor/                 three.min.js, manifold.bundle.js (manifold-3d 3.0.1),
                        shapes.bundle.js (SVG import + 3 fonts), Familjen Grotesk fonts
```
The interface is described in `docs/interface.md`. Every new tool registers with `Shell.add()`.

Script order matters: shell → panels → three → manifold → geom → shapes → coin-geom → plaque-geom → frame-geom → art-geom → art-colour → knife-geom → vessel-geom → base-tex → base-geom → base-model → filaments → app → coin-app → plaque-app → frame-app → art-app → handle-geom → handle-app → knife-app → vessel-app → base-app → case-geom → case-app → wand-geom → wand-app → align-geom → align-app → bead-geom → bead-app → craft-geom → craft-app → trace-app → svg3d-app → stamp-geom → stamp-app → thermo-geom → thermo-app → pattern-core → sew-geom → sew-app → illusion-geom → illusion-app. (artlib loads right after panels.)

### Running it
From the repo root: `npm start`, then open http://localhost:8080. Always use that address, because the browser stores filaments and presets per address. Tests: `npm test` (stars) and `npm run test:browser` (coins, plaques and the page, in Chrome) and `npm run test:frames` (frames, in Chrome) and `npm run test:art` (art, in Chrome) and `npm run test:handles` (handles, in Chrome) and `npm run test:knife` (knives, in Chrome) and `npm run test:vessels` (vessels, in Chrome) and `npm run test:base` (bases, in Chrome) and `npm run test:cases` (cases, in Chrome) and `npm run test:wands` (wand boxes, in Node) and `npm run test:wands-ui` (wands page, in Chrome) and `npm run test:align` (align maths, in Node) and `npm run test:align-ui` (align page, in Chrome) and `npm run test:beads` (bead boards, in Node) and `npm run test:beads-ui` (beads page, in Chrome) and `npm run test:craft` (crafting tools, in Node) and `npm run test:craft-ui` (crafting page, in Chrome) and `npm run test:trace` (Trace, art library, Send to, SVG 3D, in Chrome) and `npm run test:thermo` (thermo molds and sheets, in Node) and `npm run test:thermo-ui` (thermo page, in Chrome) and `npm run test:illusions` (illusion maths, in Node) and `npm run test:illusions-ui` (illusions page, in Chrome) and `npm run test:ui` (interface, in Chrome); run `npm ci` once first. Use a local server rather than opening the file directly, so the WebAssembly in manifold loads reliably.

### Things that change now it runs locally
- **Filament library:** in Claude it used the artifact database (`window.claude.use('db')`). Locally it falls back to localStorage key `maker-filaments`, so the library starts empty. The `inClaude` branch in `filaments.js` can stay or be removed.
- **3MF export** was blocked by artifact downloads; it should work locally. Worth testing first.
- **Send to OrcaSlicer** was not possible in the browser. Now possible options: write the file to a watched folder, or a small local helper (e.g. Node/Electron or a script) that opens OrcaSlicer with the exported file.

### Git
`docs/mannequin.md` and `scripts/mannequin/` hold body measurements and are in `.gitignore`, because the repo is public. Keep them out of commits.

## Open threads (from the docs)
- Stars: textures and cut-out patterns; STEP of curved stars can have small surface faults (STL is clean); new joining-strip shapes not printed yet.
- Coins: edge text, textures; spinning rim, snap keys, fit clearance 0.12 mm and key clearance 0.1 mm are untested in plastic.
- Plaques: hanging hooks/keyholes; splitting inserts larger than the bed; clearance 0.15 mm, key bite and halo bridges not printed yet.
- Frames: nothing printed yet (joint clearance 0.15 mm, keys, pins, sloped lip, keyholes, turn-clips, ledge screw holes); printed backing board; separate ornaments; round frames.
- Art: nothing printed yet (grooves 0.4 mm hinge, stand leg and pin clearance 0.2 mm, bridges, rails); splitting art larger than the bed; stencil colour inlays.
- Knives: nothing printed yet (tang slot clearance 0.25 mm, blade pocket clearance 0.35 mm, pins, scale recess bridge, belt loop glue joint); scabbard decoration; guards and bolsters as parts.
- Vessels: nothing printed yet (thread clearance 0.2 mm and shape, standard thread sizes against real caps and jars, cork taper and sealing rings, snap bead, 45° shoulders inside containers); watertightness; threads on non-round containers; bottles that are not round.
- Filaments: type, amount left, brand.

## Other references
- Figma file "3D Print projects" for images and designs: https://www.figma.com/design/Vc9w8cJYESJlkX4PLcDGxI/3D-Print-projects?node-id=2093-652
- Mannequin project plan (claude.ai doc): https://claude.ai/artifact/1NRQFFEA1SfDLY1KFUFXjb
- Original app artifact (version 1797803084-a38c, 20 Dec 2026): https://claude.ai/artifact/E5st9iqdXs6S1CMWqw1yZu
