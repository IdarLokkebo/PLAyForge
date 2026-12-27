# Frame maker (version 1, 21 Dec 2026)

Design notes for the Frames tab. Code: `js/frame-geom.js` (geometry) and `js/frame-app.js` (controls, profile editor, views, export). SVG import and the built-in shapes come from the coin maker.

**Status:** checked in software only. Nothing has been printed yet, so every fit value below is **untested**.

## Idea
Picture frames for photographs and painted canvases. A side profile is swept round the picture with 45 degree corners, ornaments follow the curve of the profile, and the frame is cut into pieces when it does not fit the bed.

## Holding the picture
| Kind | How it works | Defaults (untested) |
|---|---|---|
| Behind a lip | The picture goes in from the back and rests against a lip | Lip 5 mm, depth 5 mm, 0.5 mm of room on every side |
| Floating canvas | The canvas sits on a ledge at the back with a gap all round, fixed from behind | Gap 5 mm, ledge 14 × 3 mm |

- "Depth for the picture" is everything together: glass, picture and backing board, or the canvas stretcher.
- **Sloped lip** (default): the underside rises at 45 degrees towards the picture, so it prints without supports with the back on the plate. The picture rests on the outer edge of the slope.
- The lip is never thinner than 1.2 mm. A lower profile is raised there, and the page says so.

### Turn-clips and screw holes (untested)
| Part | For | Defaults |
|---|---|---|
| Turn-clips | Behind a lip. Off unless switched on | 22 × 10 × 2.4 mm, one 3 mm pan-head screw each, screw hole 2.4 mm wide and 8 mm deep |
| Screw holes in the ledge | Floating canvas. On in the Canvas floater preset, otherwise off | 3 mm countersunk screws, hole 3.5 mm, in the middle of the ledge under the stretcher |

- They are spread evenly along each side, at most 150 mm apart, and move aside for joints and keyholes. If there is no room for one it is left out, and the page says so.
- The page lists how many screws to use and the longest that fits the turn-clips.
- The screw holes for the clips stay at least 1.2 mm under the front, also under engraved ornaments.
- Turned aside, a clip lies clear of the picture. It presses best when everything in the frame is level with the back; fill any space with card.
- The clips and screw heads stand out behind the frame, so a frame on keyholes hangs a few mm off the wall.
- On a ledge too thin to countersink, the holes are plain and need pan-head screws.
- For a frame in one piece the clips lie in its opening on the plate when there is room.

## Shadow box (deep frame with a glass front, 26 Dec 2026)
A deep frame for objects, medals or a thick print behind glass. It is the normal "Behind a lip" frame with a deep pocket, plus a loose back panel. **Untested in plastic.**
- Preset **Shadow box**: 180 × 220 mm opening, moulding 26 × 50 mm, lip 5 mm, depth 34 mm, turn-clips on, back panel on, keyholes. Depth now goes up to 85 mm and the moulding up to 100 mm high.
- Glass or acrylic is **bought**, cut to the picture size. Put it in from the back against the lip, then the contents, then the back panel.
- **Loose back panel** (option under Picture): a flat plate (3 mm by default) the size of the pocket minus 0.2 mm each side. It sits behind the contents and the turn-clips press on it. Turn the clips aside to open the box. It counts against the depth, and the page says how much is left in front of it. It needs the turn-clips, and has to fit the bed on its own (the page says if not).
- Not done yet: a separate colour for the inside walls (white in the photo), an easel stand on the back (the keyholes hang it), a hinged back, a printed clear window (high heat).

## Profiles
- A profile is a row of points from the picture to the outer edge, stored as parts of the width and height, so it scales.
- Each point has a curve to the next one: straight, rounded, hollow, S-curve, bead or groove.
- Points always run outwards, so a profile never folds under itself and never needs supports on its back.
- Drag points in the Profile view, double-click to add one, or type the numbers.
- Built in: Flat, Bevel, Scoop, Rounded, Ogee, Classic, Reverse, Fluted.
- Own profiles are saved in the browser (localStorage key `frame-maker-profiles`) with their width and height. "File, Save to a file" keeps the whole design, profile included.

## Ornaments
- Motifs: seven leaf motifs (Laurel leaf, Leaf pair, Oak leaf, Fern, Palmette, Rosette, Corner spray), the coin maker shapes, or an SVG file. Placed along the sides, in the corners or in the middle of the sides.
- Leaf vine: a stem right round the frame with a leaf in every curve.
- Line: a band along the profile, for example a gold edge.
- Raised, coloured or engraved. All three follow the curve of the profile. "Rounded edge" steps the edge inwards for a carved look.

## Pieces and joints
- **Fit the bed** (default): one piece when it fits, otherwise four sides. **Whole:** always one piece. **Four sides:** always apart.
- Sides longer than the bed are cut into equal pieces. "Use the diagonal of the bed" allows longer pieces.
- Pieces can lie on their back (fewer colour changes) or their outer edge (smoother curves, no overhang under the lip).
- Joints: butterfly keys in the back (16 × 8 × 3 mm), pins (4 × 16 mm) or glue only. Joint clearance 0.15 mm per side. Loose keys and pins are laid out on the plates.
- Keyholes in the back of the top side for hanging. One, or two on frames wider than 300 mm; never on a joint.

## Speed
- Large frames with many carved ornaments take a few seconds to build. While you drag a slider they are shown without rounded edges and finished when you pause. Export always uses the finished version.

## Tests
`npm run test:frames` checks every preset, every built-in profile and the harder combinations: closed parts, colours that do not share space, no loose bits, pieces on the bed, turn-clips and their screw holes, and own profiles that come back after a reload. `PART=1/3`, `2/3`, `3/3` and `page` run parts of it side by side.

## Not done yet
- Test prints: joint clearance, key and pin fit, sloped lip, keyholes, turn-clips and their screw holes, screw holes in the ledge.
- A printed backing board.
- Ornaments printed separately to glue on.
- Oval and round frames, and corners printed in one piece with the joints along the sides.
- Joints do not avoid ornaments, so a cut can run through a leaf.
