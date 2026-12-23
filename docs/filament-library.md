# Filament library (version 1, 17 Dec 2026)

Filaments tab in PLAyForge. File: js/filaments.js.

- Each filament has a name, a colour, a finish and an in-stock tick. In Claude it was stored with the page (collection "filaments", one document each: name, hex, finish, stock, at). Run locally, it falls back to browser localStorage (key `maker-filaments`), so the library starts empty and has to be re-entered once.
- Finishes: Standard, Matte, Silk, Metallic. If none is chosen, it is guessed from the name (silk, metal, matte). The finish changes only the 3D preview, through the shared `Finish` object. The Shine tick in the 3D views turns it off in all tools.
- The star and coin makers pick from it with a Library button beside each colour. The coin maker can also save its colours to the library.
- Picking copies the name, colour and finish into the design. Editing a filament later does not change designs already made.
- New tools can use it through `Filaments.pick(callback)`, `Filaments.addAll(list)` and `Filaments.items`.

## Later
- Filament type, amount left, brand.
- Optional: save/load the library as a JSON file, now that it runs locally.
