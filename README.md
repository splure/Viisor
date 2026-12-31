# Viisor

A code editor made from [VS Code](https://github.com/microsoft/vscode) 1.151.1 (`Code - OSS`), with
[Neonshell](https://github.com/splure/Neonshell) as its terminal and look. It is not made or supported by Microsoft.

- **Extensions** come from [Open VSX](https://open-vsx.org). Microsoft's own marketplace only allows Microsoft's
  products, so a few extensions, such as Pylance, C/C++ and Remote - SSH, are not there. A `.vsix` file can be
  installed with "Extensions: Install from VSIX...". Each download is checked against Open VSX's signature. If Open VSX
  changes its key, installs fail until the new one is added to `signingKeys` in `product.json`.
- **Neonshell** is the default terminal. `edit main.rs:20` in it opens the file in the editor. PowerShell and cmd are
  still in the terminal's `+` menu.
- **Commands**: `viisor .` or `visor .` opens a folder, once `dist/bin` is on the `Path`.
- **Themes**: Neonshell Graphite, which is gray with code in the colors of Cursor Dark Classic, Neon and Light. File
  icons are gray; pick Seti in "Preferences: File Icon Theme" to get the colored ones back.
- **Discord**: shows Viisor as your status, with the open file and folder. `discordStatus.showFiles` hides the names,
  `discordStatus.enabled` turns it off.
- **Fonts**: Geist for the window and JetBrains Mono for the editor and terminal. Both are included.
- **Layout** follows Cursor's: view icons on top of the sidebar, a plain title instead of the search box, and no
  minimap. These are default settings in `extensions/neonshell/package.json`, so your own
  settings override them. Corners are square and there are no lines between panes. Source Control and Run and Debug
  start in the `⌄` menu next to the sidebar's icons; right-click the icons to choose which ones show.
- **AI features** (GitHub Copilot) are hidden. Turn off `chat.disableAIFeatures` in the settings to get them back.

Settings and extensions are kept apart from an installed VS Code.

## Building

Needs Windows, Git Bash, Python and Visual Studio 2022 or newer with C++ and the Windows SDK, plus the Node.js version in `.nvmrc` and the
pnpm version in `package.json`. Copies in `.build/tools/node` are used if they are there.

    viisor/build.sh               # builds dist/Viisor.exe
    viisor/build.sh --dev         # the same without minifying
    viisor/setup.sh               # makes the installer from dist/, in .build/release
    viisor/update-shell.sh        # rebuilds the bundled neonshell.exe from ../neonshell
    python viisor/make_assets.py  # redraws the icons and themes

## Releasing

Raise `viisorVersion` in `product.json`, push it, then push the matching tag, such as `v1.0.2`. GitHub builds a draft
release with the installer, a zip and `latest.json`. Publish the draft, and installed copies update themselves: Viisor
reads `latest.json` from the newest published release each time it opens and every hour after that. Copies from the
zip only show that there is a new version.

## What differs from VS Code

| | |
|---|---|
| `product.json` | Names, ids, the extension gallery and Viisor's own version (`viisorVersion`). `version` in `package.json` stays VS Code's, because extensions are checked against it |
| `src/vs/code/node/cli.ts`, `src/vs/platform/dialogs/electron-browser/dialog.ts` | Show both versions in `viisor --version` and the About window |
| `src/vs/platform/extensionManagement/node/extensionSignatureVerificationService.ts` | Checks Open VSX signatures. VS Code's own checker is not open source |
| `extensions/neonshell` | The terminal profile, themes and default settings |
| `extensions/viisor-discord` | The Discord status. Test it with `node --test extensions/viisor-discord/test.js` |
| `src/vs/platform/update/electron-main`: `updateService.win32.ts`, `releaseFeed.ts` | Updates come from GitHub releases |
| `build/win32`, `build/gulpfile.vscode.win32.ts` | The installer, with Viisor's name and fewer pages. It replaces the files of an update itself, because VS Code's `inno_updater.exe` needs Microsoft's own Electron |
| `viisor/` | Build scripts |
| `.github/` | Microsoft's pull request checks, issue bots and templates are removed |
| `resources/`, `src/vs/workbench/browser` | Icons |
| `src/vs/base/browser/fonts.ts`, `contextview.ts`, `style.css`, `issueReporter.css` | Geist as the window's font. `fonts.ts` also loads the included fonts |
| `src/vs/base/browser/media/fonts/`, `build/next/resources.ts` | Geist and JetBrains Mono, under the SIL Open Font License |
| `src/vs/workbench/browser/media/flat.css` | Square corners and the look of the sidebar's icons. Loaded by `style.ts` |
| `src/vs/workbench/browser/parts/`: `sidebar/sidebarPart.ts`, `compositeBar.ts` | One row for the sidebar's icons and buttons, with the `⌄` menu |
| `src/vs/workbench/contrib/welcomeGettingStarted/browser/gettingStarted.ts` | No walkthroughs on the home page |
| `build/npm/postinstall.ts` | Can skip the server for remote windows, which is not built here |
| `viisor/no-spectre.props` | Builds native modules without Spectre mitigation, so its libraries are not needed |

The first commit is the unchanged VS Code source, so `git diff <first commit> main` shows every change. To move to a
newer VS Code release, add it on top of that commit and merge:

    git branch vscode <first commit>     # only if there is no vscode branch yet
    git fetch --depth 1 https://github.com/microsoft/vscode.git <version>
    git branch -f vscode $(git commit-tree FETCH_HEAD^{tree} -p vscode -m "VS Code <version>")
    git merge vscode

VS Code is under the MIT License (`LICENSE.txt`), as are the changes here.
