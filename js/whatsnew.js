/* What is new in each version: the one place to edit when a release adds or substantially changes a tool.
   Home and the rail compare these versions with the version the person came from (see js/home.js).

   - version:  this build. Must equal "version" in package.json; `npm run test:ui` fails when they differ.
   - fallback: the version assumed for people who updated from a build that did not record its version.
   - added:    the version where the tool first appeared. Shows a "New" label until the tool is opened.
   - updated:  (optional) the version of the latest SUBSTANTIAL update to a tool people already have, such as
               a new feature set or a changed workflow. Shows an "Update" label until the tool is opened.
               Bug fixes and small tweaks do not count. Only the latest one is kept; set it again for the next one.
   When someone skips versions they still see everything since the version they had. */
globalThis.WhatsNew = {
  version: '0.14.0',
  fallback: '0.1.0',
  // 0.13.0 added Thermo (molds and mesh sheets for thermo forming) and Sewing (templates and stiffener inserts for cloth patterns).
  // 0.14.0 added Illusions (depth layers, moire pairs, op-art, colour helper).
  // 0.12.0 updated Align (base and fins, To Align button, strength, settings advice, two angles side by side, resin advice). Also: update window with bold heading, Beads paper print on one page, Stamps grip option.
  // 0.10.0 added Stamps (holders, bases, flat pads and pattern rollers).
  // 0.9.0 added Trace (picture to SVG) and SVG 3D (SVG to 3D model), the art library and Send to.
  // 0.8.0 updated Beads (own pictures as patterns, hand drawn small roses).
  // 0.7.0 added Crafting (bead picking trays, organizer, spoon and needle handle).
  // 0.6.0 added Beads (ironing bead boards, stencils and rose patterns).
  // 0.5.0 added Align (print angle, layer lines and heat maps).
  // 0.4.0 let people favourite and hide tools (no tool changed, so no labels).
  // 0.3.0 added Wands (boxes and stands) and the Home screen.
  // 0.1.0 and 0.1.1 had ten tools. 0.2.0 added Cases, and brought lid knobs to Handles and the shadow box to Frames.
  tools: {
    stars: {added: '0.1.0'}, coins: {added: '0.1.0'}, plaques: {added: '0.1.0'}, frames: {added: '0.1.0', updated: '0.2.0'}, art: {added: '0.1.0'},
    handles: {added: '0.1.0', updated: '0.2.0'}, knives: {added: '0.1.0'}, vessels: {added: '0.1.0'}, bases: {added: '0.1.0'},
    cases: {added: '0.2.0'}, wands: {added: '0.3.0'}, align: {added: '0.5.0', updated: '0.12.0'}, beads: {added: '0.6.0', updated: '0.8.0'}, crafting: {added: '0.7.0'}, trace: {added: '0.9.0'}, svg3d: {added: '0.9.0'}, stamps: {added: '0.10.0'}, thermo: {added: '0.13.0'}, sewing: {added: '0.13.0'}, illusions: {added: '0.14.0'}, filaments: {added: '0.1.0'}
  }
};
