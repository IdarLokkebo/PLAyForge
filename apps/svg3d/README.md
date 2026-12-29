# SVG → 3D Print

A lightweight tool for turning SVG artwork into 3D-printable models. You import an SVG, set the height and edges, and export an STL. It runs in the browser and has no install step for whoever uses it.

## Getting started (Windows + VS Code)

1. Install **Node.js LTS** from <https://nodejs.org> (default options are fine). This is needed once.
2. Unzip this folder somewhere, for example `Documents\Projects\svg-to-3d-print`.
3. In VS Code: **File → Open Folder…** and choose the folder.
4. Open the terminal: **Terminal → New Terminal** (or ``Ctrl+` ``).
5. Run these commands:

   ```
   npm install
   npm run dev
   ```

   The app opens in your browser at `http://localhost:5173`. When you save a file in VS Code, the browser updates by itself.
6. To stop the app, click in the terminal and press `Ctrl+C`.

## Making the web app

```
npm run build
```

This creates a `dist` folder containing the finished website: plain HTML, JS and a WebAssembly file. You can:

- upload `dist` to any static host (GitHub Pages, Netlify, Cloudflare Pages, your own server)
- check the built version locally with `npm run preview`

Note: opening `dist/index.html` straight from the file system doesn't work, because browsers block the WebAssembly file. Use a host or `npm run preview`.

A Windows desktop app (via Tauri or Electron) can be added later from the same code.

## New in v0.5

- **Smooth curves** (Size & style → Curves). Round-overs, coves and chamfers are now smooth surfaces; your slicer splits them into layers when printing. *Print layers* brings back the stepped version built at your layer height.
- **Clearer 3D shading**: a key light that follows the camera, shadows, and dark outlines along sharp edges (toggle with the edge button in the 3D toolbar or `E`).
- **3D compass** in the bottom-left of the 3D view. Click an axis end to view the model from that side.
- **Base plate on/off**: *Use a base plate* in the Base plate section (off is the same as the Flat style).
- **Edge profile points**: click to select, `Ctrl`+click to add more, drag empty space to box-select. Arrow keys nudge the selection 0.05 mm (`Shift`: 0.5 mm). Hold `Shift` while dragging to lock movement to sideways or up/down until you release the mouse. `Del` removes points, `Ctrl+A` selects all. Moving points no longer drags the later points along.
- **Resizable split view**: drag the divider between 2D and 3D (double-click resets).

## What v0.4 does

| Area | Features |
|---|---|
| Import / save | SVG via button or drag and drop; **Save SVG** writes your edited shapes back out |
| 2D editor | Select a shape, drag points and bezier handles, move whole shapes, add/remove points, line ↔ curve, undo. The 3D model updates live |
| Colours | Each fill colour is a group you can include or exclude (e.g. drop a white background) |
| Size | Fit to width or height in mm. The scale is locked while you edit points, so the model doesn't jump |
| Styles | **Flat**, **Raised** (on a base plate), **Engraved** (cut into a plate) |
| Edge profiles | Stack steps from the outer edge inward, separately for artwork and plate (see below) |
| Presets | Built-in edge presets, save your own, import/export them as a `.json` file |
| Base plate | Rectangle, rounded rectangle, follow outline (holes filled), circle; margin, thickness |
| Print checks | Highlights areas thinner than your nozzle in red; warns if a profile is taller than the height |
| Output | STL or 3MF download in mm (one watertight body); size, volume and PLA weight shown |
| Send to program | Opens the model straight in OrcaSlicer, Bambu Studio, PrusaSlicer, Cura or Fusion 360 (see below) |
| Preview colours | Pick artwork and plate colours in the 3D view (preview only, not exported) |

### Finding your way around

| Area | What's there |
|---|---|
| **Top bar** | Import · file name · 2D / Split / 3D · undo/redo · **Download** menu (3MF, STL, edited SVG) · **Send** button (the arrow next to it picks the program) · `?` shortcuts |
| **Sidebar** | Colours · Size & style · Artwork · Base plate · Print. Click a section header to fold it; folded headers show a short summary. Edge presets import/export and Reset are at the bottom |
| **2D view** | Toolbar: fit · remove point · line/curve. A hint line tells you what you can do next. Hover a colour in the sidebar to outline its shapes |
| **3D view** | Preview colours · angled / top / front view · fit |
| **Status bar** | Size, volume and weight on the left; warnings (thin areas, profile too tall) on the right |

Tip: drag left/right on any slider's label (e.g. *Size*, *Height*) to change the value; hold `Shift` for fine steps.

### Edge profiles

A profile is a list of **steps** that run from the outer edge towards the centre. Each step has:

- **Shape**: *Straight* (chamfer, flat step or slope), *Convex* (round-over / roll-off), *Concave* (cove)
- **in**: how far inward it goes (mm)
- **up**: how much the height changes (mm). **Negative values go down**

Example, *Round · step · chamfer up*:

| # | Shape | in | up | Result |
|---|---|---|---|---|
| 1 | Convex | 0.6 | 0.6 | soft round-over on the outer edge |
| 2 | Straight | 1.5 | 0 | flat ledge 1.5 mm wide |
| 3 | Straight | 0.6 | 0.6 | chamfer up to the centre surface |

The profile drawing is a true-scale cross-section: outer edge on the left, centre on the right, with a 0.5 mm grid. You can drag the square points to adjust steps. The side wall fills the space below the profile, so the highest point always matches the *Height* (or plate *Thickness*). If the plate centre sits lower (e.g. *Raised rim, sunken centre*), the artwork stands on that lower surface.

Edges are built one slice per print layer (*Layer height*), so the small steps you see in the preview are what the printer will lay down.

### Send to program

Click the orange **Send to …** button in the top bar. The small arrow next to it picks the program, sets its path and opens the exports folder.

| Program | File it gets | How it opens |
|---|---|---|
| OrcaSlicer | 3MF | Program is started with the file |
| Bambu Studio | 3MF | Program is started with the file |
| PrusaSlicer | 3MF | Program is started with the file |
| UltiMaker Cura | 3MF | Program is started with the file (newest installed version) |
| Fusion 360 | STL | Through Fusion's own `fusion360://` link; your browser asks once. Opens as a mesh body |

- Files are saved in the `exports` folder inside the project, so you always have a copy.
- Programs are found in their usual install folders. If one says *not found*, choose **Set path for …** in the arrow menu and paste the full path to the `.exe`, e.g. `C:\Program Files\OrcaSlicer\orca-slicer.exe`. Leave the box empty to go back to automatic.
- Paths are saved in `send-to.config.json`. You can also edit that file in VS Code, add other programs, or change the export folder:

```json
{
  "exportDir": "exports",
  "apps": { "orca": "D:\\Tools\\OrcaSlicer\\orca-slicer.exe" },
  "custom": [
    { "id": "blender", "name": "Blender", "path": "C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe", "format": "stl" }
  ]
}
```

**Sending needs the app running locally** (`npm run dev` or `npm run preview`). A web page can't start programs by itself, so a small helper in the local server (`tools/sendToApp.js`) does it. On a hosted website the Send button is switched off; download the file instead. The helper only accepts requests from the app itself, not from other websites.

### Keyboard shortcuts

Press `?` in the app for the full list.

| Keys | Action |
|---|---|
| `Ctrl+O` | Import SVG |
| `Ctrl+S` / `Ctrl+Shift+S` | Download 3MF / save edited SVG |
| `Ctrl+Enter` | Send to program |
| `1` `2` `3` | 2D · Split · 3D view |
| Drag the divider | Resize the 2D and 3D views in Split (double-click it to reset to 50/50) |
| `F` | Fit views |
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo shape edits |
| 2D: double-click outline | Add a point |
| 2D: `Del` / `C` | Remove point / line ↔ curve |
| 2D: `Alt`+drag handle | Break a smooth point |
| 2D: right-drag or `Space`+drag, wheel | Pan, zoom |

Settings and presets are remembered in your browser.

**Known limits:** line-only (stroke) paths and `<text>` are ignored. Convert them to filled paths in your vector editor first (Inkscape: *Path → Stroke to Path* / *Object to Path*).

## Project structure

```
index.html          Page layout and all the controls
src/main.js         App wiring: settings, import, editing, rebuild, export
src/svgDoc.js       SVG ⇄ editable shapes (points + bezier handles)
src/shapeEditor.js  2D editor canvas
src/profile.js      Edge profile maths and built-in presets
src/profileEditor.js Profile drawing, step list, preset storage
src/geometry.js     All 3D work: plates, profiles, solids (manifold-3d)
src/viewer.js       3D preview (three.js)
src/export.js       STL and 3MF export
src/sendTo.js       Browser side of "Send to program"
src/ui.js           Icons, menus, toasts, folding sections, drag-to-change labels
tools/sendToApp.js  Local helper that saves files and opens programs
src/style.css       Look and feel
public/samples/     Sample SVG loaded at start
```

To add a setting: add a default in `DEFAULTS` (main.js), add a control in `index.html` with a matching `data-key`, and use it in `buildModel()` (geometry.js).

To add a built-in edge preset: add an entry to `BUILTIN_PRESETS` in `src/profile.js`.

Debugging: open the browser console (F12) and type `svg3d.state` or `svg3d.settings`.

## Roadmap

- **Side walls**: taper/draft, bottom chamfer (elephant-foot fix), curved walls. Same step system as the edge profile, from the bed up to the edge
- Profile per colour, and height per colour (stepped layers)
- Keyring loop, holes and magnet pockets
- 3MF with one part per colour (for multicolour printing), project files
- Heightmap relief, text tool, direct handoff from the image-to-SVG converter

## Libraries

- [three.js](https://threejs.org): 3D preview and SVG reading
- [manifold-3d](https://github.com/elalish/manifold): robust, watertight solid geometry
- [Vite](https://vite.dev): dev server and build
