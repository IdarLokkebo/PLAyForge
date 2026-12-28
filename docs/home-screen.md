# Home screen and New labels

New 27 Dec 2026. Code: `js/home.js`, the `#home` block and the routing script in `index.html`, styles at the end of `css/app.css`. Checked in `npm run test:ui`.

- PLAyForge starts on Home (no tool in the address, or `#home`). The Home button sits at the top of the rail; the **Home** key also goes Home.
- Home shows one card per tool, grouped like the rail, with a one-line description. Cards and rail are built from the rail links in `index.html`, so a new tool only needs its rail link (with `data-desc`) to appear on Home.
- Going Home only hides the tool; nothing is closed, so work, undo history and settings stay. Tools opened in this session appear under **Continue** with an "Open" dot.
- Opening a tool from a Home card folds every other rail group, so similar tools stay close. The rail's own fold memory (`playforge-rail`) keeps the result.
- **New** and **Update** labels (rail button top right, and the Home card) come from `js/whatsnew.js`, the one place to edit per release:
  - `version` is this build and must match `package.json` (`npm run test:ui` checks it). `added` is the version a tool first appeared in. `updated` is the version of its latest **substantial** update (new feature set or changed workflow, not bug fixes). Set it by hand when you ship one.
  - A tool shows New when `added` is newer than what the person had, or Update when only `updated` is. Each tool remembers the version it was last opened in (`playforge-seen`), so someone who skips versions sees everything since the one they had, and a label goes away once the tool is opened.
  - First run with nothing stored: a fresh install (empty browser storage) shows no labels. If PLAyForge data is already stored, the person came from a build that did not record its version, so `fallback` (0.1.0) is assumed. That shows New on Cases and Update on Handles and Frames (the 0.2.0 changes), even for someone who installed 0.2.0 itself; nothing can tell those two apart. The baseline is kept in `playforge-since`; both keys are included in backups.
- Untested: the rail on a real phone, and the installed Electron app (not run here).

## Phones
On screens up to 760 px wide the tool rail is a bar at the bottom. With 12 tools plus Home the names no longer fit, so the bar scrolls sideways, and the open tool is scrolled into view.
