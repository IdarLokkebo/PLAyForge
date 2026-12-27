# Home screen and New labels

New 27 Dec 2026. Code: `js/home.js`, the `#home` block and the routing script in `index.html`, styles at the end of `css/app.css`. Checked in `npm run test:ui`.

- PLAyForge starts on Home (no tool in the address, or `#home`). The Home button sits at the top of the rail; the **Home** key also goes Home.
- Home shows one card per tool, grouped like the rail, with a one-line description. Cards and rail are built from the rail links in `index.html`, so a new tool only needs its rail link (with `data-desc`) to appear on Home.
- Going Home only hides the tool; nothing is closed, so work, undo history and settings stay. Tools opened in this session appear under **Continue** with an "Open" dot.
- Opening a tool from a Home card folds every other rail group, so similar tools stay close. The rail's own fold memory (`playforge-rail`) keeps the result.
- **New** label: add `data-new` to a tool's rail link. It shows on the rail button (top right) and the Home card until the tool is opened once. Opened tools are kept in `playforge-seen` (included in backups). Today the label is on Plaques, Frames, Art, Handles, Knives, Vessels, Bases and Cases; remove `data-new` when a tool is no longer new.
- Untested: the rail on a real phone, and the installed Electron app (not run here).
