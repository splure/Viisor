---
name: verify
description: "Check a change in the built Viisor app on Windows, next to the user's own Viisor, without touching their settings or Discord status."
---

# Verify Viisor

For a build from sources use the `launch` skill. This is for the packaged app in `dist/`.

1. Build with `bash viisor/build.sh` (3 minutes; Viisor must be closed). A change to a theme or to a plain-JS extension
   (`neonshell`, `viisor-discord`) can be copied into `dist/resources/app/extensions/` instead.
2. Run it apart from the user's copy: start `dist/Viisor.exe` with `APPDATA` and `USERPROFILE` set to temporary folders and
   without `ELECTRON_RUN_AS_NODE`, `VSCODE_*` and `CURSOR_*`. `--user-data-dir` is not enough: `viisor`, `visor` and `edit`
   run in its terminal would open files in the user's window.
3. Drive it with `--remote-debugging-port=<port>` and `chromium.connectOverCDP` from `playwright-core` (in `node_modules`).
   The page is the one whose URL contains `workbench`. Close it with CDP `Browser.close`.

## Gotchas

- **Discord**: the shipped extension talks to the user's real Discord. Put a copy with another pipe name in
  `<USERPROFILE>/.viisor/extensions/splure.viisor-discord-1.0.1`, with version `1.0.1` and `engines.vscode` `^1.100.0`, and
  serve that pipe yourself. Go on only if `viisor --list-extensions --show-versions` lists `1.0.1`. The packaged
  `package.json` has no spaces, so edit it as JSON.
- **Focus**: with Playwright attached every window believes it has focus. Test window switching and `discordStatus.hideAfter`
  without it, by minimizing and restoring windows through `ShowWindow`.
- **Colors**: add `--disable-lcd-text`, or smoothed text shows up as colored pixels.
- **Screenshots** sometimes hang; use a short timeout and start again.

## Worth driving

`visor --goto file:3`, `edit file:20` in the Neonshell terminal, a Rust file and a diff for the colors, two windows.
