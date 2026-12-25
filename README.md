# PLAyForge

A small toolbox of 3D-print generators that runs in the browser. Choose a shape, adjust it with sliders, and save files for your slicer. Nothing is uploaded, and it works offline.

![The star maker](docs/img/stars.png)

## The tools

| Tool | What it makes |
|---|---|
| **Stars** | Christmas tree stars, either full 3D or printed flat and folded like plastic origami, with bevels that match when folded |
| **Coins** | Coins, tokens and medals with rims, text, shapes or your own SVG files on each side, in several filament colours. Also two-part coins with keys, and spinning rims |
| **Plaques** | Wall plaques in two parts: a swappable insert and a frame it snaps into. Backlit logos with see-through filament, a black backing, light channels and a halo of light round the insert |
| **Frames** | Picture frames for photographs and canvases, with side profiles you draw and save, leaf ornaments, turn-clips to hold the picture, and joints for frames larger than the print bed |
| **Knives** | Handles (two scales or one piece) and scabbards for your own blade, sized from measurements or SVG drawings of the tang and blade, with styles (Nordic, Viking, tactical, simplistic, comfort, art nouveau, elvish), carved, inlaid or raised decoration, and thin fit-test prints to try the real tang and blade against |
| **Art** | Stencil-like art for walls, corners and beams, hanging, or standing up. Loose pieces are joined with bridges, rails give an edge to fix to, fold grooves bend it round soft or sharp corners, and a colour helper suggests filament colours for the room |
| **Filaments** | Your own filament colours and finishes, shared by the other tools |

![The coin maker](docs/img/coins.png)

![The plaque maker, with the light behind it switched on](docs/img/plaques.png)

## Start it

Download or clone the repository and open `index.html` in a browser. There is nothing to install.

With Node 18 or newer you can also run it from a local web server:

```sh
npm start
```

Then open <http://localhost:8080>.

## Files you can save

- **STL** for any slicer. Multicolour coins give one file per colour, all in the same position.
- **STEP** for CAD programs. Some shapes, mainly curved stars, can have small surface faults. Use STL or 3MF if the program complains.
- **3MF** with parts and colours in one file.
- **Design files** (`.json`), to open again later.

Presets and filaments are kept in the browser you use. Clearing its site data removes them, so save a backup now and then under Settings, Files and backup.

## Good to know before printing

- All sizes are in millimetres.
- Star folds have been printed with the default 0.4 mm hinge and 0.15 mm clearance.
- The snap keys, registration keys, spinning rims, shaped joining strips, plaques and frames are checked in software only. Print a small test first.

## For developers

The page is plain HTML and JavaScript without a build step. Edit a file in `js/` and reload.

| Path | Contents |
|---|---|
| `index.html` | Layout of all the tools |
| `css/app.css` | Colours, themes and styles |
| `js/shell.js` | Icons, settings, saved designs, file menu, shortcuts and backup |
| `js/geom.js`, `js/app.js` | Star maker: geometry and export, then controls and views |
| `js/coin-geom.js`, `js/coin-app.js` | Coin maker: geometry, then controls and views |
| `js/plaque-geom.js`, `js/plaque-app.js` | Plaque maker: geometry, then controls and views |
| `js/frame-geom.js`, `js/frame-app.js` | Frame maker: geometry, then controls and views |
| `js/art-geom.js`, `js/art-app.js`, `js/art-colour.js` | Art maker: geometry, controls and views, colour suggestions |
| `js/knife-geom.js`, `js/knife-app.js` | Knife maker: handle, scabbard and fit-test geometry, controls and views |
| `js/filaments.js` | Filament library and the preview finishes |
| `js/panels.js` | Panel columns, hints and open sections |
| `vendor/` | Libraries and fonts, built by `npm run build` |
| `docs/` | Design notes for each tool |

```sh
npm install
npm test               # star geometry, without a browser
npm run test:browser   # coins, plaques and the page, in the Chrome on this computer
npm run test:frames    # picture frames, in the Chrome on this computer
npm run test:ui        # themes, settings, saved designs and window sizes, in Chrome
npm run build          # only after changing a library version
```

The same files also run as a claude.ai artifact. There, presets and filaments are stored with the artifact, and 3MF is hidden because artifacts cannot save that file type.

## Libraries

[three.js](https://threejs.org) (MIT), [Manifold](https://github.com/elalish/manifold) (Apache 2.0), [opentype.js](https://opentype.js.org) and tiny-inflate (MIT). Fonts: Familjen Grotesk, Cinzel and Pirata One (SIL Open Font License). Licence texts are in `vendor/licenses/`.
