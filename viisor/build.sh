#!/bin/bash
# Builds Viisor into dist/. Run from Git Bash; `--dev` skips minifying, which is quicker.
set -eo pipefail
cd "$(dirname "$0")/.."
. viisor/env.sh
kind=vscode-win32-x64-min
[ "$1" = --dev ] && kind=vscode-win32-x64

[ -f extensions/neonshell/bin/neonshell.exe ] || sh viisor/update-shell.sh
ELECTRON_SKIP_BINARY_DOWNLOAD=1 pnpm install --frozen-lockfile
pnpm run download-builtin-extensions
pnpm run gulp "$kind"
# VS Code's scripts put the result next to the source folder.
for file in viisor viisor.cmd; do cp "../VSCode-win32-x64/bin/$file" "../VSCode-win32-x64/bin/${file/viisor/visor}"; done
rm -rf dist
mv ../VSCode-win32-x64 dist
echo "Built dist/Viisor.exe"
