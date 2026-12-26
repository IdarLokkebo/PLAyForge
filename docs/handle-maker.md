# Handle maker

Design notes for the Handles tab (added 25 Dec 2026). Code: `js/handle-geom.js` (geometry) and `js/handle-app.js` (controls, views, export). Test: `npm run test:handles`.

**Status:** checked in software only: closed single-piece solids, on the plate, inside the bed, screw holes that cut through, STL and STEP export. Nothing has been printed yet, so every value below is **untested**.

## Idea
Replacement or new handles for kettles, pans, pots and other equipment. One swept grip plus a way to fix it. Model axes: the handle starts at the origin and runs along +x, width is y, thickness is z.

## Kinds
- **Grip handle:** a bar fixed at one end (pans, pots, kettle side handles).
- **Loop handle:** an arch on two feet for a kettle bail or a basket. Distance between the feet, height, and squareness of the arch (2 = ellipse). The arch is the same bar, so style, size, swell and grooves apply. Mounting is an ear on each foot with screw holes, or one pin hole through both feet along the line between them (pin size and height). Printed on its side it needs no supports; upright the top needs them. Strength: a load hanging at the top, fixed feet, about F × span / 8.

- **Side loop:** a short D-shaped frame with its back to the pan wall, like the ears of a pressure cooker. Width along the pan, reach out, thickness, bar width, back bar thickness, corner rounding. Prints flat.

## Screw channel (towards the pan)
Most modern pan handles are fixed by a screw that runs lengthwise towards the pan, not across the handle. **Screw channel** cuts a hole from the mounting face along the handle, ending in a U-shaped **pocket** on the top or underside for the screw head and the screwdriver. Settings: screw size, head size, channel depth, pocket length, pocket side, clearance. For a grip handle the channel is straight, so the stand-off (neck) must be at least channel depth plus pocket length (a note says so). The side loop uses the same channel in its back bar.

**Pan radius** makes the back of the handle concave to fit a round pan wall (grip handle and side loop, not with a flat tab). **Wider at the mounting end** (flare) widens the start of a grip like the flat end of a long pan handle.

## Lid knob (added 26 Dec 2026)
Kind **Lid knob** for pot and pan lids (from Idar's photos: a dome with a screw hole in the base, fitted with a machine screw and a metal washer on the inside of the lid). A profile turned round the vertical axis, printed base down so the screw hole is upright and no supports are needed (the ball needs them under its underside). **Untested in plastic.**
- **Shapes:** Dome (half an ellipse, 2 mm straight edge), Flat top (rounded edge, flat top), Ball (sphere on a short neck, supports under the ball).
- **Size:** width 20 to 90 mm (44), height 14 to 70 mm (28). **Grip ridges:** 0 to 32 round the edge, size 0.6 to 4 mm. They show best on the flat top.
- **Fixing:** *Blind hole* in the base (screw size 4 mm by default, 0.2 mm clearance, depth 14 mm, kept 3 mm under the top), or *Through* with a recess in the top for the screw head (head 8 mm, recess 4 mm deep). The screw size can be set freely; M4 is assumed until Idar checks the lid.
- **Examples:** Lid knob dome, Lid knob flat top with ridges, Lid knob ball.
- **Estimate:** pull-off (thread stripping from the plastic, or the head bearing in the recess) and sideways push on the top. Rough and untested. The usual not food safe or heat safe note applies, since a lid knob gets hot from the steam.

## Cut-outs
A cut-out (window) through the grip with its length, width and position, and a hanging hole that can be stretched into a slot.

## Grip
- **Styles:** Modern (squared section, soft edges), Simple (plain oval bar), Comfort (rounded, swells under the hand), Art nouveau (slim stem, belly, waist, leaf-like end). A style sets the shape of the section and how its size changes along the grip.
- **Size:** length, width, thickness, slimmer towards the end, rounding of the end.
- **Stand-off:** a slim neck before the grip (length and size as % of the grip) to keep the hand away from the hot wall.
- **Curvature:** sideways curve and a curve up or down, each in degrees. Even arc, or an S curve for a whiplash line. The curve starts after the stand-off.
- **Comfort shaping** (any style): swell in the middle, 0 to 6 finger grooves on the underside with their depth.

## Mounting
- **Flat tab:** a plate behind the grip. Width, length, thickness, 1 to 3 holes, hole size, distance between the holes, clearance (0.2 mm), countersink on top, hex nut pocket underneath. Holes are pushed closer together, with a note, if they do not fit the tab.
- **Screw into the end:** a blind bore along the axis for a long screw or stud through the pot wall (size, depth, clearance).
- **None**, and an optional **hanging hole** through the end.

## Strength
A rough bending estimate from the section of every ring along the grip, with the load at three quarters of the length. Allowed stress is a cautious value per material across the layers (PLA 25, PETG 22, ASA 20, nylon 40 MPa), times 1.8 when the load runs along the layers. It reports the weakest point and kg pushing down and sideways, and the tab separately. It does not model the screws, heat or creep.

## Print
Flat (screw holes upright, sideways curves flat, a lift needs supports) or on its side (a lift needs none, a sideways curve needs supports, screw holes print horizontally). Notes say which applies. The part is centred on the bed with its lowest point at z = 0. A note on every design says printed plastic is not food safe or heat safe and gives the material's temperature limit (PLA 50, PETG 70, ASA 90, nylon 120 °C, all untested).

## Not done yet
- Hooked bail ends that curl into lugs, two-sided brackets.
- Lid knob: a washer recess in the base, a heat-gap neck, a mushroom shape, a printed washer.
- Import of a profile or a measured tab from SVG.
- Decoration or textures on the grip (the knife handles use SVG art; handles could share it).
- Heat tests and a printed fit check of the tab and bore sizes.
