# Filament library

Design notes for the Filaments tab. Code: `js/filaments.js`.

- Each filament has a name, a colour, a finish and an in-stock tick.
- Finishes are Standard, Matte, Silk and Metallic. If none is chosen, it is guessed from the name. The finish changes only the 3D preview, and the Shine tick turns it off.
- Picking a filament copies its name, colour and finish into the design. Editing the filament later does not change designs already made.
- Stored in the browser (`localStorage`), or with the artifact when the page runs in claude.ai.

A new tool can use the library through `Filaments.pick(callback)`, `Filaments.addAll(list)` and `Filaments.items`.

## Later
- Filament type, brand and amount left.
