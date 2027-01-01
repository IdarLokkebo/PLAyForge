# Interface (22 Dec 2026)

Code: `css/app.css` (look), `js/shell.js` (icons, settings, designs, shortcuts), `js/panels.js` (columns and sections).

**Status:** checked in Chrome at five window sizes, dark and light.

## Why it looks like this
- Greys around the preview and white-grey lights in it, so filament colours are not tinted. The old blue background and lights did that.
- One accent colour per tool, the same families as before: stars orange, coins teal, plaques red, frames gold, art blue, knives green, filaments pink. Only the main export button is filled with it. In `css/app.css` the art accent is `--arts` and the knives accent `--knives`; `--art` is the colour of the flat artwork in the previews.
- The chosen appearance is kept in `data-look` on `<html>`, not `data-theme`, because Claude sets `data-theme` on pages it shows and would override it.
- The model gets the most room (Onshape, Shapr3D). Fixed places for navigation, file actions and view actions.

## Layout
| Place | Holds |
|---|---|
| Rail on the left (along the bottom in small windows) | Two small buttons pinned at the top: the PLAyForge logo (menu: Settings, Light or Dark mode, Shortcuts, Close PLAyForge in the installed app only) and hide or show the panel. Below, the tools in colour-coded groups that fold: Trinkets (Stars, Coins), Artwork (Plaques, Frames, Art), Gear (Handles, Knives, Wands), Holders (Vessels, Bases, Cases). Options at the bottom: Filaments and Hints |
| Panel | Undo, redo, File menu; **Design** and **Print** sections; export |
| Preview | View names, weight and cost, reset view, save a picture, small views |

- Print holds: Print, Fit and keys, Pieces and joints, Fold and glue guide, Printer. Everything else is Design. With two or three columns both are shown together.
- The star section "Printer and colours" is now two: Colours and Printer.

## Tool rail groups (regrouped 1 Jan 2027)
- The rail is neutral: group names and lines are grey landmarks, and colour belongs to the tool alone (its icon on Home, the Settings > Tools list and the active rail row). Tool colours are listed at the end of `css/app.css`.
- Compact rows, icon beside the name, about 132 px wide; all 21 tools fit a 860 px tall window without scrolling. Small windows (phones) keep the row along the bottom.
- Groups (first guess, easy to change, `.grp` sections in `<nav class="tools">` in `index.html`): Small things (Stars, Coins, Plaques, Beads, Stamps), Display (Frames, Art, Cases, Bases), Gear (Handles, Knives, Wands, Sewing, Thermo), Holders (Vessels, Crafting), Prepare (Trace, SVG 3D, Align). The saved keys (`trinkets`, `artwork`, `equipment`, `containers`) are kept so fold choices carry over. Options (Filaments, Hints) has no header and never folds.
- Folded groups are kept in `playforge-rail`. The menu is built in `js/shell.js` (`sys`). Close PLAyForge calls `window.close()` and only appears when the page runs in Electron.
- Background: `UX discovery` of 1 Jan 2027 (two colour systems, a long rail, identical sections). Still to try: Design / Look / Print bands in every tool, a one-line Start section, clearer control shapes, Export bar label, Home card overlap.

## Settings
- **Appearance:** dark (default), light or same as computer; accent colour; text size; panel columns; explanations.
- **Preview:** background, small views, shine.
- **Printer and cost:** a change updates the bed in all the tools and is used for new designs. Price per kg shows a cost beside the weight, at 1.24 g/cm3 and without purge or supports.
- **Files and backup:** main export button (3MF by default), one backup file for everything, restore, delete everything.
- **Shortcuts:** the list is in Settings, or press `?`.

## Storage in the browser
- `playforge-settings`, `playforge-designs` (My designs, all tools, with a small picture).
- Coin presets from `coin-maker-mine` are copied to My designs once. The old list is left in place.

## Adding a tool
Call `Shell.add(name, {base, json, load, undo, redo, reset, openFile, say, save, vol, bed, home, canvas, draw})`, use `Panels.attr` and `Panels.head` for sections, and call `Shell.tell(name)` after each rebuild. Use the colour variables, also inside SVG.

## Tests
`npm run test:ui`

## Not done yet
- Filament price per spool instead of one price for all.
- Send straight to OrcaSlicer.
