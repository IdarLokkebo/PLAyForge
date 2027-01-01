# Desktop app (Windows installer)

`desktop/main.cjs` wraps the page in an Electron window. It runs `tools/serve.mjs` on `127.0.0.1:47821`, so the page keeps the same address and the same saved presets every time.

- **Presets** live in the window's storage inside `%APPDATA%\PLAyForge`, never in the program folder, so updates and reinstalls leave them alone. They are mirrored to `presets-backup.json` every minute and on close, and a dated copy goes into `backups\` before every update or import (last 15 kept). File menu: save presets to a file, load presets from a file, open the backups folder.
- **Updates** come from stable GitHub releases of this repository (`electron-updater`, pre-releases ignored). The app checks 5 seconds after start and under Help > Check for updates. Nothing downloads until the user says yes.
- **Private files** are not packaged: `package.json` `build.files` lists only the page, `css`, `js`, `vendor`, `tools/serve.mjs` and `desktop`. `docs/` and `scripts/` (mannequin files) stay out.

## Releasing

1. Raise `version` in `package.json` and merge it to main.
2. GitHub > Actions > Windows installer > Run workflow, tick "Publish as a GitHub release" and write what is in the update in the "notes" box (plain text, write " | " between lines). It builds, smoke-tests and publishes `PLAyForge Setup X.exe` with `latest.yml`. The notes become the release text. Installed apps show them in the update window (its own page, so the heading "What is in this update:" is bold and the notes stay plain text) before the user accepts; with no notes the prompt says that no description was written. Someone who skips versions sees the notes of every version they missed, each under its version number. The "ready to restart" box repeats the version and the notes. Nothing is generated.

Run it without installing: `npm run desktop`. The installer is not signed, so Windows shows an "unknown publisher" warning once.
