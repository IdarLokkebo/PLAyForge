# Send feedback

Menu on the logo > **Send feedback**. A tester picks Something is wrong / I have an idea / A comment, writes a title and details, optionally a name, and sees exactly what will be sent (including the small block of computer details, which can be switched off). No designs, file names or saved settings are ever included.

## How it reaches Idar
- Form posts JSON to a relay: a Cloudflare Worker in `feedback-relay/` (setup in its README). The Worker holds a GitHub token limited to one private repository, `PLAyForge-feedback`, and files an issue labelled bug, enhancement or comment. Testers need no account; Idar gets no email (set the repo to Watch > Participating).
- Limits in the Worker: 5 messages per sender per hour, 60 per day, length caps, hidden spam field, `@names` defused.
- Why a private repository: the app repository is public, so its issues are public.
- `RELAY` in `js/feedback.js` is the Worker address (https://playforge-feedback.dundelta.workers.dev/). If it is ever emptied, the form falls back to a prefilled issue on the public repository (needs a GitHub account; the form says it is public).

## Status
Tested in Chrome with a mock relay (`npm run test:ui`) and the Worker logic with a mock GitHub. **Not tested against real Cloudflare and GitHub yet.**
